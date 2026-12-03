import type { UserRole } from '@/types';

const PLACEHOLDER_MARKERS = ['your_supabase', 'demo.supabase.co', 'demo-anon-key'];

function isPlaceholder(value: string | undefined): boolean {
  if (!value) return true;
  const trimmed = value.trim();
  if (!trimmed) return true;
  return PLACEHOLDER_MARKERS.some((marker) => trimmed.includes(marker));
}

/**
 * Demo/pitch mode is active when NEXT_PUBLIC_DEMO_MODE === 'true' OR when
 * real Supabase credentials are not configured (e.g. out-of-the-box Vercel demo).
 */
export function isDemoModeEnabled(): boolean {
  if (process.env.NEXT_PUBLIC_DEMO_MODE === 'true') return true;
  if (process.env.NEXT_PUBLIC_DEMO_MODE === 'false') {
    const hasUrl = !isPlaceholder(process.env.NEXT_PUBLIC_SUPABASE_URL);
    const hasKey = !isPlaceholder(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
    return !(hasUrl && hasKey);
  }
  return (
    isPlaceholder(process.env.NEXT_PUBLIC_SUPABASE_URL) ||
    isPlaceholder(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
  );
}

export const ROLE_HOME_ROUTES: Record<UserRole, string> = {
  member: '/member/home',
  reception: '/reception/attendance',
  trainer: '/trainer/members',
  malik: '/malik/report',
};

export const DEMO_ROLE_USER_IDS: Record<UserRole, string> = {
  member: '11111111-2222-3333-4444-555555555555',
  reception: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
  trainer: 'dddddddd-dddd-dddd-dddd-dddddddddddd',
  malik: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
};
