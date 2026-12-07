import type { Currency, PaymentConcept, PaymentMethod, PaymentRow, PaymentStatus } from '../types/finance';

export const CURRENCY_LABEL: Record<Currency, string> = {
  USD: 'Divisas ($)',
  VES: 'Bolívares (Bs)',
};

export const METHOD_LABEL: Record<PaymentMethod, string> = {
  cash: 'Efectivo',
  mobile_payment: 'Pago móvil',
  transfer: 'Transferencia',
  other: 'Otro',
};

export const CONCEPT_LABEL: Record<PaymentConcept, string> = {
  entry_fee: 'Inscripción',
  referee_fee: 'Arbitraje',
  team_fine: 'Multa del equipo',
  other: 'Otro',
  card_fine: 'Multa por tarjeta',
};

export const PAYMENT_STATUS: Record<PaymentStatus, { label: string; tone: 'emerald' | 'amber' | 'red' }> = {
  approved: { label: 'Aprobado', tone: 'emerald' },
  pending: { label: 'Por verificar', tone: 'amber' },
  rejected: { label: 'Anulado', tone: 'red' },
};

export const CARD_LABEL = { yellow: '🟨 Amarilla', blue: '🟦 Doble amarilla', red: '🟥 Roja' } as const;

export const formatUsd = (value: number): string => `$${value.toFixed(2)}`;

export const formatBs = (value: number): string =>
  `Bs ${value.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const formatMoney = (amount: number, currency: Currency): string =>
  currency === 'VES' ? formatBs(amount) : formatUsd(amount);

/** "Bs 500,00 (tasa 50) ≈ $10.00" o "$10.00" */
export const describeAmount = (
  payment: Pick<PaymentRow, 'amount' | 'currency' | 'exchange_rate' | 'amount_usd'>
): string =>
  payment.currency === 'VES'
    ? `${formatBs(payment.amount)} (tasa ${payment.exchange_rate ?? '?'}) ≈ ${formatUsd(payment.amount_usd)}`
    : formatUsd(payment.amount);
