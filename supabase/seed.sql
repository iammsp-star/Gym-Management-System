-- Aapka Gym Seed Data
-- Run this AFTER schema.sql in Supabase SQL Editor

-- Clear existing data (optional - comment out if you want to keep data)
-- TRUNCATE TABLE attendance, workouts, diet_plans, memberships, users, plans RESTART IDENTITY CASCADE;

-- 1. Insert Plans
INSERT INTO plans (id, name, duration_days, price_inr, features, badge_text, is_active) VALUES
  ('11111111-1111-1111-1111-111111111111', '1 Mahina', 30, 1500, '["Gym + Cardio Access", "Free Diet Plan", "Trainer Support", "QR Entry", "Locker Access"]', NULL, true),
  ('22222222-2222-2222-2222-222222222222', '3 Mahine', 90, 3999, '["Gym + Cardio Access", "Free Diet Plan", "Trainer Support", "QR Entry", "Locker Access", "Monthly Body Analysis", "Guest Pass (2/month)"]', 'POPULAR', true),
  ('33333333-3333-3333-3333-333333333333', '12 Mahine', 365, 12999, '["Gym + Cardio Access", "Free Diet Plan", "Trainer Support", "QR Entry", "Locker Access", "Monthly Body Analysis", "Guest Pass (4/month)", "Free Protein Shake (Daily)", "Priority Booking", "Annual Health Checkup"]', '2 mahine free', true);

-- 2. Insert Users (Malik, Reception, Trainers, Members)
-- Password for all: "123456" (handled by Supabase Auth)
-- We'll insert users that match the auth.users created via signup

-- Malik/Owner
INSERT INTO users (id, full_name, phone, role, goal, current_weight_kg, streak_count, created_at) VALUES
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Rajesh Kumar', '+919876543210', 'malik', 'fitness', 80.5, 0, NOW() - INTERVAL '6 months');

-- Receptionists
INSERT INTO users (id, full_name, phone, role, goal, current_weight_kg, streak_count, created_at) VALUES
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Priya Sharma', '+919876543211', 'reception', 'fitness', 58.0, 0, NOW() - INTERVAL '4 months'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'Amit Singh', '+919876543212', 'reception', 'muscle_gain', 75.0, 0, NOW() - INTERVAL '2 months');

-- Trainers
INSERT INTO users (id, full_name, phone, role, goal, current_weight_kg, streak_count, created_at) VALUES
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'R. Singh', '+919876543213', 'trainer', 'muscle_gain', 85.0, 0, NOW() - INTERVAL '5 months'),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'Neha Gupta', '+919876543214', 'trainer', 'fitness', 62.0, 0, NOW() - INTERVAL '3 months'),
  ('ffffffff-ffff-ffff-ffff-ffffffffffff', 'Vikram Patel', '+919876543215', 'trainer', 'fat_loss', 78.0, 0, NOW() - INTERVAL '1 month');

-- Members (assigned to trainers)
INSERT INTO users (id, full_name, phone, role, assigned_trainer_id, goal, current_weight_kg, streak_count, last_visit_at, created_at) VALUES
  -- Trainer R. Singh's members
  ('11111111-2222-3333-4444-555555555555', 'Rahul S.', '+919876543220', 'member', 'dddddddd-dddd-dddd-dddd-dddddddddddd', 'muscle_gain', 72.5, 12, NOW() - INTERVAL '1 day', NOW() - INTERVAL '3 months'),
  ('22222222-3333-4444-5555-666666666666', 'Arjun M.', '+919876543221', 'member', 'dddddddd-dddd-dddd-dddd-dddddddddddd', 'muscle_gain', 68.0, 8, NOW() - INTERVAL '2 days', NOW() - INTERVAL '2 months'),
  ('33333333-4444-5555-6666-777777777777', 'Karan P.', '+919876543222', 'member', 'dddddddd-dddd-dddd-dddd-dddddddddddd', 'fitness', 75.0, 5, NOW() - INTERVAL '1 day', NOW() - INTERVAL '1 month'),
  ('44444444-5555-6666-7777-888888888888', 'Rohit K.', '+919876543223', 'member', 'dddddddd-dddd-dddd-dddd-dddddddddddd', 'muscle_gain', 70.0, 15, NOW() - INTERVAL '3 hours', NOW() - INTERVAL '4 months'),
  
  -- Trainer Neha Gupta's members
  ('55555555-6666-7777-8888-999999999999', 'Priya K.', '+919876543224', 'member', 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'fat_loss', 65.0, 20, NOW() - INTERVAL '4 hours', NOW() - INTERVAL '5 months'),
  ('66666666-7777-8888-9999-000000000000', 'Anjali R.', '+919876543225', 'member', 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'fat_loss', 72.0, 7, NOW() - INTERVAL '1 day', NOW() - INTERVAL '3 months'),
  ('77777777-8888-9999-0000-111111111111', 'Sneha T.', '+919876543226', 'member', 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'fitness', 58.0, 14, NOW() - INTERVAL '5 hours', NOW() - INTERVAL '2 months'),
  ('88888888-9999-0000-1111-222222222222', 'Kavya S.', '+919876543227', 'member', 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'fat_loss', 68.0, 3, NOW() - INTERVAL '2 days', NOW() - INTERVAL '1 month'),
  
  -- Trainer Vikram Patel's members
  ('99999999-0000-1111-2222-333333333333', 'Amit D.', '+919876543228', 'member', 'ffffffff-ffff-ffff-ffff-ffffffffffff', 'fat_loss', 85.0, 10, NOW() - INTERVAL '6 hours', NOW() - INTERVAL '2 months'),
  ('00000000-1111-2222-3333-444444444444', 'Suresh K.', '+919876543229', 'member', 'ffffffff-ffff-ffff-ffff-ffffffffffff', 'muscle_gain', 78.0, 6, NOW() - INTERVAL '1 day', NOW() - INTERVAL '1 month'),
  ('11111111-3333-4444-5555-666666666666', 'Deepak M.', '+919876543230', 'member', 'ffffffff-ffff-ffff-ffff-ffffffffffff', 'fitness', 72.0, 2, NOW() - INTERVAL '3 days', NOW() - INTERVAL '2 weeks'),
  ('22222222-4444-5555-6666-777777777777', 'Ravi S.', '+919876543231', 'member', 'ffffffff-ffff-ffff-ffff-ffffffffffff', 'fat_loss', 80.0, 0, NOW() - INTERVAL '10 days', NOW() - INTERVAL '3 weeks'),

  -- Unassigned members
  ('33333333-5555-6666-7777-888888888888', 'Meera J.', '+919876543232', 'member', NULL, 'fitness', 55.0, 4, NOW() - INTERVAL '1 day', NOW() - INTERVAL '1 month'),
  ('44444444-6666-7777-8888-999999999999', 'Pooja L.', '+919876543233', 'member', NULL, 'fat_loss', 62.0, 1, NOW() - INTERVAL '2 days', NOW() - INTERVAL '2 weeks'),
  ('55555555-7777-8888-9999-000000000000', 'Neha R.', '+919876543234', 'member', NULL, 'muscle_gain', 58.0, 9, NOW() - INTERVAL '5 hours', NOW() - INTERVAL '3 weeks');

-- 3. Insert Memberships (active, expiring soon, expired)
-- Active memberships
INSERT INTO memberships (id, member_id, plan_id, start_date, end_date, status, amount_paid, pending_amount, payment_mode, created_at) VALUES
  -- Rahul - 3 month plan, active
  ('aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee', '11111111-2222-3333-4444-555555555555', '22222222-2222-2222-2222-222222222222', CURRENT_DATE - INTERVAL '30 days', CURRENT_DATE + INTERVAL '60 days', 'active', 3999, 0, 'UPI', NOW() - INTERVAL '30 days'),
  -- Arjun - 1 month plan, active
  ('bbbbbbbb-cccc-dddd-eeee-ffffffffffff', '22222222-3333-4444-5555-666666666666', '11111111-1111-1111-1111-111111111111', CURRENT_DATE - INTERVAL '15 days', CURRENT_DATE + INTERVAL '15 days', 'active', 1500, 0, 'Cash', NOW() - INTERVAL '15 days'),
  -- Karan - 12 month plan, active
  ('cccccccc-dddd-eeee-ffff-aaaaaaaaaaaa', '33333333-4444-5555-6666-777777777777', '33333333-3333-3333-3333-333333333333', CURRENT_DATE - INTERVAL '20 days', CURRENT_DATE + INTERVAL '345 days', 'active', 12999, 0, 'UPI', NOW() - INTERVAL '20 days'),
  -- Rohit - 3 month plan, active
  ('dddddddd-eeee-ffff-aaaa-bbbbbbbbbbbb', '44444444-5555-6666-7777-888888888888', '22222222-2222-2222-2222-222222222222', CURRENT_DATE - INTERVAL '60 days', CURRENT_DATE + INTERVAL '30 days', 'active', 3999, 0, 'UPI', NOW() - INTERVAL '60 days'),
  -- Priya - 12 month plan, active
  ('eeeeeeee-ffff-aaaa-bbbb-cccccccccccc', '55555555-6666-7777-8888-999999999999', '33333333-3333-3333-3333-333333333333', CURRENT_DATE - INTERVAL '90 days', CURRENT_DATE + INTERVAL '275 days', 'active', 12999, 0, 'UPI', NOW() - INTERVAL '90 days'),
  -- Anjali - 3 month plan, active
  ('ffffffff-aaaa-bbbb-cccc-dddddddddddd', '66666666-7777-8888-9999-000000000000', '22222222-2222-2222-2222-222222222222', CURRENT_DATE - INTERVAL '40 days', CURRENT_DATE + INTERVAL '50 days', 'active', 3999, 0, 'Cash', NOW() - INTERVAL '40 days'),
  -- Sneha - 1 month plan, active
  ('aaaaaaaa-cccc-dddd-eeee-ffffffffffff', '77777777-8888-9999-0000-111111111111', '11111111-1111-1111-1111-111111111111', CURRENT_DATE - INTERVAL '10 days', CURRENT_DATE + INTERVAL '20 days', 'active', 1500, 0, 'UPI', NOW() - INTERVAL '10 days'),
  -- Kavya - 3 month plan, active
  ('bbbbbbbb-dddd-eeee-ffff-aaaaaaaaaaaa', '88888888-9999-0000-1111-222222222222', '22222222-2222-2222-2222-222222222222', CURRENT_DATE - INTERVAL '5 days', CURRENT_DATE + INTERVAL '85 days', 'active', 3999, 0, 'Cash', NOW() - INTERVAL '5 days'),
  -- Amit - 12 month plan, active
  ('cccccccc-eeee-ffff-aaaa-bbbbbbbbbbbb', '99999999-0000-1111-2222-333333333333', '33333333-3333-3333-3333-333333333333', CURRENT_DATE - INTERVAL '30 days', CURRENT_DATE + INTERVAL '335 days', 'active', 12999, 0, 'UPI', NOW() - INTERVAL '30 days'),
  -- Suresh - 1 month plan, active
  ('dddddddd-ffff-aaaa-bbbb-cccccccccccc', '00000000-1111-2222-3333-444444444444', '11111111-1111-1111-1111-111111111111', CURRENT_DATE - INTERVAL '20 days', CURRENT_DATE + INTERVAL '10 days', 'active', 1500, 0, 'UPI', NOW() - INTERVAL '20 days'),

  -- Expiring soon (within 7 days)
  ('eeeeeeee-aaaa-bbbb-cccc-dddddddddddd', '11111111-3333-4444-5555-666666666666', '11111111-1111-1111-1111-111111111111', CURRENT_DATE - INTERVAL '25 days', CURRENT_DATE + INTERVAL '5 days', 'expiring_soon', 1500, 0, 'Cash', NOW() - INTERVAL '25 days'),
  ('ffffffff-bbbb-cccc-dddd-eeeeeeeeeeee', '22222222-4444-5555-6666-777777777777', '22222222-2222-2222-2222-222222222222', CURRENT_DATE - INTERVAL '85 days', CURRENT_DATE + INTERVAL '5 days', 'expiring_soon', 3999, 0, 'UPI', NOW() - INTERVAL '85 days'),
  ('aaaaaaaa-dddd-eeee-ffff-bbbbbbbbbbbb', '33333333-5555-6666-7777-888888888888', '11111111-1111-1111-1111-111111111111', CURRENT_DATE - INTERVAL '20 days', CURRENT_DATE + INTERVAL '10 days', 'expiring_soon', 1500, 0, 'Cash', NOW() - INTERVAL '20 days'),
  ('bbbbbbbb-eeee-ffff-aaaa-cccccccccccc', '44444444-6666-7777-8888-999999999999', '22222222-2222-2222-2222-222222222222', CURRENT_DATE - INTERVAL '80 days', CURRENT_DATE + INTERVAL '10 days', 'expiring_soon', 3999, 0, 'UPI', NOW() - INTERVAL '80 days'),
  ('cccccccc-ffff-aaaa-bbbb-dddddddddddd', '55555555-7777-8888-9999-000000000000', '11111111-1111-1111-1111-111111111111', CURRENT_DATE - INTERVAL '15 days', CURRENT_DATE + INTERVAL '15 days', 'expiring_soon', 1500, 0, 'Cash', NOW() - INTERVAL '15 days'),

  -- Expired
  ('dddddddd-aaaa-bbbb-cccc-eeeeeeeeeeee', '22222222-4444-5555-6666-777777777777', '11111111-1111-1111-1111-111111111111', CURRENT_DATE - INTERVAL '40 days', CURRENT_DATE - INTERVAL '10 days', 'expired', 1500, 0, 'Cash', NOW() - INTERVAL '40 days');

-- 4. Insert Attendance (last 7 days + today)
-- Today's attendance
INSERT INTO attendance (id, member_id, check_in_time, batch, method) VALUES
  -- Morning batch (before 12 PM)
  (uuid_generate_v4(), '11111111-2222-3333-4444-555555555555', NOW() - INTERVAL '4 hours', 'Morning', 'QR'),
  (uuid_generate_v4(), '44444444-5555-6666-7777-888888888888', NOW() - INTERVAL '3 hours', 'Morning', 'QR'),
  (uuid_generate_v4(), '55555555-6666-7777-8888-999999999999', NOW() - INTERVAL '4 hours', 'Morning', 'QR'),
  (uuid_generate_v4(), '77777777-8888-9999-0000-111111111111', NOW() - INTERVAL '5 hours', 'Morning', 'QR'),
  (uuid_generate_v4(), '99999999-0000-1111-2222-333333333333', NOW() - INTERVAL '6 hours', 'Morning', 'QR'),
  (uuid_generate_v4(), '00000000-1111-2222-3333-444444444444', NOW() - INTERVAL '3 hours', 'Morning', 'Manual'),
  (uuid_generate_v4(), '33333333-5555-6666-7777-888888888888', NOW() - INTERVAL '2 hours', 'Morning', 'QR'),
  (uuid_generate_v4(), '55555555-7777-8888-9999-000000000000', NOW() - INTERVAL '5 hours', 'Morning', 'QR'),
  
  -- Evening batch (after 12 PM)
  (uuid_generate_v4(), '22222222-3333-4444-5555-666666666666', NOW() - INTERVAL '2 hours', 'Evening', 'QR'),
  (uuid_generate_v4(), '33333333-4444-5555-6666-777777777777', NOW() - INTERVAL '1 hour', 'Evening', 'QR'),
  (uuid_generate_v4(), '66666666-7777-8888-9999-000000000000', NOW() - INTERVAL '1 hour', 'Evening', 'QR'),
  (uuid_generate_v4(), '88888888-9999-0000-1111-222222222222', NOW() - INTERVAL '2 hours', 'Evening', 'Manual'),
  (uuid_generate_v4(), '11111111-3333-4444-5555-666666666666', NOW() - INTERVAL '3 hours', 'Evening', 'QR'),
  (uuid_generate_v4(), '44444444-6666-7777-8888-999999999999', NOW() - INTERVAL '2 hours', 'Evening', 'QR');

-- Past 6 days attendance (for trend chart)
DO $$
DECLARE
  member_ids UUID[] := ARRAY[
    '11111111-2222-3333-4444-555555555555',
    '22222222-3333-4444-5555-666666666666',
    '33333333-4444-5555-6666-777777777777',
    '44444444-5555-6666-7777-888888888888',
    '55555555-6666-7777-8888-999999999999',
    '66666666-7777-8888-9999-000000000000',
    '77777777-8888-9999-0000-111111111111',
    '88888888-9999-0000-1111-222222222222',
    '99999999-0000-1111-2222-333333333333',
    '00000000-1111-2222-3333-444444444444',
    '11111111-3333-4444-5555-666666666666',
    '33333333-5555-6666-7777-888888888888',
    '55555555-7777-8888-9999-000000000000'
  ];
  i INTEGER;
  day_offset INTEGER;
  checkin_time TIMESTAMPTZ;
  batch TEXT;
BEGIN
  FOR day_offset IN 1..6 LOOP
    FOR i IN 1..array_length(member_ids, 1) LOOP
      -- 70% chance of attendance each day
      IF random() < 0.7 THEN
        checkin_time := (CURRENT_DATE - day_offset)::TIMESTAMPTZ + 
          (CASE WHEN random() < 0.6 THEN '06:00'::INTERVAL ELSE '18:00'::INTERVAL END) +
          (random() * INTERVAL '2 hours');
        batch := CASE WHEN EXTRACT(HOUR FROM checkin_time) < 12 THEN 'Morning' ELSE 'Evening' END;
        
        INSERT INTO attendance (member_id, check_in_time, batch, method)
        VALUES (member_ids[i], checkin_time, batch, CASE WHEN random() < 0.9 THEN 'QR' ELSE 'Manual' END);
      END IF;
    END LOOP;
  END LOOP;
END $$;

-- 5. Insert Workouts (today's workouts for each member)
INSERT INTO workouts (id, member_id, trainer_id, title, scheduled_date, exercises) VALUES
  -- Rahul (Trainer R. Singh) - Chest + Triceps
  (uuid_generate_v4(), '11111111-2222-3333-4444-555555555555', 'dddddddd-dddd-dddd-dddd-dddddddddddd', 'Chest + Triceps', CURRENT_DATE, '[
    {"name": "Bench Press", "sets": 4, "reps": "10-12", "video_url": "https://youtube.com/bench-press", "completed": false},
    {"name": "Incline Dumbbell Press", "sets": 3, "reps": "10-12", "video_url": "https://youtube.com/incline-db-press", "completed": false},
    {"name": "Cable Flyes", "sets": 3, "reps": "12-15", "video_url": "https://youtube.com/cable-flyes", "completed": false},
    {"name": "Tricep Pushdowns", "sets": 4, "reps": "12-15", "video_url": "https://youtube.com/tricep-pushdown", "completed": false},
    {"name": "Overhead Tricep Extension", "sets": 3, "reps": "10-12", "video_url": "https://youtube.com/overhead-tricep", "completed": false}
  ]'::jsonb),
  
  -- Arjun (Trainer R. Singh) - Back + Biceps
  (uuid_generate_v4(), '22222222-3333-4444-5555-666666666666', 'dddddddd-dddd-dddd-dddd-dddddddddddd', 'Back + Biceps', CURRENT_DATE, '[
    {"name": "Pull-ups", "sets": 4, "reps": "8-10", "video_url": "https://youtube.com/pullups", "completed": false},
    {"name": "Bent Over Rows", "sets": 4, "reps": "10-12", "video_url": "https://youtube.com/bent-over-rows", "completed": false},
    {"name": "Lat Pulldowns", "sets": 3, "reps": "12-15", "video_url": "https://youtube.com/lat-pulldown", "completed": false},
    {"name": "Barbell Curls", "sets": 3, "reps": "10-12", "video_url": "https://youtube.com/barbell-curls", "completed": false},
    {"name": "Hammer Curls", "sets": 3, "reps": "12-15", "video_url": "https://youtube.com/hammer-curls", "completed": false}
  ]'::jsonb),
  
  -- Priya (Trainer Neha Gupta) - HIIT Cardio
  (uuid_generate_v4(), '55555555-6666-7777-8888-999999999999', 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'HIIT Cardio + Core', CURRENT_DATE, '[
    {"name": "Burpees", "sets": 4, "reps": "30 sec", "video_url": "https://youtube.com/burpees", "completed": false},
    {"name": "Mountain Climbers", "sets": 4, "reps": "30 sec", "video_url": "https://youtube.com/mountain-climbers", "completed": false},
    {"name": "Jump Squats", "sets": 3, "reps": "30 sec", "video_url": "https://youtube.com/jump-squats", "completed": false},
    {"name": "Plank", "sets": 3, "reps": "45 sec", "video_url": "https://youtube.com/plank", "completed": false},
    {"name": "Russian Twists", "sets": 3, "reps": "20 each side", "video_url": "https://youtube.com/russian-twists", "completed": false}
  ]'::jsonb),
  
  -- Amit (Trainer Vikram Patel) - Full Body
  (uuid_generate_v4(), '99999999-0000-1111-2222-333333333333', 'ffffffff-ffff-ffff-ffff-ffffffffffff', 'Full Body Strength', CURRENT_DATE, '[
    {"name": "Squats", "sets": 4, "reps": "10-12", "video_url": "https://youtube.com/squats", "completed": false},
    {"name": "Deadlifts", "sets": 3, "reps": "8-10", "video_url": "https://youtube.com/deadlifts", "completed": false},
    {"name": "Push Press", "sets": 3, "reps": "8-10", "video_url": "https://youtube.com/push-press", "completed": false},
    {"name": "Lunges", "sets": 3, "reps": "12 each leg", "video_url": "https://youtube.com/lunges", "completed": false},
    {"name": "Plank", "sets": 3, "reps": "60 sec", "video_url": "https://youtube.com/plank", "completed": false}
  ]'::jsonb);

-- 6. Insert Diet Plans
INSERT INTO diet_plans (id, member_id, trainer_id, goal_label, total_calories, protein_g, carbs_g, fat_g, meals) VALUES
  -- Rahul - Muscle Gain
  (uuid_generate_v4(), '11111111-2222-3333-4444-555555555555', 'dddddddd-dddd-dddd-dddd-dddddddddddd', 'Muscle Gain', 2800, 180, 300, 75, '[
    {"meal_type": "Breakfast", "items": ["4 Egg whites + 2 whole eggs", "2 slices brown bread", "1 banana", "1 glass milk (200ml)"], "calories": 600},
    {"meal_type": "Lunch", "items": ["150g chicken breast", "200g brown rice", "1 bowl mixed vegetables", "1 bowl dal", "Salad"], "calories": 800},
    {"meal_type": "Snack", "items": ["1 scoop whey protein", "1 apple", "10 almonds"], "calories": 400},
    {"meal_type": "Dinner", "items": ["150g fish/paneer", "2 rotis", "1 bowl sabzi", "1 bowl curd"], "calories": 700},
    {"meal_type": "Pre-bed", "items": ["1 glass milk with 1 scoop casein"], "calories": 300}
  ]'::jsonb),
  
  -- Priya - Fat Loss
  (uuid_generate_v4(), '55555555-6666-7777-8888-999999999999', 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'Fat Loss', 1500, 110, 140, 50, '[
    {"meal_type": "Breakfast", "items": ["2 egg whites + 1 whole egg", "1 slice brown bread", "Green tea"], "calories": 300},
    {"meal_type": "Mid-morning", "items": ["1 apple", "5 almonds"], "calories": 150},
    {"meal_type": "Lunch", "items": ["100g grilled chicken/100g tofu", "100g quinoa/brown rice", "1 bowl stir-fried vegetables", "Salad with lemon"], "calories": 450},
    {"meal_type": "Snack", "items": ["1 cup Greek yogurt", "1 tsp chia seeds"], "calories": 200},
    {"meal_type": "Dinner", "items": ["100g fish/paneer", "1 roti", "1 bowl sautéed greens", "Clear soup"], "calories": 400}
  ]'::jsonb),
  
  -- Amit - Fitness/Maintenance
  (uuid_generate_v4(), '99999999-0000-1111-2222-333333333333', 'ffffffff-ffff-ffff-ffff-ffffffffffff', 'Fitness', 2200, 130, 250, 70, '[
    {"meal_type": "Breakfast", "items": ["3 egg whites + 1 whole egg", "2 rotis", "1 glass milk", "1 fruit"], "calories": 500},
    {"meal_type": "Lunch", "items": ["100g chicken/150g dal", "150g rice", "1 bowl vegetables", "1 bowl curd", "Salad"], "calories": 700},
    {"meal_type": "Snack", "items": ["1 protein shake", "1 banana", "5 walnuts"], "calories": 350},
    {"meal_type": "Dinner", "items": ["100g fish/paneer", "2 rotis", "1 bowl sabzi", "1 bowl dal"], "calories": 650}
  ]'::jsonb);

-- Update user streak counts based on attendance
UPDATE users SET streak_count = (
  SELECT COUNT(DISTINCT DATE(check_in_time)) 
  FROM attendance 
  WHERE attendance.member_id = users.id 
  AND check_in_time >= CURRENT_DATE - INTERVAL '30 days'
) WHERE role = 'member';

-- Update last_visit_at
UPDATE users SET last_visit_at = (
  SELECT MAX(check_in_time) 
  FROM attendance 
  WHERE attendance.member_id = users.id
) WHERE role = 'member';