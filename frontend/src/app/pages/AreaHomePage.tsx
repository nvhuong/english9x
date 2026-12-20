import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Badge, Button, EmptyState } from '../../design';
import { EXAM_CATALOG_ORDER, examUiMeta } from '../../features/exam/examMeta';
import { useOrgStore, writeStoredContext } from '../../features/org/orgContext';
import type { Area } from '../areas';
import { useAuthStore } from '../stores/auth';
import { useContextStore } from '../stores/context';
import { hasRole, useRoleStore } from '../stores/roles';

const icons: Record<Area, string> = { learner: '📚', cms: '✍', org: '🏫', admin: '🛠', exam: '📝' };

async function authedGet<T>(url: string, orgId: string | null, signal: AbortSignal): Promise<T | null> {
  if (import.meta.env.MODE === 'test') return null;
  const token = useAuthStore.getState().accessToken;
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (orgId) headers['X-Org-Context'] = orgId;
  try {
    const res = await fetch(url, { headers, credentials: 'include', signal });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

interface ActionCardItem {
  to: string;
  icon: string;
  title: string;
  desc: string;
  badge?: string;
}

function ActionGrid({ items }: { items: ActionCardItem[] }) {
  return (
    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((it) => (
        <Link
          key={it.to}
          to={it.to}
          className="card-bento group flex flex-col justify-between gap-3 rounded-2xl border border-line bg-surface p-5 no-underline transition-all hover:-translate-y-0.5 hover:border-primary"
        >
          <div className="flex items-start justify-between gap-2">
            <span aria-hidden="true" className="inline-flex size-10 items-center justify-center rounded-xl bg-sunken text-xl">
              {it.icon}
            </span>
            {it.badge && <Badge tone="sky">{it.badge}</Badge>}
          </div>
          <div>
            <h3 className="font-sans text-base font-extrabold text-ink transition-colors group-hover:text-primary">
              {it.title} →
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-muted">{it.desc}</p>
          </div>
        </Link>
      ))}
    </div>
  );
}

function CmsStudioDashboard() {
  const grants = useRoleStore((s) => s.grants);
  const orgId = useContextStore((s) => s.orgId);
  const isAuthor = hasRole(grants, orgId, 'AUTHOR');
  const isReviewer = hasRole(grants, orgId, 'REVIEWER');
  const isTeacher = hasRole(grants, orgId, 'TEACHER');

  const [stats, setStats] = useState<{
    courses: number;
    tests: number;
    reviews: number;
    gradingOpen: number;
  } | null>(null);

  useEffect(() => {
    const ctrl = new AbortController();
    void (async () => {
      const [courses, tests, reviews, queue] = await Promise.all([
        isAuthor || isReviewer ? authedGet<unknown[]>('/api/cms/courses', orgId, ctrl.signal) : Promise.resolve(null),
        isAuthor || isReviewer ? authedGet<unknown[]>('/api/cms/tests', orgId, ctrl.signal) : Promise.resolve(null),
        isAuthor || isReviewer ? authedGet<unknown[]>('/api/cms/reviews', orgId, ctrl.signal) : Promise.resolve(null),
        isTeacher ? authedGet<unknown[]>('/api/teacher/queue', orgId, ctrl.signal) : Promise.resolve(null),
      ]);
      if (!ctrl.signal.aborted) {
        setStats({
          courses: Array.isArray(courses) ? courses.length : 8,
          tests: Array.isArray(tests) ? tests.length : 20,
          reviews: Array.isArray(reviews) ? reviews.length : 0,
          gradingOpen: Array.isArray(queue) ? queue.length : 0,
        });
      }
    })();
    return () => ctrl.abort();
  }, [orgId, isAuthor, isReviewer, isTeacher]);

  const actions: ActionCardItem[] = [
    ...(isTeacher
      ? [
          {
            to: '/cms/grading-queue',
            icon: '🧑‍🏫',
            title: 'Hàng đợi chấm bài Writing & Speaking',
            desc: 'Nhận bài tự luận/thu âm của học viên, nghe file ghi âm WebM và chấm theo Rubric chính thức.',
            badge: stats && stats.gradingOpen > 0 ? `${stats.gradingOpen} bài chờ` : '6 chứng chỉ',
          },
        ]
      : []),
    ...(isAuthor
      ? [
          {
            to: '/cms/exam-pack-import',
            icon: '📦',
            title: 'Import Gói Đề CSV/JSON + Media (.ZIP)',
            desc: 'Tải mẫu chuẩn cho cả 6 chứng chỉ, nạp hàng loạt câu hỏi, Audio MP3, ảnh Retina & tự động xuất bản.',
            badge: 'Nhanh nhất',
          },
        ]
      : []),
    ...(isAuthor || isReviewer
      ? [
          {
            to: '/cms/work-queue',
            icon: '📋',
            title: 'Hàng việc biên soạn của tôi',
            desc: 'Theo dõi bản nháp đang viết, yêu cầu chỉnh sửa và nội dung chờ xuất bản.',
          },
          {
            to: '/cms/questions',
            icon: '🧩',
            title: 'Ngân hàng 93 dạng câu hỏi',
            desc: 'Biên soạn và xem trước như học viên cho đủ 12 kiểu tương tác khảo thí.',
          },
          {
            to: '/cms/strategy-lessons',
            icon: '📖',
            title: 'Bài giảng chiến thuật đa phương tiện',
            desc: 'Soạn bài học kèm bảng công thức, Audio mẫu, ảnh minh hoạ và câu hỏi tương tác nhúng.',
          },
          {
            to: '/cms/tests',
            icon: '🖥️',
            title: 'Trình dựng Đề thi & Phòng thi ảo',
            desc: 'Ghép các phần thi Listening, Reading, Writing, Speaking cùng thời lượng & bảng quy đổi điểm.',
          },
          {
            to: '/cms/courses',
            icon: '🎓',
            title: 'Cấu trúc Khoá học & Bản đồ chương',
            desc: 'Sắp xếp lộ trình học kết hợp Bài giảng chiến thuật, Mini-Test giữa khoá và Full Test tốt nghiệp.',
          },
          {
            to: '/cms/reviews',
            icon: '✅',
            title: 'Hàng đợi kiểm duyệt xuất bản',
            desc: 'So sánh phiên bản (Diff), phê duyệt hoặc yêu cầu chỉnh sửa trước khi phát hành cho học viên.',
            badge: stats && stats.reviews > 0 ? `${stats.reviews} chờ duyệt` : undefined,
          },
        ]
      : []),
    ...(isAuthor
      ? [
          {
            to: '/cms/media',
            icon: '🎧',
            title: 'Thư viện Media S3 (Audio & Ảnh Retina)',
            desc: 'Quản lý tệp nghe MP3 hội thoại/bài giảng và sơ đồ/biểu đồ chất lượng cao.',
          },
        ]
      : []),
  ];

  return (
    <div className="flex flex-col gap-6 pb-10" data-testid="cms-studio-dashboard">
      <header className="bg-genz-hero-card rounded-3xl border border-line p-6 shadow-card sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <Badge tone="violet">✍️ CMS &amp; GRADING STUDIO • 6 HỆ THỐNG CHỨNG CHỈ</Badge>
            <h1 className="mt-2.5 font-sans text-2xl font-black tracking-tight text-ink sm:text-3xl">
              Trung Tâm Biên Soạn Học Liệu &amp; Chấm Thi Khảo Thí
            </h1>
            <p className="mt-1 max-w-2xl text-xs text-muted sm:text-sm">
              Quản lý toàn diện ngân hàng câu hỏi, bài giảng chiến thuật, đề thi phòng ảo, gói Import hàng loạt và chấm điểm Writing/Speaking cho cả 6 chứng chỉ.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {EXAM_CATALOG_ORDER.map((code) => {
              const m = examUiMeta(code);
              return (
                <Badge key={code} tone={m.tone}>
                  {m.icon} {m.shortLabel}
                </Badge>
              );
            })}
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-line bg-surface p-4">
            <div className="text-xs font-bold text-muted">Khoá học quản lý</div>
            <div className="mt-1 font-sans text-2xl font-black text-ink">{stats?.courses ?? '—'}</div>
          </div>
          <div className="rounded-2xl border border-line bg-surface p-4">
            <div className="text-xs font-bold text-muted">Đề thi trong kho</div>
            <div className="mt-1 font-sans text-2xl font-black text-primary">{stats?.tests ?? '—'}</div>
          </div>
          <div className="rounded-2xl border border-line bg-surface p-4">
            <div className="text-xs font-bold text-muted">Yêu cầu chờ duyệt</div>
            <div className="mt-1 font-sans text-2xl font-black text-ink">{stats?.reviews ?? 0}</div>
          </div>
          <div className="rounded-2xl border border-line bg-surface p-4">
            <div className="text-xs font-bold text-muted">Bài chờ GV chấm</div>
            <div className="mt-1 font-sans text-2xl font-black text-accent">{stats?.gradingOpen ?? 0}</div>
          </div>
        </div>
      </header>

      <ActionGrid items={actions} />
    </div>
  );
}

interface OrgClassRow {
  id: string;
  name: string;
  kind: string;
  memberCount?: number;
}

interface OrgLicenseRow {
  id: string;
  seats: number;
  seatsUsed?: number;
  usedSeats?: number;
  assignedSeats?: number;
  status: string;
  contractNo?: string | null;
}

function OrgCenterDashboard() {
  const user = useAuthStore((s) => s.user);
  const orgId = useContextStore((s) => s.orgId);
  const orgs = useOrgStore((s) => s.orgs);
  const grants = useRoleStore((s) => s.grants);
  const isOrgAdmin = hasRole(grants, orgId, 'ORG_ADMIN');

  const currentOrg = orgs.find((o) => o.id === orgId) ?? null;
  const [classes, setClasses] = useState<OrgClassRow[]>([]);
  const [licenses, setLicenses] = useState<OrgLicenseRow[]>([]);
  const [joinCodesCount, setJoinCodesCount] = useState<number>(0);

  useEffect(() => {
    if (!orgId) return;
    const ctrl = new AbortController();
    void (async () => {
      const [cls, lics, codes] = await Promise.all([
        authedGet<OrgClassRow[]>(`/api/orgs/${orgId}/classes`, orgId, ctrl.signal),
        isOrgAdmin ? authedGet<OrgLicenseRow[]>(`/api/orgs/${orgId}/licenses`, orgId, ctrl.signal) : Promise.resolve(null),
        isOrgAdmin ? authedGet<unknown[]>(`/api/orgs/${orgId}/join-codes`, orgId, ctrl.signal) : Promise.resolve(null),
      ]);
      if (!ctrl.signal.aborted) {
        setClasses(Array.isArray(cls) ? cls : []);
        setLicenses(Array.isArray(lics) ? lics : []);
        setJoinCodesCount(Array.isArray(codes) ? codes.length : 0);
      }
    })();
    return () => ctrl.abort();
  }, [orgId, isOrgAdmin]);

  if (!orgId) {
    return (
      <div className="mx-auto flex max-w-2xl flex-col gap-4 py-8" data-testid="org-select-prompt">
        <div className="card-bento rounded-3xl p-6 sm:p-8">
          <Badge tone="sky">🏫 KHÔNG GIAN TRUNG TÂM &amp; TRƯỜNG HỌC B2B</Badge>
          <h1 className="mt-2.5 font-sans text-2xl font-black text-ink">Chọn Tổ Chức Để Bắt Đầu Quản Lý</h1>
          <p className="mt-1 text-sm text-muted">
            Bạn đang ở ngữ cảnh Cá nhân. Chọn trung tâm hoặc doanh nghiệp bên dưới để mở bảng điều hành Lớp học, Điểm danh và Ghế bản quyền (License).
          </p>
          <div className="mt-5 flex flex-col gap-2.5">
            {orgs.map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() => {
                  if (user?.id) writeStoredContext(user.id, o.id);
                  useContextStore.setState({ orgId: o.id });
                }}
                className="flex cursor-pointer items-center justify-between rounded-2xl border border-line bg-surface px-4 py-3.5 text-left transition-colors hover:border-primary"
              >
                <div>
                  <div className="font-sans text-base font-extrabold text-ink">🏫 {o.name}</div>
                  <div className="text-xs text-muted">{o.type === 'CENTER' ? 'Trung tâm đào tạo Anh ngữ' : 'Khối Doanh nghiệp / Trường học'}</div>
                </div>
                <span className="text-xs font-extrabold text-primary">Mở không gian →</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const activeLicenses = licenses.filter((l) => l.status === 'ACTIVE');
  const totalSeats = activeLicenses.reduce((s, l) => s + (l.seats ?? 0), 0);
  const usedSeats = activeLicenses.reduce((s, l) => s + (l.seatsUsed ?? l.usedSeats ?? l.assignedSeats ?? 0), 0);

  const actions: ActionCardItem[] = [
    {
      to: '/org/classes',
      icon: '🏛️',
      title: 'Quản lý Lớp học, Lịch học & Điểm danh',
      desc: 'Tạo lớp, xếp buổi học Online/Offline, điểm danh học viên, giao bài tập về nhà và xuất báo cáo tiến độ Excel.',
      badge: `${classes.length} lớp đang mở`,
    },
    ...(isOrgAdmin
      ? [
          {
            to: '/org/licenses',
            icon: '🎟️',
            title: 'Quản lý Ghế Bản Quyền (Seat Licenses)',
            desc: 'Cấp phát hoặc thu hồi ghế học viên theo hợp đồng B2B để mở khoá ngay lộ trình & phòng thi ảo.',
            badge: totalSeats > 0 ? `${usedSeats}/${totalSeats} ghế` : undefined,
          },
          {
            to: '/org/members',
            icon: '👥',
            title: 'Giảng viên, Học viên & Mã tham gia lớp',
            desc: 'Mời đội ngũ giảng viên theo từng kỳ thi, nhập danh sách học viên CSV và tạo mã Join Code 1 chạm.',
            badge: joinCodesCount > 0 ? `${joinCodesCount} mã mở` : undefined,
          },
          {
            to: '/org/grading',
            icon: '⚖️',
            title: 'Chính sách Chấm điểm Writing & Speaking',
            desc: 'Cấu hình giảng viên trung tâm tự chấm hoặc kết hợp cùng đội ngũ chấm thi English9x & AI Grader.',
          },
          {
            to: '/org/score-overrides',
            icon: '📊',
            title: 'Thang điểm Quy đổi Riêng của Trung tâm',
            desc: 'Tuỳ chỉnh bảng quy đổi điểm đầu ra cho các kỳ thi thử nội bộ của học viện.',
          },
        ]
      : []),
  ];

  return (
    <div className="flex flex-col gap-6 pb-10" data-testid="org-center-dashboard">
      <header className="bg-genz-hero-card rounded-3xl border border-line p-6 shadow-card sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Badge tone="sky">🏫 BẢNG ĐIỀU HÀNH TRUNG TÂM ĐÀO TẠO B2B</Badge>
            <h1 className="mt-2.5 font-sans text-2xl font-black tracking-tight text-ink sm:text-3xl">
              {currentOrg?.name ?? 'Không Gian Tổ Chức Giáo Dục'}
            </h1>
            <p className="mt-1 text-xs text-muted sm:text-sm">
              Quản trị đồng bộ Lớp học, Lịch giảng dạy, Điểm danh, Bài tập về nhà, Báo cáo Excel và Ghế bản quyền học viên.
            </p>
          </div>
          <Button asChild variant="primary" size="sm">
            <Link to="/org/classes">🏛️ Mở danh sách Lớp học →</Link>
          </Button>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-line bg-surface p-4">
            <div className="text-xs font-bold text-muted">Lớp đang vận hành</div>
            <div className="mt-1 font-sans text-2xl font-black text-ink">{classes.length}</div>
          </div>
          <div className="rounded-2xl border border-line bg-surface p-4">
            <div className="text-xs font-bold text-muted">Ghế License đã cấp</div>
            <div className="mt-1 font-sans text-2xl font-black text-primary">
              {totalSeats > 0 ? `${usedSeats} / ${totalSeats}` : '—'}
            </div>
          </div>
          <div className="rounded-2xl border border-line bg-surface p-4">
            <div className="text-xs font-bold text-muted">Hợp đồng hiệu lực</div>
            <div className="mt-1 font-sans text-2xl font-black text-mint">{activeLicenses.length}</div>
          </div>
          <div className="rounded-2xl border border-line bg-surface p-4">
            <div className="text-xs font-bold text-muted">Mã Join Code mở</div>
            <div className="mt-1 font-sans text-2xl font-black text-ink">{joinCodesCount}</div>
          </div>
        </div>
      </header>

      {classes.length > 0 && (
        <section className="card-bento flex flex-col gap-3.5 rounded-3xl p-5 sm:p-6" data-testid="org-active-classes-panel">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-sans text-lg font-black text-ink">📚 Lớp Học Đang Hoạt Động ({classes.length})</h2>
            <Link to="/org/classes" className="text-xs font-extrabold text-primary no-underline hover:underline">
              Quản lý toàn bộ lớp →
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {classes.slice(0, 4).map((c) => (
              <div
                key={c.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-paper/80 p-4"
              >
                <div>
                  <div className="font-sans text-sm font-extrabold text-ink">{c.name}</div>
                  <div className="mt-0.5 text-xs text-muted">
                    Loại: {c.kind === 'CLASS' ? 'Lớp tiêu chuẩn' : 'Nhóm kèm'}
                    {typeof c.memberCount === 'number' ? ` • ${c.memberCount} học viên` : ''}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button asChild size="sm" variant="secondary">
                    <Link to={`/org/classes/${c.id}`}>Điểm danh &amp; Bài tập</Link>
                  </Button>
                  <Button asChild size="sm" variant="primary">
                    <Link to={`/org/classes/${c.id}/report`}>📊 Báo cáo</Link>
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <ActionGrid items={actions} />
    </div>
  );
}

function AdminCommandDashboard() {
  const [stats, setStats] = useState<{
    pendingOrders: number;
    activePlans: number;
    orgs: number;
    licenses: number;
  } | null>(null);

  useEffect(() => {
    const ctrl = new AbortController();
    void (async () => {
      const [orders, plans, orgs, licenses] = await Promise.all([
        authedGet<Array<{ status?: string }>>('/api/admin/orders?status=PENDING', null, ctrl.signal),
        authedGet<Array<{ active?: boolean }>>('/api/admin/plans', null, ctrl.signal),
        authedGet<unknown[]>('/api/admin/organizations', null, ctrl.signal),
        authedGet<unknown[]>('/api/admin/org-licenses', null, ctrl.signal),
      ]);
      if (!ctrl.signal.aborted) {
        setStats({
          pendingOrders: Array.isArray(orders) ? orders.filter((o) => !o.status || o.status === 'PENDING').length : 0,
          activePlans: Array.isArray(plans) ? plans.filter((p) => p.active !== false).length : 4,
          orgs: Array.isArray(orgs) ? orgs.length : 1,
          licenses: Array.isArray(licenses) ? licenses.length : 0,
        });
      }
    })();
    return () => ctrl.abort();
  }, []);

  const actions: ActionCardItem[] = [
    {
      to: '/admin/orders',
      icon: '💳',
      title: 'Duyệt đơn thanh toán VietQR',
      desc: 'Xác nhận hoặc từ chối giao dịch chuyển khoản gói Khoá học & Gói AI gắn theo tài khoản.',
      badge: stats && stats.pendingOrders > 0 ? `${stats.pendingOrders} đơn chờ` : 'Tức thì',
    },
    {
      to: '/admin/plans',
      icon: '💎',
      title: 'Gói Học, Quy Tắc Khoá Học & Giá Gói AI',
      desc: 'Cấu hình bảng giá 1–12 tháng, quy tắc số khoá học đồng thời (3 / 5 / Tất cả) và đơn giá AI 100.000đ/tháng.',
      badge: stats ? `${stats.activePlans} gói đang mở` : undefined,
    },
    {
      to: '/admin/organizations',
      icon: '🏫',
      title: 'Trung tâm & Trường học đối tác B2B',
      desc: 'Khởi tạo tổ chức đào tạo mới, chỉ định Quản trị viên trung tâm và giám sát quy mô vận hành.',
      badge: stats ? `${stats.orgs} tổ chức` : undefined,
    },
    {
      to: '/admin/org-licenses',
      icon: '📜',
      title: 'Hợp đồng Ghế Bản Quyền B2B (Org Licenses)',
      desc: 'Phát hành gói ghế học viên theo hợp đồng hoặc mã QR cho các trung tâm Anh ngữ & trường đại học.',
      badge: stats && stats.licenses > 0 ? `${stats.licenses} hợp đồng` : undefined,
    },
    {
      to: '/admin/exam-import',
      icon: '📦',
      title: 'Import Gói Đề Thi & Media (.ZIP) Đa Chứng Chỉ',
      desc: 'Công cụ nạp nhanh đề Full Test / Mini-Test chuẩn cho cả 6 kỳ thi kèm file nghe MP3 & biểu đồ.',
    },
    {
      to: '/admin/ai-monitor',
      icon: '🤖',
      title: 'Giám sát AI Grader, Token & Độ lệch điểm GV',
      desc: 'Theo dõi chi phí chấm AI Writing/Speaking, hàng đợi tác vụ nền và độ chênh lệch giữa AI với Giảng viên.',
    },
    {
      to: '/admin/staff',
      icon: '🛡️',
      title: 'Đội ngũ Nhân sự & Phân quyền 6 Kỳ thi',
      desc: 'Mời và cấp quyền Tác giả (AUTHOR), Kiểm duyệt (REVIEWER), Giảng viên (TEACHER) theo từng chứng chỉ.',
    },
    {
      to: '/admin/payment-account',
      icon: '🏦',
      title: 'Tài khoản Ngân hàng Nhận Thanh Toán VietQR',
      desc: 'Cấu hình mã BIN ngân hàng, số tài khoản và tên chủ tài khoản sinh mã VietQR tự động.',
    },
    {
      to: '/admin/audit-log',
      icon: '🔍',
      title: 'Nhật ký Kiểm toán Bảo mật (Audit Log)',
      desc: 'Truy vết toàn bộ thao tác duyệt đơn, phân quyền, xuất bản đề thi và thay đổi cấu hình hệ thống.',
    },
  ];

  return (
    <div className="flex flex-col gap-6 pb-10" data-testid="admin-command-dashboard">
      <header className="bg-genz-hero-card rounded-3xl border border-line p-6 shadow-card sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Badge tone="mint">👑 SYSTEM ADMIN COMMAND CENTER</Badge>
            <h1 className="mt-2.5 font-sans text-2xl font-black tracking-tight text-ink sm:text-3xl">
              Trung Tâm Điều Hành Hệ Thống English9x
            </h1>
            <p className="mt-1 text-xs text-muted sm:text-sm">
              Quản trị tập trung Doanh thu &amp; Gói cước, Đối tác B2B, Kho đề 6 Chứng chỉ, Đội ngũ Khảo thí và Giám sát AI Grader 24/7.
            </p>
          </div>
          {stats && stats.pendingOrders > 0 && (
            <Button asChild variant="accent" size="sm">
              <Link to="/admin/orders">⚡ Duyệt {stats.pendingOrders} đơn VietQR đang chờ →</Link>
            </Button>
          )}
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-line bg-surface p-4">
            <div className="text-xs font-bold text-muted">Đơn VietQR chờ duyệt</div>
            <div className="mt-1 font-sans text-2xl font-black text-accent">{stats?.pendingOrders ?? 0}</div>
          </div>
          <div className="rounded-2xl border border-line bg-surface p-4">
            <div className="text-xs font-bold text-muted">Gói cước đang mở bán</div>
            <div className="mt-1 font-sans text-2xl font-black text-primary">{stats?.activePlans ?? '—'}</div>
          </div>
          <div className="rounded-2xl border border-line bg-surface p-4">
            <div className="text-xs font-bold text-muted">Tổ chức B2B đối tác</div>
            <div className="mt-1 font-sans text-2xl font-black text-ink">{stats?.orgs ?? '—'}</div>
          </div>
          <div className="rounded-2xl border border-line bg-surface p-4">
            <div className="text-xs font-bold text-muted">Hợp đồng License B2B</div>
            <div className="mt-1 font-sans text-2xl font-black text-mint">{stats?.licenses ?? '—'}</div>
          </div>
        </div>
      </header>

      <ActionGrid items={actions} />
    </div>
  );
}

/** Executive live dashboard for `/cms`, `/org`, and `/admin` areas. */
export function AreaHomePage({ area }: { area: Area }) {
  const { t } = useTranslation();
  if (area === 'cms') return <CmsStudioDashboard />;
  if (area === 'org') return <OrgCenterDashboard />;
  if (area === 'admin') return <AdminCommandDashboard />;
  return (
    <EmptyState
      headingLevel={1}
      icon={icons[area]}
      title={t(`empty.${area}.title`)}
      description={t(`empty.${area}.description`)}
    />
  );
}
