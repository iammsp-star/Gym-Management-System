import { gymConfig } from '@/config/gym.config';
import type { UserRole } from '@/types';

const DB_STORAGE_KEY = 'aapka-gym-demo-db-v1';

export const DEMO_USERS: Record<UserRole, { id: string; full_name: string; phone: string; role: UserRole }> = {
  member: { id: '11111111-2222-3333-4444-555555555555', full_name: 'Rahul S.', phone: '+919876543220', role: 'member' },
  reception: { id: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', full_name: 'Priya Sharma', phone: '+919876543211', role: 'reception' },
  trainer: { id: 'dddddddd-dddd-dddd-dddd-dddddddddddd', full_name: 'R. Singh', phone: '+919876543213', role: 'trainer' },
  malik: { id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', full_name: 'Rajesh Kumar', phone: '+919876543210', role: 'malik' },
};

function isoDaysOffset(days: number, hour = 8): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, 15, 0, 0);
  return d.toISOString();
}

function dateDaysOffset(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

function buildInitialDb() {
  const today = dateDaysOffset(0);
  const users = [
    { id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', full_name: 'Rajesh Kumar', phone: '+919876543210', role: 'malik', assigned_trainer_id: null, goal: 'fitness', current_weight_kg: 80.5, streak_count: 0, last_visit_at: null, created_at: isoDaysOffset(-180) },
    { id: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', full_name: 'Priya Sharma', phone: '+919876543211', role: 'reception', assigned_trainer_id: null, goal: 'fitness', current_weight_kg: 58.0, streak_count: 0, last_visit_at: null, created_at: isoDaysOffset(-120) },
    { id: 'dddddddd-dddd-dddd-dddd-dddddddddddd', full_name: 'R. Singh', phone: '+919876543213', role: 'trainer', assigned_trainer_id: null, goal: 'muscle_gain', current_weight_kg: 85.0, streak_count: 0, last_visit_at: null, created_at: isoDaysOffset(-150) },
    { id: 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', full_name: 'Neha Gupta', phone: '+919876543214', role: 'trainer', assigned_trainer_id: null, goal: 'fitness', current_weight_kg: 62.0, streak_count: 0, last_visit_at: null, created_at: isoDaysOffset(-90) },
    { id: '11111111-2222-3333-4444-555555555555', full_name: 'Rahul S.', phone: '+919876543220', role: 'member', assigned_trainer_id: 'dddddddd-dddd-dddd-dddd-dddddddddddd', goal: 'muscle_gain', current_weight_kg: 72.5, streak_count: 12, last_visit_at: isoDaysOffset(-1, 7), created_at: isoDaysOffset(-90) },
    { id: '22222222-3333-4444-5555-666666666666', full_name: 'Arjun M.', phone: '+919876543221', role: 'member', assigned_trainer_id: 'dddddddd-dddd-dddd-dddd-dddddddddddd', goal: 'muscle_gain', current_weight_kg: 68.0, streak_count: 8, last_visit_at: isoDaysOffset(0, 7), created_at: isoDaysOffset(-60) },
    { id: '33333333-4444-5555-6666-777777777777', full_name: 'Karan P.', phone: '+919876543222', role: 'member', assigned_trainer_id: 'dddddddd-dddd-dddd-dddd-dddddddddddd', goal: 'fitness', current_weight_kg: 75.0, streak_count: 5, last_visit_at: isoDaysOffset(0, 18), created_at: isoDaysOffset(-30) },
    { id: '55555555-6666-7777-8888-999999999999', full_name: 'Priya K.', phone: '+919876543224', role: 'member', assigned_trainer_id: 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', goal: 'fat_loss', current_weight_kg: 65.0, streak_count: 20, last_visit_at: isoDaysOffset(0, 8), created_at: isoDaysOffset(-150) },
    { id: '11111111-3333-4444-5555-666666666666', full_name: 'Deepak M.', phone: '+919876543230', role: 'member', assigned_trainer_id: 'dddddddd-dddd-dddd-dddd-dddddddddddd', goal: 'fitness', current_weight_kg: 72.0, streak_count: 2, last_visit_at: isoDaysOffset(-3, 19), created_at: isoDaysOffset(-14) },
    { id: '22222222-4444-5555-6666-777777777777', full_name: 'Ravi S.', phone: '+919876543231', role: 'member', assigned_trainer_id: null, goal: 'fat_loss', current_weight_kg: 80.0, streak_count: 0, last_visit_at: isoDaysOffset(-10, 7), created_at: isoDaysOffset(-21) },
    { id: '33333333-5555-6666-7777-888888888888', full_name: 'Meera J.', phone: '+919876543232', role: 'member', assigned_trainer_id: null, goal: 'fitness', current_weight_kg: 55.0, streak_count: 4, last_visit_at: isoDaysOffset(-9, 18), created_at: isoDaysOffset(-30) },
  ];

  const plans = gymConfig.defaultPlans.map((p) => ({
    id: p.id,
    name: p.name,
    duration_days: p.duration_days,
    price_inr: p.price_inr,
    features: p.features,
    badge_text: p.badge_text,
    is_active: true,
  }));

  const memberships = [
    { id: 'm-1', member_id: '11111111-2222-3333-4444-555555555555', plan_id: plans[1].id, start_date: dateDaysOffset(-30), end_date: dateDaysOffset(60), status: 'active', amount_paid: 3999, pending_amount: 0, payment_mode: 'UPI', created_at: isoDaysOffset(-30) },
    { id: 'm-2', member_id: '22222222-3333-4444-5555-666666666666', plan_id: plans[0].id, start_date: dateDaysOffset(-15), end_date: dateDaysOffset(15), status: 'active', amount_paid: 1500, pending_amount: 0, payment_mode: 'Cash', created_at: isoDaysOffset(-15) },
    { id: 'm-3', member_id: '33333333-4444-5555-6666-777777777777', plan_id: plans[2].id, start_date: dateDaysOffset(-20), end_date: dateDaysOffset(345), status: 'active', amount_paid: 12999, pending_amount: 0, payment_mode: 'UPI', created_at: isoDaysOffset(-20) },
    { id: 'm-4', member_id: '55555555-6666-7777-8888-999999999999', plan_id: plans[2].id, start_date: dateDaysOffset(-90), end_date: dateDaysOffset(275), status: 'active', amount_paid: 12999, pending_amount: 0, payment_mode: 'UPI', created_at: isoDaysOffset(-90) },
    { id: 'm-5', member_id: '11111111-3333-4444-5555-666666666666', plan_id: plans[0].id, start_date: dateDaysOffset(-28), end_date: dateDaysOffset(2), status: 'expiring_soon', amount_paid: 1500, pending_amount: 0, payment_mode: 'Cash', created_at: isoDaysOffset(-28) },
    { id: 'm-6', member_id: '22222222-4444-5555-6666-777777777777', plan_id: plans[1].id, start_date: dateDaysOffset(-30), end_date: dateDaysOffset(60), status: 'active', amount_paid: 3999, pending_amount: 0, payment_mode: 'UPI', created_at: isoDaysOffset(-30) },
    { id: 'm-7', member_id: '33333333-5555-6666-7777-888888888888', plan_id: plans[0].id, start_date: dateDaysOffset(-30), end_date: dateDaysOffset(0), status: 'expiring_soon', amount_paid: 1500, pending_amount: 500, payment_mode: 'Cash', created_at: isoDaysOffset(-30) },
  ];

  const attendance = [
    { id: 'a-1', member_id: '22222222-3333-4444-5555-666666666666', check_in_time: isoDaysOffset(0, 7), batch: 'Morning', method: 'QR' },
    { id: 'a-2', member_id: '55555555-6666-7777-8888-999999999999', check_in_time: isoDaysOffset(0, 8), batch: 'Morning', method: 'QR' },
    { id: 'a-3', member_id: '33333333-4444-5555-6666-777777777777', check_in_time: isoDaysOffset(0, 18), batch: 'Evening', method: 'QR' },
    { id: 'a-4', member_id: '11111111-2222-3333-4444-555555555555', check_in_time: isoDaysOffset(-1, 7), batch: 'Morning', method: 'QR' },
    { id: 'a-5', member_id: '11111111-2222-3333-4444-555555555555', check_in_time: isoDaysOffset(-2, 7), batch: 'Morning', method: 'QR' },
    { id: 'a-6', member_id: '11111111-2222-3333-4444-555555555555', check_in_time: isoDaysOffset(-3, 7), batch: 'Morning', method: 'QR' },
  ];

  const workouts = [
    {
      id: 'w-1',
      member_id: '11111111-2222-3333-4444-555555555555',
      trainer_id: 'dddddddd-dddd-dddd-dddd-dddddddddddd',
      title: 'Chest + Triceps',
      scheduled_date: today,
      exercises: [
        { name: 'Bench Press', sets: 4, reps: '10-12', video_url: 'https://youtube.com/results?search_query=bench+press', completed: false },
        { name: 'Incline Dumbbell Press', sets: 3, reps: '10-12', video_url: 'https://youtube.com/results?search_query=incline+dumbbell+press', completed: false },
        { name: 'Cable Flyes', sets: 3, reps: '12-15', video_url: 'https://youtube.com/results?search_query=cable+flyes', completed: false },
        { name: 'Tricep Pushdowns', sets: 4, reps: '12-15', video_url: 'https://youtube.com/results?search_query=tricep+pushdown', completed: false },
      ],
    },
    {
      id: 'w-2',
      member_id: '22222222-3333-4444-5555-666666666666',
      trainer_id: 'dddddddd-dddd-dddd-dddd-dddddddddddd',
      title: 'Back + Biceps',
      scheduled_date: today,
      exercises: [
        { name: 'Pull-ups', sets: 4, reps: '8-10', video_url: null, completed: false },
        { name: 'Barbell Curls', sets: 3, reps: '10-12', video_url: null, completed: false },
      ],
    },
  ];

  const diet_plans = [
    {
      id: 'd-1',
      member_id: '11111111-2222-3333-4444-555555555555',
      trainer_id: 'dddddddd-dddd-dddd-dddd-dddddddddddd',
      goal_label: 'Muscle Gain',
      total_calories: 2800,
      protein_g: 180,
      carbs_g: 300,
      fat_g: 75,
      meals: [
        { meal_type: 'Breakfast', items: ['4 Egg whites + 2 whole eggs', '2 slices brown bread', '1 banana'], calories: 600 },
        { meal_type: 'Lunch', items: ['150g chicken breast', '200g brown rice', '1 bowl dal'], calories: 800 },
        { meal_type: 'Snack', items: ['1 scoop whey protein', '10 almonds'], calories: 400 },
        { meal_type: 'Dinner', items: ['150g paneer', '2 rotis', '1 bowl curd'], calories: 700 },
      ],
    },
  ];

  return { users, plans, memberships, attendance, workouts, diet_plans };
}

type DemoDb = ReturnType<typeof buildInitialDb>;
type TableName = keyof DemoDb;

function getDb(): DemoDb {
  if (typeof window === 'undefined') return buildInitialDb();
  try {
    const raw = localStorage.getItem(DB_STORAGE_KEY);
    if (raw) return JSON.parse(raw) as DemoDb;
  } catch {
    // ignore
  }
  const initial = buildInitialDb();
  if (typeof window !== 'undefined') {
    localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(initial));
  }
  return initial;
}

function saveDb(db: DemoDb) {
  if (typeof window !== 'undefined') {
    localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(db));
  }
}

export function setDemoCookie(role: UserRole | null, userId: string | null) {
  if (typeof document === 'undefined') return;
  if (!role || !userId) {
    document.cookie = 'demo_role=; path=/; max-age=0';
    document.cookie = 'demo_user_id=; path=/; max-age=0';
  } else {
    document.cookie = `demo_role=${role}; path=/; max-age=86400`;
    document.cookie = `demo_user_id=${userId}; path=/; max-age=86400`;
  }
}

function getCookieValue(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(new RegExp(`(^| )${name}=([^;]+)`));
  return match ? decodeURIComponent(match[2]) : null;
}

class DemoQueryBuilder {
  private table: TableName;
  private filters: Array<(row: Record<string, unknown>) => boolean> = [];
  private orderBy: { col: string; asc: boolean } | null = null;
  private limitNum: number | null = null;
  private isSingle = false;
  private isHead = false;
  private selectClause = '*';
  private operation: 'select' | 'insert' | 'update' | 'upsert' | 'delete' = 'select';
  private payload: unknown = null;

  constructor(table: TableName) {
    this.table = table;
  }

  select(columns = '*', opts?: { count?: 'exact'; head?: boolean }) {
    this.selectClause = columns;
    if (opts?.head) this.isHead = true;
    return this;
  }

  insert(rows: Record<string, unknown> | Record<string, unknown>[]) {
    this.operation = 'insert';
    this.payload = Array.isArray(rows) ? rows : [rows];
    return this;
  }

  update(vals: Record<string, unknown>) {
    this.operation = 'update';
    this.payload = vals;
    return this;
  }

  upsert(rows: Record<string, unknown> | Record<string, unknown>[], _opts?: { onConflict?: string }) {
    this.operation = 'upsert';
    this.payload = Array.isArray(rows) ? rows : [rows];
    return this;
  }

  delete() {
    this.operation = 'delete';
    return this;
  }

  eq(col: string, val: unknown) {
    this.filters.push((r) => r[col] === val);
    return this;
  }

  in(col: string, vals: unknown[]) {
    this.filters.push((r) => vals.includes(r[col]));
    return this;
  }

  gte(col: string, val: string | number) {
    this.filters.push((r) => String(r[col] ?? '') >= String(val));
    return this;
  }

  lt(col: string, val: string | number) {
    this.filters.push((r) => String(r[col] ?? '') < String(val));
    return this;
  }

  order(col: string, opts?: { ascending?: boolean }) {
    this.orderBy = { col, asc: opts?.ascending ?? true };
    return this;
  }

  limit(n: number) {
    this.limitNum = n;
    return this;
  }

  single() {
    this.isSingle = true;
    return this;
  }

  private enrichRow(row: Record<string, unknown>, db: DemoDb): Record<string, unknown> {
    const out = { ...row };
    if (this.selectClause.includes('plan:plans') && out.plan_id) {
      out.plan = db.plans.find((p) => p.id === out.plan_id) || null;
    }
    if (this.selectClause.includes('member:users') && out.member_id) {
      out.member = db.users.find((u) => u.id === out.member_id) || null;
    }
    if (this.selectClause.includes('trainer:users') && out.trainer_id) {
      out.trainer = db.users.find((u) => u.id === out.trainer_id) || null;
    }
    if (this.selectClause.includes('memberships') && this.table === 'users') {
      out.memberships = db.memberships
        .filter((m) => m.member_id === out.id)
        .map((m) => ({
          ...m,
          plan: db.plans.find((p) => p.id === m.plan_id) || null,
        }));
    }
    return out;
  }

  async execute(): Promise<{ data: unknown; error: null | { message: string }; count?: number }> {
    const db = getDb();
    const list = db[this.table] as Record<string, unknown>[];

    if (this.operation === 'insert') {
      const items = (this.payload as Record<string, unknown>[]).map((item) => ({
        id: item.id || `${this.table}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        created_at: item.created_at || new Date().toISOString(),
        ...item,
      }));
      list.push(...items);
      saveDb(db);
      return { data: this.isSingle ? items[0] : items, error: null };
    }

    if (this.operation === 'upsert') {
      const items = this.payload as Record<string, unknown>[];
      for (const item of items) {
        const idx = list.findIndex((r) => (item.id && r.id === item.id) || (item.member_id && r.member_id === item.member_id && this.table === 'diet_plans'));
        if (idx >= 0) {
          list[idx] = { ...list[idx], ...item };
        } else {
          list.push({
            id: item.id || `${this.table}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            created_at: new Date().toISOString(),
            ...item,
          });
        }
      }
      saveDb(db);
      return { data: items, error: null };
    }

    if (this.operation === 'update') {
      const vals = this.payload as Record<string, unknown>;
      const updated: Record<string, unknown>[] = [];
      for (let i = 0; i < list.length; i++) {
        if (this.filters.every((fn) => fn(list[i]))) {
          list[i] = { ...list[i], ...vals };
          updated.push(list[i]);
        }
      }
      saveDb(db);
      return { data: this.isSingle ? updated[0] || null : updated, error: null };
    }

    if (this.operation === 'delete') {
      const remaining = list.filter((r) => !this.filters.every((fn) => fn(r)));
      (db[this.table] as unknown) = remaining;
      saveDb(db);
      return { data: null, error: null };
    }

    let results = list.filter((r) => this.filters.every((fn) => fn(r))).map((r) => this.enrichRow(r, db));

    if (this.orderBy) {
      const { col, asc } = this.orderBy;
      results.sort((a, b) => {
        const av = String(a[col] ?? '');
        const bv = String(b[col] ?? '');
        return asc ? av.localeCompare(bv) : bv.localeCompare(av);
      });
    }

    const totalCount = results.length;
    if (this.limitNum !== null) {
      results = results.slice(0, this.limitNum);
    }

    if (this.isHead) {
      return { data: null, count: totalCount, error: null };
    }

    if (this.isSingle) {
      return { data: results[0] || null, error: null, count: totalCount };
    }

    return { data: results, error: null, count: totalCount };
  }

  then<TResult1 = { data: unknown; error: null | { message: string }; count?: number }>(
    onfulfilled?: ((value: { data: unknown; error: null | { message: string }; count?: number }) => TResult1 | PromiseLike<TResult1>) | null
  ) {
    return this.execute().then(onfulfilled);
  }
}

export function createDemoClient() {
  return {
    from(table: TableName) {
      return new DemoQueryBuilder(table);
    },
    auth: {
      async signInWithOtp({ phone }: { phone: string }) {
        if (!phone.startsWith('+91') || phone.length < 13) {
          return { data: null, error: { message: 'Invalid Indian phone number' } };
        }
        return { data: { user: null }, error: null };
      },
      async verifyOtp({ phone, token }: { phone: string; token: string; type?: string }) {
        if (token.length !== 4) {
          return { data: { user: null, session: null }, error: { message: 'Invalid 4-digit OTP' } };
        }
        const db = getDb();
        const existing = db.users.find((u) => u.phone === phone);
        const userId = existing?.id || `demo-${phone.replace(/\D/g, '').slice(-10)}`;
        const role = (existing?.role || 'member') as UserRole;
        setDemoCookie(role, userId);
        return {
          data: {
            user: { id: userId, phone, user_metadata: { role, full_name: existing?.full_name || 'Member' } },
            session: { access_token: `demo-token-${userId}` },
          },
          error: null,
        };
      },
      async getUser() {
        const userId = getCookieValue('demo_user_id');
        const role = getCookieValue('demo_role') as UserRole | null;
        if (!userId || !role) return { data: { user: null }, error: null };
        const db = getDb();
        const found = db.users.find((u) => u.id === userId);
        return {
          data: {
            user: {
              id: userId,
              phone: found?.phone || '',
              user_metadata: { role, full_name: found?.full_name || 'User' },
            },
          },
          error: null,
        };
      },
      async updateUser({ data }: { data: { role?: UserRole; full_name?: string } }) {
        const userId = getCookieValue('demo_user_id');
        if (data.role && userId) {
          setDemoCookie(data.role, userId);
        }
        return { data: { user: { id: userId, user_metadata: data } }, error: null };
      },
      async signOut() {
        setDemoCookie(null, null);
        return { error: null };
      },
    },
  };
}

