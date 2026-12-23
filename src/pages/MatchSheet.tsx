import React, { useCallback, useEffect, useState } from 'react';
import { api } from '../services/api';
import { GAME_STATUS } from '../constants/matchStatus';
import { formatMatchDay, formatMatchTime } from '../utils/matchDate';
import type { CardType, LineupEntry, SheetData, SheetPayment, SheetTeam, TeamStats } from '../types/sheet';
import { Badge, Button, Modal } from '../components/ui';
import { MatchInfoPanel } from '../components/sheet/MatchInfoPanel';
import { TeamSheetPanel } from '../components/sheet/TeamSheetPanel';
import { LineupForm } from '../components/sheet/LineupForm';
import { EventForm } from '../components/sheet/EventForm';
import { PenaltiesPanel } from '../components/sheet/PenaltiesPanel';
import { AdminPaymentForm } from '../components/finance/AdminPaymentForm';
import type { AdminPaymentPayload } from '../components/finance/AdminPaymentForm';
import { FineForm } from '../components/finance/FineForm';
import type { EventDraft, EventPayload } from '../components/sheet/EventForm';

const CARD_LABEL: Record<CardType, string> = { yellow: '🟨 Amarilla', blue: '🟦 Doble amarilla', red: '🟥 Roja' };
const GOAL_LABEL = { normal: 'Gol', penalty: 'Gol de penal', own_goal: 'Autogol' };

interface MatchSheetProps {
  gameId: number;
  onBack: () => void;
}

/** Planilla de juego digital: reemplaza a la hoja en papel de la mesa técnica. */
export const MatchSheet: React.FC<MatchSheetProps> = ({ gameId, onBack }) => {
  const [data, setData] = useState<SheetData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [lineupTeam, setLineupTeam] = useState<SheetTeam | null>(null);
  const [eventDraft, setEventDraft] = useState<EventDraft | null>(null);
  const [payTeam, setPayTeam] = useState<SheetTeam | null>(null);
  const [fineTeam, setFineTeam] = useState<SheetTeam | null>(null);

  const load = useCallback(async () => {
    try {
      const response = await api.get(`/api/games/${gameId}/sheet`);
      setData(response.data);
    } catch (err: any) {
      alert(err.response?.data?.message || 'No se pudo cargar la planilla.');
    } finally {
      setIsLoading(false);
    }
  }, [gameId]);

  useEffect(() => {
    load();
  }, [load]);

  // Todas las acciones del backend devuelven la planilla actualizada
  const mutate = async (request: () => Promise<{ data: SheetData }>, fallbackError: string): Promise<boolean> => {
    try {
      const response = await request();
      setData(response.data);
      return true;
    } catch (err: any) {
      alert(err.response?.data?.message || fallbackError);
      return false;
    }
  };

  const base = `/api/games/${gameId}/sheet`;

  const saveInfo = (payload: Record<string, string | null>) =>
    mutate(() => api.put(base, payload), 'No se pudieron guardar los datos del partido.');

  const updateStats = (registrationId: number, patch: Partial<TeamStats>) =>
    mutate(() => api.put(`${base}/teams/${registrationId}`, patch), 'No se pudo guardar el cambio.');

  const saveLineup = async (players: LineupEntry[]) => {
    if (!lineupTeam) return false;
    const ok = await mutate(
      () => api.put(`${base}/teams/${lineupTeam.registration_id}/lineup`, { players }),
      'No se pudo guardar la lista de jugadores.'
    );
    if (ok) setLineupTeam(null);
    return ok;
  };

  const saveEvent = async (draft: EventDraft, payload: EventPayload) => {
    const endpoint = draft.kind === 'goal' ? 'goals' : 'cards';
    const ok = await mutate(() => api.post(`${base}/${endpoint}`, payload), 'No se pudo registrar.');
    if (ok) setEventDraft(null);
    return ok;
  };

  const savePayment = async (payload: AdminPaymentPayload) => {
    if (!payTeam) return false;
    const ok = await mutate(
      () => api.post(`${base}/teams/${payTeam.registration_id}/payments`, payload),
      'No se pudo registrar el pago.'
    );
    if (ok) setPayTeam(null);
    return ok;
  };

  const saveFine = async (payload: { reason: string; amount: number; notes: string | null }) => {
    if (!fineTeam) return false;
    const ok = await mutate(() => api.post(`${base}/teams/${fineTeam.registration_id}/fines`, payload), 'No se pudo agregar la multa.');
    if (ok) setFineTeam(null);
    return ok;
  };

  const voidPayment = async (payment: SheetPayment) => {
    if (!window.confirm('¿Anular este pago?')) return;
    await mutate(
      () => api.delete(`${base}/payments/${payment.id}`, { params: { kind: payment.kind } }),
      'No se pudo anular el pago.'
    );
  };

  const removeFine = async (id: number) => {
    if (!window.confirm('¿Eliminar esta multa?')) return;
    await mutate(() => api.delete(`${base}/fines/${id}`), 'No se pudo eliminar la multa.');
  };

  const removeGoal = async (id: number) => {
    if (!window.confirm('¿Eliminar este gol? El marcador se recalculará.')) return;
    await mutate(() => api.delete(`${base}/goals/${id}`), 'No se pudo eliminar el gol.');
  };

  const removeCard = async (id: number) => {
    if (!window.confirm('¿Eliminar esta tarjeta?')) return;
    await mutate(() => api.delete(`${base}/cards/${id}`), 'No se pudo eliminar la tarjeta.');
  };

  const kickPenalty = (registrationId: number, playerId: number | null, scored: boolean) =>
    mutate(
      () => api.post(`${base}/penalties`, { registration_id: registrationId, player_id: playerId, scored }),
      'No se pudo registrar el tiro.'
    );

  const undoPenalty = async (id: number) => {
    await mutate(() => api.delete(`${base}/penalties/${id}`), 'No se pudo deshacer el tiro.');
  };

  const closeSheet = async () => {
    if (!data) return;

    const warnings: string[] = [];
    if (!data.sheet.referee_1) warnings.push('no hay árbitro registrado');
    data.teams.forEach((t) => {
      if (t.lineup.length === 0) warnings.push(`${t.team.name} no tiene jugadores en la lista`);
    });
    if (!data.sheet.first_half_start || !data.sheet.second_half_end) warnings.push('faltan las horas de inicio o de final');

    const [home, away] = data.teams;
    const message =
      `¿Cerrar la planilla con el marcador ${home.team.name} ${data.score.home} - ${data.score.away} ${away.team.name}?\n\n` +
      'El partido quedará finalizado y su resultado contará en la tabla de posiciones.' +
      (warnings.length ? `\n\nAdvertencias: ${warnings.join('; ')}.` : '');

    if (!window.confirm(message)) return;
    await mutate(() => api.post(`${base}/close`), 'No se pudo cerrar la planilla.');
  };

  const reopenSheet = async () => {
    if (!window.confirm('¿Reabrir la planilla? El partido volverá a estar "en juego".')) return;
    await mutate(() => api.post(`${base}/reopen`), 'No se pudo reabrir la planilla.');
  };

  if (isLoading) {
    return (
      <div className="text-center text-slate-400 py-16 text-sm" role="status">
        Cargando planilla...
      </div>
    );
  }

  if (!data) {
    return (
      <div className="space-y-4">
        <Button variant="secondary" onClick={onBack}>← Volver</Button>
        <p className="text-sm text-slate-400">No se pudo cargar la planilla de este partido.</p>
      </div>
    );
  }

  const [home, away] = data.teams;
  const status = GAME_STATUS[data.game.status];
  // Un admin puede corregir una planilla cerrada; la mesa técnica no
  const locked = data.closed && !data.can_reopen;
  const currentHalf: 1 | 2 = data.sheet.second_half_start ? 2 : 1;
  const teamName = (teamId: number) => data.teams.find((t) => t.team.id === teamId)?.team.name ?? '';
  const halfText = (half: number | null, minute: number | null) =>
    `${half ? `${half}T` : ''}${minute !== null ? ` ${minute}'` : ''}`.trim();

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" onClick={onBack}>
        ← Volver a los partidos
      </Button>

      {/* Encabezado: partido y marcador */}
      <header className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
          <span className="font-semibold text-slate-200">
            {data.game.tournament_name}
            {data.game.tournament_edition ? ` (${data.game.tournament_edition})` : ''}
          </span>
          <span>·</span>
          <span>{data.game.round_name || `Jornada ${data.game.round_number}`}</span>
          {data.game.group_name && <Badge>{data.game.group_name}</Badge>}
          {data.game.decides_winner && <Badge tone="amber">Eliminatoria</Badge>}
          <Badge tone={status.tone}>{status.label}</Badge>
          {data.closed && <Badge tone="blue">Planilla cerrada</Badge>}
        </div>

        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4 text-center">
          <p className="text-base sm:text-xl font-bold text-white break-words">{home.team.name}</p>
          <p className="text-3xl sm:text-5xl font-extrabold text-white tabular-nums whitespace-nowrap" aria-label="Marcador">
            {data.score.home} <span className="text-slate-600">-</span> {data.score.away}
          </p>
          <p className="text-base sm:text-xl font-bold text-white break-words">{away.team.name}</p>
        </div>

        <div className="flex flex-wrap justify-center gap-x-6 gap-y-1 text-xs text-slate-400">
          <span>
            1T: {data.score.first_half.home}-{data.score.first_half.away}
          </span>
          <span>
            2T: {data.score.second_half.home}-{data.score.second_half.away}
          </span>
          {data.game.scheduled_at && (
            <span>
              <span aria-hidden="true">📅</span> {formatMatchDay(data.game.scheduled_at)} · {formatMatchTime(data.game.scheduled_at)}
            </span>
          )}
          {data.game.venue && (
            <span>
              <span aria-hidden="true">📍</span> {data.game.venue}
            </span>
          )}
        </div>
      </header>

      {data.closed && (
        <p className="text-xs text-blue-200 bg-blue-500/10 border border-blue-500/30 rounded-xl p-3">
          {locked
            ? 'Esta planilla está cerrada. Solo un administrador puede modificarla.'
            : 'Esta planilla está cerrada. Como administrador puedes corregirla o reabrirla.'}
        </p>
      )}

      <MatchInfoPanel info={data.sheet} disabled={locked} onSave={saveInfo} />

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <TeamSheetPanel
          team={home}
          label="Equipo A (local)"
          goals={data.goals}
          cards={data.cards}
          disabled={locked}
          onStats={updateStats}
          onEditLineup={setLineupTeam}
          onPay={setPayTeam}
          onFine={setFineTeam}
          onVoidPayment={voidPayment}
          onRemoveFine={removeFine}
          onEvent={(kind, team, playerId, presetCard) =>
            setEventDraft({
              kind,
              registrationId: team.registration_id,
              playerId,
              playerName: team.roster.find((p) => p.player_id === playerId)?.name ?? 'Jugador',
              presetCard,
            })
          }
        />
        <TeamSheetPanel
          team={away}
          label="Equipo B (visitante)"
          goals={data.goals}
          cards={data.cards}
          disabled={locked}
          onStats={updateStats}
          onEditLineup={setLineupTeam}
          onPay={setPayTeam}
          onFine={setFineTeam}
          onVoidPayment={voidPayment}
          onRemoveFine={removeFine}
          onEvent={(kind, team, playerId, presetCard) =>
            setEventDraft({
              kind,
              registrationId: team.registration_id,
              playerId,
              playerName: team.roster.find((p) => p.player_id === playerId)?.name ?? 'Jugador',
              presetCard,
            })
          }
        />
      </div>

      {/* Registro de goles y tarjetas */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5" aria-label="Goles">
          <h3 className="text-base font-bold text-white mb-3">Goles ({data.goals.length})</h3>
          {data.goals.length === 0 ? (
            <p className="text-sm text-slate-400">Aún no hay goles registrados.</p>
          ) : (
            <ol className="divide-y divide-slate-800">
              {data.goals.map((goal, index) => (
                <li key={goal.id} className="flex items-center gap-3 py-2 text-sm">
                  <span className="w-6 text-slate-500 tabular-nums">{index + 1}.</span>
                  <span className="flex-1 min-w-0">
                    <span className="text-white font-medium">{goal.player_name}</span>
                    <span className="text-slate-400"> · {teamName(goal.team_id)}</span>
                    {goal.type !== 'normal' && <Badge tone={goal.type === 'own_goal' ? 'red' : 'amber'} className="ml-2">{GOAL_LABEL[goal.type]}</Badge>}
                  </span>
                  <span className="text-xs text-slate-400 whitespace-nowrap">{halfText(goal.half, goal.minute)}</span>
                  {!locked && (
                    <button
                      type="button"
                      onClick={() => removeGoal(goal.id)}
                      aria-label={`Eliminar gol de ${goal.player_name}`}
                      className="w-8 h-8 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
                    >
                      ✕
                    </button>
                  )}
                </li>
              ))}
            </ol>
          )}
        </section>

        <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5" aria-label="Tarjetas">
          <h3 className="text-base font-bold text-white mb-3">Tarjetas ({data.cards.length})</h3>
          {data.cards.length === 0 ? (
            <p className="text-sm text-slate-400">Aún no hay tarjetas registradas.</p>
          ) : (
            <ul className="divide-y divide-slate-800">
              {data.cards.map((card) => (
                <li key={card.id} className="flex items-center gap-3 py-2 text-sm">
                  <span className="whitespace-nowrap">{CARD_LABEL[card.card_type]}</span>
                  <span className="flex-1 min-w-0">
                    <span className="text-white font-medium">{card.player_name}</span>
                    <span className="text-slate-400"> · {teamName(card.team_id)}</span>
                  </span>
                  <span className="text-xs text-slate-400 whitespace-nowrap">{halfText(card.half, card.minute)}</span>
                  {!locked && (
                    <button
                      type="button"
                      onClick={() => removeCard(card.id)}
                      aria-label={`Eliminar tarjeta de ${card.player_name}`}
                      className="w-8 h-8 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
                    >
                      ✕
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Penales: solo en eliminatorias que terminan empatadas */}
      {data.penalties && data.score.home === data.score.away && (
        <PenaltiesPanel penalties={data.penalties} teams={data.teams} disabled={locked} onKick={kickPenalty} onUndo={undoPenalty} />
      )}

      {/* Cierre */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-slate-900 border border-slate-800 rounded-2xl p-5">
        <p className="text-xs text-slate-400 max-w-xl">
          El marcador sale de los goles registrados. Al cerrar la planilla el partido queda finalizado y su resultado cuenta
          en la tabla de posiciones y en los goleadores.
        </p>
        {!data.closed && <Button onClick={closeSheet}>Cerrar planilla</Button>}
        {data.closed && data.can_reopen && (
          <Button variant="secondary" onClick={reopenSheet}>
            Reabrir planilla
          </Button>
        )}
      </div>

      {/* ---------- Modales ---------- */}
      <Modal
        open={!!lineupTeam}
        onClose={() => setLineupTeam(null)}
        title="Jugadores del partido"
        description={lineupTeam?.team.name}
        size="lg"
      >
        {lineupTeam && <LineupForm team={lineupTeam} onSubmit={saveLineup} onCancel={() => setLineupTeam(null)} />}
      </Modal>

      <Modal
        open={!!eventDraft}
        onClose={() => setEventDraft(null)}
        title={eventDraft?.kind === 'goal' ? 'Registrar gol' : 'Registrar tarjeta'}
        description={eventDraft?.playerName}
      >
        {eventDraft && (
          <EventForm draft={eventDraft} defaultHalf={currentHalf} onSubmit={saveEvent} onCancel={() => setEventDraft(null)} />
        )}
      </Modal>

      <Modal
        open={!!payTeam}
        onClose={() => setPayTeam(null)}
        title="Registrar cobro"
        description={payTeam?.team.name}
        size="lg"
      >
        {payTeam &&
          (payTeam.finance.statement ? (
            <AdminPaymentForm
              statement={payTeam.finance.statement}
              lastRate={payTeam.finance.last_exchange_rate}
              defaultMatchId={gameId}
              onSubmit={savePayment}
              onCancel={() => setPayTeam(null)}
            />
          ) : (
            <p className="text-sm text-slate-400">No se pudo cargar el estado de cuenta de este equipo.</p>
          ))}
      </Modal>

      <Modal open={!!fineTeam} onClose={() => setFineTeam(null)} title="Multa al equipo" description={fineTeam?.team.name}>
        {fineTeam && <FineForm onSubmit={saveFine} onCancel={() => setFineTeam(null)} />}
      </Modal>
    </div>
  );
};