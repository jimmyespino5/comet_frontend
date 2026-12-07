import { create } from 'zustand';
import type { User } from '../types/auth';

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  setAuth: (user: User, token: string) => void;
  /** El servidor exige cambiar la contraseña temporal antes de seguir usando el sistema */
  requirePasswordChange: () => void;
  logout: () => void;
}

// Si el dato guardado se corrompió, se ignora en vez de romper la app al arrancar
const readStoredUser = (): User | null => {
  try {
    return JSON.parse(localStorage.getItem('futsal_user') || 'null');
  } catch {
    return null;
  }
};

export const useAuthStore = create<AuthState>((set) => ({
  user: readStoredUser(),
  token: localStorage.getItem('futsal_token'),
  isAuthenticated: !!localStorage.getItem('futsal_token'),

  setAuth: (user, token) => {
    localStorage.setItem('futsal_token', token);
    localStorage.setItem('futsal_user', JSON.stringify(user));
    set({ user, token, isAuthenticated: true });
  },

  requirePasswordChange: () =>
    set((state) => {
      if (!state.user) return state;
      const user = { ...state.user, must_change_password: true };
      localStorage.setItem('futsal_user', JSON.stringify(user));
      return { user };
    }),

  logout: () => {
    localStorage.removeItem('futsal_token');
    localStorage.removeItem('futsal_user');
    set({ user: null, token: null, isAuthenticated: false });
  },
}));