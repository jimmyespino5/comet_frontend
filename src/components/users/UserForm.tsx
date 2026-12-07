import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import type { ManagedUser, RoleName, SaveResult, UserPayload } from '../../types/users';
import { ROLE_HELP, ROLE_LABEL, ROLE_OPTIONS, primaryRole } from '../../constants/roles';
import { Button, Input, Select } from '../ui';

interface UserFormProps {
  /** Si viene un usuario, el formulario funciona en modo edición */
  user?: ManagedUser | null;
  /** Para que nadie se quite su propio acceso de administrador */
  currentUserId: number | null;
  onSubmit: (payload: UserPayload) => Promise<SaveResult>;
  onCancel: () => void;
}

interface UserValues {
  role: RoleName;
  name: string;
  last_name: string;
  email: string;
  dni: string;
  phone: string;
  password: string;
  is_active: boolean;
  must_change_password: boolean;
}

/** Contraseña temporal legible (sin caracteres que se confunden como 0/O o 1/l). */
const generatePassword = (): string => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  const bytes = new Uint32Array(10);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => chars[b % chars.length]).join('');
};

export const UserForm: React.FC<UserFormProps> = ({ user, currentUserId, onSubmit, onCancel }) => {
  const isEditing = !!user;
  const isSelf = isEditing && user!.id === currentUserId;
  const [showPassword, setShowPassword] = useState(false);
  const [copied, setCopied] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    getValues,
    watch,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<UserValues>({
    defaultValues: {
      role: (user && primaryRole(user.roles)) || 'delegate',
      name: user?.name ?? '',
      last_name: user?.last_name ?? '',
      email: user?.email ?? '',
      dni: user ? String(user.dni) : '',
      phone: user?.phone ?? '',
      password: '',
      is_active: user ? user.is_active !== false : true,
      // Una contraseña asignada por el admin es temporal: por defecto debe cambiarla en su primer ingreso
      must_change_password: user ? !!user.must_change_password : true,
    },
  });

  const role = watch('role');

  const submit = async (values: UserValues) => {
    const payload: UserPayload = {
      role: values.role,
      name: values.name.trim(),
      last_name: values.last_name.trim(),
      email: values.email.trim(),
      dni: Number(values.dni),
      phone: values.phone.trim() || null,
      is_active: values.is_active,
      must_change_password: values.must_change_password,
      ...(values.password ? { password: values.password } : {}),
    };

    const result = await onSubmit(payload);

    // Errores de validación del servidor (correo o cédula repetidos, etc.) en su campo
    if (!result.ok && result.errors) {
      Object.entries(result.errors).forEach(([field, messages]: [string, string[]]) => {
        setError(field as keyof UserValues, { message: messages[0] });
      });
    }
  };

  const fillGeneratedPassword = () => {
    setValue('password', generatePassword(), { shouldValidate: true });
    setShowPassword(true);
    setCopied(false);
  };

  const copyPassword = async () => {
    try {
      await navigator.clipboard.writeText(getValues('password'));
      setCopied(true);
    } catch {
      setShowPassword(true); // si el navegador no permite copiar, al menos queda visible para copiarla a mano
    }
  };

  return (
    <form onSubmit={handleSubmit(submit)} className="space-y-4" noValidate>
      <div>
        <Select label="Rol" disabled={isSelf} {...register('role')}>
          {ROLE_OPTIONS.map((option) => (
            <option key={option} value={option}>
              {ROLE_LABEL[option]}
            </option>
          ))}
        </Select>
        <p className="text-xs text-slate-400 mt-1.5">
          {isSelf ? 'No puedes cambiar tu propio rol.' : ROLE_HELP[role]}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input label="Nombre" error={errors.name?.message} {...register('name', { required: 'El nombre es obligatorio' })} />
        <Input
          label="Apellido"
          error={errors.last_name?.message}
          {...register('last_name', { required: 'El apellido es obligatorio' })}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input
          label="Cédula"
          inputMode="numeric"
          placeholder="Solo números"
          error={errors.dni?.message}
          {...register('dni', {
            required: 'La cédula es obligatoria',
            pattern: { value: /^\d+$/, message: 'La cédula solo puede tener números' },
          })}
        />
        <Input label="Teléfono (opcional)" type="tel" error={errors.phone?.message} {...register('phone')} />
      </div>

      <Input
        label="Correo electrónico"
        type="email"
        error={errors.email?.message}
        {...register('email', {
          required: 'El correo es obligatorio',
          pattern: { value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i, message: 'Formato de correo inválido' },
        })}
      />

      <div className="space-y-2">
        <Input
          label={isEditing ? 'Nueva contraseña (opcional)' : 'Contraseña'}
          type={showPassword ? 'text' : 'password'}
          autoComplete="new-password"
          hint={isEditing ? 'Déjala vacía para no cambiarla. Si la cambias, se cierran sus sesiones abiertas.' : 'Mínimo 8 caracteres'}
          error={errors.password?.message}
          {...register('password', {
            required: isEditing ? false : 'La contraseña es obligatoria',
            minLength: { value: 8, message: 'Mínimo 8 caracteres' },
          })}
        />
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" onClick={fillGeneratedPassword}>
            🎲 Generar contraseña
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setShowPassword((current) => !current)}>
            {showPassword ? 'Ocultar' : 'Mostrar'}
          </Button>
          <Button size="sm" variant="ghost" onClick={copyPassword}>
            {copied ? '✓ Copiada' : 'Copiar'}
          </Button>
        </div>
      </div>

      <label className={`flex items-center gap-2 text-sm text-slate-300 ${isSelf ? 'opacity-60' : 'cursor-pointer'}`}>
        <input
          type="checkbox"
          disabled={isSelf}
          {...register('is_active')}
          className="w-4 h-4 rounded bg-slate-900 border-slate-700 text-emerald-600 focus:ring-emerald-500"
        />
        Cuenta activa (si se desactiva, no puede iniciar sesión)
      </label>

      <label className={`flex items-center gap-2 text-sm text-slate-300 ${isSelf ? 'opacity-60' : 'cursor-pointer'}`}>
        <input
          type="checkbox"
          disabled={isSelf}
          {...register('must_change_password')}
          className="w-4 h-4 rounded bg-slate-900 border-slate-700 text-emerald-600 focus:ring-emerald-500"
        />
        Pedirle que cambie la contraseña en su próximo ingreso
      </label>

      <div className="flex justify-end gap-3 pt-2">
        <Button variant="secondary" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" loading={isSubmitting}>
          {isEditing ? 'Guardar cambios' : 'Crear usuario'}
        </Button>
      </div>
    </form>
  );
};