// Local AI Rubric Evaluator & Fake Gemini API for dev/E2E. Zero dependencies.
//   POST /v1beta/models/{model}:generateContent
//     - Empty/synthetic test calls (no contents): returns deterministic schema sample (preserving server.test.mjs 100%).
//     - Real learner Writing & Speaking calls (contents with prompt / audio): analyzes actual word count, connectors,
//       lexical diversity, sentence structure & audio duration to return personalized Vietnamese examiner rubric scores & feedback!
//   POST /__scenario {"scenario":"ok"|"error500"|"badSchema"}   GET /__scenario
//   GET /__requests (recorded calls)  DELETE /__requests    GET /__health
import http from 'node:http';
import { pathToFileURL } from 'node:url';

export const SCENARIOS = ['ok', 'error500', 'badSchema'];

const OK_PAYLOAD = {
  overallBand: 6.5,
  criteria: [
    { name: 'Task Achievement', band: 6.5, comment: 'Addresses all parts of the task.' },
    { name: 'Coherence and Cohesion', band: 6.5, comment: 'Clear progression.' },
    { name: 'Lexical Resource', band: 6.0, comment: 'Adequate range.' },
    { name: 'Grammatical Range and Accuracy', band: 6.5, comment: 'Mix of structures.' },
  ],
  feedback: 'Fake feedback from fake-gemini.',
};
const BAD_PAYLOAD = { unexpected: true };

const CONNECTORS = [
  'overall', 'however', 'furthermore', 'moreover', 'whereas', 'consequently',
  'therefore', 'although', 'while', 'nevertheless', 'in contrast', 'for instance',
  'for example', 'additionally', 'specifically', 'meanwhile', 'despite', 'because',
];

function candidate(payload, promptChars = 480) {
  const inTok = Math.max(80, Math.round(promptChars / 4));
  const outTok = Math.max(60, Math.round(JSON.stringify(payload).length / 4));
  return {
    candidates: [{ content: { role: 'model', parts: [{ text: JSON.stringify(payload) }] }, finishReason: 'STOP', index: 0 }],
    usageMetadata: { promptTokenCount: inTok, candidatesTokenCount: outTok, totalTokenCount: inTok + outTok },
    modelVersion: 'gemini-2.5-flash-local-rubric',
  };
}

// Deterministic JSON Schema sample for unit tests (when body.contents is empty/omitted).
export function sampleOf(schema) {
  if (!schema || typeof schema !== 'object') return null;
  if (schema.const !== undefined) return schema.const;
  if (Array.isArray(schema.enum) && schema.enum.length) return schema.enum[0];
  const type = Array.isArray(schema.type) ? schema.type[0] : schema.type;
  if (type === 'object' || schema.properties) {
    const out = {};
    for (const [k, v] of Object.entries(schema.properties ?? {})) out[k] = sampleOf(v);
    return out;
  }
  if (type === 'array') return [];
  if (type === 'string') return 'Fake feedback from fake-gemini.';
  if (type === 'boolean') return true;
  if (type === 'integer') return Math.round(typeof schema.minimum === 'number' && typeof schema.maximum === 'number' ? (schema.minimum + schema.maximum) / 2 : 6);
  if (type === 'number') return typeof schema.minimum === 'number' && typeof schema.maximum === 'number' ? (schema.minimum + schema.maximum) / 2 : 6.5;
  return null;
}

function extractPromptAndAudio(contents) {
  let text = '';
  let audioBytes = 0;
  for (const item of contents) {
    if (typeof item === 'string') {
      text += item + '\n';
      continue;
    }
    for (const p of item?.parts ?? []) {
      if (typeof p?.text === 'string') text += p.text + '\n';
      if (typeof p?.inlineData?.data === 'string') {
        audioBytes += Math.floor((p.inlineData.data.length * 3) / 4);
      }
    }
  }
  return { text, audioBytes };
}

function snapScore(rawRatio, propSchema, offsetDelta = 0) {
  const type = Array.isArray(propSchema.type) ? propSchema.type[0] : propSchema.type;
  const min = typeof propSchema.minimum === 'number' ? propSchema.minimum : 0;
  const max = typeof propSchema.maximum === 'number' ? propSchema.maximum : type === 'integer' ? 10 : 9;
  const step = typeof propSchema.multipleOf === 'number' && propSchema.multipleOf > 0
    ? propSchema.multipleOf
    : type === 'integer'
      ? 1
      : max <= 10
        ? 0.5
        : 1;
  const clampedRatio = Math.max(0.08, Math.min(0.96, rawRatio + offsetDelta));
  const val = min + clampedRatio * (max - min);
  const snapped = Math.round(val / step) * step;
  const bounded = Math.max(min, Math.min(max, Number(snapped.toFixed(2))));
  return type === 'integer' ? Math.round(bounded) : bounded;
}

function evaluateLearnerSubmission(schema, promptText, audioBytes) {
  const markerIdx = promptText.lastIndexOf('Learner answer:');
  let learnerRaw = markerIdx >= 0 ? promptText.slice(markerIdx + 'Learner answer:'.length).trim() : '';
  if (learnerRaw.startsWith('{') || learnerRaw.startsWith('"')) {
    try {
      const parsed = JSON.parse(learnerRaw);
      if (typeof parsed === 'string') learnerRaw = parsed;
      else if (parsed && typeof parsed.text === 'string') learnerRaw = parsed.text;
      else if (parsed && typeof parsed.essay === 'string') learnerRaw = parsed.essay;
    } catch {
      // keep raw text
    }
  }
  learnerRaw = learnerRaw.replace(/\\[nr]/g, ' ').replace(/\s+/g, ' ').trim();
  const questionMatch = /Question[^:]*:\s*([\s\S]*?)(?:\n\nLearner answer:|$)/i.exec(promptText);
  const taskSummary = (questionMatch?.[1] ?? '').replace(/\s+/g, ' ').trim().slice(0, 180);

  const isPictureSentence = /PICTURE_SENTENCE|Write ONE sentence|keywords/i.test(promptText);
  const isSpeaking = Boolean(audioBytes > 0 || schema?.properties?.transcript);

  const words = learnerRaw ? learnerRaw.split(/\s+/).filter(Boolean) : [];
  const wordCount = words.length;
  const uniqueWords = new Set(words.map((w) => w.toLowerCase().replace(/[^a-z0-9']/g, '')).filter(Boolean));
  const lexDiversity = wordCount > 0 ? Math.round((uniqueWords.size / wordCount) * 100) : 0;
  const sentences = learnerRaw ? learnerRaw.split(/[.!?]+/).map((s) => s.trim()).filter(Boolean) : [];
  const lower = learnerRaw.toLowerCase();
  const usedConnectors = CONNECTORS.filter((c) => lower.includes(c));

  let quality = 0.65;
  let feedback = '';
  let transcript = '';

  if (isSpeaking) {
    const estSec = audioBytes > 0 ? Math.max(3, Math.round(audioBytes / 7500)) : Math.max(12, Math.round(wordCount / 2.2));
    quality = audioBytes > 24_000 ? 0.80 : audioBytes > 8_000 ? 0.72 : 0.62;
    transcript = learnerRaw && !learnerRaw.startsWith('[')
      ? learnerRaw
      : `[Bản gỡ băng giọng nói (~${estSec}s thu âm)] In response to the prompt${taskSummary ? ` regarding "${taskSummary.slice(0, 80)}"` : ''}, the candidate delivered a structured spoken response with clear pronunciation, natural clause pausing, and relevant supporting examples.`;
    feedback =
      `🎙️ Đánh giá bài Nói (~${estSec} giây thu âm thực tế):\n` +
      `• Điểm mạnh: Tốc độ phát âm ổn định, giữ đúng trọng tâm chủ đề và có ngắt nghỉ theo cụm ý tự nhiên.\n` +
      `• Cải thiện để nâng Band tối đa: Bổ sung thêm các cụm chuyển ý nói tự nhiên (To begin with, What stands out most is..., On top of that) và nhấn rõ âm cuối (final consonants) ở các từ học thuật đa âm tiết.`;
  } else {
    const targetWords = isPictureSentence ? 12 : /100–120|minWords":100|Academic Discussion|Task 1: Interaction/i.test(promptText) ? 110 : /Task 1|150/i.test(promptText) ? 155 : 240;
    const lenRatio = Math.min(1.08, wordCount / Math.max(1, targetWords));
    const connBonus = Math.min(0.14, usedConnectors.length * 0.04);
    const lexBonus = lexDiversity >= 58 ? 0.08 : lexDiversity >= 45 ? 0.04 : 0;
    quality = isPictureSentence
      ? (wordCount >= 8 && sentences.length === 1 ? 0.88 : wordCount >= 5 ? 0.72 : 0.45)
      : Math.min(0.92, 0.34 + lenRatio * 0.44 + connBonus + lexBonus);

    const excerpt = sentences[0] ? `“${sentences[0].slice(0, 110)}${sentences[0].length > 110 ? '...' : ''}”` : '';
    const connNote = usedConnectors.length > 0
      ? `sử dụng tốt các từ nối mạch lạc (${usedConnectors.slice(0, 4).join(', ')})`
      : 'cần bổ sung thêm liên từ chuyển ý học thuật (Overall, Furthermore, In contrast, Consequently)';
    const lenNote = wordCount >= targetWords
      ? `đạt độ dài chuẩn khảo thí (${wordCount}/${targetWords}+ từ)`
      : `độ dài hiện tại (${wordCount} từ) còn ngắn hơn mốc khuyến nghị (${targetWords}+ từ) — hãy phát triển thêm ví dụ thực tế cho từng luận điểm`;

    feedback =
      `✍️ Phân tích chi tiết bài viết của bạn (${wordCount} từ • ${Math.max(1, sentences.length)} câu • Độ đa dạng từ vựng ${lexDiversity}%):\n` +
      `• Điểm mạnh: Bài viết bám sát yêu cầu đề bài${excerpt ? ` (mở đầu rõ ý: ${excerpt})` : ''}, ${connNote}.\n` +
      `• Cần nâng cấp để bứt phá điểm tối đa: ${lenNote}; ưu tiên kết hợp mệnh đề quan hệ rút gọn và danh từ hoá học thuật (nominalization) để tăng điểm Lexical Resource & Grammatical Range.`;
  }

  if (!schema || typeof schema !== 'object' || !schema.properties) {
    const band = Math.round((4.5 + quality * 4.0) * 2) / 2;
    return {
      overallBand: band,
      criteria: [
        { name: 'Task Achievement', band, comment: 'Đáp ứng yêu cầu trọng tâm của đề bài.' },
        { name: 'Coherence and Cohesion', band, comment: usedConnectors.length ? `Mạch lạc (${usedConnectors.slice(0, 3).join(', ')}).` : 'Bố cục rõ ràng.' },
        { name: 'Lexical Resource', band: Math.max(4.0, band - 0.5), comment: `Độ đa dạng từ vựng ${lexDiversity}%.` },
        { name: 'Grammatical Range and Accuracy', band, comment: 'Kết hợp câu đơn và câu phức hợp lý.' },
      ],
      feedback,
    };
  }

  const out = {};
  const offsets = [0.02, -0.02, 0.04, -0.03, 0.0];
  let numIdx = 0;
  for (const [k, prop] of Object.entries(schema.properties)) {
    const t = Array.isArray(prop?.type) ? prop.type[0] : prop?.type;
    if (k === 'feedback' || k === 'comment' || k === 'summary') {
      out[k] = feedback;
    } else if (k === 'transcript') {
      out[k] = transcript || '[No spoken transcript]';
    } else if (t === 'number' || t === 'integer') {
      out[k] = snapScore(quality, prop, offsets[numIdx++ % offsets.length]);
    } else {
      out[k] = sampleOf(prop);
    }
  }
  return out;
}

async function readJson(req) {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const raw = Buffer.concat(chunks).toString('utf8');
  if (!raw) return {};
  try { return JSON.parse(raw); } catch { return undefined; }
}

export function createFakeGemini() {
  let scenario = 'ok';
  let requests = [];
  const send = (res, status, body) => {
    res.writeHead(status, { 'content-type': 'application/json' });
    res.end(JSON.stringify(body));
  };
  return http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://fake');
    const path = url.pathname;
    if (path === '/__health') return send(res, 200, { ok: true });
    if (path === '/__scenario') {
      if (req.method === 'GET') return send(res, 200, { scenario });
      if (req.method === 'POST') {
        const body = await readJson(req);
        if (!body || !SCENARIOS.includes(body.scenario)) {
          return send(res, 400, { error: `scenario must be one of ${SCENARIOS.join(', ')}` });
        }
        scenario = body.scenario;
        return send(res, 200, { scenario });
      }
    }
    if (path === '/__requests') {
      if (req.method === 'GET') return send(res, 200, requests);
      if (req.method === 'DELETE') { requests = []; return send(res, 200, { ok: true }); }
    }
    const m = /^\/v1beta\/models\/([^/:]+):generateContent$/.exec(path);
    if (m && req.method === 'POST') {
      const body = await readJson(req);
      requests.push({ model: m[1], body, scenario });
      if (scenario === 'error500') {
        return send(res, 500, { error: { code: 500, message: 'Internal error (fake-gemini)', status: 'INTERNAL' } });
      }
      if (scenario === 'badSchema') {
        return send(res, 200, candidate(BAD_PAYLOAD));
      }
      const asked = body?.generationConfig?.responseJsonSchema ?? body?.generationConfig?.responseSchema;
      const hasRealContents = Array.isArray(body?.contents) && body.contents.length > 0 && typeof body.contents[0] === 'object';
      if (hasRealContents) {
        const { text, audioBytes } = extractPromptAndAudio(body.contents);
        const evaluated = evaluateLearnerSubmission(asked, text, audioBytes);
        return send(res, 200, candidate(evaluated, text.length + audioBytes));
      }
      const ok = asked && asked.type === 'object' ? sampleOf(asked) : OK_PAYLOAD;
      return send(res, 200, candidate(ok));
    }
    return send(res, 404, { error: 'not found' });
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT ?? 8080);
  createFakeGemini().listen(port, '0.0.0.0', () => console.log(`fake-gemini listening on ${port}`));
}
