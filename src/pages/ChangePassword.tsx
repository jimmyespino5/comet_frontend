import React from 'react';
import { useAuthStore } from '../store/useAuthStore';
import { ChangePasswordForm } from '../components/auth/ChangePasswordForm';

/**
 * Pantalla obligatoria: la cuenta tiene una contraseña temporal (la entregó un administrador)
 * y hay que cambiarla antes de entrar al sistema.
 */
export const ChangePassword: React.FC = () => {
  const logout = useAuthStore((state) => state.logout);
  const userName = useAuthStore((state) => state.user?.name);

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4 sm:p-6 lg:p-8">
      <div className="w-full max-w-md bg-slate-800 rounded-2xl shadow-2xl border border-slate-700 p-8 sm:p-10">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-white mb-2">Crea tu contraseña</h1>
          <p className="text-slate-400 text-sm">
            {userName ? `Hola, ${userName}. ` : ''}Tu cuenta tiene una contraseña temporal. Elige una nueva para poder
            continuar: solo tú la conocerás.
          </p>
        </div>

        <ChangePasswordForm />

        <p className="mt-6 text-center text-sm text-slate-400">
          <button
            type="button"
            onClick={logout}
            className="font-semibold text-slate-300 hover:text-white transition rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            Cerrar sesión
          </button>
        </p>
      </div>
    </div>
  );
};
