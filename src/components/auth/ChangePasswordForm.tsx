import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { api } from '../../services/api';
import { useAuthStore } from '../../store/useAuthStore';
import { Button, Input } from '../ui';

interface ChangePasswordFormProps {
  /** Se llama cuando la contraseña se cambió con éxito */
  onDone?: () => void;
  onCancel?: () => void;
}

interface PasswordValues {
  current_password: string;
  password: string;
  password_confirmation: string;
}

/** Cambio de contraseña. Sirve tanto para la pantalla obligatoria como para cambiarla cuando se quiera. */
export const ChangePasswordForm: React.FC<ChangePasswordFormProps> = ({ onDone, onCancel }) => {
  const setAuth = useAuthStore((state) => state.setAuth);
  const [apiError, setApiError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    getValues,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<PasswordValues>({
    defaultValues: { current_password: '', password: '', password_confirmation: '' },
  });

  const submit = async (values: PasswordValues) => {
    setApiError(null);

    try {
      const response = await api.post('/api/change-password', values);
      // Se actualiza el usuario guardado: ya no tiene la contraseña temporal pendiente
      const token = useAuthStore.getState().token;
      if (token) setAuth(response.data.user, token);
      onDone?.();
    } catch (err: any) {
      const status = err.response?.status;

      if (status === 422 && err.response.data.errors) {
        const serverErrors: Record<string, string[]> = err.response.data.errors;
        Object.entries(serverErrors).forEach(([field, messages]) => {
          setError(field as keyof PasswordValues, { message: messages[0] });
        });
      } else if (status === 429) {
        setApiError('Demasiados intentos. Espera un minuto y vuelve a intentarlo.');
      } else {
        setApiError(err.response?.data?.message || 'No se pudo cambiar la contraseña.');
      }
    }
  };

  return (
    <form onSubmit={handleSubmit(submit)} className="space-y-5" noValidate>
      {apiError && (
        <div role="alert" className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
          {apiError}
        </div>
      )}

      <Input
        label="Contraseña actual"
        type="password"
        autoComplete="current-password"
        error={errors.current_password?.message}
        {...register('current_password', { required: 'Escribe tu contraseña actual' })}
      />

      <Input
        label="Contraseña nueva"
        type="password"
        autoComplete="new-password"
        hint="Mínimo 8 caracteres, distinta de la actual"
        error={errors.password?.message}
        {...register('password', {
          required: 'Escribe la contraseña nueva',
          minLength: { value: 8, message: 'Mínimo 8 caracteres' },
          validate: (value) => value !== getValues('current_password') || 'Debe ser distinta de la actual',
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

      <div className="flex justify-end gap-3 pt-2">
        {onCancel && (
          <Button variant="secondary" onClick={onCancel}>
            Cancelar
          </Button>
        )}
        <Button type="submit" loading={isSubmitting}>
          Cambiar contraseña
        </Button>
      </div>
    </form>
  );
};
