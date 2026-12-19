import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { problemFromResponse } from '../../api/problem';
import { useApi } from '../../api/useApi';
import type { components } from '../../api/generated/client';
import { useAuthStore } from '../../app/stores/auth';
import { ctxKey, publicKey, useContextStore } from '../../app/stores/context';

export interface EnrichedOrderCourse {
  id: string;
  code: string;
  title?: string | null;
  examCode?: string | null;
}

export type OrderView = Omit<components['schemas']['OrderView'], 'courses'> & {
  planKind?: 'COURSE' | 'AI' | string;
  allCourses?: boolean;
  courses: EnrichedOrderCourse[];
};
export type AdminOrderView = components['schemas']['AdminOrderView'] & { planKind?: 'COURSE' | 'AI' | string; allCourses?: boolean };
export type PaymentAccountView = components['schemas']['PaymentAccountView'];

export interface ServedCourseView {
  courseId: string;
  courseCode: string;
  courseTitle: string;
  examCode: string;
  validFrom: string;
  validUntil: string;
  daysLeft: number;
  remainingMonths: number;
  longest: boolean;
}

export interface AiEntitlementView {
  active: boolean;
  validFrom: string | null;
  validUntil: string | null;
  daysLeft: number;
  totalPurchases: number;
  monthlyPriceVnd?: number;
  maxSubscribableMonths?: number;
  longestCourseValidUntil?: string | null;
  longestCourseCode?: string | null;
  longestCourseTitle?: string | null;
  servedCourses?: ServedCourseView[];
}

export interface AiPricingView {
  monthlyPriceVnd: number;
}

export interface PlanCourseRuleView {
  id: string;
  minMonths: number;
  maxMonths: number | null;
  allCourses: boolean;
  maxCourses: number | null;
}

export interface PlanCourseRuleItem {
  minMonths: number;
  maxMonths: number | null;
  allCourses: boolean;
  maxCourses: number | null;
}

export interface AdminPlanInput {
  name: string;
  priceVnd: number;
  months: number;
  maxCourses: number;
  kind: 'COURSE' | 'AI';
  allCourses: boolean;
  active: boolean;
}

const EMPTY_AI_ENTITLEMENT: AiEntitlementView = {
  active: false,
  validFrom: null,
  validUntil: null,
  daysLeft: 0,
  totalPurchases: 0,
  monthlyPriceVnd: 100_000,
  maxSubscribableMonths: 0,
  longestCourseValidUntil: null,
  longestCourseCode: null,
  longestCourseTitle: null,
  servedCourses: [],
};

async function authedJson<T>(url: string, init?: RequestInit): Promise<T> {
  const token = useAuthStore.getState().accessToken;
  const res = await fetch(url, {
    ...init,
    headers: {
      Accept: 'application/json',
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    throw await problemFromResponse(res);
  }
  return (await res.json()) as T;
}

/** Resolves the effective configured rule for `months` (exact range match first, then highest tier with `minMonths <= months`). */
export function resolveRuleForMonths(rules: PlanCourseRuleView[], months: number): PlanCourseRuleView | null {
  if (!rules.length || months < 1) return null;
  const sorted = [...rules].sort((a, b) => a.minMonths - b.minMonths);
  const exact = sorted.find((r) => months >= r.minMonths && (r.maxMonths === null || months <= r.maxMonths));
  if (exact) return exact;
  let fallback: PlanCourseRuleView | null = null;
  for (const r of sorted) {
    if (r.minMonths <= months) fallback = r;
  }
  return fallback;
}

/** Formats a rule tier range in Vietnamese (e.g. "1–3 tháng", "4–6 tháng", "12 tháng trở lên"). */
export function formatRuleRangeVi(r: Pick<PlanCourseRuleItem, 'minMonths' | 'maxMonths'>): string {
  if (r.maxMonths === null) return `${r.minMonths} tháng trở lên`;
  if (r.minMonths === r.maxMonths) return `${r.minMonths} tháng`;
  return `${r.minMonths}–${r.maxMonths} tháng`;
}

/** Formats a rule tier quota in Vietnamese (e.g. "Tối đa 3 khoá học", "Toàn bộ khoá học"). */
export function formatRuleQuotaVi(r: Pick<PlanCourseRuleItem, 'allCourses' | 'maxCourses'>): string {
  if (r.allCourses) return 'Toàn bộ khoá học';
  return `Tối đa ${r.maxCourses ?? 1} khoá học đồng thời`;
}

/** One of the person's own orders. While it waits for payment it is re-read every 15 seconds: the administrator may confirm at any time. */
export function useOrder(code: string) {
  const api = useApi();
  const ctx = useContextStore((s) => s.orgId);
  return useQuery({
    queryKey: ctxKey(ctx, 'billing', 'order', code),
    retry: false,
    refetchInterval: (q) => (q.state.data?.status === 'PENDING_PAYMENT' ? 15_000 : false),
    queryFn: async () => (await api.GET('/api/orders/{code}', { params: { path: { code } } })).data as OrderView,
  });
}

export function useQrImage(url: string | null | undefined) {
  const [src, setSrc] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!url) return;
    let revoked = false;
    let objectUrl: string | null = null;
    const token = useAuthStore.getState().accessToken;
    void fetch(url, { headers: token ? { Authorization: `Bearer ${token}` } : {} })
      .then(async (res) => {
        if (!res.ok) throw new Error(String(res.status));
        const blob = await res.blob();
        if (revoked) return;
        objectUrl = URL.createObjectURL(blob);
        setSrc(objectUrl);
        setFailed(false);
      })
      .catch(() => {
        if (!revoked) setFailed(true);
      });
    return () => {
      revoked = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [url]);
  return { src: url ? src : null, failed: url ? failed : false };
}

export function useAdminOrders(status: string, q: string) {
  const api = useApi();
  const ctx = useContextStore((s) => s.orgId);
  return useQuery({
    queryKey: ctxKey(ctx, 'billing', 'admin-orders', status, q),
    retry: false,
    queryFn: async () => (await api.GET('/api/admin/orders', { params: { query: { status: status || undefined, q: q.trim() || undefined } } })).data as AdminOrderView[],
  });
}

export function useDecideOrder() {
  const api = useApi();
  const qc = useQueryClient();
  const ctx = useContextStore((s) => s.orgId);
  const done = () => {
    void qc.invalidateQueries({ queryKey: ctxKey(ctx, 'billing', 'admin-orders') });
    void qc.invalidateQueries({ queryKey: ctxKey(ctx, 'billing', 'my-ai-entitlement') });
    void qc.invalidateQueries({ queryKey: ctxKey(ctx, 'billing', 'my-entitlements') });
  };
  const confirm = useMutation({
    mutationFn: async (v: { code: string; bankRef: string }) =>
      (await api.POST('/api/admin/orders/{code}/confirm', { params: { path: { code: v.code } }, body: { bankRef: v.bankRef.trim() || undefined } })).data,
    onSuccess: done,
  });
  const reject = useMutation({
    mutationFn: async (v: { code: string; reason: string }) =>
      (await api.POST('/api/admin/orders/{code}/reject', { params: { path: { code: v.code } }, body: { reason: v.reason } })).data,
    onSuccess: done,
  });
  return { confirm, reject };
}

export function usePaymentAccount() {
  const api = useApi();
  const ctx = useContextStore((s) => s.orgId);
  return useQuery({
    queryKey: ctxKey(ctx, 'billing', 'payment-account'),
    retry: false,
    queryFn: async () => (await api.GET('/api/admin/payment-account')).data as PaymentAccountView,
  });
}

export function useSavePaymentAccount() {
  const api = useApi();
  const qc = useQueryClient();
  const ctx = useContextStore((s) => s.orgId);
  return useMutation({
    mutationFn: async (v: { bankBin: string; accountNo: string; accountName: string }) => (await api.PUT('/api/admin/payment-account', { body: v })).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ctxKey(ctx, 'billing', 'payment-account') }),
  });
}

export type PlanView = components['schemas']['PlanView'] & { kind?: 'COURSE' | 'AI' | string; allCourses?: boolean };
export type EntitlementView = components['schemas']['EntitlementView'];
export type OrderCreated = components['schemas']['OrderCreated'];

/** The plans on sale (a learner sees active ones only). The same for everybody. */
export function usePlans() {
  const api = useApi();
  return useQuery({
    queryKey: publicKey('billing', 'plans'),
    retry: false,
    queryFn: async () => ((await api.GET('/api/plans')).data ?? []) as PlanView[],
  });
}

/** Live configured duration-to-course-quota rules (gracefully falls back to [] in unit tests without a rule stub). */
export function usePlanRules() {
  const authStatus = useAuthStore((s) => s.status);
  return useQuery({
    queryKey: publicKey('billing', 'plan-rules'),
    enabled: authStatus === 'authenticated',
    retry: false,
    queryFn: async (): Promise<PlanCourseRuleView[]> => {
      try {
        const token = useAuthStore.getState().accessToken;
        const res = await fetch('/api/plan-rules', {
          headers: {
            Accept: 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        });
        if (!res.ok) return [];
        const data: unknown = await res.json();
        return Array.isArray(data) ? (data as PlanCourseRuleView[]) : [];
      } catch {
        return [];
      }
    },
  });
}

export function useAiPricing() {
  const authStatus = useAuthStore((s) => s.status);
  return useQuery({
    queryKey: publicKey('billing', 'ai-pricing'),
    enabled: authStatus === 'authenticated',
    retry: false,
    queryFn: async (): Promise<AiPricingView> => {
      try {
        const token = useAuthStore.getState().accessToken;
        const res = await fetch('/api/ai-pricing', {
          headers: {
            Accept: 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        });
        if (!res.ok) return { monthlyPriceVnd: 100_000 };
        return (await res.json()) as AiPricingView;
      } catch {
        return { monthlyPriceVnd: 100_000 };
      }
    },
  });
}

export function useSaveAiPricing() {
  const qc = useQueryClient();
  const ctx = useContextStore((s) => s.orgId);
  return useMutation({
    mutationFn: async (monthlyPriceVnd: number) =>
      authedJson<AiPricingView>('/api/admin/ai-pricing', {
        method: 'PUT',
        body: JSON.stringify({ monthlyPriceVnd }),
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: publicKey('billing', 'ai-pricing') });
      void qc.invalidateQueries({ queryKey: ctxKey(ctx, 'billing', 'my-ai-entitlement') });
    },
  });
}

/** SYS_ADMIN: all plans (active and inactive). */
export function useAdminPlans() {
  const ctx = useContextStore((s) => s.orgId);
  return useQuery({
    queryKey: ctxKey(ctx, 'billing', 'admin-plans'),
    retry: false,
    queryFn: async () => authedJson<PlanView[]>('/api/admin/plans'),
  });
}

/** SYS_ADMIN: create or update a plan. */
export function useSaveAdminPlan() {
  const qc = useQueryClient();
  const ctx = useContextStore((s) => s.orgId);
  return useMutation({
    mutationFn: async (v: { id?: string | null; body: AdminPlanInput }) =>
      v.id
        ? authedJson<PlanView>(`/api/admin/plans/${v.id}`, { method: 'PUT', body: JSON.stringify(v.body) })
        : authedJson<PlanView>('/api/admin/plans', { method: 'POST', body: JSON.stringify(v.body) }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ctxKey(ctx, 'billing', 'admin-plans') });
      void qc.invalidateQueries({ queryKey: publicKey('billing', 'plans') });
    },
  });
}

/** SYS_ADMIN: load configurable duration-to-course-quota rules. */
export function useAdminPlanRules() {
  const ctx = useContextStore((s) => s.orgId);
  return useQuery({
    queryKey: ctxKey(ctx, 'billing', 'admin-plan-rules'),
    retry: false,
    queryFn: async () => authedJson<PlanCourseRuleView[]>('/api/admin/plan-rules'),
  });
}

/** SYS_ADMIN: replace duration-to-course-quota rules. */
export function useSavePlanRules() {
  const qc = useQueryClient();
  const ctx = useContextStore((s) => s.orgId);
  return useMutation({
    mutationFn: async (rules: PlanCourseRuleItem[]) =>
      authedJson<PlanCourseRuleView[]>('/api/admin/plan-rules', {
        method: 'PUT',
        body: JSON.stringify({ rules }),
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ctxKey(ctx, 'billing', 'admin-plan-rules') });
      void qc.invalidateQueries({ queryKey: publicKey('billing', 'plan-rules') });
    },
  });
}

export interface CreateOrderBody {
  planId?: string;
  courseIds: string[];
  aiMonths?: number;
}

/** Places an order of a course plan or a dynamic 1..N month AI subscription. */
export function useCreateOrder() {
  const api = useApi();
  const qc = useQueryClient();
  const ctx = useContextStore((s) => s.orgId);
  return useMutation({
    mutationFn: async (body: CreateOrderBody) => {
      const payload: Record<string, unknown> = { courseIds: body.courseIds };
      if (body.planId !== undefined) payload.planId = body.planId;
      if (body.aiMonths !== undefined) payload.aiMonths = body.aiMonths;
      return (await api.POST('/api/orders', { body: payload as never })).data as OrderCreated;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ctxKey(ctx, 'billing', 'my-orders') });
      void qc.invalidateQueries({ queryKey: ctxKey(ctx, 'billing', 'my-ai-entitlement') });
    },
  });
}

/** The person's own orders, newest first as the server answers. */
export function useMyOrders() {
  const api = useApi();
  const ctx = useContextStore((s) => s.orgId);
  return useQuery({
    queryKey: ctxKey(ctx, 'billing', 'my-orders'),
    retry: false,
    queryFn: async () => ((await api.GET('/api/orders')).data ?? []) as OrderView[],
  });
}

/** What the person may study: paid plans and seats; a past one is read only. */
export function useMyEntitlements(enabled = true) {
  const api = useApi();
  const ctx = useContextStore((s) => s.orgId);
  return useQuery({
    queryKey: ctxKey(ctx, 'billing', 'my-entitlements'),
    enabled,
    retry: false,
    queryFn: async () => ((await api.GET('/api/me/entitlements')).data ?? []) as EntitlementView[],
  });
}

/** User-scoped AI package status + served active courses + longest remaining course months (1..N at 100k/month). */
export function useMyAiEntitlement(enabled = true) {
  const ctx = useContextStore((s) => s.orgId);
  const authStatus = useAuthStore((s) => s.status);
  return useQuery({
    queryKey: ctxKey(ctx, 'billing', 'my-ai-entitlement'),
    enabled: enabled && authStatus === 'authenticated',
    retry: false,
    queryFn: async (): Promise<AiEntitlementView> => {
      try {
        const token = useAuthStore.getState().accessToken;
        const res = await fetch('/api/me/ai-entitlement', {
          headers: {
            Accept: 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        });
        if (!res.ok) {
          return EMPTY_AI_ENTITLEMENT;
        }
        const json = (await res.json()) as AiEntitlementView;
        return {
          ...EMPTY_AI_ENTITLEMENT,
          ...json,
          servedCourses: Array.isArray(json.servedCourses) ? json.servedCourses : [],
        };
      } catch {
        return EMPTY_AI_ENTITLEMENT;
      }
    },
  });
}
