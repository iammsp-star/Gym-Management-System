# Gym Management System (White-Label Template)

**Live Demo:** https://gym-management-system-demo.vercel.app

Multi-role Gym Management System supporting Member, Reception, Trainer, and Owner (Malik) roles.

## 5-Step Setup

1. Clone the template:
   \\\ash
   git clone https://github.com/<your-username>/Gym-Management-System.git
   cd Gym-Management-System
   \\\
2. Install dependencies:
   \\\ash
   npm install
   \\\
3. Configure environment:
   \\\ash
   cp .env.example .env.local
   \\\
   Fill in Supabase/Razorpay/WhatsApp keys (or set \NEXT_PUBLIC_DEMO_MODE=true\).
4. Run database migrations in \supabase/\ against your Supabase project.
5. Start the app:
   \\\ash
   npm run dev
   \\\
   Open http://localhost:3000.

## Deploy
Deploy on Vercel or any Node host. Set env vars in your hosting provider.
