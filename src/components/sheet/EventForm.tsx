import React from 'react';
import { useForm } from 'react-hook-form';
import type { CardType, GoalType } from '../../types/sheet';
import { Button, Input, Select } from '../ui';

export interface EventDraft {
  kind: 'goal' | 'card';
  registrationId: number;
  playerId: number;
  playerName: string;
  /** Tarjeta sugerida al abrir (amarilla o roja) */
  presetCard?: CardType;
}

export interface EventPayload {
  player_id: number;
  half: number;
  minute: number | null;
  type?: GoalType;
  card_type?: CardType;
}

interface EventFormProps {
  draft: EventDraft;
  defaultHalf: 1 | 2;
  onSubmit: (draft: EventDraft, payload: EventPayload) => Promise<boolean>;
  onCancel: () => void;
}

interface EventValues {
  half: string;
  minute: string;
  detail: string; // tipo de gol o de tarjeta
}

export const EventForm: React.FC<EventFormProps> = ({ draft, defaultHalf, onSubmit, onCancel }) => {
  const isGoal = draft.kind === 'goal';

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<EventValues>({
    defaultValues: {
      half: String(defaultHalf),
      minute: '',
      detail: isGoal ? 'normal' : draft.presetCard ?? 'yellow',
    },
  });

  const submit = async (values: EventValues) => {
    const payload: EventPayload = {
      player_id: draft.playerId,
      half: Number(values.half),
      minute: values.minute === '' ? null : Number(values.minute),
      ...(isGoal ? { type: values.detail as GoalType } : { card_type: values.detail as CardType }),
    };
    await onSubmit(draft, payload);
  };

  return (
    <form onSubmit={handleSubmit(submit)} className="space-y-4" noValidate>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {isGoal ? (
          <Select label="Tipo de gol" {...register('detail')}>
            <option value="normal">Gol</option>
            <option value="penalty">Penal</option>
            <option value="own_goal">Autogol (suma al rival)</option>
          </Select>
        ) : (
          <Select label="Tarjeta" {...register('detail')}>
            <option value="yellow">Amarilla</option>
            <option value="blue">Doble amarilla</option>
            <option value="red">Roja</option>
          </Select>
        )}

        <Select label="Tiempo" {...register('half')}>
          <option value="1">1er tiempo</option>
          <option value="2">2do tiempo</option>
        </Select>
      </div>

      <Input
        label="Minuto (opcional)"
        type="number"
        min={0}
        max={99}
        inputMode="numeric"
        error={errors.minute?.message}
        {...register('minute', {
          min: { value: 0, message: 'Debe ser 0 o mayor' },
          max: { value: 99, message: 'Máximo 99' },
        })}
      />

      <div className="flex justify-end gap-3 pt-2">
        <Button variant="secondary" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" loading={isSubmitting}>
          {isGoal ? 'Registrar gol' : 'Registrar tarjeta'}
        </Button>
      </div>
    </form>
  );
};
