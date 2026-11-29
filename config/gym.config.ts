export interface GymPlanConfig {
  id: string;
  name: string;
  duration_days: number;
  price_inr: number;
  features: string[];
  badge_text: string | null;
  popular?: boolean;
  bestValue?: boolean;
}

export interface CouponConfig {
  code: string;
  discountPercent?: number;
  discountFlat?: number;
  label: string;
}

export interface GymConfig {
  gymName: string;
  tagline: string;
  address: string;
  phone: string;
  email: string;
  whatsappNumber: string;
  upiId: string;
  upiName: string;
  gateQrCode: string;
  themeColors: {
    primary: string;
    primaryHover: string;
    primaryLight: string;
    accent: string;
  };
  batches: {
    morning: { label: 'Morning'; startHour: number; endHour: number };
    evening: { label: 'Evening'; startHour: number; endHour: number };
  };
  coupons: CouponConfig[];
  defaultPlans: GymPlanConfig[];
  whatsappTemplates: {
    welcome: (params: { memberName: string; planName: string; startDate: string; endDate: string; amount: number }) => string;
    receipt: (params: { memberName: string; planName: string; amount: string; mode: string; startDate: string; endDate: string }) => string;
    renewalReminder: (params: { memberName: string; planName: string; expiryText: string; endDate: string }) => string;
    dietPlan: (params: { memberName: string; goalLabel: string; calories: number; protein: number; carbs: number; fat: number; mealsText: string }) => string;
    absentRetention: (params: { memberName: string; customMessage: string }) => string;
  };
}

export const gymConfig: GymConfig = {
  gymName: process.env.NEXT_PUBLIC_GYM_NAME || 'Aapka Gym',
  tagline: 'Smart Gym Management',
  address: '123 Fitness Street, Sector 18, Noida',
  phone: '+91 98765 43210',
  email: 'hello@aapkagym.com',
  whatsappNumber: '+91 98765 43210',
  upiId: process.env.NEXT_PUBLIC_UPI_ID || 'aapkagym@upi',
  upiName: process.env.NEXT_PUBLIC_GYM_NAME || 'Aapka Gym',
  gateQrCode: 'AAPKA_GYM_GATE_QR_CODE_2024',
  themeColors: {
    primary: '#059669',
    primaryHover: '#047857',
    primaryLight: '#d1fae5',
    accent: '#f59e0b',
  },
  batches: {
    morning: { label: 'Morning', startHour: 5, endHour: 12 },
    evening: { label: 'Evening', startHour: 12, endHour: 23 },
  },
  coupons: [
    { code: 'FIT10', discountPercent: 10, label: '10% Off' },
    { code: 'WELCOME200', discountFlat: 200, label: '₹200 Off' },
    { code: 'GYM500', discountFlat: 500, label: '₹500 Off' },
  ],
  defaultPlans: [
    {
      id: '11111111-1111-1111-1111-111111111111',
      name: '1 Mahina',
      duration_days: 30,
      price_inr: 1500,
      features: ['Gym + Cardio Access', 'Free Diet Plan', 'Trainer Support', 'QR Entry', 'Locker Access'],
      badge_text: null,
      popular: false,
    },
    {
      id: '22222222-2222-2222-2222-222222222222',
      name: '3 Mahine',
      duration_days: 90,
      price_inr: 3999,
      features: [
        'Gym + Cardio Access',
        'Free Diet Plan',
        'Trainer Support',
        'QR Entry',
        'Locker Access',
        'Monthly Body Analysis',
        'Guest Pass (2/month)',
      ],
      badge_text: 'POPULAR',
      popular: true,
    },
    {
      id: '33333333-3333-3333-3333-333333333333',
      name: '12 Mahine',
      duration_days: 365,
      price_inr: 12999,
      features: [
        'Gym + Cardio Access',
        'Free Diet Plan',
        'Trainer Support',
        'QR Entry',
        'Locker Access',
        'Monthly Body Analysis',
        'Guest Pass (4/month)',
        'Free Protein Shake (Daily)',
        'Priority Booking',
        'Annual Health Checkup',
      ],
      badge_text: '2 mahine free',
      popular: false,
      bestValue: true,
    },
  ],
  whatsappTemplates: {
    welcome: ({ memberName, planName, startDate, endDate, amount }) =>
      `🏋️ *Welcome to ${gymConfig.gymName}!*\n\n` +
      `Hi ${memberName}, your *${planName}* membership is now *Active* ✅\n` +
      `Amount Paid: ₹${amount}\n` +
      `Validity: ${startDate} to ${endDate}\n\n` +
      `See you at the gym! 💪`,
    receipt: ({ memberName, planName, amount, mode, startDate, endDate }) =>
      `🏋️ *${gymConfig.gymName} - Receipt*\n\n` +
      `Member: ${memberName}\n` +
      `Plan: ${planName}\n` +
      `Amount: ${amount} (${mode})\n` +
      `Validity: ${startDate} to ${endDate}\n` +
      `Status: ✅ Active\n\n` +
      `Thank you for choosing ${gymConfig.gymName}!`,
    renewalReminder: ({ memberName, planName, expiryText, endDate }) =>
      `🏋️ *${gymConfig.gymName} - Renewal Reminder*\n\n` +
      `Hi ${memberName},\n\n` +
      `Your ${planName} plan expires ${expiryText} (${endDate}).\n\n` +
      `Please visit the reception to renew your membership and continue your fitness journey!\n\n` +
      `💪 Stay fit, stay strong!\n` +
      `- Team ${gymConfig.gymName}`,
    dietPlan: ({ memberName, goalLabel, calories, protein, carbs, fat, mealsText }) =>
      `🥗 *${gymConfig.gymName} - Diet Plan*\n\n` +
      `Hi ${memberName} (${goalLabel}),\n` +
      `Daily Target: *${calories} kcal* | P: ${protein}g · C: ${carbs}g · F: ${fat}g\n\n` +
      `${mealsText}\n` +
      `Stay consistent! 💪`,
    absentRetention: ({ memberName, customMessage }) =>
      `🏋️ *${gymConfig.gymName}*\n\nHi ${memberName},\n\n${customMessage}\n\n- Team ${gymConfig.gymName}`,
  },
};

