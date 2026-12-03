# Gym Management System (White-Label Template)

**Live Demo:** https://gym-management-system-demo.vercel.app

Owner-only Gym Management System with multi-tenant data isolation and Google Sheets sync.

## Features

### Owner Dashboard
- Daily overview: total active members, expiring-soon count, expired count
- Today's fee collection (Cash + UPI), pending fees
- Quick-action alert banner for members expiring today or within 7 days

### Members (Master Directory)
- Searchable, filterable list of all gym members
- Member name & phone number
- Active plan & join date
- Membership expiry date with color-coded badges (Active · X days left, Expiring in X days, Expiring Today, Expired)
- Paid / pending fee status
- Google Sheet import via "Import Google Sheet" CTA

### Renewals (Expiry Alert & Reminder Center)
- Auto-lists members expiring soon (today / within 7 days) or already expired
- Owner alert banner: "X members ki membership khatam hone wali hai — inko reminder bhejo"
- 1-tap individual WhatsApp reminder buttons (Send Reminder)
- Bulk reminder button (Send Reminder to All)
- Pre-filled editable WhatsApp message template with member name, expiry date, and gym name

### Settings (White-Label Branding & Google Sheet Connection)
- Live Gym Name editor
- Logo uploader
- Brand Theme Color picker (primary, accent)
- UPI ID configuration
- WhatsApp Business number
- Google Sheet Sync configuration (Sheet ID, enable/disable toggle)
- Export / Import data (JSON backup)
- Gate check-in QR code generation & download
- Dark mode toggle
- Language selection (English / Hindi)

### Google Sheets Member Import & Sync
- Paste Google Sheet link / Sheet ID or upload .xlsx/.csv as fallback
- Flexible header mapping: Name | Phone | Plan | Start Date | Expiry Date | Amount Paid | Pending Amount
- Auto-calculate remaining days and tag status (active, expiring_soon, expired)
- Re-sync updates changed expiry dates/fees, adds new rows, marks removed rows inactive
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

### Aapka Gym Landing Page
- Branded landing page with Owner role selection card
- Instant demo bypass — tap Owner to enter dashboard immediately (no OTP/password friction)
- Hindi & English language support

### White-Label Customization
- Gym name, tagline, logo, address, phone, email
- Theme colors (primary, accent) with live preview
- UPI ID & WhatsApp Business number configuration
- Dark mode toggle
- Language selection (English / Hindi)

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
- Demo user account for Owner role
- Cookie-based demo session management

### Cross-Platform App Build

### PWA (Browser Install)
The app is a full PWA — install directly from Chrome/Safari/Edge/Brave. No app store needed.

### Android APK
```bash
npm run build:android
```
Output: `android/app/build/outputs/apk/debug/app-debug.apk`

### iOS
```bash
npm run build:ios
```
Opens Xcode workspace for build/TestFlight export.

### Windows (.exe)
```bash
npm run dist:win
```
Output: `dist/Aapka Gym Owner Setup.exe`

### macOS (.dmg)
```bash
npm run dist:mac
```
Output: `dist/Aapka Gym Owner.dmg`

### Linux (.AppImage)
```bash
npm run dist:linux
```
Output: `dist/Aapka Gym Owner.AppImage`

### Capacitor Sync
```bash
npm run cap:sync
```
Builds web bundle and syncs to Android/iOS projects.
- No hardcoded secrets in code or git history
- .env files gitignored
- Anon key only in browser (service role never exposed)
- RLS policies on all Supabase tables
- Parameterized queries (no SQL injection)
- React auto-escapes output (no XSS)
- No npm audit vulnerabilities
