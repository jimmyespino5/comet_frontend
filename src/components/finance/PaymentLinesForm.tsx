import React, { useRef, useState } from 'react';
import type { Currency, PaymentLinePayload, PaymentMethod } from '../../types/finance';
import { CURRENCY_LABEL, METHOD_LABEL, formatUsd } from '../../constants/payments';
import { Button, Input, Select } from '../ui';

interface LineState {
  key: number;
  currency: Currency;
  method: PaymentMethod;
  amount: string;
  rate: string;
  reference: string;
}

interface PaymentLinesFormProps {
  /** Lo que falta por pagar, en dólares: se sugiere en la primera línea */
  suggestedUsd?: number;
  /** Última tasa usada (Bs por $1), para sugerirla en pagos en bolívares */
  lastRate?: number | null;
  submitLabel?: string;
  onSubmit: (lines: PaymentLinePayload[]) => Promise<boolean>;
  onCancel: () => void;
}

/**
 * Pago con una o varias formas de pago: bolívares o divisas, en efectivo, pago móvil o transferencia.
 * Muestra el equivalente en dólares de cada línea y el total.
 */
export const PaymentLinesForm: React.FC<PaymentLinesFormProps> = ({
  suggestedUsd = 0,
  lastRate = null,
  submitLabel = 'Registrar pago',
  onSubmit,
  onCancel,
}) => {
  const nextKey = useRef(1);

  const newLine = (amount = ''): LineState => ({
    key: nextKey.current++,
    currency: 'USD',
    method: 'cash',
    amount,
    rate: lastRate ? String(lastRate) : '',
    reference: '',
  });

  const [lines, setLines] = useState<LineState[]>(() => [newLine(suggestedUsd > 0 ? suggestedUsd.toFixed(2) : '')]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const update = (key: number, patch: Partial<LineState>) =>
    setLines((current) => current.map((line) => (line.key === key ? { ...line, ...patch } : line)));

  const toUsd = (line: LineState): number => {
    const amount = parseFloat(line.amount);
    if (!(amount > 0)) return 0;
    if (line.currency === 'USD') return amount;
    const rate = parseFloat(line.rate);
    return rate > 0 ? amount / rate : 0;
  };

  const total = Math.round(lines.reduce((sum, line) => sum + toUsd(line), 0) * 100) / 100;
  const remaining = Math.round((suggestedUsd - total) * 100) / 100;

  const submit = async () => {
    for (const line of lines) {
      if (!(parseFloat(line.amount) > 0)) {
        setError('Indica el monto de cada forma de pago.');
        return;
      }
      if (line.currency === 'VES' && !(parseFloat(line.rate) > 0)) {
        setError('Indica la tasa de cambio (Bs por $1) en los pagos en bolívares.');
        return;
      }
    }
    setError(null);

    const payload: PaymentLinePayload[] = lines.map((line) => ({
      currency: line.currency,
      method: line.method,
      amount: Number(parseFloat(line.amount).toFixed(2)),
      ...(line.currency === 'VES' ? { exchange_rate: parseFloat(line.rate) } : {}),
      reference_number: line.reference.trim() || null,
    }));

    setBusy(true);
    await onSubmit(payload);
    setBusy(false);
  };

  return (
    <div className="space-y-4">
      {lines.map((line, index) => (
        <fieldset key={line.key} className="border border-slate-800 rounded-xl p-4 space-y-3 bg-slate-950">
          <legend className="px-2 text-xs font-semibold text-slate-300">
            {lines.length > 1 ? `Forma de pago ${index + 1}` : 'Forma de pago'}
          </legend>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Select
              label="Moneda"
              value={line.currency}
              onChange={(e) => update(line.key, { currency: e.target.value as Currency })}
            >
              {(Object.keys(CURRENCY_LABEL) as Currency[]).map((currency) => (
                <option key={currency} value={currency}>
                  {CURRENCY_LABEL[currency]}
                </option>
              ))}
            </Select>

            <Select
              label="Método"
              value={line.method}
              onChange={(e) => update(line.key, { method: e.target.value as PaymentMethod })}
            >
              {(Object.keys(METHOD_LABEL) as PaymentMethod[]).map((method) => (
                <option key={method} value={method}>
                  {METHOD_LABEL[method]}
                </option>
              ))}
            </Select>

            <Input
              label={line.currency === 'VES' ? 'Monto (Bs)' : 'Monto ($)'}
              type="number"
              min={0}
              step="0.01"
              inputMode="decimal"
              value={line.amount}
              onChange={(e) => update(line.key, { amount: e.target.value })}
            />
          </div>

          {(line.currency === 'VES' || line.method === 'mobile_payment' || line.method === 'transfer') && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {line.currency === 'VES' && (
                <Input
                  label="Tasa (Bs por $1)"
                  type="number"
                  min={0}
                  step="0.0001"
                  inputMode="decimal"
                  value={line.rate}
                  onChange={(e) => update(line.key, { rate: e.target.value })}
                />
              )}
              {(line.method === 'mobile_payment' || line.method === 'transfer') && (
                <Input
                  label="Referencia"
                  value={line.reference}
                  onChange={(e) => update(line.key, { reference: e.target.value })}
                />
              )}
            </div>
          )}

          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400">
              Equivale a <span className="text-white font-semibold">{formatUsd(toUsd(line))}</span>
            </span>
            {lines.length > 1 && (
              <button
                type="button"
                onClick={() => setLines((current) => current.filter((l) => l.key !== line.key))}
                className="text-red-400 hover:text-red-300 rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
              >
                Quitar
              </button>
            )}
          </div>
        </fieldset>
      ))}

      <Button variant="ghost" size="sm" onClick={() => setLines((current) => [...current, newLine()])} disabled={lines.length >= 6}>
        ➕ Agregar otra forma de pago
      </Button>

      <div className="flex flex-wrap items-center justify-between gap-2 text-sm bg-slate-950 border border-slate-800 rounded-xl px-4 py-3">
        <span className="text-slate-300">
          Total: <span className="text-white font-bold">{formatUsd(total)}</span>
        </span>
        {suggestedUsd > 0 && (
          <span className={remaining > 0.005 ? 'text-amber-300' : 'text-emerald-300'}>
            {remaining > 0.005
              ? `Quedaría pendiente ${formatUsd(remaining)}`
              : remaining < -0.005
                ? `Excede por ${formatUsd(-remaining)}`
                : 'Cubre el monto completo'}
          </span>
        )}
      </div>

      {error && (
        <p role="alert" className="text-sm text-red-400">
          {error}
        </p>
      )}

      <div className="flex justify-end gap-3 pt-2">
        <Button variant="secondary" onClick={onCancel} disabled={busy}>
          Cancelar
        </Button>
        <Button loading={busy} onClick={submit}>
          {submitLabel}
        </Button>
      </div>
    </div>
  );
};
