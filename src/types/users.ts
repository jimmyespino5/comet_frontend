export type RoleName = 'admin' | 'delegate' | 'table_staff';

export interface ManagedUser {
  id: number;
  name: string;
  last_name: string;
  email: string;
  dni: number | string;
  phone: string | null;
  is_active: boolean | null;
  must_change_password?: boolean | null;
  roles: { id: number; name: string }[];
}

export interface UsersPage {
  data: ManagedUser[];
  current_page: number;
  last_page: number;
  total: number;
}

export interface UserPayload {
  role: RoleName;
  name: string;
  last_name: string;
  email: string;
  dni: number;
  phone: string | null;
  is_active: boolean;
  must_change_password: boolean;
  password?: string;
}

/** Resultado de guardar: si falla por validación, trae los errores de cada campo */
export interface SaveResult {
  ok: boolean;
  errors?: Record<string, string[]>;
}