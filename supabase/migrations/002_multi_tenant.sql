-- Multi-Tenant Migration: Add gyms table and gym_id to all operational tables
-- Run this in Supabase SQL Editor

-- 1. Create gyms master table
CREATE TABLE IF NOT EXISTS gyms (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  slug TEXT UNIQUE NOT NULL,
  gym_name TEXT NOT NULL,
  tagline TEXT,
  logo_url TEXT,
  primary_color TEXT DEFAULT '#059669',
  accent_color TEXT DEFAULT '#f59e0b',
  upi_id TEXT,
  owner_phone TEXT,
  reception_whatsapp TEXT,
  address TEXT,
  google_sheet_id TEXT,
  google_sheet_sync_enabled BOOLEAN DEFAULT false,
  last_sheet_sync_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Add gym_id to users table
ALTER TABLE users ADD COLUMN IF NOT EXISTS gym_id UUID REFERENCES gyms(id) ON DELETE CASCADE;
-- Make gym_id NOT NULL after backfilling (for existing data, use a default gym)
-- UPDATE users SET gym_id = (SELECT id FROM gyms LIMIT 1) WHERE gym_id IS NULL;
-- ALTER TABLE users ALTER COLUMN gym_id SET NOT NULL;

-- 3. Add gym_id to plans table
ALTER TABLE plans ADD COLUMN IF NOT EXISTS gym_id UUID REFERENCES gyms(id) ON DELETE CASCADE;

-- 4. Add gym_id to memberships table
ALTER TABLE memberships ADD COLUMN IF NOT EXISTS gym_id UUID REFERENCES gyms(id) ON DELETE CASCADE;

-- 5. Add gym_id to attendance table
ALTER TABLE attendance ADD COLUMN IF NOT EXISTS gym_id UUID REFERENCES gyms(id) ON DELETE CASCADE;

-- 6. Add gym_id to workouts table
ALTER TABLE workouts ADD COLUMN IF NOT EXISTS gym_id UUID REFERENCES gyms(id) ON DELETE CASCADE;

-- 7. Add gym_id to diet_plans table
ALTER TABLE diet_plans ADD COLUMN IF NOT EXISTS gym_id UUID REFERENCES gyms(id) ON DELETE CASCADE;

-- 8. Update uniqueness constraints to be scoped per gym
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_phone_key;
ALTER TABLE users ADD CONSTRAINT users_gym_phone_unique UNIQUE (gym_id, phone);

-- 9. Create indexes for gym_id
CREATE INDEX IF NOT EXISTS idx_users_gym ON users(gym_id);
CREATE INDEX IF NOT EXISTS idx_plans_gym ON plans(gym_id);
CREATE INDEX IF NOT EXISTS idx_memberships_gym ON memberships(gym_id);
CREATE INDEX IF NOT EXISTS idx_attendance_gym ON attendance(gym_id);
CREATE INDEX IF NOT EXISTS idx_workouts_gym ON workouts(gym_id);
CREATE INDEX IF NOT EXISTS idx_diet_plans_gym ON diet_plans(gym_id);

-- 10. Enable RLS on gyms table
ALTER TABLE gyms ENABLE ROW LEVEL SECURITY;

-- 11. Create function to get current user's gym_id
CREATE OR REPLACE FUNCTION current_user_gym_id()
RETURNS UUID AS $$
  SELECT gym_id FROM users WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER;

-- 12. RLS policies for gyms table
CREATE POLICY "Gym owners can view own gym" ON gyms
  FOR SELECT USING (id = current_user_gym_id());

CREATE POLICY "Malik can update own gym" ON gyms
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role = 'malik' AND u.gym_id = gyms.id
    )
  );

-- 13. RLS policies for users table (scoped by gym_id)
DROP POLICY IF EXISTS "Users can view own profile" ON users;
CREATE POLICY "Users can view own profile" ON users
  FOR SELECT USING (auth.uid() = id AND gym_id = current_user_gym_id());

DROP POLICY IF EXISTS "Reception can view all members" ON users;
CREATE POLICY "Reception can view all members" ON users
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role = 'reception' AND u.gym_id = users.gym_id
    )
  );

DROP POLICY IF EXISTS "Trainer can view assigned members" ON users;
CREATE POLICY "Trainer can view assigned members" ON users
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role = 'trainer' AND u.id = users.assigned_trainer_id AND u.gym_id = users.gym_id
    )
  );

DROP POLICY IF EXISTS "Malik can view all users" ON users;
CREATE POLICY "Malik can view all users" ON users
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role = 'malik' AND u.gym_id = users.gym_id
    )
  );

-- 14. RLS policies for plans table
DROP POLICY IF EXISTS "Anyone can view active plans" ON plans;
CREATE POLICY "Anyone can view active plans" ON plans
  FOR SELECT USING (is_active = true AND gym_id = current_user_gym_id());

DROP POLICY IF EXISTS "Malik can manage plans" ON plans;
CREATE POLICY "Malik can manage plans" ON plans
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role = 'malik' AND u.gym_id = plans.gym_id
    )
  );

-- 15. RLS policies for memberships table
DROP POLICY IF EXISTS "Members can view own membership" ON memberships;
CREATE POLICY "Members can view own membership" ON memberships
  FOR SELECT USING (member_id = auth.uid() AND gym_id = current_user_gym_id());

DROP POLICY IF EXISTS "Reception can manage memberships" ON memberships;
CREATE POLICY "Reception can manage memberships" ON memberships
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role = 'reception' AND u.gym_id = memberships.gym_id
    )
  );

DROP POLICY IF EXISTS "Malik can view all memberships" ON memberships;
CREATE POLICY "Malik can view all memberships" ON memberships
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role = 'malik' AND u.gym_id = memberships.gym_id
    )
  );

-- 16. RLS policies for attendance table
DROP POLICY IF EXISTS "Members can view own attendance" ON attendance;
CREATE POLICY "Members can view own attendance" ON attendance
  FOR SELECT USING (member_id = auth.uid() AND gym_id = current_user_gym_id());

DROP POLICY IF EXISTS "Members can insert own attendance" ON attendance;
CREATE POLICY "Members can insert own attendance" ON attendance
  FOR INSERT WITH CHECK (member_id = auth.uid() AND gym_id = current_user_gym_id());

DROP POLICY IF EXISTS "Reception can view all attendance" ON attendance;
CREATE POLICY "Reception can view all attendance" ON attendance
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role = 'reception' AND u.gym_id = attendance.gym_id
    )
  );

DROP POLICY IF EXISTS "Reception can insert attendance" ON attendance;
CREATE POLICY "Reception can insert attendance" ON attendance
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role = 'reception' AND u.gym_id = attendance.gym_id
    )
  );

DROP POLICY IF EXISTS "Malik can view all attendance" ON attendance;
CREATE POLICY "Malik can view all attendance" ON attendance
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role = 'malik' AND u.gym_id = attendance.gym_id
    )
  );

-- 17. RLS policies for workouts table
DROP POLICY IF EXISTS "Members can view own workouts" ON workouts;
CREATE POLICY "Members can view own workouts" ON workouts
  FOR SELECT USING (member_id = auth.uid() AND gym_id = current_user_gym_id());

DROP POLICY IF EXISTS "Trainers can manage assigned member workouts" ON workouts;
CREATE POLICY "Trainers can manage assigned member workouts" ON workouts
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role = 'trainer' AND u.id = workouts.trainer_id AND u.gym_id = workouts.gym_id
    )
  );

DROP POLICY IF EXISTS "Malik can view all workouts" ON workouts;
CREATE POLICY "Malik can view all workouts" ON workouts
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role = 'malik' AND u.gym_id = workouts.gym_id
    )
  );

-- 18. RLS policies for diet_plans table
DROP POLICY IF EXISTS "Members can view own diet plans" ON diet_plans;
CREATE POLICY "Members can view own diet plans" ON diet_plans
  FOR SELECT USING (member_id = auth.uid() AND gym_id = current_user_gym_id());

DROP POLICY IF EXISTS "Trainers can manage assigned member diet plans" ON diet_plans;
CREATE POLICY "Trainers can manage assigned member diet plans" ON diet_plans
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role = 'trainer' AND u.id = diet_plans.trainer_id AND u.gym_id = diet_plans.gym_id
    )
  );

DROP POLICY IF EXISTS "Malik can view all diet plans" ON diet_plans;
CREATE POLICY "Malik can view all diet plans" ON diet_plans
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role = 'malik' AND u.gym_id = diet_plans.gym_id
    )
  );

-- 19. Trigger for gyms updated_at
CREATE TRIGGER update_gyms_updated_at BEFORE UPDATE ON gyms
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 20. Realtime publication for gyms
ALTER PUBLICATION supabase_realtime ADD TABLE gyms;
