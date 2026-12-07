import React, { useState } from 'react';
import type { PaymentConcept, PaymentLinePayload, Statement } from '../../types/finance';
import { CONCEPT_LABEL } from '../../constants/payments';
import { Select } from '../ui';
import { PaymentLinesForm } from './PaymentLinesForm';

export interface AdminPaymentPayload {
  concept: Exclude<PaymentConcept, 'card_fine'>;
  match_id: number | null;
  lines: PaymentLinePayload[];
}

interface AdminPaymentFormProps {
  statement: Statement;
  lastRate: number | null;
  onSubmit: (payload: AdminPaymentPayload) => Promise<boolean>;
  onCancel: () => void;
}

type Concept = AdminPaymentPayload['concept'];
const CONCEPTS: Concept[] = ['entry_fee', 'referee_fee', 'team_fine', 'other'];

/** Pago de un equipo registrado por el admin: elige a qué corresponde y cómo se pagó. */
export const AdminPaymentForm: React.FC<AdminPaymentFormProps> = ({ statement, lastRate, onSubmit, onCancel }) => {
  const firstWithDebt: Concept =
    statement.entry.balance > 0 ? 'entry_fee' : statement.referee.balance > 0 ? 'referee_fee' : statement.fines.balance > 0 ? 'team_fine' : 'referee_fee';

  const [concept, setConcept] = useState<Concept>(firstWithDebt);
  const [matchId, setMatchId] = useState('');

  const openMatches = statement.referee.matches.filter((m) => m.paid + m.pending + 0.005 < m.amount);

  const suggestedUsd = (() => {
    if (concept === 'entry_fee') return Math.max(statement.entry.balance, 0);
    if (concept === 'team_fine') return Math.max(statement.fines.balance, 0);
    if (concept === 'referee_fee') {
      const match = statement.referee.matches.find((m) => String(m.match_id) === matchId);
      return match ? Math.max(match.amount - match.paid - match.pending, 0) : Math.max(statement.referee.balance, 0);
    }
    return 0;
  })();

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
              {CONCEPT_LABEL[c]}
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
