import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Badge, Button } from '../../design';
import { useAuthStore } from '../stores/auth';
import { BandGoalPlanner } from './components/BandGoalPlanner';
import { LiveMiniQuiz } from './components/LiveMiniQuiz';

export function LearnerHomePage() {
  const { t } = useTranslation();
  const authStatus = useAuthStore((s) => s.status);
  const user = useAuthStore((s) => s.user);

  return (
    <div className="flex flex-col gap-10 pb-10 sm:gap-14">
      {authStatus === 'authenticated' && user && (
        <div
          data-testid="home-continue-strip"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-primary/30 bg-surface px-4 py-3 shadow-xs"
        >
          <span className="text-xs font-bold text-ink sm:text-sm">
            👋 Chào <strong>{user.displayName || user.email}</strong>! Quay lại bài đang học hoặc thi thử chỉ với 1 chạm.
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild size="sm" variant="primary">
              <Link to="/learn">🚀 Tiếp tục học ngay →</Link>
            </Button>
            <Button asChild size="sm" variant="secondary">
              <Link to="/mock-exams">🖥️ Phòng thi ảo</Link>
            </Button>
          </div>
        </div>
      )}
      {/* 1. CLEAN MINIMALIST HERO WITH LIVE INTERACTIVE QUIZ */}
      <section className="bg-genz-hero-card relative overflow-hidden rounded-2xl border border-line p-5 shadow-card sm:rounded-3xl sm:p-10 lg:p-12">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
          {/* Left pitch */}
          <div className="flex flex-col gap-4 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-line bg-sunken px-3 py-1 text-xs font-bold text-ink">
                <span aria-hidden="true" className="size-2 rounded-full bg-primary" />
                NỀN TẢNG LUYỆN THI 6 KỲ THI • AI GRADER 24/7
              </span>
            </div>

            <div>
              <h1 className="font-sans text-3xl font-black tracking-tight text-ink sm:text-5xl">
                {t('app.name')}
              </h1>
              <p className="mt-1.5 font-sans text-lg font-bold tracking-tight text-primary sm:text-2xl">
                {t('app.tagline')}
              </p>
            </div>

            <p className="max-w-xl text-sm leading-relaxed text-muted sm:text-base">
              Một nền tảng — trọn bộ <strong>6 hệ thống kỳ thi chuẩn quốc tế &amp; quốc gia</strong> (<strong>TOEIC L&amp;R</strong>, <strong>TOEIC S&amp;W</strong>, <strong>IELTS</strong>, <strong>TOEFL iBT</strong>, <strong>VSTEP B1–C1</strong>, <strong>Aptis ESOL</strong>) với <strong>93 dạng bài khảo thí</strong>, AI chấm Writing &amp; Speaking 24/7 và Radar bắt bệnh điểm yếu tự động.
            </p>

            <div className="flex flex-col gap-2.5 pt-1 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
              <Button asChild size="lg" className="w-full sm:w-auto">
                <Link to="/mock-exams">🖥️ Vào Phòng thi ảo 6 kỳ thi →</Link>
              </Button>
              <Button asChild variant="secondary" size="lg" className="w-full sm:w-auto">
                <Link to="/practice">Luyện 93 dạng bài (6 kỳ thi) →</Link>
              </Button>
              <Button asChild variant="secondary" size="lg" className="w-full sm:w-auto">
                <Link to="/courses">Khám phá khoá học</Link>
              </Button>
            </div>

            {/* Social proof mini chips */}
            <div className="mt-2 flex flex-wrap items-center gap-3 border-t border-line/80 pt-5 text-xs font-bold text-muted">
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-surface/90 px-3 py-1.5 border border-line text-ink">
                <span aria-hidden="true">🔥</span> 100.000+ lượt thi thử
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-surface/90 px-3 py-1.5 border border-line text-ink">
                <span aria-hidden="true">🎯</span> 98.5% đạt target band
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-surface/90 px-3 py-1.5 border border-line text-ink">
                <span aria-hidden="true">✨</span> 5.000+ câu có lời giải
              </span>
            </div>
          </div>

          {/* Right interactive blitz */}
          <div className="lg:col-span-5">
            <LiveMiniQuiz />
          </div>
        </div>
      </section>

      {/* 2. BRIGHT BENTO FEATURES SHOWCASE */}
      <section aria-labelledby="bento-h" className="flex flex-col gap-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <Badge tone="sky">
              <span aria-hidden="true">⚡</span> TRẢI NGHIỆM HỌC TẬP THẾ HỆ MỚI
            </Badge>
            <h2 id="bento-h" className="mt-2.5 font-sans text-2xl font-black tracking-tight text-ink sm:text-3xl">
              Mọi Thứ Gen Z Cần Để Lên Band Thần Tốc
            </h2>
          </div>
          <Link to="/courses" className="text-sm font-bold text-primary no-underline hover:underline">
            Xem toàn bộ chương trình →
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-6">
          {/* Card 1: Large */}
          <article className="card-bento flex flex-col justify-between gap-4 rounded-2xl p-5 sm:rounded-3xl sm:p-6 md:col-span-3">
            <div className="flex items-center justify-between">
              <span aria-hidden="true" className="flex size-11 items-center justify-center rounded-2xl bg-sunken text-xl">
                🤖
              </span>
              <Badge tone="neutral">AI 24/7</Badge>
            </div>
            <div>
              <h3 className="font-sans text-lg font-extrabold text-ink sm:text-xl">AI Grader Writing &amp; Speaking 24/7</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">
                Chấm bài chi tiết theo 4 tiêu chí chuẩn khảo thí (TR, CC, LR, GRA / Pronunciation), trả transcript tự động và gợi ý nâng cấp câu ăn điểm chỉ trong vài giây.
              </p>
            </div>
          </article>

          {/* Card 2: Large */}
          <article className="card-bento flex flex-col justify-between gap-4 rounded-2xl p-5 sm:rounded-3xl sm:p-6 md:col-span-3">
            <div className="flex items-center justify-between">
              <span aria-hidden="true" className="flex size-11 items-center justify-center rounded-2xl bg-sunken text-xl">
                ⏱️
              </span>
              <Badge tone="neutral">Chuẩn Phòng Thi Thật</Badge>
            </div>
            <div>
              <h3 className="font-sans text-lg font-extrabold text-ink sm:text-xl">Phòng Thi Mô Phỏng 100% Real-Time</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">
                Đồng hồ đếm ngược đồng bộ server từng phần, audio phát đúng 1 lần chuẩn khảo thí, highlighter bôi vàng bài đọc, phím tắt siêu nhanh và autosave chống mất bài.
              </p>
            </div>
          </article>

          {/* Card 3 */}
          <article className="card-bento flex flex-col gap-3 rounded-2xl p-5 sm:rounded-3xl sm:p-6 md:col-span-2">
            <span aria-hidden="true" className="flex size-10 items-center justify-center rounded-2xl bg-sunken text-lg">
              📡
            </span>
            <h3 className="font-sans text-base font-extrabold text-ink sm:text-lg">Radar Điểm Yếu Tự Động</h3>
            <p className="text-xs leading-relaxed text-muted">
              Thống kê tỉ lệ đúng theo từng dạng bài, xếp hạng lỗ hổng nặng nhất và gắn link thẳng tới bài giảng chiến thuật khắc phục.
            </p>
          </article>

          {/* Card 4 */}
          <article className="card-bento flex flex-col gap-3 rounded-2xl p-5 sm:rounded-3xl sm:p-6 md:col-span-2">
            <span aria-hidden="true" className="flex size-10 items-center justify-center rounded-2xl bg-sunken text-lg">
              🔥
            </span>
            <h3 className="font-sans text-base font-extrabold text-ink sm:text-lg">Streak &amp; Bản Đồ Chương</h3>
            <p className="text-xs leading-relaxed text-muted">
              Giữ chuỗi ngày học đều đặn, theo dõi phút học từng tuần và mở khoá từng chương học kèm bài test kiểm chứng năng lực.
            </p>
          </article>

          {/* Card 5 */}
          <article className="card-bento flex flex-col gap-3 rounded-2xl p-5 sm:rounded-3xl sm:p-6 md:col-span-2">
            <span aria-hidden="true" className="flex size-10 items-center justify-center rounded-2xl bg-sunken text-lg">
              🏫
            </span>
            <h3 className="font-sans text-lg font-extrabold text-ink">Sẵn Sàng Cho Lớp &amp; Trường</h3>
            <p className="text-xs leading-relaxed text-muted">
              Giao bài tập về nhà, điểm danh, giáo viên chấm bài song song với AI và theo dõi báo cáo tiến độ toàn lớp học.
            </p>
          </article>
        </div>
      </section>

      {/* 3. ALL 6 OFFICIAL EXAM TRACKS (TOEIC L&R, TOEIC S&W, IELTS, TOEFL iBT, VSTEP, APTIS ESOL) */}
      <section aria-labelledby="tracks-h" className="flex flex-col gap-6">
        <div>
          <Badge tone="mint">
            <span aria-hidden="true">🎯</span> 6 HỆ THỐNG CHỨNG CHỈ TOÀN DIỆN • 90 DẠNG BÀI KHẢO THÍ
          </Badge>
          <h2 id="tracks-h" className="mt-2.5 font-sans text-2xl font-black tracking-tight text-ink sm:text-3xl">
            Chọn Kỳ Thi Bạn Muốn Chinh Phục
          </h2>
          <p className="mt-1 text-sm text-muted sm:text-base">
            Đầy đủ cấu trúc đề thi &amp; dạng bài đặc thù cho từng chứng chỉ: TOEIC 2 &amp; 4 kỹ năng, IELTS, TOEFL iBT, VSTEP B1–C1 và Aptis ESOL.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[
            {
              code: 'TOEIC',
              badge: '🎯 TOEIC Listening & Reading',
              tone: 'sky' as const,
              target: '450 – 990 • 13 dạng',
              bg: 'bg-track-toeic',
              title: 'TOEIC L&R Chuẩn ETS Mới',
              desc: 'Đủ 7 Parts: Tranh & Hỏi-Đáp P1–2, Hội thoại/Bài nói kèm Biểu đồ P3–4, Ngữ pháp P5, Chèn câu P6–7 & Chuỗi tin nhắn Chat.',
              bullets: ['Audio + Transcript + Biểu đồ Graphic P3/P4', 'Chèn câu P6/P7 & đọc kết nối đa đoạn', 'Quy đổi thang điểm 10–990 chuẩn ETS'],
            },
            {
              code: 'TOEIC_SW',
              badge: '🎙️ TOEIC Speaking & Writing',
              tone: 'peach' as const,
              target: '240 – 400 • 8 dạng',
              bg: 'bg-track-toeic',
              title: 'TOEIC Speaking & Writing 4 Kỹ Năng',
              desc: 'Hoàn thiện trọn bộ TOEIC 4 kỹ năng doanh nghiệp: 5 dạng Speaking (Q1–11) và 3 dạng Writing (Q1–8).',
              bullets: ['Read Aloud, Miêu tả tranh & Trả lời lịch trình', 'Viết câu từ tranh kèm 2 từ khoá bắt buộc', 'Phản hồi Email công sở & Opinion Essay 300+ từ'],
            },
            {
              code: 'IELTS',
              badge: '🎓 IELTS Academic & General',
              tone: 'violet' as const,
              target: 'Band 6.0 – 8.5+ • 27 dạng',
              bg: 'bg-track-ielts',
              title: 'IELTS 4 Kỹ Năng Chuẩn Cambridge',
              desc: 'Bao phủ trọn vẹn 27 dạng bài học thuật & tổng quát: Listening, Reading, Writing Task 1/2 và Speaking Part 1–3.',
              bullets: ['T/F/NG, Y/N/NG, Matching Headings & Word Box', 'Dán nhãn Bản đồ/Sơ đồ & Flow-Chart Ordering', 'Writing Biểu đồ/Thư/Essay & Cue Card chấm AI'],
            },
            {
              code: 'TOEFL',
              badge: '🌎 TOEFL iBT Format Mới',
              tone: 'mint' as const,
              target: '80 – 115/120 • 18 dạng',
              bg: 'bg-track-ielts',
              title: 'TOEFL iBT Học Thuật Quốc Tế',
              desc: 'Cập nhật format ETS TOEFL iBT mới nhất cho du học Mỹ & quốc tế với 18 dạng bài chuyên sâu 4 kỹ năng.',
              bullets: ['Reading Prose Summary (chọn 3/6) & Insert Text', 'Listening Lecture Stance, Categorizing & Ordering', 'Integrated Speaking/Writing & Academic Discussion'],
            },
            {
              code: 'VSTEP',
              badge: '🇻🇳 VSTEP B1 – B2 – C1',
              tone: 'lime' as const,
              target: '4.0 – 10.0 • 12 dạng',
              bg: 'bg-track-toeic',
              title: 'VSTEP Khung 6 Bậc Việt Nam',
              desc: 'Sát 100% định dạng Bộ GD&ĐT cho chuẩn đầu ra Đại học, Cao học, Công chức với công thức làm tròn 0.5 chính thức.',
              bullets: ['Listening 3 Parts (35 câu) & Reading 4 Passages', 'Speaking Part 2 Giải pháp (3 lựa chọn) & Sơ đồ tư duy', 'Writing Thư/Email (1/3 điểm) + Luận (2/3 điểm)'],
            },
            {
              code: 'APTIS',
              badge: '🏛️ Aptis ESOL British Council',
              tone: 'accent' as const,
              target: 'B1 – C (200đ) • 12 dạng',
              bg: 'bg-track-ielts',
              title: 'Aptis ESOL General & Advanced',
              desc: 'Làm chủ các dạng bài đặc trưng Hội Đồng Anh từ Core Grammar & Vocab tới đa văn phong Email và hội thoại CLB.',
              bullets: ['Ghép từ đồng nghĩa & Text Cohesion sắp xếp câu', 'Listening ghép quan điểm nhiều người nói', 'Writing Dual-Register Email (Thân mật + Trang trọng)'],
            },
          ].map((tr) => (
            <article key={tr.code} className="card-bento group flex flex-col justify-between overflow-hidden rounded-3xl hover:border-primary">
              <div>
                <div className={`${tr.bg} flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-4`}>
                  <Badge tone={tr.tone}>{tr.badge}</Badge>
                  <span className="rounded-full bg-surface/90 px-2.5 py-0.5 text-[11px] font-extrabold text-ink">
                    {tr.target}
                  </span>
                </div>
                <div className="flex flex-col gap-3 p-5 sm:p-6">
                  <h3 className="font-sans text-lg font-black text-ink transition-colors group-hover:text-primary sm:text-xl">
                    {tr.title}
                  </h3>
                  <p className="text-xs leading-relaxed text-muted sm:text-sm">{tr.desc}</p>
                  <ul className="flex flex-col gap-2 pt-1 text-xs font-medium text-ink">
                    {tr.bullets.map((b) => (
                      <li key={b} className="flex items-start gap-2">
                        <span aria-hidden="true" className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full bg-mint-bg text-[10px] font-black text-mint">✓</span>
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-paper/60 px-5 py-3.5 text-xs font-extrabold">
                <Link to={`/mock-exams?exam=${tr.code}`} className="text-primary no-underline hover:underline">
                  🖥️ Phòng thi ảo →
                </Link>
                <Link to={`/practice?exam=${tr.code}`} className="text-accent no-underline hover:underline">
                  Luyện 90 dạng →
                </Link>
                <Link to={`/courses?exam=${tr.code}`} className="text-muted no-underline hover:text-ink hover:underline">
                  Khoá học →
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 4. INTERACTIVE BAND GOAL PLANNER */}
      <BandGoalPlanner />

      {/* 5. VIBRANT GEN Z GRADIENT CTA BANNER */}
      <section className="bg-genz-banner relative overflow-hidden rounded-3xl p-8 text-center text-on-primary shadow-hover sm:p-12 lg:p-14">
        <div className="mx-auto flex max-w-2xl flex-col items-center gap-4">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-surface/20 px-4 py-1 text-xs font-extrabold tracking-wide text-on-primary backdrop-blur-xs">
            <span aria-hidden="true">🚀</span> BẮT ĐẦU HÀNH TRÌNH LÊN BAND NGAY HÔM NAY
          </span>
          <h2 className="font-sans text-3xl font-black tracking-tight sm:text-4xl">
            Sẵn Sàng Bứt Phá Điểm Số Của Bạn?
          </h2>
          <p className="max-w-xl text-sm leading-relaxed opacity-95 sm:text-base">
            Tham gia cùng hàng nghìn bạn trẻ Gen Z đang cày đề mỗi ngày trên English9x. Mở khoá kho đề chuẩn quốc tế,
            AI chấm bài không giới hạn và lộ trình cá nhân hoá ngay hôm nay!
          </p>
          <div className="mt-3 flex flex-wrap justify-center gap-3.5">
            <Button asChild variant="secondary" size="lg" className="border-surface bg-surface text-primary hover:bg-sunken">
              <Link to="/courses">Khám phá khoá học ngay →</Link>
            </Button>
            <Button asChild variant="accent" size="lg" className="border border-on-accent/25 shadow-md">
              <Link to="/register">Đăng ký miễn phí</Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
