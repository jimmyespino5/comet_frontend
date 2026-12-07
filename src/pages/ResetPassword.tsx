import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { api } from '../services/api';
import { Button, Input } from '../components/ui';

interface ResetPasswordProps {
  token: string;
  email: string;
  /** Vuelve al inicio de sesión (y limpia el enlace de la barra de direcciones) */
  onDone: () => void;
}

interface ResetValues {
  password: string;
  password_confirmation: string;
}

/** Pantalla a la que llega la persona desde el enlace del correo: crea su contraseña nueva. */
export const ResetPassword: React.FC<ResetPasswordProps> = ({ token, email, onDone }) => {
  const [apiError, setApiError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const {
    register,
    handleSubmit,
    getValues,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ResetValues>({ defaultValues: { password: '', password_confirmation: '' } });

  const submit = async (values: ResetValues) => {
    setApiError(null);
    try {
      await api.post('/api/reset-password', { token, email, ...values });
      setSuccess(true);
    } catch (err: any) {
      const status = err.response?.status;

      if (status === 422 && err.response.data.errors) {
        const serverErrors: Record<string, string[]> = err.response.data.errors;
        Object.entries(serverErrors).forEach(([field, messages]) => {
          if (field === 'password' || field === 'password_confirmation') {
            setError(field, { message: messages[0] });
          } else {
            setApiError(messages[0]);
          }
        });
      } else {
        setApiError(
          status === 429
            ? 'Demasiados intentos. Espera un minuto y vuelve a intentarlo.'
            : err.response?.data?.message || 'No se pudo cambiar la contraseña.'
        );
      }
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4 sm:p-6 lg:p-8">
      <div className="w-full max-w-md bg-slate-800 rounded-2xl shadow-2xl border border-slate-700 p-8 sm:p-10">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-white mb-2">Crea tu contraseña nueva</h1>
          <p className="text-slate-400 text-sm">
            Cuenta: <span className="text-slate-200">{email}</span>
          </p>
        </div>

        {success ? (
          <div className="space-y-5">
            <p role="status" className="p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm">
              ¡Listo! Tu contraseña se actualizó. Ya puedes iniciar sesión con la nueva.
            </p>
            <Button size="lg" className="w-full" onClick={onDone}>
              Ir a iniciar sesión
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit(submit)} className="space-y-5" noValidate>
            {apiError && (
              <div role="alert" className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
                {apiError}{' '}
                <button
                  type="button"
                  onClick={onDone}
                  className="underline font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400 rounded"
                >
                  Pedir un enlace nuevo
                </button>
              </div>
            )}

            <Input
              label="Contraseña nueva"
              type="password"
              autoComplete="new-password"
              hint="Mínimo 8 caracteres"
              error={errors.password?.message}
              {...register('password', {
                required: 'Escribe la contraseña nueva',
                minLength: { value: 8, message: 'Mínimo 8 caracteres' },
              })}
            />

            <Input
              label="Repite la contraseña nueva"
              type="password"
              autoComplete="new-password"
              error={errors.password_confirmation?.message}
              {...register('password_confirmation', {
                required: 'Confirma la contraseña nueva',
                validate: (value) => value === getValues('password') || 'Las contraseñas no coinciden',
              })}
            />

            <Button type="submit" size="lg" loading={isSubmitting} className="w-full">
              {isSubmitting ? 'Guardando...' : 'Guardar contraseña'}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
};
