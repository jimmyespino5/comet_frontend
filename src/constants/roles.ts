import type { RoleName } from '../types/users';

export const ROLE_LABEL: Record<RoleName, string> = {
  admin: 'Administrador',
  delegate: 'Delegado',
  table_staff: 'Mesa técnica',
};

export const ROLE_HELP: Record<RoleName, string> = {
  admin: 'Gestiona todo el sistema.',
  delegate: 'Registra y administra sus equipos y jugadores, y consulta calendario, tablas y deudas de su torneo.',
  table_staff: 'Llena las planillas de juego: goles, tarjetas, faltas, arbitraje y multas.',
};

export const ROLE_TONE: Record<RoleName, 'blue' | 'emerald' | 'amber'> = {
  admin: 'blue',
  delegate: 'emerald',
  table_staff: 'amber',
};

export const ROLE_OPTIONS = Object.keys(ROLE_LABEL) as RoleName[];

/** Rol principal de un usuario (si tuviera varios, el de mayor jerarquía). */
export const primaryRole = (roles: { name: string }[]): RoleName | null => {
  const names = roles.map((r) => r.name);
  return ROLE_OPTIONS.find((role) => names.includes(role)) ?? null;
};
