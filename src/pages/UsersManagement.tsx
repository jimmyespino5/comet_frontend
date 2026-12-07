import React, { useCallback, useEffect, useState } from 'react';
import { api } from '../services/api';
import { useAuthStore } from '../store/useAuthStore';
import type { ManagedUser, RoleName, SaveResult, UserPayload, UsersPage } from '../types/users';
import { ROLE_HELP, ROLE_LABEL, ROLE_OPTIONS, ROLE_TONE, primaryRole } from '../constants/roles';
import { Badge, Button, Input, Modal, PageHeader, Select } from '../components/ui';
import { UserForm } from '../components/users/UserForm';

/** Administración de usuarios: delegados, mesa técnica y administradores. Solo para el admin. */
export const UsersManagement: React.FC = () => {
  const currentUserId = useAuthStore((state) => state.user?.id ?? null);

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | RoleName>('all');

  const [users, setUsers] = useState<UsersPage | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<ManagedUser | null>(null);

  // La búsqueda espera a que se deje de escribir para no consultar en cada tecla
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [search]);

  const loadUsers = useCallback(async () => {
    try {
      const response = await api.get('/api/users', {
        params: {
          page,
          per_page: 15,
          ...(debouncedSearch ? { search: debouncedSearch } : {}),
          ...(roleFilter !== 'all' ? { role: roleFilter } : {}),
        },
      });
      setUsers(response.data);
    } catch (err: any) {
      alert(err.response?.data?.message || 'No se pudieron cargar los usuarios.');
    } finally {
      setIsLoading(false);
    }
  }, [page, debouncedSearch, roleFilter]);

  useEffect(() => {
    setIsLoading(true);
    loadUsers();
  }, [loadUsers]);

  /** Guarda y devuelve los errores de validación al formulario para mostrarlos en cada campo. */
  const save = async (request: () => Promise<unknown>): Promise<SaveResult> => {
    try {
      await request();
      await loadUsers();
      return { ok: true };
    } catch (err: any) {
      if (err.response?.status === 422 && err.response.data?.errors) {
        return { ok: false, errors: err.response.data.errors };
      }
      alert(err.response?.data?.message || 'No se pudo guardar el usuario.');
      return { ok: false };
    }
  };

  const createUser = async (payload: UserPayload): Promise<SaveResult> => {
    const result = await save(() => api.post('/api/users', payload));
    if (result.ok) setCreateOpen(false);
    return result;
  };

  const updateUser = async (payload: UserPayload): Promise<SaveResult> => {
    if (!editing) return { ok: false };
    const result = await save(() => api.patch(`/api/users/${editing.id}`, payload));
    if (result.ok) setEditing(null);
    return result;
  };

  const toggleActive = async (user: ManagedUser) => {
    const activating = user.is_active === false;
    if (!activating && !window.confirm(`¿Desactivar a ${user.name} ${user.last_name}? No podrá iniciar sesión y se cerrarán sus sesiones abiertas.`)) {
      return;
    }
    const result = await save(() => api.patch(`/api/users/${user.id}`, { is_active: activating }));
    if (!result.ok && result.errors) alert(Object.values(result.errors)[0][0]);
  };

  const rows = users?.data ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Usuarios"
        description="Crea y administra las cuentas de delegados, mesa técnica y administradores."
        action={<Button onClick={() => setCreateOpen(true)}>➕ Nuevo usuario</Button>}
      />

      <ul className="grid grid-cols-1 md:grid-cols-3 gap-3" aria-label="Roles del sistema">
        {ROLE_OPTIONS.map((role) => (
          <li key={role} className="bg-slate-900 border border-slate-800 rounded-xl p-4">
            <Badge tone={ROLE_TONE[role]}>{ROLE_LABEL[role]}</Badge>
            <p className="text-xs text-slate-400 mt-2">{ROLE_HELP[role]}</p>
          </li>
        ))}
      </ul>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-900 border border-slate-800 p-4 rounded-2xl sm:max-w-2xl">
        <Input
          label="Buscar"
          type="search"
          placeholder="Nombre, correo o cédula"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Select
          label="Rol"
          value={roleFilter}
          onChange={(e) => {
            setRoleFilter(e.target.value as 'all' | RoleName);
            setPage(1);
          }}
        >
          <option value="all">Todos los roles</option>
          {ROLE_OPTIONS.map((role) => (
            <option key={role} value={role}>
              {ROLE_LABEL[role]}
            </option>
          ))}
        </Select>
      </div>

      {isLoading && (
        <div className="text-center text-slate-400 py-16 text-sm" role="status">
          Cargando usuarios...
        </div>
      )}

      {!isLoading && rows.length === 0 && (
        <p className="text-sm text-slate-400 bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center">
          No hay usuarios que coincidan con la búsqueda.
        </p>
      )}

      {!isLoading && rows.length > 0 && (
        <section className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden" aria-label="Lista de usuarios">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <caption className="sr-only">Usuarios del sistema</caption>
              <thead>
                <tr className="text-xs uppercase tracking-wider text-slate-400 bg-slate-950/50">
                  <th scope="col" className="py-3 pl-5 pr-2 text-left">Usuario</th>
                  <th scope="col" className="py-3 px-2 text-left">Cédula</th>
                  <th scope="col" className="py-3 px-2 text-left">Rol</th>
                  <th scope="col" className="py-3 px-2 text-left">Estado</th>
                  <th scope="col" className="py-3 pl-2 pr-5 text-right">
                    <span className="sr-only">Acciones</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {rows.map((user) => {
                  const role = primaryRole(user.roles);
                  const active = user.is_active !== false;
                  const isSelf = user.id === currentUserId;

                  return (
                    <tr key={user.id} className={active ? undefined : 'opacity-60'}>
                      <td className="py-3 pl-5 pr-2">
                        <span className="flex items-center gap-2 flex-wrap">
                          <span className="text-white font-medium">
                            {user.name} {user.last_name}
                          </span>
                          {isSelf && <Badge tone="emerald">Tú</Badge>}
                          {user.must_change_password && <Badge tone="amber">Debe cambiar la clave</Badge>}
                        </span>
                        <span className="block text-xs text-slate-400">{user.email}</span>
                      </td>
                      <td className="py-3 px-2 text-slate-300 tabular-nums">{user.dni}</td>
                      <td className="py-3 px-2">
                        {role ? <Badge tone={ROLE_TONE[role]}>{ROLE_LABEL[role]}</Badge> : <Badge>Sin rol</Badge>}
                      </td>
                      <td className="py-3 px-2">
                        <Badge tone={active ? 'emerald' : 'red'}>{active ? 'Activo' : 'Desactivado'}</Badge>
                      </td>
                      <td className="py-3 pl-2 pr-5">
                        <div className="flex justify-end gap-2">
                          <Button size="sm" variant="secondary" onClick={() => setEditing(user)}>
                            Editar
                          </Button>
                          {!isSelf && (
                            <Button size="sm" variant={active ? 'danger' : 'secondary'} onClick={() => toggleActive(user)}>
                              {active ? 'Desactivar' : 'Activar'}
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {users && users.last_page > 1 && (
            <nav className="flex items-center justify-between gap-3 px-5 py-3 border-t border-slate-800" aria-label="Paginación">
              <span className="text-xs text-slate-400">
                Página {users.current_page} de {users.last_page} · {users.total} usuarios
              </span>
              <div className="flex gap-2">
                <Button size="sm" variant="secondary" disabled={users.current_page <= 1} onClick={() => setPage((p) => p - 1)}>
                  ← Anterior
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={users.current_page >= users.last_page}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Siguiente →
                </Button>
              </div>
            </nav>
          )}
        </section>
      )}

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Nuevo usuario"
        description="Entrégale la contraseña por un canal seguro; podrá usarla para iniciar sesión."
        size="lg"
      >
        {createOpen && <UserForm currentUserId={currentUserId} onSubmit={createUser} onCancel={() => setCreateOpen(false)} />}
      </Modal>

      <Modal
        open={!!editing}
        onClose={() => setEditing(null)}
        title="Editar usuario"
        description={editing ? `${editing.name} ${editing.last_name}` : undefined}
        size="lg"
      >
        {editing && (
          <UserForm user={editing} currentUserId={currentUserId} onSubmit={updateUser} onCancel={() => setEditing(null)} />
        )}
      </Modal>
    </div>
  );
};