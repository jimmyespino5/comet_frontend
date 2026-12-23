import React, { useEffect, useState } from 'react';
import type { CardType, SheetCard, SheetGoal, SheetPayment, SheetTeam, TeamStats } from '../../types/sheet';
import { Badge, Button } from '../ui';
import { CONCEPT_LABEL, METHOD_LABEL, describeAmount, formatUsd } from '../../constants/payments';

interface TeamSheetPanelProps {
  team: SheetTeam;
  label: string;
  goals: SheetGoal[];
  cards: SheetCard[];
  disabled: boolean;
  onStats: (registrationId: number, patch: Partial<TeamStats>) => Promise<boolean>;
  onEditLineup: (team: SheetTeam) => void;
  onEvent: (kind: 'goal' | 'card', team: SheetTeam, playerId: number, presetCard?: CardType) => void;
  onPay: (team: SheetTeam) => void;
  onFine: (team: SheetTeam) => void;
  onVoidPayment: (payment: SheetPayment) => void;
  onRemoveFine: (fineId: number) => void;
}

/** Contador con − y + (faltas acumuladas). */
const Counter: React.FC<{ label: string; value: number; disabled: boolean; onChange: (next: number) => void }> = ({
  label,
  value,
  disabled,
  onChange,
}) => (
  <div className="flex items-center justify-between gap-3 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2">
    <span className="text-xs text-slate-300">{label}</span>
    <div className="flex items-center gap-2">
      <button
        type="button"
        disabled={disabled || value === 0}
        onClick={() => onChange(value - 1)}
        aria-label={`Quitar una falta (${label})`}
        className="w-9 h-9 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-lg disabled:opacity-30 disabled:cursor-not-allowed transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
      >
        −
      </button>
      <span
        className={`w-8 text-center text-lg font-bold tabular-nums ${value >= 5 ? 'text-amber-400' : 'text-white'}`}
        aria-live="polite"
      >
        {value}
      </span>
      <button
        type="button"
        disabled={disabled}
        onClick={() => onChange(value + 1)}
        aria-label={`Sumar una falta (${label})`}
        className="w-9 h-9 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-lg font-bold disabled:opacity-30 disabled:cursor-not-allowed transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
      >
        +
      </button>
    </div>
  </div>
);

/** Campo de texto que guarda al salir del campo (no en cada tecla). */
const BlurField: React.FC<{
  label: string;
  value: string;
  disabled: boolean;
  placeholder?: string;
  multiline?: boolean;
  onCommit: (value: string) => void;
}> = ({ label, value, disabled, placeholder, multiline, onCommit }) => {
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);

  const commit = () => {
    if (text !== value) onCommit(text);
  };

  const classes =
    'w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm placeholder-slate-500 focus:outline-none focus:border-emerald-500 focus-visible:ring-2 focus-visible:ring-emerald-500/30 transition disabled:opacity-60';

  return (
    <label className="block">
      <span className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">{label}</span>
      {multiline ? (
        <textarea
          rows={2}
          value={text}
          disabled={disabled}
          placeholder={placeholder}
          onChange={(e) => setText(e.target.value)}
          onBlur={commit}
          className={classes}
        />
      ) : (
        <input
          value={text}
          disabled={disabled}
          placeholder={placeholder}
          onChange={(e) => setText(e.target.value)}
          onBlur={commit}
          className={classes}
        />
      )}
    </label>
  );
};

const actionButton =
  'min-w-9 h-9 px-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-sm disabled:opacity-30 disabled:cursor-not-allowed transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400';

export const TeamSheetPanel: React.FC<TeamSheetPanelProps> = ({
  team,
  label,
  goals,
  cards,
  disabled,
  onStats,
  onEditLineup,
  onEvent,
  onPay,
  onFine,
  onVoidPayment,
  onRemoveFine,
}) => {
  const { stats, finance } = team;
  const teamGoals = goals.filter((g) => g.team_id === team.team.id);
  const rosterById = new Map(team.roster.map((p) => [p.player_id, p]));

  const lineup = team.lineup
    .map((entry) => ({ ...entry, name: rosterById.get(entry.player_id)?.name ?? 'Jugador' }))
    .sort((a, b) => (a.jersey_number ?? 999) - (b.jersey_number ?? 999) || a.name.localeCompare(b.name));

  const goalsOf = (playerId: number) => teamGoals.filter((g) => g.player_id === playerId && g.type !== 'own_goal').length;
  const ownGoalsOf = (playerId: number) => teamGoals.filter((g) => g.player_id === playerId && g.type === 'own_goal').length;
  const cardsOf = (playerId: number, type: CardType) =>
    cards.filter((c) => c.team_id === team.team.id && c.player_id === playerId && c.card_type === type).length;

  return (
    <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-5" aria-label={team.team.name}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span
            aria-hidden="true"
            className="w-3 h-10 rounded-full shrink-0"
            style={{ backgroundColor: team.team.primary_color || '#334155' }}
          />
          <div className="min-w-0">
            <p className="text-xs text-slate-400">{label}</p>
            <h3 className="text-lg font-bold text-white truncate">{team.team.name}</h3>
          </div>
        </div>
        <Button
          size="sm"
          variant={stats.kicks_off ? 'primary' : 'secondary'}
          disabled={disabled}
          aria-pressed={stats.kicks_off}
          onClick={() => onStats(team.registration_id, { kicks_off: !stats.kicks_off })}
        >
          Saque inicial
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <BlurField
          label="Colores"
          value={stats.uniform_color ?? ''}
          disabled={disabled}
          placeholder="Ej. Camisa azul"
          onCommit={(value) => onStats(team.registration_id, { uniform_color: value.trim() || null })}
        />
        <BlurField
          label="Delegado"
          value={stats.delegate_name ?? team.delegate_default}
          disabled={disabled}
          onCommit={(value) => onStats(team.registration_id, { delegate_name: value.trim() || null })}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Counter
          label="Faltas 1er tiempo"
          value={stats.fouls_first_half}
          disabled={disabled}
          onChange={(next) => onStats(team.registration_id, { fouls_first_half: next })}
        />
        <Counter
          label="Faltas 2do tiempo"
          value={stats.fouls_second_half}
          disabled={disabled}
          onChange={(next) => onStats(team.registration_id, { fouls_second_half: next })}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-slate-300 mr-1">Tiempo solicitado:</span>
        <Button
          size="sm"
          variant={stats.timeout_first_half ? 'primary' : 'secondary'}
          disabled={disabled}
          aria-pressed={stats.timeout_first_half}
          onClick={() => onStats(team.registration_id, { timeout_first_half: !stats.timeout_first_half })}
        >
          1er tiempo
        </Button>
        <Button
          size="sm"
          variant={stats.timeout_second_half ? 'primary' : 'secondary'}
          disabled={disabled}
          aria-pressed={stats.timeout_second_half}
          onClick={() => onStats(team.registration_id, { timeout_second_half: !stats.timeout_second_half })}
        >
          2do tiempo
        </Button>
      </div>

      {/* Cobros (arbitraje con su "Canceló", inscripción, tarjetas...) y multas */}
      <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Arbitraje</span>
            {finance.referee_fee > 0 && <span className="text-xs text-slate-400">{formatUsd(finance.referee_fee)} por partido</span>}
            {finance.referee_fee > 0 &&
              (finance.paid ? (
                <Badge tone="emerald">Canceló</Badge>
              ) : (
                <Badge tone="amber">Pendiente {formatUsd(finance.due_usd)}</Badge>
              ))}
            {finance.statement && finance.statement.total_due > 0.005 && (
              <Badge tone="red">Debe en total {formatUsd(finance.statement.total_due)}</Badge>
            )}
          </div>
          {!disabled && (
            <Button size="sm" onClick={() => onPay(team)}>
              💵 Cobrar
            </Button>
          )}
        </div>

        {finance.payments.length > 0 && (
          <ul className="divide-y divide-slate-800">
            {finance.payments.map((payment) => (
              <li key={`${payment.kind}-${payment.id}`} className="flex items-center justify-between gap-2 py-1.5 text-xs">
                <span className="text-slate-300">
                  <span className="text-white font-semibold">{CONCEPT_LABEL[payment.concept]}</span> · {METHOD_LABEL[payment.method]} ·{' '}
                  {describeAmount(payment)}
                  {payment.reference_number ? ` · Ref. ${payment.reference_number}` : ''}
                </span>
                {!disabled && payment.can_void && (
                  <button
                    type="button"
                    onClick={() => onVoidPayment(payment)}
                    aria-label="Anular este pago"
                    className="w-7 h-7 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
                  >
                    ✕
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}

        <div className="flex items-center justify-between gap-2 pt-1">
          <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Multas</span>
          {!disabled && (
            <Button size="sm" variant="secondary" onClick={() => onFine(team)}>
              ➕ Multa (balón u otra)
            </Button>
          )}
        </div>

        {finance.fines.length === 0 ? (
          <p className="text-xs text-slate-500">Sin multas en este partido.</p>
        ) : (
          <ul className="divide-y divide-slate-800">
            {finance.fines.map((fine) => (
              <li key={fine.id} className="flex items-center justify-between gap-2 py-1.5 text-xs">
                <span className="text-slate-300">
                  {fine.reason} · <span className="text-white font-semibold">{formatUsd(fine.amount)}</span>
                </span>
                {!disabled && (
                  <button
                    type="button"
                    onClick={() => onRemoveFine(fine.id)}
                    aria-label={`Eliminar multa ${fine.reason}`}
                    className="w-7 h-7 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
                  >
                    ✕
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div>
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
            Jugadores ({lineup.length})
          </h4>
          {!disabled && (
            <Button size="sm" variant="secondary" onClick={() => onEditLineup(team)}>
              {lineup.length === 0 ? '➕ Agregar jugadores' : '✏️ Editar lista'}
            </Button>
          )}
        </div>

        {lineup.length === 0 ? (
          <p className="text-sm text-slate-400 bg-slate-950 border border-slate-800 rounded-xl p-4 text-center">
            Aún no hay jugadores en la lista de este partido.
          </p>
        ) : (
          <div className="overflow-x-auto border border-slate-800 rounded-xl">
            <table className="w-full text-sm">
              <caption className="sr-only">Jugadores de {team.team.name}</caption>
              <thead>
                <tr className="text-xs uppercase tracking-wider text-slate-400 bg-slate-950/50">
                  <th scope="col" className="py-2 pl-3 pr-2 text-left w-12">Nº</th>
                  <th scope="col" className="py-2 px-2 text-left">Jugador</th>
                  <th scope="col" className="py-2 px-2 text-center" title="Goles">⚽</th>
                  <th scope="col" className="py-2 px-2 text-center" title="Amarillas">🟨</th>
                  <th scope="col" className="py-2 px-2 text-center" title="Rojas">🟥</th>
                  {!disabled && <th scope="col" className="py-2 pl-2 pr-3 text-right">Registrar</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {lineup.map((player) => {
                  const own = ownGoalsOf(player.player_id);
                  return (
                    <tr key={player.player_id}>
                      <td className="py-2 pl-3 pr-2 font-bold text-slate-300 tabular-nums">{player.jersey_number ?? '–'}</td>
                      <td className="py-2 px-2 text-white">
                        <span className="flex items-center gap-2 flex-wrap">
                          {player.name}
                          {player.is_starter && (
                            <span role="img" aria-label="Inicialista" title="Inicialista">⭐</span>
                          )}
                          {player.is_goalkeeper && (
                            <span role="img" aria-label="Portero" title="Portero">🧤</span>
                          )}
                          {own > 0 && <Badge tone="red">Autogol ×{own}</Badge>}
                        </span>
                      </td>
                      <td className="py-2 px-2 text-center font-bold text-white tabular-nums">{goalsOf(player.player_id) || ''}</td>
                      <td className="py-2 px-2 text-center tabular-nums text-slate-300">
                        {cardsOf(player.player_id, 'yellow') + cardsOf(player.player_id, 'blue') || ''}
                      </td>
                      <td className="py-2 px-2 text-center tabular-nums text-slate-300">{cardsOf(player.player_id, 'red') || ''}</td>
                      {!disabled && (
                        <td className="py-2 pl-2 pr-3">
                          <div className="flex justify-end gap-1.5">
                            <button
                              type="button"
                              className={actionButton}
                              onClick={() => onEvent('goal', team, player.player_id)}
                              aria-label={`Registrar gol de ${player.name}`}
                            >
                              ⚽
                            </button>
                            <button
                              type="button"
                              className={actionButton}
                              onClick={() => onEvent('card', team, player.player_id, 'yellow')}
                              aria-label={`Registrar tarjeta amarilla a ${player.name}`}
                            >
                              🟨
                            </button>
                            <button
                              type="button"
                              className={actionButton}
                              onClick={() => onEvent('card', team, player.player_id, 'red')}
                              aria-label={`Registrar tarjeta roja a ${player.name}`}
                            >
                              🟥
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <BlurField
        label="Observaciones pendientes"
        value={stats.pending_notes ?? ''}
        disabled={disabled}
        multiline
        onCommit={(value) => onStats(team.registration_id, { pending_notes: value.trim() || null })}
      />
    </section>
  );
};