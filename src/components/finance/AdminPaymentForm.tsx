import React, { useState } from 'react';
import type { PaymentConcept, PaymentLinePayload, Statement } from '../../types/finance';
import { CONCEPT_LABEL, formatUsd } from '../../constants/payments';
import { Select } from '../ui';
import { PaymentLinesForm } from './PaymentLinesForm';

export interface AdminPaymentPayload {
  concept: PaymentConcept;
  match_id: number | null;
  lines: PaymentLinePayload[];
}

interface AdminPaymentFormProps {
  statement: Statement;
  lastRate: number | null;
  /** Partido de la planilla desde la que se cobra: se preselecciona al cobrar arbitraje */
  defaultMatchId?: number | null;
  onSubmit: (payload: AdminPaymentPayload) => Promise<boolean>;
  onCancel: () => void;
}

type Concept = AdminPaymentPayload['concept'];
const CONCEPTS: Concept[] = ['entry_fee', 'referee_fee', 'card_fine', 'team_fine', 'other'];
const LABEL: Record<Concept, string> = { ...CONCEPT_LABEL, card_fine: 'Multas por tarjetas' };

/** Cobro a un equipo (admin o mesa técnica): elige a qué corresponde y cómo se pagó. */
export const AdminPaymentForm: React.FC<AdminPaymentFormProps> = ({ statement, lastRate, defaultMatchId = null, onSubmit, onCancel }) => {
  // Lo que el equipo debe por cada concepto
  const pendingOf = (c: Concept): number => {
    if (c === 'entry_fee') return Math.max(statement.entry.balance, 0);
    if (c === 'team_fine') return Math.max(statement.fines.balance, 0);
    if (c === 'card_fine') return Math.max(statement.cards.balance, 0);
    if (c === 'referee_fee') return Math.max(statement.referee.balance, 0);
    return 0;
  };

  const openMatches = statement.referee.matches.filter((m) => m.paid + m.pending + 0.005 < m.amount);

  const firstWithDebt: Concept = (['entry_fee', 'referee_fee', 'card_fine', 'team_fine'] as Concept[]).find((c) => pendingOf(c) > 0.005) ?? 'referee_fee';

  const [concept, setConcept] = useState<Concept>(firstWithDebt);
  const [matchId, setMatchId] = useState(defaultMatchId !== null && openMatches.some((m) => m.match_id === defaultMatchId) ? String(defaultMatchId) : '');

  const suggestedUsd = (() => {
    if (concept === 'referee_fee') {
      const match = statement.referee.matches.find((m) => String(m.match_id) === matchId);
      return match ? Math.max(match.amount - match.paid - match.pending, 0) : pendingOf('referee_fee');
    }
    return pendingOf(concept);
  })();

  const pending = pendingOf(concept);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Select
          label="¿A qué corresponde?"
          value={concept}
          onChange={(e) => {
            setConcept(e.target.value as Concept);
            setMatchId('');
          }}
        >
          {CONCEPTS.map((c) => (
            <option key={c} value={c}>
              {LABEL[c]}
            </option>
          ))}
        </Select>

        {concept === 'referee_fee' && (
          <Select label="Partido" value={matchId} onChange={(e) => setMatchId(e.target.value)}>
            <option value="">General (abono sin partido)</option>
            {openMatches.map((m) => (
              <option key={m.match_id} value={m.match_id}>
                {m.label}
              </option>
            ))}
          </Select>
        )}
      </div>

      <p className="text-xs text-slate-400">
        {concept === 'other'
          ? 'Cualquier otro cobro: no se descuenta de ninguna deuda.'
          : pending > 0.005
            ? `Debe por este concepto: ${formatUsd(pending)}.`
            : concept === 'referee_fee'
              ? 'Arbitraje al día. Puedes registrar un abono adelantado.'
              : 'El equipo no tiene deuda por este concepto.'}
        {concept === 'card_fine' && ' El pago se aplica a las tarjetas pendientes, de la más antigua a la más reciente.'}
      </p>

      {/* key: al cambiar el concepto o el partido se reinicia con el monto sugerido correcto */}
      <PaymentLinesForm
        key={`${concept}-${matchId}`}
        suggestedUsd={suggestedUsd}
        lastRate={lastRate}
        onSubmit={(lines) => onSubmit({ concept, match_id: matchId ? Number(matchId) : null, lines })}
        onCancel={onCancel}
      />
    </div>
  );
};