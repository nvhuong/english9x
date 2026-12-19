import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { BackendStatus } from './BackendStatus';

export function AppFooter() {
  const { t } = useTranslation();
  return (
    <footer className="border-t border-line bg-surface/90 text-sm text-muted">
      <div className="mx-auto max-w-6xl px-4 py-12">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4 lg:grid-cols-5">
          {/* Brand info */}
          <div className="flex flex-col gap-3.5 md:col-span-2">
            <Link to="/" className="inline-flex w-fit items-center gap-2.5 font-sans text-xl font-black text-ink no-underline">
              <span aria-hidden="true" className="bg-genz-brand flex size-8 items-center justify-center rounded-xl text-xs font-black text-on-primary shadow-xs">
                9x
              </span>
              <span>{t('app.name')}</span>
            </Link>
            <p className="max-w-sm text-xs leading-relaxed text-muted">
              {t('app.tagline')} — Học thông minh kiểu Gen Z với phòng thi mô phỏng chuẩn ETS & Cambridge, AI Grader 24/7 không giới hạn và radar bắt bệnh điểm yếu tự động.
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-violet/25 bg-violet-bg px-3 py-1 font-bold text-violet">
                <span aria-hidden="true">✨</span> Gen Z EdTech 2026
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-mint/25 bg-mint-bg px-3 py-1 font-bold text-mint">
                <span aria-hidden="true">⚡</span> AI Grader 24/7
              </span>
            </div>
          </div>

          {/* Quick links: Khoá học & Khảo thí */}
          <div className="flex flex-col gap-2.5">
            <h4 className="font-sans text-xs font-extrabold uppercase tracking-wider text-ink">Khoá Học & Đề Thi</h4>
            <ul className="flex flex-col gap-2 text-xs">
              <li>
                <Link to="/courses?exam=TOEIC" className="font-medium text-muted no-underline transition-colors hover:text-primary">TOEIC Listening & Reading</Link>
              </li>
              <li>
                <Link to="/courses?exam=IELTS" className="font-medium text-muted no-underline transition-colors hover:text-primary">IELTS Academic 4 Kỹ Năng</Link>
              </li>
              <li>
                <Link to="/courses" className="font-medium text-muted no-underline transition-colors hover:text-primary">Tất cả giáo trình & đề thi</Link>
              </li>
              <li>
                <Link to="/checkout" className="font-medium text-muted no-underline transition-colors hover:text-primary">Mua gói học viên</Link>
              </li>
            </ul>
          </div>

          {/* Quick links: Công nghệ AI */}
          <div className="flex flex-col gap-2.5">
            <h4 className="font-sans text-xs font-extrabold uppercase tracking-wider text-ink">Học Tập Thông Minh</h4>
            <ul className="flex flex-col gap-2 text-xs">
              <li>
                <Link to="/learn" className="font-medium text-muted no-underline transition-colors hover:text-primary">Góc học tập của tôi</Link>
              </li>
              <li>
                <Link to="/progress" className="font-medium text-muted no-underline transition-colors hover:text-primary">Tiến độ & chuỗi học</Link>
              </li>
              <li>
                <Link to="/results/weakness" className="font-medium text-muted no-underline transition-colors hover:text-primary">Radar phân tích điểm yếu</Link>
              </li>
              <li>
                <Link to="/preferences" className="font-medium text-muted no-underline transition-colors hover:text-primary">Tuỳ chỉnh giao diện</Link>
              </li>
            </ul>
          </div>

          {/* Quick links: Hệ thống */}
          <div className="flex flex-col gap-2.5">
            <h4 className="font-sans text-xs font-extrabold uppercase tracking-wider text-ink">Tài Khoản & Tổ Chức</h4>
            <ul className="flex flex-col gap-2 text-xs">
              <li>
                <Link to="/login" className="font-medium text-muted no-underline transition-colors hover:text-primary">Đăng nhập tài khoản</Link>
              </li>
              <li>
                <Link to="/register" className="font-medium text-muted no-underline transition-colors hover:text-primary">Đăng ký miễn phí</Link>
              </li>
              <li>
                <Link to="/orders" className="font-medium text-muted no-underline transition-colors hover:text-primary">Đơn hàng & gói đang dùng</Link>
              </li>
              <li>
                <Link to="/org" className="font-medium text-muted no-underline transition-colors hover:text-primary">Dành cho Trường & Trung tâm</Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom divider and copyright */}
        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6 text-xs text-muted">
          <p>© 2026 English9x Platform • Chuẩn khảo thí ETS & Cambridge • Built for Gen Z learners.</p>
          <BackendStatus />
        </div>
      </div>
    </footer>
  );
}
