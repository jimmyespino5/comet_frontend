import React from 'react';
import { useForm } from 'react-hook-form';
import { Button, Input } from '../ui';

export interface FeesPayload {
  entry_fee: number;
  referee_fee_per_match: number;
  yellow_fine: number;
  red_fine: number;
  blue_fine: number;
}

interface FeesFormProps {
  initial: FeesPayload;
  onSubmit: (payload: FeesPayload) => Promise<boolean>;
  onCancel: () => void;
}

type FeesValues = Record<keyof FeesPayload, string>;

const FIELDS: { name: keyof FeesPayload; label: string }[] = [
  { name: 'entry_fee', label: 'Inscripción por equipo ($)' },
  { name: 'referee_fee_per_match', label: 'Arbitraje por partido ($)' },
  { name: 'yellow_fine', label: 'Multa tarjeta amarilla ($)' },
  { name: 'blue_fine', label: 'Multa doble amarilla ($)' },
  { name: 'red_fine', label: 'Multa tarjeta roja ($)' },
];

/** Montos del torneo, en dólares (la moneda de referencia). Los equipos pueden pagar en Bs al cambio del día. */
export const FeesForm: React.FC<FeesFormProps> = ({ initial, onSubmit, onCancel }) => {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FeesValues>({
    defaultValues: {
      entry_fee: String(initial.entry_fee),
      referee_fee_per_match: String(initial.referee_fee_per_match),
      yellow_fine: String(initial.yellow_fine),
      red_fine: String(initial.red_fine),
      blue_fine: String(initial.blue_fine),
    },
  });

  const submit = async (values: FeesValues) => {
    await onSubmit({
      entry_fee: Number(values.entry_fee),
      referee_fee_per_match: Number(values.referee_fee_per_match),
      yellow_fine: Number(values.yellow_fine),
      red_fine: Number(values.red_fine),
      blue_fine: Number(values.blue_fine),
    });
  };

  return (
    <form onSubmit={handleSubmit(submit)} className="space-y-4" noValidate>
      <p className="text-xs text-slate-400 bg-slate-950 border border-slate-800 rounded-xl p-3">
        La multa de cada tarjeta se aplica sola cuando la mesa técnica la registra en la planilla. Cambiar estos montos no
        modifica las multas ya generadas.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {FIELDS.map((field) => (
          <Input
            key={field.name}
            label={field.label}
            type="number"
            min={0}
            step="0.01"
            inputMode="decimal"
            error={errors[field.name]?.message}
            {...register(field.name, {
              required: 'Indica un monto (0 si no aplica)',
              validate: (value) => Number(value) >= 0 || 'No puede ser negativo',
            })}
          />
        ))}
      </div>

      <div className="flex justify-end gap-3 pt-2">
        <Button variant="secondary" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" loading={isSubmitting}>
          Guardar montos
        </Button>
      </div>
    </form>
  );
};
