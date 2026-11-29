export type UserRole = 'member' | 'reception' | 'trainer' | 'malik';

export type MembershipStatus = 'active' | 'expiring_soon' | 'expired';
export type PaymentMode = 'UPI' | 'Cash';
export type AttendanceMethod = 'QR' | 'Manual';
export type Batch = 'Morning' | 'Evening';
export type Goal = 'fat_loss' | 'muscle_gain' | 'fitness';

export interface User {
  id: string;
  full_name: string;
  phone: string;
  role: UserRole;
  assigned_trainer_id: string | null;
  goal: Goal;
  current_weight_kg: number | null;
  streak_count: number;
  last_visit_at: string | null;
  created_at: string;
}

export interface Plan {
  id: string;
  name: string;
  duration_days: number;
  price_inr: number;
  features: string[];
  badge_text: string | null;
  is_active: boolean;
}

export interface Membership {
  id: string;
  member_id: string;
  plan_id: string;
  start_date: string;
  end_date: string;
  status: MembershipStatus;
  amount_paid: number;
  pending_amount: number;
  payment_mode: PaymentMode;
  plan?: Plan;
  member?: User;
}

export interface Attendance {
  id: string;
  member_id: string;
  check_in_time: string;
  batch: Batch;
  method: AttendanceMethod;
  member?: User;
}

export interface Workout {
  id: string;
  member_id: string;
  trainer_id: string;
  title: string;
  scheduled_date: string;
  exercises: Exercise[];
  member?: User;
  trainer?: User;
}

export interface Exercise {
  name: string;
  sets: number;
  reps: string;
  video_url: string | null;
  completed: boolean;
}

export interface DietPlan {
  id: string;
  member_id: string;
  trainer_id: string;
  goal_label: string;
  total_calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  meals: Meal[];
  member?: User;
  trainer?: User;
}

export interface Meal {
  meal_type: 'Breakfast' | 'Lunch' | 'Snack' | 'Dinner';
  items: string[];
  calories: number;
}

export interface DailyReport {
  total_collection: number;
  cash_collection: number;
  upi_collection: number;
  pending_amount: number;
  total_checkins: number;
  morning_checkins: number;
  evening_checkins: number;
  new_members: number;
  renewals: number;
  attendance_trend: { day: string; count: number }[];
}

export interface AbsentMember {
  id: string;
  full_name: string;
  phone: string;
  days_absent: number;
  last_visit_at: string;
  end_date: string;
}

export interface Language {
  code: 'en' | 'hi';
  label: string;
  nativeLabel: string;
}