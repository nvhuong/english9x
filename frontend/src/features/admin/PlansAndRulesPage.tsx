import { useMemo, useState } from 'react';
import { ApiProblemError } from '../../api/problem';
import { ForbiddenPage } from '../../app/pages/ForbiddenPage';
import {
  Badge,
  Button,
  Input,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
  cn,
} from '../../design';
import { FormAlert, FormNotice } from '../auth/components';
import {
  formatRuleQuotaVi,
  formatRuleRangeVi,
  resolveRuleForMonths,
  useAdminPlanRules,
  useAdminPlans,
  useAiPricing,
  useSaveAdminPlan,
  useSaveAiPricing,
  useSavePlanRules,
  type PlanCourseRuleItem,
  type PlanView,
} from '../billing/queries';

interface EditableRuleRow {
  key: string;
  minMonths: string;
  maxMonths: string;
  allCourses: boolean;
  maxCourses: string;
}

const DEFAULT_RULE_ROWS: EditableRuleRow[] = [
  { key: 'r-1', minMonths: '1', maxMonths: '3', allCourses: false, maxCourses: '3' },
  { key: 'r-2', minMonths: '4', maxMonths: '6', allCourses: false, maxCourses: '5' },
  { key: 'r-3', minMonths: '12', maxMonths: '', allCourses: true, maxCourses: '' },
];

const money = (vnd: number) => new Intl.NumberFormat('vi-VN').format(vnd);

/**
 * /admin/plans: SYS_ADMIN console to:
 *  1) Configure the duration-to-simultaneous-course-quota rules (default: 1–3m max 3, 4–6m max 5 simultaneous, 12m+ all courses).
 *  2) Create & edit Course plans and User-scoped AI packages validated live against the configured rules.
 */
export default function PlansAndRulesPage() {
  const rulesQuery = useAdminPlanRules();
  const plansQuery = useAdminPlans();
  const aiPricingQuery = useAiPricing();
  const saveRules = useSavePlanRules();
  const savePlan = useSaveAdminPlan();
  const saveAiPricing = useSaveAiPricing();

  const [editedAiPrice, setEditedAiPrice] = useState<string | null>(null);
  const [aiPriceNotice, setAiPriceNotice] = useState<string | null>(null);
  const [aiPriceError, setAiPriceError] = useState<string | null>(null);

  const [editedRuleRows, setEditedRuleRows] = useState<EditableRuleRow[] | null>(null);
  const [ruleNotice, setRuleNotice] = useState<string | null>(null);
  const [ruleError, setRuleError] = useState<string | null>(null);

  // Plan editor form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [kind, setKind] = useState<'COURSE' | 'AI'>('COURSE');
  const [name, setName] = useState('');
  const [months, setMonths] = useState('3');
  const [priceVnd, setPriceVnd] = useState('599000');
  const [allCourses, setAllCourses] = useState(false);
  const [maxCourses, setMaxCourses] = useState('3');
  const [active, setActive] = useState(true);
  const [planNotice, setPlanNotice] = useState<string | null>(null);
  const [planError, setPlanError] = useState<string | null>(null);

  const serverRuleRows = useMemo<EditableRuleRow[]>(
    () =>
      (rulesQuery.data ?? []).map((r, idx) => ({
        key: r.id || `r-${idx}`,
        minMonths: String(r.minMonths),
        maxMonths: r.maxMonths === null ? '' : String(r.maxMonths),
        allCourses: r.allCourses,
        maxCourses: r.maxCourses === null ? '' : String(r.maxCourses),
      })),
    [rulesQuery.data],
  );
  const ruleRows = editedRuleRows ?? serverRuleRows;
  const setRuleRows = (updater: EditableRuleRow[] | ((prev: EditableRuleRow[]) => EditableRuleRow[])) => {
    setEditedRuleRows((prev) => {
      const current = prev ?? serverRuleRows;
      return typeof updater === 'function' ? updater(current) : updater;
    });
  };

  const activeRules = useMemo(() => rulesQuery.data ?? [], [rulesQuery.data]);
  const parsedMonths = Number(months) || 0;
  const matchedRule = useMemo(
    () => (kind === 'COURSE' ? resolveRuleForMonths(activeRules, parsedMonths) : null),
    [activeRules, kind, parsedMonths],
  );

  if (
    (rulesQuery.isError && rulesQuery.error instanceof ApiProblemError && rulesQuery.error.status === 403) ||
    (plansQuery.isError && plansQuery.error instanceof ApiProblemError && plansQuery.error.status === 403)
  ) {
    return <ForbiddenPage />;
  }

  const updateRow = (key: string, patch: Partial<EditableRuleRow>) => {
    setRuleRows((rows) => rows.map((r) => (r.key === key ? { ...r, ...patch } : r)));
    setRuleNotice(null);
    setRuleError(null);
  };

  const addRuleTier = () => {
    setRuleRows((rows) => [
      ...rows,
      {
        key: `r-${Date.now()}`,
        minMonths: '7',
        maxMonths: '11',
        allCourses: false,
        maxCourses: '5',
      },
    ]);
    setRuleNotice(null);
    setRuleError(null);
  };

  const removeRuleTier = (key: string) => {
    setRuleRows((rows) => (rows.length <= 1 ? rows : rows.filter((r) => r.key !== key)));
    setRuleNotice(null);
    setRuleError(null);
  };

  const handleSaveRules = (e: React.FormEvent) => {
    e.preventDefault();
    setRuleNotice(null);
    setRuleError(null);
    const payload: PlanCourseRuleItem[] = [];
    for (let i = 0; i < ruleRows.length; i++) {
      const row = ruleRows[i]!;
      const minM = Number(row.minMonths);
      const maxM = row.maxMonths.trim() === '' ? null : Number(row.maxMonths);
      const maxC = row.allCourses ? null : Number(row.maxCourses);
      if (!Number.isInteger(minM) || minM < 1 || minM > 60) {
        setRuleError(`Bậc #${i + 1}: Tháng bắt đầu phải từ 1 đến 60.`);
        return;
      }
      if (maxM !== null && (!Number.isInteger(maxM) || maxM < minM || maxM > 60)) {
        setRuleError(`Bậc #${i + 1}: Tháng kết thúc phải ≥ tháng bắt đầu và ≤ 60 (hoặc để trống cho "trở lên").`);
        return;
      }
      if (!row.allCourses && (maxC === null || !Number.isInteger(maxC) || maxC < 1 || maxC > 50)) {
        setRuleError(`Bậc #${i + 1}: Số khoá học tối đa phải từ 1 đến 50.`);
        return;
      }
      payload.push({
        minMonths: minM,
        maxMonths: maxM,
        allCourses: row.allCourses,
        maxCourses: maxC,
      });
    }
    saveRules.mutate(payload, {
      onSuccess: (saved) => {
        setRuleRows(
          saved.map((r) => ({
            key: r.id,
            minMonths: String(r.minMonths),
            maxMonths: r.maxMonths === null ? '' : String(r.maxMonths),
            allCourses: r.allCourses,
            maxCourses: r.maxCourses === null ? '' : String(r.maxCourses),
          })),
        );
        setRuleNotice('Đã lưu cấu hình Rule giới hạn khoá học đồng thời theo thời hạn!');
      },
      onError: (err) => {
        if (err instanceof ApiProblemError && err.errors.length > 0) {
          setRuleError(`Không lưu được Rule: ${err.errors[0]!.message}`);
        } else {
          setRuleError('Không lưu được Rule. Kiểm tra các khoảng tháng không được chồng lấn nhau.');
        }
      },
    });
  };

  const resetPlanForm = () => {
    setEditingId(null);
    setKind('COURSE');
    setName('');
    setMonths('3');
    setPriceVnd('599000');
    setAllCourses(false);
    setMaxCourses('3');
    setActive(true);
  };

  const startEditPlan = (p: PlanView) => {
    setEditingId(p.id);
    const pKind = p.kind === 'AI' ? 'AI' : 'COURSE';
    setKind(pKind);
    setName(p.name);
    setMonths(String(p.months));
    setPriceVnd(String(p.priceVnd));
    setAllCourses(Boolean(p.allCourses));
    setMaxCourses(String(p.maxCourses));
    setActive(p.active);
    setPlanNotice(null);
    setPlanError(null);
  };

  const handleSavePlan = (e: React.FormEvent) => {
    e.preventDefault();
    setPlanNotice(null);
    setPlanError(null);
    const m = Number(months);
    const price = Number(priceVnd);
    const isAll = kind === 'COURSE' && allCourses;
    const maxC = kind === 'AI' || isAll ? 0 : Number(maxCourses);
    if (!name.trim()) {
      setPlanError('Vui lòng nhập tên gói cước.');
      return;
    }
    if (!Number.isInteger(m) || m < 1 || m > 60) {
      setPlanError('Thời hạn gói phải từ 1 đến 60 tháng.');
      return;
    }
    if (!Number.isInteger(price) || price <= 0) {
      setPlanError('Giá gói phải là số nguyên dương (VNĐ).');
      return;
    }
    savePlan.mutate(
      {
        id: editingId,
        body: {
          name: name.trim(),
          priceVnd: price,
          months: m,
          maxCourses: maxC,
          kind,
          allCourses: isAll,
          active,
        },
      },
      {
        onSuccess: (saved) => {
          setPlanNotice(editingId ? `Đã cập nhật gói "${saved.name}".` : `Đã tạo gói mới "${saved.name}".`);
          resetPlanForm();
        },
        onError: (err) => {
          if (err instanceof ApiProblemError && err.errors.length > 0) {
            setPlanError(`Vi phạm Rule cấu hình: ${err.errors[0]!.message}`);
          } else {
            setPlanError('Không lưu được gói cước. Kiểm tra giới hạn số khoá học theo thời hạn Rule hiện tại.');
          }
        },
      },
    );
  };

  return (
    <div className="flex flex-col gap-8 pb-12">
      <header className="bg-genz-hero-card rounded-3xl border border-line p-6 shadow-card sm:p-8">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="sky">📐 CẤU HÌNH RULE THEO THỜI HẠN</Badge>
          <Badge tone="mint">🌟 12+ THÁNG MỞ TOÀN BỘ KHOÁ HỌC</Badge>
          <Badge tone="violet">🤖 GÓI AI GẮN THEO USER</Badge>
        </div>
        <h1 className="mt-3 font-sans text-2xl font-black tracking-tight text-ink sm:text-3xl">
          Quản Trị Gói Cước &amp; Quy Tắc Khoá Học Đồng Thời
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted">
          Cấu hình quy tắc số khoá học tối đa học đồng thời theo từng bậc thời hạn gói (ví dụ: <strong>1–3 tháng tối đa 3 khoá</strong>,{' '}
          <strong>4–6 tháng tối đa 5 khoá đồng thời</strong>, <strong>12 tháng trở lên mở toàn bộ khoá học</strong>). Mọi thao tác tạo/sửa gói và đặt đơn của học viên đều tự động tuân thủ Rule này.
        </p>
      </header>

      {/* SECTION 1: CONFIGURABLE DURATION -> COURSE QUOTA RULES */}
      <section aria-labelledby="rules-section-title" className="card-bento flex flex-col gap-5 rounded-3xl p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 id="rules-section-title" className="font-sans text-xl font-black text-ink">
              1. Cấu Hình Rule Giới Hạn Khoá Học Theo Thời Hạn
            </h2>
            <p className="mt-1 text-xs text-muted">
              Để trống ô &ldquo;Đến tháng&rdquo; ở bậc cuối cùng để áp dụng cho mọi gói từ mốc đó trở lên (ví dụ: 12 tháng trở lên).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => {
                setRuleRows(DEFAULT_RULE_ROWS.map((r, idx) => ({ ...r, key: `def-${idx}-${Date.now()}` })));
                setRuleNotice(null);
                setRuleError(null);
              }}
            >
              Khôi phục mặc định (3 • 5 • Toàn bộ)
            </Button>
            <Button type="button" size="sm" variant="secondary" onClick={addRuleTier}>
              + Thêm bậc thời hạn
            </Button>
          </div>
        </div>

        {/* Live summary pills */}
        {activeRules.length > 0 && (
          <div data-testid="active-rules-summary" className="grid gap-3 sm:grid-cols-3">
            {activeRules.map((r) => (
              <div key={r.id} className="rounded-2xl border border-line bg-sunken/50 p-3.5">
                <span className="text-xs font-extrabold uppercase tracking-wider text-primary">{formatRuleRangeVi(r)}</span>
                <p className="mt-1 font-sans text-base font-black text-ink">
                  {r.allCourses ? '🌟 ' : '📚 '}
                  {formatRuleQuotaVi(r)}
                </p>
              </div>
            ))}
          </div>
        )}

        {rulesQuery.isPending && <p role="status" className="text-sm text-muted">Đang tải cấu hình Rule…</p>}
        {ruleError && <FormAlert>{ruleError}</FormAlert>}
        {ruleNotice && <FormNotice>{ruleNotice}</FormNotice>}

        <form onSubmit={handleSaveRules} aria-label="Biểu mẫu cấu hình Rule khoá học" className="flex flex-col gap-4">
          <div className="flex flex-col gap-3">
            {ruleRows.map((row, index) => (
              <div
                key={row.key}
                data-testid={`rule-row-${index}`}
                className="grid items-end gap-3 rounded-2xl border border-line bg-paper/70 p-4 sm:grid-cols-12"
              >
                <div className="sm:col-span-2">
                  <Input
                    label={`Bậc #${index + 1}: Từ tháng`}
                    inputMode="numeric"
                    value={row.minMonths}
                    onChange={(e) => updateRow(row.key, { minMonths: e.target.value })}
                  />
                </div>
                <div className="sm:col-span-3">
                  <Input
                    label="Đến tháng (trống = trở lên)"
                    inputMode="numeric"
                    placeholder="Trở lên (∞)"
                    value={row.maxMonths}
                    onChange={(e) => updateRow(row.key, { maxMonths: e.target.value })}
                  />
                </div>
                <div className="flex flex-col gap-1.5 sm:col-span-4">
                  <label htmlFor={`quota-mode-${row.key}`} className="text-sm font-medium text-ink">
                    Quyền mở khoá học
                  </label>
                  <select
                    id={`quota-mode-${row.key}`}
                    value={row.allCourses ? 'ALL' : 'LIMITED'}
                    onChange={(e) => {
                      const nextAll = e.target.value === 'ALL';
                      updateRow(row.key, {
                        allCourses: nextAll,
                        maxCourses: nextAll ? '' : row.maxCourses || '3',
                      });
                    }}
                    className="min-h-11 rounded-md border border-line bg-surface px-3 py-2 text-sm font-semibold text-ink"
                  >
                    <option value="LIMITED">📚 Giới hạn số khoá học đồng thời</option>
                    <option value="ALL">🌟 Toàn bộ khoá học (Không giới hạn)</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  {row.allCourses ? (
                    <div className="flex min-h-11 items-center rounded-md border border-line bg-sunken px-3 text-xs font-extrabold text-primary">
                      🌟 100% Khoá học
                    </div>
                  ) : (
                    <Input
                      label="Số khoá tối đa"
                      inputMode="numeric"
                      value={row.maxCourses}
                      onChange={(e) => updateRow(row.key, { maxCourses: e.target.value })}
                    />
                  )}
                </div>
                <div className="flex justify-end sm:col-span-1">
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={ruleRows.length <= 1}
                    aria-label={`Xoá bậc ${index + 1}`}
                    onClick={() => removeRuleTier(row.key)}
                  >
                    Xoá
                  </Button>
                </div>
              </div>
            ))}
          </div>
          <div className="flex justify-end">
            <Button type="submit" loading={saveRules.isPending}>
              Lưu cấu hình Rule
            </Button>
          </div>
        </form>
      </section>

      {/* SECTION 1B: AI MONTHLY UNIT PRICE CONFIGURATION (DEFAULT 100.000 Đ / THÁNG) */}
      <section aria-labelledby="ai-pricing-section-title" className="card-bento flex flex-col gap-4 rounded-3xl border-2 border-violet/35 bg-violet-bg/15 p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 id="ai-pricing-section-title" className="font-sans text-xl font-black text-ink">
              1B. Cấu Hình Đơn Giá Gói Chấm AI Theo Tháng (Theo Khoá Học Còn Lại Dài Nhất Của User)
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              Khi học viên đăng ký Gói AI, hệ thống tự động tính <strong>số tháng còn lại dài nhất (N tháng)</strong> trong các khoá học đang hoạt động của học viên và cho phép chọn từ <strong>1 đến N tháng</strong> × đơn giá tháng bên dưới.
            </p>
          </div>
          <Badge tone="violet">
            Đang áp dụng: {money(aiPricingQuery.data?.monthlyPriceVnd ?? 100_000)} đ / tháng
          </Badge>
        </div>

        {aiPriceError && <FormAlert>{aiPriceError}</FormAlert>}
        {aiPriceNotice && <FormNotice>{aiPriceNotice}</FormNotice>}

        <form
          aria-label="Cấu hình đơn giá Gói AI theo tháng"
          className="flex flex-wrap items-end gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            setAiPriceError(null);
            setAiPriceNotice(null);
            const raw = editedAiPrice ?? String(aiPricingQuery.data?.monthlyPriceVnd ?? 100_000);
            const val = Number(raw);
            if (!Number.isInteger(val) || val < 1_000) {
              setAiPriceError('Đơn giá tháng phải là số nguyên từ 1.000 VNĐ trở lên.');
              return;
            }
            saveAiPricing.mutate(val, {
              onSuccess: (saved) => {
                setEditedAiPrice(String(saved.monthlyPriceVnd));
                setAiPriceNotice(`Đã cập nhật đơn giá Gói AI thành ${money(saved.monthlyPriceVnd)} đ / tháng.`);
              },
              onError: () => setAiPriceError('Không lưu được đơn giá Gói AI.'),
            });
          }}
        >
          <div className="w-64">
            <Input
              label="Đơn giá Gói AI 1 tháng (VNĐ)"
              inputMode="numeric"
              value={editedAiPrice ?? String(aiPricingQuery.data?.monthlyPriceVnd ?? 100_000)}
              onChange={(e) => setEditedAiPrice(e.target.value)}
            />
          </div>
          <Button type="submit" loading={saveAiPricing.isPending}>
            Lưu đơn giá AI
          </Button>
        </form>
      </section>

      {/* SECTION 2: CREATE / EDIT PLANS ENFORCED BY RULE */}
      <section aria-labelledby="plans-section-title" className="card-bento flex flex-col gap-6 rounded-3xl p-6">
        <div>
          <h2 id="plans-section-title" className="font-sans text-xl font-black text-ink">
            2. Danh Sách Gói Cước &amp; Tạo Gói Mới (Tự Động Kiểm Tra Rule)
          </h2>
          <p className="mt-1 text-xs text-muted">
            Đơn hàng đã đặt trước đó luôn giữ nguyên mức giá và thời hạn lúc khách đặt đơn.
          </p>
        </div>

        <form onSubmit={handleSavePlan} aria-label="Biểu mẫu tạo hoặc cập nhật gói cước" className="flex flex-col gap-4 rounded-2xl border border-line bg-paper/60 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-sans text-base font-extrabold text-ink">
              {editingId ? 'Chỉnh sửa gói cước' : 'Tạo gói cước mới'}
            </h3>
            {editingId && (
              <Button type="button" size="sm" variant="secondary" onClick={resetPlanForm}>
                Huỷ chỉnh sửa
              </Button>
            )}
          </div>

          {planError && <FormAlert>{planError}</FormAlert>}
          {planNotice && <FormNotice>{planNotice}</FormNotice>}

          <div className="grid gap-4 sm:grid-cols-12">
            <div className="flex flex-col gap-1.5 sm:col-span-3">
              <label htmlFor="plan-kind-select" className="text-sm font-medium text-ink">
                Loại gói
              </label>
              <select
                id="plan-kind-select"
                value={kind}
                onChange={(e) => {
                  const nextKind = e.target.value as 'COURSE' | 'AI';
                  setKind(nextKind);
                  if (nextKind === 'AI') {
                    setAllCourses(false);
                    setMaxCourses('0');
                  } else {
                    const r = resolveRuleForMonths(activeRules, Number(months) || 3);
                    if (r?.allCourses) {
                      setAllCourses(true);
                      setMaxCourses('0');
                    } else {
                      setAllCourses(false);
                      setMaxCourses(String(r?.maxCourses ?? 3));
                    }
                  }
                }}
                className="min-h-11 rounded-md border border-line bg-surface px-3 py-2 text-sm font-semibold text-ink"
              >
                <option value="COURSE">📚 Gói Khoá Học (COURSE)</option>
                <option value="AI">🤖 Gói AI theo User (AI)</option>
              </select>
            </div>

            <div className="sm:col-span-5">
              <Input
                label="Tên gói hiển thị"
                maxLength={100}
                placeholder="Ví dụ: Gói Combo 6 Tháng — 5 Khoá Đồng Thời"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div className="sm:col-span-2">
              <Input
                label="Thời hạn (tháng)"
                inputMode="numeric"
                value={months}
                onChange={(e) => {
                  const val = e.target.value;
                  setMonths(val);
                  if (kind === 'COURSE') {
                    const r = resolveRuleForMonths(activeRules, Number(val) || 0);
                    if (r && !r.allCourses) {
                      setAllCourses(false);
                      if ((Number(maxCourses) || 0) > (r.maxCourses ?? 1) || Number(maxCourses) === 0) {
                        setMaxCourses(String(r.maxCourses ?? 1));
                      }
                    }
                  }
                }}
              />
            </div>

            <div className="sm:col-span-2">
              <Input
                label="Giá bán (VNĐ)"
                inputMode="numeric"
                value={priceVnd}
                onChange={(e) => setPriceVnd(e.target.value)}
              />
            </div>
          </div>

          <div className="grid items-center gap-4 sm:grid-cols-12">
            {kind === 'COURSE' ? (
              <>
                <div className="sm:col-span-4">
                  {allCourses ? (
                    <div className="rounded-xl border border-line bg-sunken px-3.5 py-2.5 text-xs font-extrabold text-primary">
                      🌟 Mở khoá toàn bộ 100% khoá học của hệ thống
                    </div>
                  ) : (
                    <Input
                      label="Số khoá học tối đa của gói"
                      inputMode="numeric"
                      value={maxCourses}
                      onChange={(e) => setMaxCourses(e.target.value)}
                    />
                  )}
                </div>
                <div className="flex flex-col gap-1.5 sm:col-span-5">
                  <label className={cn('flex items-center gap-2 text-sm font-semibold text-ink', !matchedRule?.allCourses && 'opacity-60')}>
                    <input
                      type="checkbox"
                      className="size-4 accent-primary"
                      checked={allCourses}
                      disabled={!matchedRule?.allCourses}
                      onChange={(e) => {
                        setAllCourses(e.target.checked);
                        setMaxCourses(e.target.checked ? '0' : '3');
                      }}
                    />
                    <span>🌟 Mở toàn bộ khoá học (All-Access)</span>
                  </label>
                  {matchedRule && (
                    <p data-testid="matched-rule-hint" className="text-xs font-semibold text-primary">
                      Rule bậc {formatRuleRangeVi(matchedRule)}: {formatRuleQuotaVi(matchedRule)}
                    </p>
                  )}
                </div>
              </>
            ) : (
              <div className="sm:col-span-9">
                <p className="rounded-xl border border-violet/35 bg-violet-bg/30 px-3.5 py-2.5 text-xs font-semibold text-ink">
                  🤖 Gói AI gắn trực tiếp theo tài khoản User (<code>maxCourses = 0</code>) — tự động áp dụng cho toàn bộ khoá học của User.
                </p>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 sm:col-span-3">
              <label className="flex items-center gap-2 text-sm font-semibold text-ink">
                <input
                  type="checkbox"
                  className="size-4 accent-primary"
                  checked={active}
                  onChange={(e) => setActive(e.target.checked)}
                />
                <span>Đang mở bán</span>
              </label>
              <Button type="submit" loading={savePlan.isPending}>
                {editingId ? 'Cập nhật gói' : 'Tạo gói mới'}
              </Button>
            </div>
          </div>
        </form>

        {plansQuery.isPending && <p role="status" className="text-sm text-muted">Đang tải danh sách gói cước…</p>}
        {plansQuery.data && plansQuery.data.length > 0 && (
          <Table caption="Danh sách toàn bộ gói cước">
            <TableHead>
              <TableRow>
                <TableHeaderCell>Tên gói cước</TableHeaderCell>
                <TableHeaderCell>Phân loại</TableHeaderCell>
                <TableHeaderCell>Thời hạn</TableHeaderCell>
                <TableHeaderCell>Giới hạn khoá</TableHeaderCell>
                <TableHeaderCell>Giá bán (đ)</TableHeaderCell>
                <TableHeaderCell>Trạng thái</TableHeaderCell>
                <TableHeaderCell>Thao tác</TableHeaderCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {plansQuery.data.map((p) => (
                <TableRow key={p.id} data-testid="admin-plan-row">
                  <TableCell className="font-bold text-ink">{p.name}</TableCell>
                  <TableCell>
                    {p.kind === 'AI' ? (
                      <Badge tone="violet">🤖 Gói AI User</Badge>
                    ) : (
                      <Badge tone="sky">📚 Gói Khoá Học</Badge>
                    )}
                  </TableCell>
                  <TableCell>{p.months} tháng</TableCell>
                  <TableCell>
                    {p.kind === 'AI' ? (
                      <span className="text-xs font-semibold text-violet">Toàn tài khoản User</span>
                    ) : p.allCourses ? (
                      <Badge tone="mint">🌟 Toàn bộ khoá học</Badge>
                    ) : (
                      <span className="font-semibold text-ink">Tối đa {p.maxCourses} khoá</span>
                    )}
                  </TableCell>
                  <TableCell className="font-mono font-bold">{money(p.priceVnd)}</TableCell>
                  <TableCell>
                    <Badge tone={p.active ? 'mint' : 'neutral'}>{p.active ? 'Đang bán' : 'Ngừng bán'}</Badge>
                  </TableCell>
                  <TableCell>
                    <Button type="button" size="sm" variant="secondary" onClick={() => startEditPlan(p)}>
                      Sửa gói
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </section>
    </div>
  );
}
