import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { gymConfig } from '@/config/gym.config';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(date: string | Date, options?: Intl.DateTimeFormatOptions): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    ...options,
  });
}

export function formatTime(date: string | Date): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function getBatch(checkInTime: string): 'Morning' | 'Evening' {
  const hour = new Date(checkInTime).getHours();
  return hour < gymConfig.batches.morning.endHour ? 'Morning' : 'Evening';
}

export function getDaysUntil(endDate: string): number {
  const end = new Date(endDate);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diff = end.getTime() - today.getTime();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export function calculateValidity(days: number) {
  const start = new Date();
  const end = new Date();
  end.setDate(start.getDate() + days);
  return { start, end };
}

export function getMembershipStatus(endDate: string): 'active' | 'expiring_soon' | 'expired' {
  const days = getDaysUntil(endDate);
  if (days < 0) return 'expired';
  if (days <= 7) return 'expiring_soon';
  return 'active';
}

export function generateMemberId(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `AG${num}`;
}

export function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

export function getUPILink(upiId: string, amount: number, note: string): string {
  const params = new URLSearchParams({
    pa: upiId || gymConfig.upiId,
    pn: gymConfig.upiName,
    am: amount.toFixed(2),
    tn: note,
    cu: 'INR',
  });
  return `upi://pay?${params.toString()}`;
}

export function getWhatsAppLink(phone: string, message: string): string {
  const cleanPhone = phone.replace(/\D/g, '').slice(-10);
  const encodedMessage = encodeURIComponent(message);
  return `https://wa.me/91${cleanPhone}?text=${encodedMessage}`;
}

export function getStatusColor(status: string): string {
  switch (status) {
    case 'active':
    case 'present':
    case 'paid':
      return 'bg-emerald-100 text-emerald-800 border-emerald-200';
    case 'expiring_soon':
    case 'pending':
      return 'bg-amber-100 text-amber-800 border-amber-200';
    case 'expired':
    case 'absent':
    case 'overdue':
      return 'bg-red-100 text-red-800 border-red-200';
    default:
      return 'bg-gray-100 text-gray-800 border-gray-200';
  }
}

export function getGoalLabel(goal: string): { label: string; icon: string; color: string } {
  switch (goal) {
    case 'fat_loss':
      return { label: 'Fat Loss', icon: '🔥', color: 'bg-red-100 text-red-800' };
    case 'muscle_gain':
      return { label: 'Muscle Gain', icon: '💪', color: 'bg-blue-100 text-blue-800' };
    case 'fitness':
      return { label: 'Fitness', icon: '⚡', color: 'bg-green-100 text-green-800' };
    default:
      return { label: goal, icon: '🎯', color: 'bg-gray-100 text-gray-800' };
  }
}