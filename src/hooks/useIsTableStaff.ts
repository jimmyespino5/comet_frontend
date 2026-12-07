import { useAuthStore } from '../store/useAuthStore';

/** true si el usuario autenticado es de la mesa técnica (el rol llena las planillas de juego). */
export const useIsTableStaff = (): boolean =>
  useAuthStore((state) => !!state.user?.roles?.some((r) => r.name === 'table_staff'));
