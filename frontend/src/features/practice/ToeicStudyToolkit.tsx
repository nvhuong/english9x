import { useState } from 'react';
import { Badge, cn } from '../../design';

export interface ToeicPartQuickOption {
  part: string;
  label: string;
  typeCode: string;
  skill: string;
  tip: string;
}

export const TOEIC_7_PARTS: readonly ToeicPartQuickOption[] = [
  {
    part: 'P1',
    label: 'Part 1 • Tranh (6 câu)',
    typeCode: 'TOEIC_P1_PHOTO',
    skill: 'LISTENING',
    tip: 'Cẩn thận bẫy "is being + V3" (đang có người tác động) khi tranh không hề có người!',
  },
  {
    part: 'P2',
    label: 'Part 2 • Hỏi–Đáp (25 câu)',
    typeCode: 'TOEIC_P2_QUESTION_RESPONSE',
    skill: 'LISTENING',
    tip: 'Loại ngay đáp án lặp âm/đồng âm với câu hỏi và chọn câu trả lời gián tiếp ("Let me ask HR / It hasn’t been decided").',
  },
  {
    part: 'P3',
    label: 'Part 3 • Hội thoại 3 câu',
    typeCode: 'TOEIC_P3_CONVERSATION',
    skill: 'LISTENING',
    tip: 'Đọc trước 3 câu hỏi (Preview 3-2-1) trước khi băng phát; nghe thông tin trái nghĩa trên biểu đồ Graphic.',
  },
  {
    part: 'P4',
    label: 'Part 4 • Bài nói 3 câu',
    typeCode: 'TOEIC_P4_TALK',
    skill: 'LISTENING',
    tip: 'Câu 1 luôn nằm ở 2 dòng mở đầu (Who/Purpose); câu 3 nằm ở lời kêu gọi hành động cuối bài ("Please / Be sure to").',
  },
  {
    part: 'P5',
    label: 'Part 5 • Ngữ pháp 20s',
    typeCode: 'TOEIC_P5_INCOMPLETE_SENTENCE',
    skill: 'READING',
    tip: 'Mục tiêu ≤ 20 giây/câu: Nhìn trước – sau chỗ trống chốt Từ loại trong 5 giây để dành 55 phút cho Part 7!',
  },
  {
    part: 'P6',
    label: 'Part 6 • Điền đoạn 4 câu',
    typeCode: 'TOEIC_P6_SENTENCE_INSERTION',
    skill: 'READING',
    tip: 'Câu chèn câu mới luôn bám vào Đại từ chỉ định ("This upgrade / Such requests / Therefore") ở câu liền trước và sau.',
  },
  {
    part: 'P7',
    label: 'Part 7 • Đọc hiểu Đơn/Đôi/Chat',
    typeCode: 'TOEIC_P7_MULTIPLE_PASSAGES',
    skill: 'READING',
    tip: 'Đoạn đôi/ba (Cross-Reference): Tìm danh từ riêng (Mã đơn, Tên người, Ngày tháng) xuất hiện chung ở cả 2 văn bản.',
  },
];

interface VocabModule {
  id: string;
  title: string;
  badge: string;
  items: Array<{ term: string; pos: string; meaning: string; trapOrCollocation: string }>;
}

const TOEIC_VOCAB_MODULES: readonly VocabModule[] = [
  {
    id: 'hr-contracts',
    title: '1. Hợp đồng & Nhân sự',
    badge: 'Part 5 • 6 • 7',
    items: [
      {
        term: 'abide by / comply with',
        pos: 'v. phr',
        meaning: 'tuân thủ (quy định, điều khoản hợp đồng)',
        trapOrCollocation: 'Bẫy giới từ Part 5: abide BY = comply WITH = adhere TO + safety regulations.',
      },
      {
        term: 'tentative / provisionally',
        pos: 'adj / adv',
        meaning: 'dự kiến, tạm thời (chưa chốt chính thức)',
        trapOrCollocation: 'a tentative schedule = lịch trình dự kiến (hay paraphrase trong Part 3/7 thành "subject to change").',
      },
      {
        term: 'representative / applicant',
        pos: 'n (chỉ người)',
        meaning: 'người đại diện / ứng viên ứng tuyển',
        trapOrCollocation: 'Bẫy hậu tố -tive/-ant là Danh từ chỉ người (KHÔNG phải tính từ!): a sales representative.',
      },
      {
        term: 'reimburse / reimbursement',
        pos: 'v / n',
        meaning: 'hoàn trả công tác phí',
        trapOrCollocation: 'submit travel receipts for reimbursement by Friday (nộp hoá đơn để hoàn phí trước thứ Sáu).',
      },
    ],
  },
  {
    id: 'finance-ops',
    title: '2. Tài chính & Vận hành',
    badge: 'Part 3 • 5 • 7',
    items: [
      {
        term: 'allocate / budget deficit',
        pos: 'v / n',
        meaning: 'phân bổ (ngân sách) / thâm hụt ngân sách',
        trapOrCollocation: 'allocate additional funds to R&D (phân bổ thêm vốn cho R&D).',
      },
      {
        term: 'complimentary vs complementary',
        pos: 'adj',
        meaning: 'miễn phí (complimentary) ≠ bổ trợ lẫn nhau (complementary)',
        trapOrCollocation: 'Bẫy từ đồng âm kinh điển ETS: complimentary breakfast/shuttle = bữa sáng/xe đưa đón miễn phí!',
      },
      {
        term: 'waive (the fee)',
        pos: 'v',
        meaning: 'miễn giảm (lệ phí giao hàng / phí phạt)',
        trapOrCollocation: 'waive the shipping charge for orders over $150 (Part 7 Email/Invoice cross-reference).',
      },
      {
        term: 'undergo renovation / inspection',
        pos: 'v. phr',
        meaning: 'trải qua đợt cải tạo / kiểm định kỹ thuật',
        trapOrCollocation: 'Lobby B will undergo scheduled maintenance (Chủ động dùng undergo, KHÔNG chia bị động!).',
      },
    ],
  },
  {
    id: 'part5-grammar',
    title: '3. Bẫy Ngữ pháp 5 Giây Part 5',
    badge: 'Ăn điểm nhanh',
    items: [
      {
        term: 'Tính từ đuôi -LY (Ngoại lệ vàng)',
        pos: 'adj',
        meaning: 'timely (kịp thời), costly (tốn kém), friendly, orderly, quarterly',
        trapOrCollocation: 'a timely manner / costly repairs → Đuôi -ly nhưng là TÍNH TỪ bổ nghĩa cho danh từ!',
      },
      {
        term: 'Liên từ + S+V vs Giới từ + Cụm N',
        pos: 'conj / prep',
        meaning: 'although / while / because (+ S V) ≠ despite / during / due to (+ N/V-ing)',
        trapOrCollocation: 'Thấy sau chỗ trống chỉ có Cụm danh từ (không có động từ chia thì) → loại ngay Although/Because!',
      },
      {
        term: 'by (trước hạn chót) vs until (kéo dài tới)',
        pos: 'prep',
        meaning: 'by + mốc hạn chót (submit by noon) ≠ until + trạng thái duy trì (open until 9 PM)',
        trapOrCollocation: 'Động từ nộp/hoàn tất 1 lần (submit, finalize, notify, register) → 99% đi với BY!',
      },
      {
        term: 'Giả định thức (Mandative Subjunctive)',
        pos: 'grammar',
        meaning: 'request / recommend / insist / essential + that + S + (should) + V-nguyên mẫu',
        trapOrCollocation: 'The auditor recommended that the report BE revised (dùng "be" nguyên mẫu dù chủ ngữ số ít!).',
      },
    ],
  },
  {
    id: 'part2-traps',
    title: '4. Bẫy Nghe Part 1 & Part 2',
    badge: 'Listening 450→850',
    items: [
      {
        term: 'Part 1: is being V3 vs has been V3',
        pos: 'trap',
        meaning: 'Đang được làm (phải CÓ NGƯỜI trong ảnh) ≠ Đã được đặt sẵn (tranh TĨNH không người)',
        trapOrCollocation: 'Tranh phòng họp trống mà nghe "Chairs are being arranged" → SAI NGAY vì không có người!',
      },
      {
        term: 'Part 2: Bẫy lặp từ & đồng âm',
        pos: 'trap',
        meaning: 'Câu hỏi có "copy" → đáp án có "coffee"; câu hỏi có "train" → đáp án có "rain/station"',
        trapOrCollocation: 'Ở mức điểm 650+, đáp án lặp lại nguyên từ vựng của câu hỏi 85% là bẫy nhiễu!',
      },
      {
        term: 'Part 2: Câu trả lời gián tiếp "vạn năng"',
        pos: 'tip',
        meaning: '"It hasn’t been finalized yet" / "Ms. Park handles that" / "Let me check the schedule"',
        trapOrCollocation: 'Nghe câu trả lời báo "Chưa biết / Hỏi người khác" → gần như luôn là đáp án ĐÚNG!',
      },
      {
        term: 'Yes/No bị loại ở câu hỏi Wh-',
        pos: 'rule',
        meaning: 'When / Where / Who / Why / How / Which → Loại ngay mọi đáp án bắt đầu bằng Yes / No!',
        trapOrCollocation: 'Chỉ cần bắt chuẩn từ đầu tiên của câu hỏi là loại được ngay 1–2 phương án sai.',
      },
    ],
  },
];

export function ToeicStudyToolkit({
  activeTypeCode,
  onSelectType,
}: {
  activeTypeCode: string;
  onSelectType: (typeCode: string, skill: string) => void;
}) {
  const [handbookOpen, setHandbookOpen] = useState(false);
  const [activeModuleId, setActiveModuleId] = useState<string>(TOEIC_VOCAB_MODULES[0]!.id);
  const activePart = TOEIC_7_PARTS.find((p) => p.typeCode === activeTypeCode);
  const activeModule = TOEIC_VOCAB_MODULES.find((m) => m.id === activeModuleId) ?? TOEIC_VOCAB_MODULES[0]!;

  return (
    <section
      data-testid="toeic-study-toolkit"
      aria-label="Trạm luyện chuyên biệt TOEIC 7 Parts và Sổ tay Từ vựng Bẫy ETS"
      className="card-bento flex flex-col gap-3.5 rounded-2xl p-4 sm:rounded-3xl sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="info">🎯 Chế độ luyện chuyên biệt TOEIC ETS</Badge>
          <span className="text-xs font-semibold text-muted">
            Chọn nhanh từng Part (1→7) hoặc mở Sổ tay 600 Từ vựng &amp; Bẫy ngữ pháp thương mại
          </span>
        </div>
        <button
          type="button"
          data-testid="toeic-vocab-handbook-btn"
          aria-expanded={handbookOpen}
          onClick={() => setHandbookOpen((v) => !v)}
          className={cn(
            'cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors',
            handbookOpen
              ? 'border-primary bg-primary text-on-primary shadow-xs'
              : 'border-line bg-sunken text-ink hover:border-primary/50',
          )}
        >
          {handbookOpen ? '📖 Đóng Sổ tay Từ vựng & Bẫy TOEIC ▴' : '📖 Mở Sổ tay Từ vựng & Bẫy TOEIC ▾'}
        </button>
      </div>

      {/* 7-Part Quick Mini-Set Bar */}
      <div
        data-testid="toeic-part-bar"
        className="no-scrollbar flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap"
      >
        <button
          type="button"
          aria-pressed={!activeTypeCode}
          onClick={() => onSelectType('', '')}
          className={cn(
            'shrink-0 cursor-pointer whitespace-nowrap rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors',
            !activeTypeCode
              ? 'border-primary bg-primary text-on-primary shadow-xs'
              : 'border-line bg-surface text-ink hover:border-primary/40 hover:bg-sunken',
          )}
        >
          Tất cả 7 Parts
        </button>
        {TOEIC_7_PARTS.map((p) => {
          const active = activeTypeCode === p.typeCode;
          return (
            <button
              key={p.part}
              type="button"
              data-testid={`toeic-quick-${p.part}`}
              aria-pressed={active}
              onClick={() => onSelectType(p.typeCode, p.skill)}
              className={cn(
                'shrink-0 cursor-pointer whitespace-nowrap rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors',
                active
                  ? 'border-primary bg-primary text-on-primary shadow-xs'
                  : 'border-line bg-surface text-ink hover:border-primary/40 hover:bg-sunken',
              )}
            >
              {p.label}
            </button>
          );
        })}
      </div>

      {activePart && (
        <p className="rounded-xl border border-line bg-sunken/80 px-3.5 py-2 text-xs font-medium text-ink">
          <strong className="text-primary">💡 Chiến thuật {activePart.part}:</strong> {activePart.tip}
        </p>
      )}

      {/* Collapsible Business TOEIC Vocabulary & Grammar Trap Handbook */}
      {handbookOpen && (
        <div
          data-testid="toeic-vocab-panel"
          className="flex flex-col gap-3 rounded-2xl border border-line bg-paper p-3.5 sm:p-4"
        >
          <div className="no-scrollbar flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap">
            {TOEIC_VOCAB_MODULES.map((m) => (
              <button
                key={m.id}
                type="button"
                aria-pressed={activeModule.id === m.id}
                onClick={() => setActiveModuleId(m.id)}
                className={cn(
                  'shrink-0 cursor-pointer whitespace-nowrap rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors',
                  activeModule.id === m.id
                    ? 'border-primary bg-primary text-on-primary'
                    : 'border-line bg-surface text-ink hover:bg-sunken',
                )}
              >
                {m.title}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
            {activeModule.items.map((it) => (
              <div
                key={it.term}
                className="flex flex-col gap-1 rounded-xl border border-line bg-surface p-3 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <strong className="font-sans text-sm font-extrabold text-ink">{it.term}</strong>
                  <Badge tone="neutral">{it.pos}</Badge>
                </div>
                <p className="font-semibold text-primary">{it.meaning}</p>
                <p className="leading-relaxed text-muted">{it.trapOrCollocation}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
