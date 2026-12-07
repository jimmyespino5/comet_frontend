import React from 'react';
import type { PaymentRow, PaymentStatus, Statement } from '../../types/finance';
import {
  CARD_LABEL,
  CONCEPT_LABEL,
  METHOD_LABEL,
  PAYMENT_STATUS,
  describeAmount,
  formatUsd,
} from '../../constants/payments';
import { Badge, Button } from '../ui';

interface StatementCardProps {
  statement: Statement;
  canManage: boolean;
  onPay?: (statement: Statement) => void;
  onFine?: (statement: Statement) => void;
  onPayCard?: (statement: Statement, item: Statement['cards']['items'][number]) => void;
  onSetPaymentStatus?: (payment: PaymentRow, status: PaymentStatus) => void;
  onRemoveFine?: (fineId: number) => void;
}

const BalanceCell: React.FC<{ balance: number }> = ({ balance }) => {
  if (balance > 0.005) return <span className="font-bold text-red-400 tabular-nums">{formatUsd(balance)}</span>;
  if (balance < -0.005) return <span className="font-bold text-blue-300 tabular-nums">A favor {formatUsd(-balance)}</span>;
  return <span className="font-semibold text-emerald-400">Al día</span>;
};

const summaryClass = 'cursor-pointer text-sm font-semibold text-slate-200 py-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 rounded';

/** Estado de cuenta de un equipo: qué debe, qué ha pagado y el detalle de cada cobro. */
export const StatementCard: React.FC<StatementCardProps> = ({
  statement: s,
  canManage,
  onPay,
  onFine,
  onPayCard,
  onSetPaymentStatus,
  onRemoveFine,
}) => {
  const rows = [
    { label: 'Inscripción', category: s.entry },
    { label: `Arbitraje (${s.referee.matches.length} ${s.referee.matches.length === 1 ? 'partido' : 'partidos'})`, category: s.referee },
    { label: 'Multas del equipo', category: s.fines },
    { label: 'Multas por tarjetas', category: s.cards },
  ];

  return (
    <article className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-5" aria-label={`Estado de cuenta de ${s.team.name}`}>
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h3 className="text-lg font-bold text-white">{s.team.name}</h3>
          {s.group_name && <p className="text-xs text-slate-400">{s.group_name}</p>}
        </div>
        <div className="text-right">
          <p className="text-xs text-slate-400">Total que debe</p>
          <p className={`text-2xl font-extrabold tabular-nums ${s.total_due > 0.005 ? 'text-red-400' : 'text-emerald-400'}`}>
            {s.total_due > 0.005 ? formatUsd(s.total_due) : 'Al día'}
          </p>
          {s.credit > 0.005 && <p className="text-xs text-blue-300">Saldo a favor: {formatUsd(s.credit)}</p>}
          {s.pending_verification > 0.005 && (
            <p className="text-xs text-amber-300">Por verificar: {formatUsd(s.pending_verification)}</p>
          )}
        </div>
      </header>

      <div className="overflow-x-auto border border-slate-800 rounded-xl">
        <table className="w-full text-sm">
          <caption className="sr-only">Resumen de cobros de {s.team.name}</caption>
          <thead>
            <tr className="text-xs uppercase tracking-wider text-slate-400 bg-slate-950/50">
              <th scope="col" className="py-2.5 pl-4 pr-2 text-left">Concepto</th>
              <th scope="col" className="py-2.5 px-2 text-right">Cobrado</th>
              <th scope="col" className="py-2.5 px-2 text-right">Pagado</th>
              <th scope="col" className="py-2.5 pl-2 pr-4 text-right">Pendiente</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {rows.map(({ label, category }) => (
              <tr key={label}>
                <td className="py-2.5 pl-4 pr-2 text-white">{label}</td>
                <td className="py-2.5 px-2 text-right tabular-nums text-slate-300">{formatUsd(category.charge)}</td>
                <td className="py-2.5 px-2 text-right tabular-nums text-slate-300">{formatUsd(category.paid)}</td>
                <td className="py-2.5 pl-2 pr-4 text-right">
                  <BalanceCell balance={category.balance} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {canManage && (
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={() => onPay?.(s)}>
            💵 Registrar pago
          </Button>
          <Button size="sm" variant="secondary" onClick={() => onFine?.(s)}>
            ➕ Agregar multa
          </Button>
        </div>
      )}

      {s.referee.matches.length > 0 && (
        <details className="border-t border-slate-800 pt-3">
          <summary className={summaryClass}>Arbitraje por partido ({s.referee.matches.length})</summary>
          <ul className="divide-y divide-slate-800 mt-2">
            {s.referee.matches.map((match) => {
              const done = match.paid + 0.005 >= match.amount;
              const status = done ? ['Pagado', 'emerald'] : match.pending > 0 ? ['Por verificar', 'amber'] : match.paid > 0 ? ['Parcial', 'amber'] : ['Sin pagar', 'red'];
              return (
                <li key={match.match_id} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <span className="text-slate-200">{match.label}</span>
                  <span className="flex items-center gap-3">
                    <span className="text-xs text-slate-400 tabular-nums">
                      {formatUsd(match.paid)} / {formatUsd(match.amount)}
                    </span>
                    <Badge tone={status[1] as 'emerald' | 'amber' | 'red'}>{status[0]}</Badge>
                  </span>
                </li>
              );
            })}
          </ul>
        </details>
      )}

      {s.fines.items.length > 0 && (
        <details className="border-t border-slate-800 pt-3">
          <summary className={summaryClass}>Multas del equipo ({s.fines.items.length})</summary>
          <ul className="divide-y divide-slate-800 mt-2">
            {s.fines.items.map((fine) => (
              <li key={fine.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                <span className="text-slate-200">
                  {fine.reason}
                  {fine.notes && <span className="block text-xs text-slate-400">{fine.notes}</span>}
                </span>
                <span className="flex items-center gap-2">
                  <span className="text-slate-300 tabular-nums">{formatUsd(fine.amount)}</span>
                  {canManage && (
                    <button
                      type="button"
                      onClick={() => onRemoveFine?.(fine.id)}
                      aria-label={`Eliminar multa ${fine.reason}`}
                      className="w-7 h-7 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
                    >
                      ✕
                    </button>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}

      {s.cards.items.length > 0 && (
        <details className="border-t border-slate-800 pt-3">
          <summary className={summaryClass}>Multas por tarjetas ({s.cards.items.length})</summary>
          <ul className="divide-y divide-slate-800 mt-2">
            {s.cards.items.map((item) => {
              const settled = item.paid + 0.005 >= item.amount;
              return (
                <li key={item.sanction_id} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <span className="text-slate-200">
                    {CARD_LABEL[item.card_type]} · {item.player}
                  </span>
                  <span className="flex items-center gap-3">
                    <span className="text-xs text-slate-400 tabular-nums">
                      {formatUsd(item.paid)} / {formatUsd(item.amount)}
                    </span>
                    {settled ? (
                      <Badge tone="emerald">Pagada</Badge>
                    ) : (
                      canManage && (
                        <Button size="sm" variant="secondary" onClick={() => onPayCard?.(s, item)}>
                          Pagar
                        </Button>
                      )
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        </details>
      )}

      <section className="border-t border-slate-800 pt-3" aria-label="Pagos registrados">
        <h4 className="text-sm font-semibold text-slate-200 mb-2">Pagos registrados ({s.payments.length})</h4>
        {s.payments.length === 0 ? (
          <p className="text-sm text-slate-400">Todavía no hay pagos registrados.</p>
        ) : (
          <ul className="divide-y divide-slate-800">
            {s.payments.map((payment) => {
              const status = PAYMENT_STATUS[payment.status];
              return (
                <li key={`${payment.kind}-${payment.id}`} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                  <span className="min-w-0">
                    <span className="block text-white">
                      {CONCEPT_LABEL[payment.concept]} · {METHOD_LABEL[payment.method]}
                    </span>
                    <span className="block text-xs text-slate-400">
                      {payment.payment_date} · {describeAmount(payment)}
                      {payment.reference_number ? ` · Ref. ${payment.reference_number}` : ''}
                    </span>
                  </span>
                  <span className="flex items-center gap-2">
                    <Badge tone={status.tone}>{status.label}</Badge>
                    {canManage && payment.status !== 'rejected' && (
                      <Button size="sm" variant="ghost" onClick={() => onSetPaymentStatus?.(payment, 'rejected')}>
                        Anular
                      </Button>
                    )}
                    {canManage && payment.status === 'rejected' && (
                      <Button size="sm" variant="ghost" onClick={() => onSetPaymentStatus?.(payment, 'approved')}>
                        Restaurar
                      </Button>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </article>
  );
};
