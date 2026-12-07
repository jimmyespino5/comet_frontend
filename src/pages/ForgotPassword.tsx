import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { api } from '../services/api';
import { Button, Input } from '../components/ui';

interface ForgotPasswordProps {
  onBackToLogin: () => void;
}

interface ForgotValues {
  email: string;
}

/** Pide el enlace para crear una contraseña nueva. La respuesta es la misma exista o no el correo. */
export const ForgotPassword: React.FC<ForgotPasswordProps> = ({ onBackToLogin }) => {
  const [sent, setSent] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotValues>({ defaultValues: { email: '' } });

  const submit = async (values: ForgotValues) => {
    setApiError(null);
    try {
      await api.post('/api/forgot-password', values);
      setSent(true);
    } catch (err: any) {
      setApiError(
        err.response?.status === 429
          ? 'Demasiados intentos. Espera un minuto y vuelve a intentarlo.'
          : err.response?.data?.message || 'No se pudo enviar la solicitud. Inténtalo de nuevo.'
      );
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4 sm:p-6 lg:p-8">
      <div className="w-full max-w-md bg-slate-800 rounded-2xl shadow-2xl border border-slate-700 p-8 sm:p-10">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-white mb-2">¿Olvidaste tu contraseña?</h1>
          <p className="text-slate-400 text-sm">
            Escribe el correo de tu cuenta y te enviaremos un enlace para crear una contraseña nueva.
          </p>
        </div>

        {sent ? (
          <div className="space-y-5">
            <p role="status" className="p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm">
              Si el correo está registrado, te enviamos un enlace. Revisa tu bandeja de entrada y también la carpeta de spam.
              El enlace vence en una hora.
            </p>
            <p className="text-xs text-slate-400">
              ¿No tienes acceso a ese correo? Pídele a un administrador del torneo que te restablezca la contraseña.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit(submit)} className="space-y-5" noValidate>
            {apiError && (
              <div role="alert" className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
                {apiError}
              </div>
            )}

            <Input
              label="Correo electrónico"
              type="email"
              autoComplete="email"
              error={errors.email?.message}
              {...register('email', {
                required: 'El correo es obligatorio',
                pattern: { value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i, message: 'Formato de correo inválido' },
              })}
            />

            <Button type="submit" size="lg" loading={isSubmitting} className="w-full">
              {isSubmitting ? 'Enviando...' : 'Enviarme el enlace'}
            </Button>
          </form>
        )}

        <p className="mt-6 text-center text-sm text-slate-400">
          <button
            type="button"
            onClick={onBackToLogin}
            className="font-semibold text-emerald-400 hover:text-emerald-300 transition rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            ← Volver a iniciar sesión
          </button>
        </p>
      </div>
    </div>
  );
};
