import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useApi } from '../../../api/useApi';
import { useAuthStore } from '../../../app/stores/auth';
import { useQueryClient } from '@tanstack/react-query';
import { publicKey, switchContext } from '../../../app/stores/context';
import { usePublicConfig } from '../../../app/usePublicConfig';
import { writeStoredContext, type MeContextBody } from '../../org/orgContext';
import { Button, Input } from '../../../design';
import { AuthCard, FormAlert } from '../components';
import { applyFieldErrors, problemMessage, safeNext } from '../problems';
import { forgetReturn, rememberReturn, takeReturn } from '../returnTo';
import { loginSchema, type LoginValues } from '../schemas';
import { startSession } from '../session';

/** Is Google sign-in configured on the server? The button is hidden when it is not. */
export function useAuthConfig() {
  const api = useApi();
  return useQuery({
    queryKey: publicKey('auth-config'),
    queryFn: async () => (await api.GET('/api/auth/config')).data!,
    staleTime: 5 * 60_000,
  });
}

export default function LoginPage() {
  const { t } = useTranslation('auth');
  const api = useApi();
  const navigate = useNavigate();
  const location = useLocation();
  const status = useAuthStore((s) => s.status);
  const [formError, setFormError] = useState<string | null>(null);
  const config = useAuthConfig();
  const publicCfg = usePublicConfig();
  const next = safeNext(location.search);
  const urlError = new URLSearchParams(location.search).get('error');

  const queryClient = useQueryClient();
  const form = useForm<LoginValues>({ resolver: zodResolver(loginSchema), defaultValues: { email: '', password: '' } });
  const login = useMutation({
    mutationFn: async (input: LoginValues & { demoTarget?: string; autoSelectOrg?: boolean }) => {
      const tokens = (await api.POST('/api/auth/login', { body: { email: input.email, password: input.password } })).data!;
      return { tokens, demoTarget: input.demoTarget, autoSelectOrg: input.autoSelectOrg };
    },
    onSuccess: async ({ tokens, demoTarget, autoSelectOrg }) => {
      const user = await startSession(tokens);
      if (user) {
        if (autoSelectOrg && tokens.accessToken) {
          try {
            const res = await fetch('/api/me/context', {
              headers: { Authorization: `Bearer ${tokens.accessToken}` },
            });
            if (res.ok) {
              const ctxBody = (await res.json()) as MeContextBody;
              const firstOrg = ctxBody.organizations?.[0];
              if (firstOrg) {
                writeStoredContext(user.id, firstOrg.id);
                await switchContext(queryClient, firstOrg.id);
              }
            }
          } catch {
            /* fallback to default context resolution */
          }
        }
        // ?next= says where this sign-in was asked for; otherwise demoTarget (for 1-click quick login) or mailbox return
        const target = next === '/' ? (demoTarget ?? takeReturn()) : next;
        forgetReturn();
        void navigate(target, { replace: true });
      }
      else setFormError(t('problem.generic'));
    },
    onError: (err) => {
      if (!applyFieldErrors(err, ['email', 'password'], form.setError, t)) setFormError(problemMessage(err, t));
    },
  });

  const urlMessage =
    urlError === 'google_email_unverified' ? t('login.errorGoogleUnverified') : urlError ? t('login.errorGoogle') : null;
  const googleHref = '/api/auth/oauth2/google';

  return (
    <AuthCard
      title={t('login.title')}
      description={t('login.description')}
      footer={
        <p>
          {t('login.noAccount')}{' '}
          <Link to={`/register${location.search}`} className="font-semibold text-primary">
            {t('login.registerLink')}
          </Link>
        </p>
      }
    >
      {status === 'authenticated' && <p role="status">{t('login.alreadySignedIn')}</p>}
      {urlMessage && <FormAlert>{urlMessage}</FormAlert>}
      <form
        noValidate
        className="flex flex-col gap-4"
        onSubmit={form.handleSubmit((v) => {
          setFormError(null);
          login.mutate(v);
        })}
      >
        {formError && <FormAlert>{formError}</FormAlert>}
        <Input
          label={t('fields.email')}
          type="email"
          autoComplete="email"
          required
          error={form.formState.errors.email && t(form.formState.errors.email.message ?? 'validation.required')}
          {...form.register('email')}
        />
        <Input
          label={t('fields.password')}
          type="password"
          autoComplete="current-password"
          required
          error={form.formState.errors.password && t(form.formState.errors.password.message ?? 'validation.required')}
          {...form.register('password')}
        />
        <Button type="submit" loading={login.isPending}>
          {t('login.submit')}
        </Button>
        <Link to="/forgot-password" className="text-sm font-semibold text-primary">
          {t('login.forgot')}
        </Link>
      </form>
      {config.data?.googleEnabled && (
        <div className="flex flex-col gap-2 border-t border-line pt-4">
          <p className="text-center text-sm text-muted">{t('common.or')}</p>
          {/* a full-page navigation: the server redirects to Google and back; no script handles any token */}
          <Button asChild variant="secondary">
            <a href={googleHref} onClick={() => rememberReturn(next)}>{t('login.google')}</a>
          </Button>
        </div>
      )}
      {publicCfg.data?.demoMode && (
        <div
          data-testid="demo-quick-login-panel"
          className="flex flex-col gap-2.5 rounded-2xl border border-primary/30 bg-sunken/70 p-3.5 text-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-1">
            <span className="font-extrabold text-ink">⚡ Đăng nhập nhanh 1 chạm (Demo Local)</span>
            <span className="font-mono text-[11px] text-muted">Pass: Password123!</span>
          </div>
          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {[
              { email: 'hocvien@english9x.vn', label: '🎓 Học viên (6 kỳ thi + AI)', testId: 'demo-login-learner', demoTarget: '/learn', autoSelectOrg: false },
              { email: 'admin@english9x.vn', label: '👑 Quản trị viên (SYS_ADMIN)', testId: 'demo-login-admin', demoTarget: '/admin', autoSelectOrg: false },
              { email: 'author@english9x.vn', label: '✍️ Tác giả CMS (6 kỳ thi)', testId: 'demo-login-author', demoTarget: '/cms', autoSelectOrg: false },
              { email: 'teacher@english9x.vn', label: '🧑‍🏫 Giảng viên chấm bài', testId: 'demo-login-teacher', demoTarget: '/cms/grading-queue', autoSelectOrg: false },
              { email: 'admin@vinastar.edu.vn', label: '🏫 Trung tâm B2B VinaStar', testId: 'demo-login-b2b', demoTarget: '/org', autoSelectOrg: true },
            ].map((acc) => (
              <button
                key={acc.email}
                type="button"
                data-testid={acc.testId}
                disabled={login.isPending}
                onClick={() => {
                  setFormError(null);
                  form.setValue('email', acc.email);
                  form.setValue('password', 'Password123!');
                  login.mutate({
                    email: acc.email,
                    password: 'Password123!',
                    demoTarget: acc.demoTarget,
                    autoSelectOrg: acc.autoSelectOrg,
                  });
                }}
                className="flex cursor-pointer flex-col rounded-xl border border-line bg-surface px-3 py-2 text-left transition-colors hover:border-primary/50 hover:bg-paper disabled:opacity-50"
              >
                <span className="font-bold text-ink">{acc.label}</span>
                <span className="font-mono text-[11px] text-muted">{acc.email}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </AuthCard>
  );
}
