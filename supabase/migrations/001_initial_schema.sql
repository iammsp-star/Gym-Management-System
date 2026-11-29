-- Aapka Gym Database Schema (Migration 001)
-- Applies cleanly on a fresh PostgreSQL / Supabase database

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Users table
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  full_name TEXT NOT NULL,
  phone TEXT UNIQUE NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('member', 'reception', 'trainer', 'malik')),
  assigned_trainer_id UUID REFERENCES users(id) ON DELETE SET NULL,
  goal TEXT CHECK (goal IN ('fat_loss', 'muscle_gain', 'fitness')),
  current_weight_kg NUMERIC(5,2),
  streak_count INTEGER DEFAULT 0,
  last_visit_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Plans table
CREATE TABLE plans (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  duration_days INTEGER NOT NULL,
  price_inr INTEGER NOT NULL,
  features JSONB DEFAULT '[]'::jsonb,
  badge_text TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Memberships table
CREATE TABLE memberships (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  member_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  plan_id UUID NOT NULL REFERENCES plans(id) ON DELETE RESTRICT,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'expiring_soon', 'expired')),
  amount_paid INTEGER DEFAULT 0,
  pending_amount INTEGER DEFAULT 0,
  payment_mode TEXT CHECK (payment_mode IN ('UPI', 'Cash')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Attendance table
CREATE TABLE attendance (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  member_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  check_in_time TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  batch TEXT NOT NULL CHECK (batch IN ('Morning', 'Evening')),
  method TEXT NOT NULL DEFAULT 'QR' CHECK (method IN ('QR', 'Manual')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Workouts table
CREATE TABLE workouts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  member_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  trainer_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  title TEXT NOT NULL,
  scheduled_date DATE NOT NULL,
  exercises JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Diet Plans table
CREATE TABLE diet_plans (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  member_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  trainer_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  goal_label TEXT NOT NULL,
  total_calories INTEGER NOT NULL,
  protein_g INTEGER NOT NULL,
  carbs_g INTEGER NOT NULL,
  fat_g INTEGER NOT NULL,
  meals JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_users_phone ON users(phone);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_trainer ON users(assigned_trainer_id);
CREATE INDEX idx_memberships_member ON memberships(member_id);
CREATE INDEX idx_memberships_status ON memberships(status);
CREATE INDEX idx_memberships_end_date ON memberships(end_date);
CREATE INDEX idx_attendance_member ON attendance(member_id);
CREATE INDEX idx_attendance_check_in ON attendance(check_in_time);
CREATE INDEX idx_attendance_date ON attendance(DATE(check_in_time));
CREATE INDEX idx_workouts_member ON workouts(member_id);
CREATE INDEX idx_workouts_trainer ON workouts(trainer_id);
CREATE INDEX idx_workouts_date ON workouts(scheduled_date);
CREATE INDEX idx_diet_plans_member ON diet_plans(member_id);
CREATE INDEX idx_diet_plans_trainer ON diet_plans(trainer_id);

-- Security-definer helper to avoid RLS infinite recursion on users table
CREATE OR REPLACE FUNCTION get_my_role()
RETURNS TEXT AS $$
  SELECT role FROM users WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Row Level Security Policies
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE workouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE diet_plans ENABLE ROW LEVEL SECURITY;

-- Users policies
CREATE POLICY "Users can view own profile" ON users
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON users
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile" ON users
  FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "Reception can view all users" ON users
  FOR SELECT USING (get_my_role() = 'reception');

CREATE POLICY "Trainer can view assigned members" ON users
  FOR SELECT USING (
    get_my_role() = 'trainer' AND assigned_trainer_id = auth.uid()
  );

CREATE POLICY "Malik can manage all users" ON users
  FOR ALL USING (get_my_role() = 'malik');

-- Plans policies
CREATE POLICY "Anyone can view active plans" ON plans
  FOR SELECT USING (is_active = true);

CREATE POLICY "Malik can manage plans" ON plans
  FOR ALL USING (get_my_role() = 'malik');

-- Memberships policies
CREATE POLICY "Members can view own membership" ON memberships
  FOR SELECT USING (member_id = auth.uid());

CREATE POLICY "Members can insert own membership" ON memberships
  FOR INSERT WITH CHECK (member_id = auth.uid());

CREATE POLICY "Trainer can view assigned member memberships" ON memberships
  FOR SELECT USING (
    get_my_role() = 'trainer' AND EXISTS (
      SELECT 1 FROM users u WHERE u.id = memberships.member_id AND u.assigned_trainer_id = auth.uid()
    )
  );

CREATE POLICY "Reception can manage memberships" ON memberships
  FOR ALL USING (get_my_role() = 'reception');

CREATE POLICY "Malik can manage all memberships" ON memberships
  FOR ALL USING (get_my_role() = 'malik');

-- Attendance policies
CREATE POLICY "Members can view own attendance" ON attendance
  FOR SELECT USING (member_id = auth.uid());

CREATE POLICY "Members can insert own attendance" ON attendance
  FOR INSERT WITH CHECK (member_id = auth.uid());

CREATE POLICY "Trainer can view assigned member attendance" ON attendance
  FOR SELECT USING (
    get_my_role() = 'trainer' AND EXISTS (
      SELECT 1 FROM users u WHERE u.id = attendance.member_id AND u.assigned_trainer_id = auth.uid()
    )
  );

CREATE POLICY "Reception can view all attendance" ON attendance
  FOR SELECT USING (get_my_role() = 'reception');

CREATE POLICY "Reception can insert attendance" ON attendance
  FOR INSERT WITH CHECK (get_my_role() = 'reception');

CREATE POLICY "Malik can view all attendance" ON attendance
  FOR SELECT USING (get_my_role() = 'malik');

-- Workouts policies
CREATE POLICY "Members can view own workouts" ON workouts
  FOR SELECT USING (member_id = auth.uid());

CREATE POLICY "Members can update own workout progress" ON workouts
  FOR UPDATE USING (member_id = auth.uid());

CREATE POLICY "Trainers can manage assigned member workouts" ON workouts
  FOR ALL USING (get_my_role() = 'trainer' AND trainer_id = auth.uid());

CREATE POLICY "Malik can view all workouts" ON workouts
  FOR SELECT USING (get_my_role() = 'malik');

-- Diet Plans policies
CREATE POLICY "Members can view own diet plans" ON diet_plans
  FOR SELECT USING (member_id = auth.uid());

CREATE POLICY "Trainers can manage assigned member diet plans" ON diet_plans
  FOR ALL USING (get_my_role() = 'trainer' AND trainer_id = auth.uid());

CREATE POLICY "Malik can view all diet plans" ON diet_plans
  FOR SELECT USING (get_my_role() = 'malik');

-- Triggers for updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_plans_updated_at BEFORE UPDATE ON plans
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_memberships_updated_at BEFORE UPDATE ON memberships
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_workouts_updated_at BEFORE UPDATE ON workouts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_diet_plans_updated_at BEFORE UPDATE ON diet_plans
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to update membership status based on end_date
CREATE OR REPLACE FUNCTION update_membership_status()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.end_date < CURRENT_DATE THEN
    NEW.status = 'expired';
  ELSIF NEW.end_date <= CURRENT_DATE + INTERVAL '7 days' THEN
    NEW.status = 'expiring_soon';
  ELSE
    NEW.status = 'active';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_membership_status_trigger
  BEFORE INSERT OR UPDATE ON memberships
  FOR EACH ROW EXECUTE FUNCTION update_membership_status();

-- Function to auto-calculate batch based on check-in time
CREATE OR REPLACE FUNCTION set_attendance_batch()
RETURNS TRIGGER AS $$
BEGIN
  NEW.batch = CASE
    WHEN EXTRACT(HOUR FROM NEW.check_in_time) < 12 THEN 'Morning'
    ELSE 'Evening'
  END;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_attendance_batch_trigger
  BEFORE INSERT ON attendance
  FOR EACH ROW EXECUTE FUNCTION set_attendance_batch();

-- Realtime publication for live attendance
ALTER PUBLICATION supabase_realtime ADD TABLE attendance;

