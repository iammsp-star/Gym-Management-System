import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User, UserRole } from '@/types';

interface AuthState {
  user: User | null;
  session: string | null;
  setUser: (user: User | null) => void;
  setSession: (session: string | null) => void;
  logout: () => void;
  hasRole: (role: UserRole) => boolean;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      session: null,
      setUser: (user) => set({ user }),
      setSession: (session) => set({ session }),
      logout: () => set({ user: null, session: null }),
      hasRole: (role) => get().user?.role === role,
    }),
    {
      name: 'aapka-gym-auth',
      partialize: (state) => ({ user: state.user, session: state.session }),
    }
  )
);