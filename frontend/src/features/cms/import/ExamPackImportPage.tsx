import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '../../../app/stores/auth';
import { useContextStore } from '../../../app/stores/context';
import { Badge, Button, cn } from '../../../design';
import { FormAlert } from '../../auth/components';
import { EXAM_CATALOG_ORDER, examUiMeta } from '../../exam/examMeta';

interface PackImportResult {
  testId: string | null;
  testVersionId: string | null;
  examCode: string;
  title: string;
  partCount: number;
  groupCount: number;
  questionCount: number;
  uploadedMediaCount: number;
  status: string;
}

export default function ExamPackImportPage() {
  const token = useAuthStore((s) => s.accessToken);
  const orgId = useContextStore((s) => s.orgId);

  const [examCode, setExamCode] = useState<string>('TOEIC');
  const [variant, setVariant] = useState<string>('');
  const [title, setTitle] = useState<string>('');
  const [createExam, setCreateExam] = useState<boolean>(true);
  const [publish, setPublish] = useState<boolean>(true);
  const [specFile, setSpecFile] = useState<File | null>(null);
  const [mediaZip, setMediaZip] = useState<File | null>(null);
  const [busy, setBusy] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<string[]>([]);
  const [result, setResult] = useState<PackImportResult | null>(null);

  const specRef = useRef<HTMLInputElement>(null);
  const zipRef = useRef<HTMLInputElement>(null);

  const authHeaders = (): Record<string, string> => {
    const h: Record<string, string> = {};
    if (token) h.Authorization = `Bearer ${token}`;
    if (orgId) h['X-Org-Context'] = orgId;
    return h;
  };

  const downloadSample = async (format: 'csv' | 'json') => {
    setError(null);
    try {
      const qs = examCode ? `?examCode=${encodeURIComponent(examCode)}` : '';
      const res = await fetch(`/api/cms/import/exam-pack/sample.${format}${qs}`, {
        method: 'GET',
        headers: authHeaders(),
      });
      if (!res.ok) {
        throw new Error(`Không tải được tệp mẫu (${res.status})`);
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const slug = (examCode || 'toeic').toLowerCase().replace(/_/g, '-');
      a.download = `${slug}-exam-pack-sample.${format}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không tải được tệp mẫu.');
    }
  };

  const handleSubmit = async () => {
    if (!specFile) return;
    setBusy(true);
    setError(null);
    setFieldErrors([]);
    setResult(null);
    try {
      const qs = new URLSearchParams();
      if (examCode) qs.set('examCode', examCode);
      if (variant) qs.set('variant', variant);
      if (title.trim()) qs.set('title', title.trim());
      qs.set('createExam', String(createExam));
      qs.set('publish', String(publish));

      const fd = new FormData();
      fd.append('specFile', specFile);
      if (mediaZip) {
        fd.append('mediaZip', mediaZip);
      }

      const res = await fetch(`/api/cms/import/exam-pack?${qs.toString()}`, {
        method: 'POST',
        headers: {
          ...authHeaders(),
          Accept: 'application/json',
        },
        body: fd,
      });

      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as {
          title?: string;
          detail?: string;
          errors?: string[];
        } | null;
        if (Array.isArray(body?.errors) && body.errors.length > 0) {
          setFieldErrors(body.errors);
        }
        throw new Error(body?.detail || body?.title || `Import thất bại (HTTP ${res.status})`);
      }

      const created = (await res.json()) as PackImportResult;
      setResult(created);
      setSpecFile(null);
      setMediaZip(null);
      if (specRef.current) specRef.current.value = '';
      if (zipRef.current) zipRef.current.value = '';
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không thể xử lý gói đề thi.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6 pb-12" data-testid="exam-pack-import-page">
      <header className="bg-genz-hero-card rounded-3xl border border-line p-6 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Badge tone="sky">📦 BULK 6-CERTIFICATE EXAM &amp; MEDIA IMPORTER</Badge>
            <h1 className="mt-2 font-sans text-2xl font-black tracking-tight text-ink sm:text-3xl">
              Import Đề Thi 6 Chứng Chỉ Hàng Loạt (TOEIC • TOEIC S&amp;W • IELTS • TOEFL iBT • VSTEP • Aptis)
            </h1>
            <p className="mt-1 text-sm text-muted">
              Tải lên 1 tệp bảng tính <strong>.csv</strong> hoặc <strong>.json</strong> kèm gói nén <strong>.zip</strong> chứa các file nghe <code>.mp3</code> và ảnh/biểu đồ/bản đồ <code>.png</code>. Hệ thống tự động kiểm định 93 JSON Schema, đẩy Media lên MinIO S3, tự sinh bảng quy đổi điểm chuẩn quốc tế (ETS 990 / IELTS Band 9.0 / TOEFL 120 / VSTEP 10.0 / Aptis 200) và xuất bản ngay ra Phòng thi ảo.
            </p>
          </div>
        </div>
      </header>

      {/* STEP 1: SAMPLE TEMPLATES */}
      <section className="card-bento flex flex-col gap-3 rounded-3xl p-5 sm:p-6">
        <h2 className="font-sans text-lg font-extrabold text-ink">Bước 1 · Tải tệp mẫu chuẩn theo chứng chỉ đang chọn ({examCode})</h2>
        <p className="text-xs leading-relaxed text-muted sm:text-sm">
          Tệp mẫu tự động thay đổi theo chứng chỉ bạn chọn ở Bước 2 (<code>{examCode}</code>). Trong cột <code>audioFile</code> / <code>imageFile</code> (hoặc <code>groupAudioFile</code> / <code>groupImageFile</code>), bạn chỉ cần điền tên file trong gói <code>.zip</code> (ví dụ <code>part1_q1.mp3</code>, <code>chart_task1.png</code>) hoặc mã UUID Media có sẵn.
        </p>
        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="secondary"
            size="sm"
            data-testid="btn-download-sample-csv"
            onClick={() => void downloadSample('csv')}
          >
            📥 Tải mẫu CSV ({examCode})
          </Button>
          <Button
            variant="secondary"
            size="sm"
            data-testid="btn-download-sample-json"
            onClick={() => void downloadSample('json')}
          >
            📥 Tải mẫu JSON ({examCode})
          </Button>
        </div>
      </section>

      {/* STEP 2: UPLOAD FORM */}
      <section className="card-bento flex flex-col gap-4 rounded-3xl p-5 sm:p-6">
        <h2 className="font-sans text-lg font-extrabold text-ink">Bước 2 · Chọn kỳ thi, tệp đề (.csv / .json) &amp; gói Media (.zip)</h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="pack-exam-code" className="text-xs font-extrabold uppercase tracking-wider text-muted">
              Hệ thống kỳ thi
            </label>
            <select
              id="pack-exam-code"
              data-testid="select-pack-exam-code"
              value={examCode}
              onChange={(e) => {
                const next = e.target.value;
                setExamCode(next);
                setVariant(next === 'IELTS' ? 'AC' : next === 'APTIS' ? 'GENERAL' : next === 'VSTEP' ? 'B1_C1' : '');
              }}
              disabled={busy}
              className="rounded-xl border border-edge bg-surface px-3.5 py-2.5 text-sm font-bold text-ink"
            >
              {EXAM_CATALOG_ORDER.map((code) => (
                <option key={code} value={code}>
                  {examUiMeta(code).icon} {code} — {examUiMeta(code).fullLabel}
                </option>
              ))}
            </select>
          </div>

          {(examCode === 'IELTS' || examCode === 'APTIS') && (
            <div className="flex flex-col gap-1.5">
              <label htmlFor="pack-exam-variant" className="text-xs font-extrabold uppercase tracking-wider text-muted">
                Phân hệ (Variant)
              </label>
              <select
                id="pack-exam-variant"
                data-testid="select-pack-exam-variant"
                value={variant || (examCode === 'IELTS' ? 'AC' : 'GENERAL')}
                onChange={(e) => setVariant(e.target.value)}
                disabled={busy}
                className="rounded-xl border border-edge bg-surface px-3.5 py-2.5 text-sm font-bold text-ink"
              >
                {examCode === 'IELTS' ? (
                  <>
                    <option value="AC">AC — IELTS Academic (Học thuật)</option>
                    <option value="GT">GT — IELTS General Training (Tổng quát)</option>
                  </>
                ) : (
                  <>
                    <option value="GENERAL">GENERAL — Aptis ESOL General</option>
                    <option value="ADVANCED">ADVANCED — Aptis ESOL Advanced</option>
                  </>
                )}
              </select>
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <label htmlFor="pack-exam-title" className="text-xs font-extrabold uppercase tracking-wider text-muted">
              Tiêu đề Đề thi (Bắt buộc cho CSV / Ghi đè JSON)
            </label>
            <input
              id="pack-exam-title"
              data-testid="input-pack-exam-title"
              type="text"
              value={title}
              disabled={busy}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="VD: ETS® TOEIC® Full Test #02 — 200 Câu Chuẩn 2026"
              className="rounded-xl border border-edge bg-surface px-3.5 py-2.5 text-sm text-ink"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5 rounded-2xl border border-line bg-paper p-4">
            <label htmlFor="pack-spec-file" className="text-sm font-extrabold text-ink">
              1. Tệp nội dung đề thi (.csv hoặc .json) *
            </label>
            <input
              ref={specRef}
              id="pack-spec-file"
              data-testid="input-exam-pack-spec"
              type="file"
              accept=".csv,.json,application/json,text/csv"
              disabled={busy}
              onChange={(e) => {
                setError(null);
                setFieldErrors([]);
                setSpecFile(e.target.files?.[0] ?? null);
              }}
              className="text-xs text-ink file:mr-3 file:cursor-pointer file:rounded-xl file:border file:border-edge file:bg-surface file:px-3.5 file:py-2 file:font-bold file:text-ink"
            />
            <span className="text-xs text-muted">Hỗ trợ tới 200+ câu hỏi/đề, tự động kiểm tra đủ 93 Schema chuẩn.</span>
          </div>

          <div className="flex flex-col gap-1.5 rounded-2xl border border-line bg-paper p-4">
            <label htmlFor="pack-media-zip" className="text-sm font-extrabold text-ink">
              2. Gói nén Audio &amp; Hình ảnh (.zip — Tuỳ chọn)
            </label>
            <input
              ref={zipRef}
              id="pack-media-zip"
              data-testid="input-exam-pack-zip"
              type="file"
              accept=".zip,application/zip"
              disabled={busy}
              onChange={(e) => setMediaZip(e.target.files?.[0] ?? null)}
              className="text-xs text-ink file:mr-3 file:cursor-pointer file:rounded-xl file:border file:border-edge file:bg-surface file:px-3.5 file:py-2 file:font-bold file:text-ink"
            />
            <span className="text-xs text-muted">Tự động đọc thời lượng ffprobe &amp; đẩy .mp3 / .png / .jpg lên MinIO S3.</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-5 rounded-2xl border border-line bg-sunken/60 px-4 py-3 text-sm font-semibold text-ink">
          <label className="inline-flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              className="size-4 accent-primary"
              checked={createExam}
              disabled={busy}
              onChange={(e) => setCreateExam(e.target.checked)}
            />
            <span>Đóng gói thành Đề thi Phòng thi ảo (bỏ chọn nếu chỉ nạp vào Ngân hàng luyện tập)</span>
          </label>
          <label className="inline-flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              className="size-4 accent-primary"
              checked={publish}
              disabled={busy}
              onChange={(e) => setPublish(e.target.checked)}
            />
            <span>Xuất bản ngay lập tức (PUBLISHED)</span>
          </label>
        </div>

        {error && (
          <div className="flex flex-col gap-2">
            <FormAlert>{error}</FormAlert>
            {fieldErrors.length > 0 && (
              <ul
                data-testid="exam-pack-error-list"
                className="max-h-48 list-disc overflow-y-auto rounded-2xl border border-danger/30 bg-danger-bg/50 py-3 pr-4 pl-8 text-xs font-semibold text-danger"
              >
                {fieldErrors.map((fe, idx) => (
                  <li key={idx}>{fe}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        <div>
          <Button
            variant="primary"
            data-testid="btn-submit-exam-pack"
            disabled={!specFile || busy}
            loading={busy}
            onClick={() => void handleSubmit()}
          >
            🚀 Kiểm định Schema, Nạp MinIO &amp; Khởi tạo Đề thi ngay
          </Button>
        </div>
      </section>

      {/* STEP 3: IMPORT RESULT */}
      {result && (
        <section
          data-testid="exam-pack-import-success"
          className={cn(
            'card-bento flex flex-col gap-4 rounded-3xl border-2 border-success/40 bg-success-bg/40 p-5 sm:p-6',
          )}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="mint">✓ IMPORT THÀNH CÔNG</Badge>
              <Badge tone="neutral">{result.examCode}</Badge>
              <Badge tone={result.status === 'PUBLISHED' ? 'mint' : 'warning'}>{result.status}</Badge>
            </div>
            {result.testVersionId && (
              <span className="font-mono text-xs font-bold text-muted">Version ID: {result.testVersionId}</span>
            )}
          </div>

          <div>
            <h2 className="font-sans text-xl font-black text-ink">
              {result.title || `Gói câu hỏi ${result.examCode}`}
            </h2>
            <p className="mt-1 text-sm font-semibold text-ink">
              Đã tạo thành công <strong>{result.questionCount} câu hỏi</strong> thuộc{' '}
              <strong>{result.groupCount} nhóm ngữ liệu</strong> ({result.partCount} phần thi) và nạp{' '}
              <strong>{result.uploadedMediaCount} tệp Media</strong> lên MinIO S3.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {result.testVersionId && result.status === 'PUBLISHED' && (
              <Button asChild variant="primary" size="sm">
                <Link to={`/exam/start/${result.testVersionId}`} data-testid="btn-launch-imported-exam">
                  ▶️ Vào thi thử ngay đề vừa Import →
                </Link>
              </Button>
            )}
            <Button asChild variant="secondary" size="sm">
              <Link to={`/mock-exams?exam=${encodeURIComponent(result.examCode)}`}>
                🖥️ Xem trên Phòng thi ảo
              </Link>
            </Button>
          </div>
        </section>
      )}
    </div>
  );
}
