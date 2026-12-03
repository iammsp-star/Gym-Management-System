# Gym Management System (White-Label Template)

**Live Demo:** https://gym-management-system-demo.vercel.app

Multi-role Gym Management System supporting Member, Reception, Trainer, and Owner (Malik) roles.

## Features

### Multi-Role Access
- **Member** — Track workouts, view diet plans, mark attendance via QR scan, membership status & streak tracking
- **Reception** — Manage check-ins, collect fees, renew memberships, search members
- **Trainer** — Create workout & diet plans, track assigned member progress, view attendance
- **Malik (Owner)** — Full business dashboard, revenue reports, member analytics, staff management, settings

### Aapka Gym Landing Page
- Branded landing page with 4 role selection cards (Member, Reception, Trainer, Malik)
- Instant demo bypass — tap any role to enter the dashboard immediately (no OTP/password friction)
- Hindi & English language support

### White-Label Customization (Malik Settings)
- Gym name, tagline, logo upload, address, phone, email
- Theme colors (primary, accent) with live preview
- UPI ID & WhatsApp Business number configuration
- Dark mode toggle
- Language selection (English / Hindi)

### Google Sheets Member Sync
- Per-gym Google Sheet integration from Malik Settings
- Enable/disable sync toggle with Sheet ID input
- Column format: member_id | full_name | phone | plan_name | start_date | end_date | amount_paid | pending_amount | payment_mode | status
- Sync Now — manual instant sync
- Export current members to Google Sheet format
- Add Member — new rows in Sheet auto-create member + membership
- Update Member — edited rows update database records
- Remove/Deactivate — deleted rows or status=removed soft-delete members
- App-to-Sheet auto-push on member join or fee collection
- Sync log summary (+N added, N updated, N removed)
- Last synced timestamp indicator
- Google Apps Script webhook snippet for real-time push
- Service Account / OAuth credentials support

### Multi-Tenant Data Isolation
- `gyms` master table with slug, branding, UPI, owner phone, Google Sheet config
- `gym_id` foreign key on every operational table (users, plans, memberships, attendance, workouts, diet_plans)
- Scoped uniqueness constraints (e.g., UNIQUE(gym_id, phone))
- Strict Row-Level Security (RLS) policies on all tables
- `current_user_gym_id()` function for tenant resolution
- No cross-gym data leakage at database or API level

### Member Self-Join (Screen 1)
- Plan selection (1 Month, 3 Months, 12 Months)
- Coupon code support
- UPI / Cash payment options
- Terms & conditions acceptance

### QR Attendance (Screen 2)
- QR code scan for check-in
- Streak tracking & weekly tracker
- Batch detection (Morning / Evening)
- Plan expiry alerts with renewal prompt

### Workout Tracking (Screen 3)
- Today's workout view with exercises, sets & reps
- Progress tracking
- Demo video links
- Trainer assignment display

### Member Profile (Screen 4)
- Membership details, plan, validity, status
- Weight & goal tracking
- Streak count
- Attendance history
- Language & logout settings

### Reception Fees Entry (Screen 5)
- Member search (name, phone, ID)
- Plan selection with amount & validity
- Payment mode (Cash / UPI)
- Pending amount tracking
- Receipt generation & WhatsApp send

### Renewal Management (Screen 6)
- Upcoming renewals list
- Filters: All, Today, Tomorrow, This Week
- Days left / expired / expiring soon badges
- Send reminder via WhatsApp (single or bulk)

### Reception Attendance (Screen 7)
- Today's attendance overview
- Total check-ins, morning/evening counts
- Live check-in feed
- PT client badges

### Reception More (Screen 8)
- Additional reception tools & navigation

### Trainer Members (Screen 9)
- Assigned members list with goal, weight change, weekly frequency
- Today's attendance count
- Member detail view

### Trainer Diet Plans (Screen 10)
- Diet plan builder with meal slots (Breakfast, Lunch, Snack, Dinner)
- Calorie, protein, carbs, fat targets
- Quick templates (Fat Loss, Muscle Gain, Maintenance)
- Send plan to member via WhatsApp

### Malik Report (Screen 11)
- Today's fees (Cash / UPI breakdown)
- Total pending, check-ins, new members, renewals
- 7-day attendance trend chart
- Monthly report download

### Absent Members (Malik)
- Active members not seen in 7+ days
- Days absent, last visit, plan end date
- Send retention message via WhatsApp (single or bulk)

### Data Management
- Export all data as JSON backup
- Import data from JSON backup
- Gate check-in QR code generation & download

### PWA Support
- Service worker registration
- Web app manifest
- Offline-capable
- Mobile-first responsive design (375×812 optimized)

### Branding Provider
- gym_settings localStorage persistence
- Theme colors applied to DOM via CSS variables
- Dark mode support
- Logo URL & gym name from config

### Demo Mode
- Activates when NEXT_PUBLIC_DEMO_MODE=true OR Supabase credentials are placeholders
- Demo client with localStorage-backed database
- Pre-seeded demo data (members, plans, memberships, attendance, workouts, diet plans)
- Demo user accounts for all 4 roles
- Cookie-based demo session management

### Security
- No hardcoded secrets in code or git history
- .env files gitignored
- Anon key only in browser (service role never exposed)
- RLS policies on all Supabase tables
- Parameterized queries (no SQL injection)
- React auto-escapes output (no XSS)
- No npm audit vulnerabilities
