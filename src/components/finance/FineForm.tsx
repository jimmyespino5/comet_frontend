import React from 'react';
import { useForm } from 'react-hook-form';
import { Button, Input } from '../ui';

export interface FinePayload {
  reason: string;
  amount: number;
  notes: string | null;
}

interface FineFormProps {
  defaultReason?: string;
  onSubmit: (payload: FinePayload) => Promise<boolean>;
  onCancel: () => void;
}

interface FineValues {
  reason: string;
  amount: string;
  notes: string;
}

/** Multa al equipo (p. ej. multa de balón). El monto va en dólares. */
export const FineForm: React.FC<FineFormProps> = ({ defaultReason = 'Multa de balón', onSubmit, onCancel }) => {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FineValues>({ defaultValues: { reason: defaultReason, amount: '', notes: '' } });

  const submit = async (values: FineValues) => {
    await onSubmit({
      reason: values.reason.trim(),
      amount: Number(Number(values.amount).toFixed(2)),
      notes: values.notes.trim() || null,
    });
  };

  return (
    <form onSubmit={handleSubmit(submit)} className="space-y-4" noValidate>
      <Input label="Motivo" error={errors.reason?.message} {...register('reason', { required: 'Indica el motivo' })} />
      <Input
        label="Monto ($)"
        type="number"
        min={0}
        step="0.01"
        inputMode="decimal"
        error={errors.amount?.message}
        {...register('amount', {
          required: 'Indica el monto',
          validate: (value) => Number(value) > 0 || 'El monto debe ser mayor que 0',
        })}
      />
      <Input label="Notas (opcional)" {...register('notes')} />

      <div className="flex justify-end gap-3 pt-2">
        <Button variant="secondary" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" loading={isSubmitting}>
          Agregar multa
        </Button>
      </div>
    </form>
  );
};
