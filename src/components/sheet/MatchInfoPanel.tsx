import React, { useEffect, useRef, useState } from 'react';
import type { SheetInfo } from '../../types/sheet';
import { Button, Input } from '../ui';

interface InfoValues {
  referee_1: string;
  referee_2: string;
  table_official: string;
  first_half_start: string;
  first_half_end: string;
  second_half_start: string;
  second_half_end: string;
  observations: string;
}

interface MatchInfoPanelProps {
  info: SheetInfo;
  disabled: boolean;
  onSave: (payload: Record<string, string | null>) => Promise<boolean>;
}

const toValues = (info: SheetInfo): InfoValues => ({
  referee_1: info.referee_1 ?? '',
  referee_2: info.referee_2 ?? '',
  table_official: info.table_official ?? '',
  first_half_start: info.first_half_start ?? '',
  first_half_end: info.first_half_end ?? '',
  second_half_start: info.second_half_start ?? '',
  second_half_end: info.second_half_end ?? '',
  observations: info.observations ?? '',
});

const nowHHmm = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

/**
 * Autoridades del juego, horarios de cada tiempo y observaciones generales.
 * Usa campos controlados de React (sin librería de formularios): lo que se ve en pantalla es lo que se guarda.
 */
export const MatchInfoPanel: React.FC<MatchInfoPanelProps> = ({ info, disabled, onSave }) => {
  const [values, setValues] = useState<InfoValues>(() => toValues(info));
  const [isSaving, setIsSaving] = useState(false);

  // Si los datos cambian en el servidor (por ejemplo, después de guardar), el formulario los refleja;
  // si no cambiaron, no se pisa lo que se está escribiendo.
  const signature = JSON.stringify(toValues(info));
  const lastSignature = useRef(signature);
  useEffect(() => {
    if (lastSignature.current !== signature) {
      lastSignature.current = signature;
      setValues(JSON.parse(signature));
    }
  }, [signature]);

  const update = (name: keyof InfoValues, value: string) => setValues((current) => ({ ...current, [name]: value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();

    const payload = Object.fromEntries(
      Object.entries(values).map(([key, value]: [string, string]) => [key, value.trim() === '' ? null : value.trim()])
    );

    setIsSaving(true);
    await onSave(payload);
    setIsSaving(false);
  };

  // "Ahora" rellena la hora actual: útil para llevar el juego en línea
  const timeField = (label: string, name: keyof InfoValues) => (
    <div className="flex items-end gap-2">
      <div className="flex-1">
        <Input
          label={label}
          type="time"
          disabled={disabled}
          value={values[name]}
          onChange={(e) => update(name, e.target.value)}
        />
      </div>
      <Button size="sm" variant="ghost" disabled={disabled} onClick={() => update(name, nowHHmm())}>
        Ahora
      </Button>
    </div>
  );

  return (
    <form onSubmit={submit} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-5" noValidate>
      <h3 className="text-base font-bold text-white">Datos del partido</h3>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {timeField('1er tiempo · inicio', 'first_half_start')}
        {timeField('1er tiempo · final', 'first_half_end')}
        {timeField('2do tiempo · inicio', 'second_half_start')}
        {timeField('2do tiempo · final', 'second_half_end')}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Input
          label="Árbitro 1"
          disabled={disabled}
          value={values.referee_1}
          onChange={(e) => update('referee_1', e.target.value)}
        />
        <Input
          label="Árbitro 2"
          disabled={disabled}
          value={values.referee_2}
          onChange={(e) => update('referee_2', e.target.value)}
        />
        <Input
          label="Mesa técnica"
          disabled={disabled}
          value={values.table_official}
          onChange={(e) => update('table_official', e.target.value)}
        />
      </div>

      <div>
        <label htmlFor="sheet-observations" className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
          Observaciones
        </label>
        <textarea
          id="sheet-observations"
          rows={3}
          disabled={disabled}
          value={values.observations}
          onChange={(e) => update('observations', e.target.value)}
          className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm placeholder-slate-500 focus:outline-none focus:border-emerald-500 focus-visible:ring-2 focus-visible:ring-emerald-500/30 transition disabled:opacity-60"
        />
      </div>

      {!disabled && (
        <div className="flex justify-end">
          <Button type="submit" loading={isSaving}>
            Guardar datos del partido
          </Button>
        </div>
      )}
    </form>
  );
};