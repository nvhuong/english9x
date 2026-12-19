import { useTranslation } from 'react-i18next';
import { LanguageSwitch } from '../components/LanguageSwitch';
import { ThemeSwitch } from '../components/ThemeSwitch';

export default function PreferencesPage() {
  const { t } = useTranslation();
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <header className="bg-genz-hero-card rounded-3xl border border-line p-6 shadow-card sm:p-8">
        <div className="inline-flex items-center gap-2 rounded-full border border-violet/25 bg-violet-bg px-3 py-1 text-xs font-bold text-violet">
          <span aria-hidden="true">🎨</span> Cá nhân hoá trải nghiệm
        </div>
        <h1 className="mt-3 font-sans text-3xl font-black tracking-tight text-ink sm:text-4xl">{t('preferences.title')}</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted sm:text-base">{t('preferences.description')}</p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2">
        <section className="card-bento flex flex-col justify-between gap-4 rounded-3xl p-6">
          <div>
            <h2 className="font-sans text-lg font-extrabold text-ink">{t('lang.label')}</h2>
            <p className="mt-1 text-xs text-muted">Chuyển đổi linh hoạt giữa Tiếng Việt và English bất cứ lúc nào.</p>
          </div>
          <LanguageSwitch />
        </section>

        <section className="card-bento flex flex-col justify-between gap-4 rounded-3xl p-6">
          <div>
            <h2 className="font-sans text-lg font-extrabold text-ink">{t('theme.label')}</h2>
            <p className="mt-1 text-xs text-muted">Chọn giao diện Sáng Gen Z rực rỡ, Tối Cyber-Midnight hoặc theo máy.</p>
          </div>
          <ThemeSwitch />
        </section>
      </div>
    </div>
  );
}
