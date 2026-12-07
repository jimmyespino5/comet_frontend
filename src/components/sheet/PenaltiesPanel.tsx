import React, { useState } from 'react';
import type { Penalties, SheetTeam } from '../../types/sheet';
import { Badge, Button } from '../ui';

interface PenaltiesPanelProps {
  penalties: Penalties;
  teams: SheetTeam[];
  disabled: boolean;
  onKick: (registrationId: number, playerId: number | null, scored: boolean) => Promise<boolean>;
  onUndo: (kickId: number) => void;
}

const selectClass =
  'w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm focus:outline-none focus:border-emerald-500 focus-visible:ring-2 focus-visible:ring-emerald-500/30 transition disabled:opacity-60';

/**
 * Tanda de penales de una eliminatoria empatada. Serie de 5 tiros por equipo (termina antes si ya no
 * se puede alcanzar) y muerte súbita si siguen igualados.
 */
export const PenaltiesPanel: React.FC<PenaltiesPanelProps> = ({ penalties, teams, disabled, onKick, onUndo }) => {
  const [players, setPlayers] = useState<Record<string, string>>({});
  const winner = teams.find((team) => team.registration_id === penalties.winner_registration_id);
  const locked = disabled || penalties.decided;

  return (
    <section className="bg-slate-900 border border-amber-500/30 rounded-2xl p-5 space-y-5" aria-label="Penales">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-white">Penales</h3>
          <p className="text-xs text-slate-400">El partido terminó empatado: la tanda define al ganador.</p>
        </div>
        <div className="text-center">
          <p className="text-3xl font-extrabold text-white tabular-nums" aria-label="Marcador de penales">
            {penalties.home} <span className="text-slate-600">-</span> {penalties.away}
          </p>
          {penalties.decided ? (
            <Badge tone="emerald">Gana {winner?.team.name}</Badge>
          ) : (
            <Badge tone="amber">Tanda en curso</Badge>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {teams.map((team) => {
          const kicks = penalties.kicks.filter((kick) => kick.registration_id === team.registration_id);
          const lastKick = kicks[kicks.length - 1];
          const key = String(team.registration_id);

          return (
            <div key={team.registration_id} className="space-y-3 bg-slate-950 border border-slate-800 rounded-xl p-4">
              <h4 className="text-sm font-semibold text-white">{team.team.name}</h4>

              <ol className="flex flex-wrap gap-2 min-h-9" aria-label={`Tiros de ${team.team.name}`}>
                {kicks.length === 0 && <li className="text-xs text-slate-500">Aún no hay tiros.</li>}
                {kicks.map((kick) => (
                  <li
                    key={kick.id}
                    title={kick.player_name ?? undefined}
                    aria-label={`Tiro ${kick.sequence}: ${kick.scored ? 'convertido' : 'fallado'}${kick.player_name ? ` (${kick.player_name})` : ''}`}
                    className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold border ${
                      kick.scored
                        ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                        : 'bg-red-500/10 border-red-500/40 text-red-300'
                    }`}
                  >
                    {kick.scored ? '✓' : '✗'}
                  </li>
                ))}
              </ol>

              {!disabled && (
                <div className="space-y-2">
                  <select
                    aria-label={`Jugador que patea por ${team.team.name} (opcional)`}
                    value={players[key] ?? ''}
                    onChange={(e) => setPlayers((current) => ({ ...current, [key]: e.target.value }))}
                    disabled={locked}
                    className={selectClass}
                  >
                    <option value="">Jugador (opcional)</option>
                    {team.lineup.map((entry) => (
                      <option key={entry.player_id} value={entry.player_id}>
                        {entry.jersey_number !== null ? `#${entry.jersey_number} ` : ''}
                        {team.roster.find((p) => p.player_id === entry.player_id)?.name ?? 'Jugador'}
                      </option>
                    ))}
                  </select>

                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      disabled={locked}
                      onClick={() => onKick(team.registration_id, players[key] ? Number(players[key]) : null, true)}
                    >
                      ⚽ Convertido
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      disabled={locked}
                      onClick={() => onKick(team.registration_id, players[key] ? Number(players[key]) : null, false)}
                    >
                      ✖ Fallado
                    </Button>
                    {lastKick && (
                      <Button size="sm" variant="ghost" onClick={() => onUndo(lastKick.id)}>
                        Deshacer último
                      </Button>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};
