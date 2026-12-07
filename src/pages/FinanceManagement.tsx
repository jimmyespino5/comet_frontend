import React, { useCallback, useEffect, useState } from 'react';
import { api } from '../services/api';
import { useIsAdmin } from '../hooks/useIsAdmin';
import { useTournamentPicker } from '../hooks/useTournamentPicker';
import type { FinanceData, PaymentLinePayload, PaymentRow, PaymentStatus, Statement } from '../types/finance';
import { formatUsd } from '../constants/payments';
import { Button, Modal, PageHeader, Select } from '../components/ui';
import { StatementCard } from '../components/finance/StatementCard';
import { AdminPaymentForm } from '../components/finance/AdminPaymentForm';
import type { AdminPaymentPayload } from '../components/finance/AdminPaymentForm';
import { PaymentLinesForm } from '../components/finance/PaymentLinesForm';
import { FineForm } from '../components/finance/FineForm';
import { FeesForm } from '../components/finance/FeesForm';
import type { FeesPayload } from '../components/finance/FeesForm';

type CardItem = Statement['cards']['items'][number];

const balanceClass = (value: number) => (value > 0.005 ? 'text-red-400 font-semibold' : 'text-slate-500');
const balanceText = (value: number) => (value > 0.005 ? formatUsd(value) : '—');

/**
 * Deudas, multas y pagos.
 *  - Admin: panorama de todos los equipos, registro de pagos (Bs, divisas, pago móvil, efectivo o combinados) y multas.
 *  - Delegado: el estado de cuenta de sus equipos, solo lectura.
 */
export const FinanceManagement: React.FC = () => {
  const isAdmin = useIsAdmin();
  const { tournaments, tournamentId, setTournamentId, isLoadingList } = useTournamentPicker();

  const [data, setData] = useState<FinanceData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const [detailId, setDetailId] = useState<number | null>(null);
  const [payId, setPayId] = useState<number | null>(null);
  const [fineId, setFineId] = useState<number | null>(null);
  const [cardPay, setCardPay] = useState<{ registrationId: number; item: CardItem } | null>(null);
  const [feesOpen, setFeesOpen] = useState(false);

  const loadFinances = useCallback(async (id: number) => {
    try {
      const response = await api.get(`/api/tournaments/${id}/finances`);
      setData(response.data);
    } catch (err: any) {
      setData(null);
      alert(err.response?.data?.message || 'No se pudieron cargar las deudas.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (tournamentId === null) {
      if (!isLoadingList) setIsLoading(false);
      return;
    }
    setIsLoading(true);
    loadFinances(tournamentId);
  }, [tournamentId, isLoadingList, loadFinances]);

  const refresh = async () => {
    if (tournamentId !== null) await loadFinances(tournamentId);
  };

  const run = async (action: () => Promise<unknown>, fallbackError: string): Promise<boolean> => {
    try {
      await action();
      await refresh();
      return true;
    } catch (err: any) {
      alert(err.response?.data?.message || fallbackError);
      return false;
    }
  };

  // ---------- Acciones del admin ----------
  const savePayment = async (payload: AdminPaymentPayload): Promise<boolean> => {
    const ok = await run(() => api.post(`/api/tournament-registrations/${payId}/payments`, payload), 'No se pudo registrar el pago.');
    if (ok) setPayId(null);
    return ok;
  };

  const saveFine = async (payload: { reason: string; amount: number; notes: string | null }): Promise<boolean> => {
    const ok = await run(() => api.post(`/api/tournament-registrations/${fineId}/fines`, payload), 'No se pudo agregar la multa.');
    if (ok) setFineId(null);
    return ok;
  };

  const saveCardPayment = async (lines: PaymentLinePayload[]): Promise<boolean> => {
    if (!cardPay) return false;
    const ok = await run(
      () => api.post(`/api/match-sanctions/${cardPay.item.sanction_id}/payments`, { lines }),
      'No se pudo registrar el pago de la multa.'
    );
    if (ok) setCardPay(null);
    return ok;
  };

  const setPaymentStatus = async (payment: PaymentRow, status: PaymentStatus) => {
    if (status === 'rejected' && !window.confirm('¿Anular este pago? Dejará de descontarse de la deuda.')) return;
    const url = payment.kind === 'card' ? `/api/player-payments/${payment.id}` : `/api/team-payments/${payment.id}`;
    await run(() => api.patch(url, { status }), 'No se pudo cambiar el estado del pago.');
  };

  const removeFine = async (id: number) => {
    if (!window.confirm('¿Eliminar esta multa?')) return;
    await run(() => api.delete(`/api/team-fines/${id}`), 'No se pudo eliminar la multa.');
  };

  const saveFees = async (payload: FeesPayload): Promise<boolean> => {
    const ok = await run(() => api.patch(`/api/tournaments/${tournamentId}/fees`, payload), 'No se pudieron guardar los montos.');
    if (ok) setFeesOpen(false);
    return ok;
  };

  // ---------- Datos derivados ----------
  const statements = data?.statements ?? [];
  const byId = (id: number | null) => statements.find((s) => s.registration_id === id) ?? null;
  const totalDue = statements.reduce((sum, s) => sum + s.total_due, 0);
  const totalPending = statements.reduce((sum, s) => sum + s.pending_verification, 0);
  const teamsWithDebt = statements.filter((s) => s.total_due > 0.005).length;
  const anyActionOpen = payId !== null || fineId !== null || cardPay !== null;

  const detail = byId(detailId);
  const payStatement = byId(payId);
  const cardPayStatement = cardPay ? byId(cardPay.registrationId) : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title={isAdmin ? 'Deudas, multas y pagos' : 'Mis deudas'}
        description={
          isAdmin
            ? 'Inscripción, arbitraje, multas y tarjetas de cada equipo. Los pagos pueden ser en Bs, divisas, pago móvil, efectivo o una combinación.'
            : 'Lo que debe tu equipo y los pagos que ya se han registrado. Los montos están en dólares.'
        }
        action={
          isAdmin && data ? (
            <Button variant="secondary" size="sm" onClick={() => setFeesOpen(true)}>
              ⚙️ Montos del torneo
            </Button>
          ) : undefined
        }
      />

      {!isLoadingList && tournaments.length === 0 && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-10 text-center space-y-2">
          <div className="text-4xl" aria-hidden="true">💳</div>
          <h3 className="text-lg font-bold text-white">
            {isAdmin ? 'Aún no hay torneos' : 'Aún no estás inscrito en ningún torneo'}
          </h3>
          <p className="text-xs text-slate-400">Cuando haya un torneo con equipos inscritos, aquí verás las cuentas.</p>
        </div>
      )}

      {tournaments.length > 0 && (
        <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl sm:max-w-sm">
          <Select label="Torneo" value={tournamentId ?? ''} onChange={(e) => setTournamentId(Number(e.target.value))}>
            {tournaments.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
                {t.edition ? ` (${t.edition})` : ''}
              </option>
            ))}
          </Select>
        </div>
      )}

      {isLoading && tournaments.length > 0 && (
        <div className="text-center text-slate-400 py-16 text-sm" role="status">
          Calculando cuentas...
        </div>
      )}

      {!isLoading && data && (
        <>
          {/* Montos vigentes */}
          <p className="text-xs text-slate-300 bg-slate-900 border border-slate-800 rounded-xl p-3">
            Inscripción {formatUsd(data.tournament.entry_fee)} · Arbitraje {formatUsd(data.tournament.referee_fee_per_match)} por partido ·
            Tarjeta amarilla {formatUsd(data.tournament.yellow_fine)} · Doble amarilla {formatUsd(data.tournament.blue_fine)} · Roja{' '}
            {formatUsd(data.tournament.red_fine)}
          </p>

          {isAdmin && statements.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
                <p className="text-xs text-slate-400">Total por cobrar</p>
                <p className="text-2xl font-extrabold text-red-400 tabular-nums">{formatUsd(totalDue)}</p>
              </div>
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
                <p className="text-xs text-slate-400">Equipos con deuda</p>
                <p className="text-2xl font-extrabold text-white tabular-nums">
                  {teamsWithDebt} <span className="text-sm text-slate-400 font-normal">de {statements.length}</span>
                </p>
              </div>
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
                <p className="text-xs text-slate-400">Pagos por verificar</p>
                <p className="text-2xl font-extrabold text-amber-300 tabular-nums">{formatUsd(totalPending)}</p>
              </div>
            </div>
          )}

          {statements.length === 0 && (
            <p className="text-sm text-slate-400 bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center">
              Aún no hay equipos inscritos en este torneo.
            </p>
          )}

          {/* Admin: tabla de todos los equipos */}
          {isAdmin && statements.length > 0 && (
            <section className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden" aria-label="Cuentas por equipo">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <caption className="sr-only">Deudas por equipo</caption>
                  <thead>
                    <tr className="text-xs uppercase tracking-wider text-slate-400 bg-slate-950/50">
                      <th scope="col" className="py-3 pl-5 pr-2 text-left">Equipo</th>
                      <th scope="col" className="py-3 px-2 text-right">Inscripción</th>
                      <th scope="col" className="py-3 px-2 text-right">Arbitraje</th>
                      <th scope="col" className="py-3 px-2 text-right">Multas</th>
                      <th scope="col" className="py-3 px-2 text-right">Tarjetas</th>
                      <th scope="col" className="py-3 px-2 text-right text-white">Total</th>
                      <th scope="col" className="py-3 pl-2 pr-5 text-right">
                        <span className="sr-only">Acciones</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {statements.map((s) => (
                      <tr key={s.registration_id}>
                        <td className="py-3 pl-5 pr-2 text-white font-medium">
                          {s.team.name}
                          {s.group_name && <span className="block text-xs text-slate-400 font-normal">{s.group_name}</span>}
                        </td>
                        <td className={`py-3 px-2 text-right tabular-nums ${balanceClass(s.entry.balance)}`}>{balanceText(s.entry.balance)}</td>
                        <td className={`py-3 px-2 text-right tabular-nums ${balanceClass(s.referee.balance)}`}>{balanceText(s.referee.balance)}</td>
                        <td className={`py-3 px-2 text-right tabular-nums ${balanceClass(s.fines.balance)}`}>{balanceText(s.fines.balance)}</td>
                        <td className={`py-3 px-2 text-right tabular-nums ${balanceClass(s.cards.balance)}`}>{balanceText(s.cards.balance)}</td>
                        <td className="py-3 px-2 text-right tabular-nums font-extrabold text-white">
                          {s.total_due > 0.005 ? formatUsd(s.total_due) : <span className="text-emerald-400 font-semibold">Al día</span>}
                        </td>
                        <td className="py-3 pl-2 pr-5 text-right">
                          <Button size="sm" variant="secondary" onClick={() => setDetailId(s.registration_id)}>
                            Ver cuenta
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Delegado: su estado de cuenta */}
          {!isAdmin && (
            <div className="space-y-6">
              {statements.map((s) => (
                <StatementCard key={s.registration_id} statement={s} canManage={false} />
              ))}
            </div>
          )}
        </>
      )}

      {/* ---------- Modales del admin ---------- */}
      <Modal
        open={detail !== null && !anyActionOpen}
        onClose={() => setDetailId(null)}
        title="Estado de cuenta"
        description={detail?.team.name}
        size="lg"
      >
        {detail && (
          <StatementCard
            statement={detail}
            canManage
            onPay={(s) => setPayId(s.registration_id)}
            onFine={(s) => setFineId(s.registration_id)}
            onPayCard={(s, item) => setCardPay({ registrationId: s.registration_id, item })}
            onSetPaymentStatus={setPaymentStatus}
            onRemoveFine={removeFine}
          />
        )}
      </Modal>

      <Modal
        open={payStatement !== null}
        onClose={() => setPayId(null)}
        title="Registrar pago"
        description={payStatement?.team.name}
        size="lg"
      >
        {payStatement && (
          <AdminPaymentForm
            statement={payStatement}
            lastRate={data?.last_exchange_rate ?? null}
            onSubmit={savePayment}
            onCancel={() => setPayId(null)}
          />
        )}
      </Modal>

      <Modal
        open={fineId !== null}
        onClose={() => setFineId(null)}
        title="Agregar multa"
        description={byId(fineId)?.team.name}
      >
        {fineId !== null && <FineForm onSubmit={saveFine} onCancel={() => setFineId(null)} />}
      </Modal>

      <Modal
        open={cardPay !== null}
        onClose={() => setCardPay(null)}
        title="Pagar multa de tarjeta"
        description={cardPay ? `${cardPay.item.player} · ${cardPayStatement?.team.name ?? ''}` : undefined}
        size="lg"
      >
        {cardPay && (
          <PaymentLinesForm
            suggestedUsd={Math.max(cardPay.item.amount - cardPay.item.paid, 0)}
            lastRate={data?.last_exchange_rate ?? null}
            submitLabel="Registrar pago"
            onSubmit={saveCardPayment}
            onCancel={() => setCardPay(null)}
          />
        )}
      </Modal>

      <Modal
        open={feesOpen}
        onClose={() => setFeesOpen(false)}
        title="Montos del torneo"
        description="Todos los montos están en dólares."
      >
        {feesOpen && data && (
          <FeesForm
            initial={{
              entry_fee: data.tournament.entry_fee,
              referee_fee_per_match: data.tournament.referee_fee_per_match,
              yellow_fine: data.tournament.yellow_fine,
              red_fine: data.tournament.red_fine,
              blue_fine: data.tournament.blue_fine,
            }}
            onSubmit={saveFees}
            onCancel={() => setFeesOpen(false)}
          />
        )}
      </Modal>
    </div>
  );
};
