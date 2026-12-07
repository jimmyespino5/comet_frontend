import React, { useCallback, useEffect, useState } from 'react';
import { api } from '../../services/api';
import { usePolling } from '../../hooks/usePolling';
import { formatMatchDay, formatMatchTime } from '../../utils/matchDate';
import type { Chronicle, ChronicleEvent, Phase } from '../../types/live';
import { Badge } from '../ui';

const POLL_MS = 10_000;

const PHASE: Record<Phase, { label: string; live: boolean }> = {
  not_started: { label: 'Por comenzar', live: false },
  first_half: { label: '1er tiempo', live: true },
  half_time: { label: 'Descanso', live: true },
  second_half: { label: '2do tiempo', live: true },
  finished: { label: 'Finalizado', live: false },
};

const CARD = { yellow: '🟨 Amarilla', blue: '🟦 Doble amarilla', red: '🟥 Roja' } as const;

const timeLabel = (event: ChronicleEvent): string =>
  `${event.half ? `${event.half}T` : ''}${event.minute !== null ? ` ${event.minute}'` : ''}`.trim();

const StatRow: React.FC<{ label: string; home: React.ReactNode; away: React.ReactNode }> = ({ label, home, away }) => (
  <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 py-2 text-sm">
    <span className="text-right font-bold text-white tabular-nums">{home}</span>
    <span className="text-xs text-slate-400 text-center">{label}</span>
    <span className="text-left font-bold text-white tabular-nums">{away}</span>
  </div>
);

const describe = (event: ChronicleEvent): { icon: string; text: React.ReactNode; muted?: boolean } => {
  switch (event.type) {
    case 'kickoff':
      return { icon: '🏁', text: `Comienza el partido${event.time ? ` (${event.time})` : ''}`, muted: true };
    case 'half_time':
      return { icon: '⏸️', text: `Fin del primer tiempo${event.time ? ` (${event.time})` : ''}`, muted: true };
    case 'second_half':
      return { icon: '▶️', text: `Comienza el segundo tiempo${event.time ? ` (${event.time})` : ''}`, muted: true };
    case 'full_time':
      return { icon: '🏁', text: `Final del partido${event.time ? ` (${event.time})` : ''}`, muted: true };
    case 'penalties_start':
      return { icon: '🥅', text: 'Comienza la tanda de penales', muted: true };
    case 'goal': {
      const kind = event.detail === 'own_goal' ? 'Autogol' : event.detail === 'penalty' ? 'Gol de penal' : 'Gol';
      return {
        icon: '⚽',
        text: (
          <>
            <span className="font-bold text-white">{kind}</span> de {event.player_name} · {event.team_name}
            {event.score_after && (
              <span className="ml-2 text-emerald-300 font-bold tabular-nums">
                {event.score_after.home}-{event.score_after.away}
              </span>
            )}
          </>
        ),
      };
    }
    case 'card':
      return {
        icon: event.detail === 'red' ? '🟥' : event.detail === 'blue' ? '🟦' : '🟨',
        text: (
          <>
            <span className="font-bold text-white">{CARD[(event.detail as keyof typeof CARD) ?? 'yellow']}</span> para{' '}
            {event.player_name} · {event.team_name}
          </>
        ),
      };
    case 'penalty_kick':
      return {
        icon: event.scored ? '✅' : '❌',
        text: (
          <>
            Penal {event.scored ? 'convertido' : 'fallado'}
            {event.player_name ? ` por ${event.player_name}` : ''} · {event.team_name}
          </>
        ),
      };
  }
};

interface MatchChronicleProps {
  gameId: number;
}

/**
 * Crónica de un partido que se actualiza sola cada 10 segundos mientras está en juego:
 * marcador, cronología (goles, tarjetas, tiempos), faltas, tiempos solicitados, alineaciones y penales.
 */
export const MatchChronicle: React.FC<MatchChronicleProps> = ({ gameId }) => {
  const [data, setData] = useState<Chronicle | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const response = await api.get(`/api/games/${gameId}/chronicle`);
      setData(response.data);
      setError(null);
    } catch (err: any) {
      setError(err.response?.data?.message || 'No se pudo cargar la crónica.');
    } finally {
      setIsLoading(false);
    }
  }, [gameId]);

  useEffect(() => {
    setIsLoading(true);
    load();
  }, [load]);

  // Se actualiza sola mientras el partido no haya terminado
  usePolling(load, POLL_MS, data?.phase !== 'finished');

  if (isLoading) {
    return (
      <p className="text-center text-slate-400 py-10 text-sm" role="status">
        Cargando crónica...
      </p>
    );
  }

  if (!data) {
    return <p className="text-sm text-red-400 py-6">{error ?? 'No se pudo cargar la crónica.'}</p>;
  }

  const [home, away] = data.teams;
  const phase = PHASE[data.phase];
  const winner =
    data.penalties?.decided && data.penalties.winner_registration_id
      ? data.teams.find((t) => t.registration_id === data.penalties!.winner_registration_id)
      : null;
  const events = [...data.events].reverse(); // lo más reciente arriba

  return (
    <div className="space-y-6">
      {/* Marcador */}
      <header className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-3 text-center">
        <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-slate-400">
          <span>
            {data.game.tournament_name} · {data.game.round_name}
          </span>
          {data.game.group_name && <Badge>{data.game.group_name}</Badge>}
          {data.game.decides_winner && <Badge tone="amber">Eliminatoria</Badge>}
          {phase.live ? (
            <Badge tone="red">
              <span
                aria-hidden="true"
                className="inline-block w-2 h-2 rounded-full bg-red-400 animate-pulse motion-reduce:animate-none mr-1.5"
              />
              En vivo · {phase.label}
            </Badge>
          ) : (
            <Badge tone={data.phase === 'finished' ? 'blue' : 'slate'}>{phase.label}</Badge>
          )}
        </div>

        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4" role="status" aria-live="polite">
          <p className="text-base sm:text-xl font-bold text-white break-words">{home.team.name}</p>
          <p className="text-4xl sm:text-5xl font-extrabold text-white tabular-nums whitespace-nowrap" aria-label="Marcador">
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

        {data.penalties && data.score.home === data.score.away && (
          <p className="text-sm text-amber-300">
            Penales: <span className="font-bold tabular-nums">{data.penalties.home} - {data.penalties.away}</span>
            {winner ? ` · Gana ${winner.team.name}` : ' · tanda en curso'}
          </p>
        )}
      </header>

      {/* Estadísticas */}
      <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5" aria-label="Estadísticas">
        <h3 className="text-base font-bold text-white mb-1">Estadísticas</h3>
        <div className="grid grid-cols-[1fr_auto_1fr] gap-3 text-xs font-semibold text-slate-300 pb-2 border-b border-slate-800">
          <span className="text-right truncate">{home.team.name}</span>
          <span />
          <span className="text-left truncate">{away.team.name}</span>
        </div>
        <div className="divide-y divide-slate-800">
          <StatRow label="Faltas 1er tiempo" home={home.stats.fouls_first_half} away={away.stats.fouls_first_half} />
          <StatRow label="Faltas 2do tiempo" home={home.stats.fouls_second_half} away={away.stats.fouls_second_half} />
          <StatRow
            label="Faltas en total"
            home={home.stats.fouls_first_half + home.stats.fouls_second_half}
            away={away.stats.fouls_first_half + away.stats.fouls_second_half}
          />
          <StatRow
            label="Tiempo solicitado 1T"
            home={home.stats.timeout_first_half ? '✓' : '–'}
            away={away.stats.timeout_first_half ? '✓' : '–'}
          />
          <StatRow
            label="Tiempo solicitado 2T"
            home={home.stats.timeout_second_half ? '✓' : '–'}
            away={away.stats.timeout_second_half ? '✓' : '–'}
          />
          <StatRow label="Saque inicial" home={home.stats.kicks_off ? '⚽' : '–'} away={away.stats.kicks_off ? '⚽' : '–'} />
        </div>
      </section>

      {/* Cronología */}
      <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5" aria-label="Cronología del partido">
        <h3 className="text-base font-bold text-white mb-3">Cronología</h3>
        {events.length === 0 ? (
          <p className="text-sm text-slate-400">Todavía no hay jugadas registradas.</p>
        ) : (
          <ol className="divide-y divide-slate-800">
            {events.map((event) => {
              const { icon, text, muted } = describe(event);
              return (
                <li key={event.key} className="flex items-start gap-3 py-2.5 text-sm">
                  <span className="w-12 shrink-0 text-xs text-slate-400 tabular-nums pt-0.5">{timeLabel(event)}</span>
                  <span aria-hidden="true">{icon}</span>
                  <span className={muted ? 'text-slate-400' : 'text-slate-300'}>{text}</span>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      {/* Alineaciones */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4" aria-label="Alineaciones">
        {data.teams.map((team) => (
          <details key={team.registration_id} className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
            <summary className="cursor-pointer text-sm font-semibold text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 rounded">
              Alineación · {team.team.name} ({team.lineup.length})
            </summary>
            {team.stats.uniform_color && <p className="text-xs text-slate-400 mt-2">Colores: {team.stats.uniform_color}</p>}
            {team.lineup.length === 0 ? (
              <p className="text-sm text-slate-400 mt-2">Aún no se registró la alineación.</p>
            ) : (
              <ul className="mt-2 divide-y divide-slate-800">
                {team.lineup.map((player) => (
                  <li key={player.player_id} className="flex items-center gap-3 py-1.5 text-sm text-slate-200">
                    <span className="w-8 text-xs font-bold text-slate-400 tabular-nums">{player.jersey_number ?? '–'}</span>
                    <span className="flex-1">{player.name}</span>
                    {player.is_starter && <span role="img" aria-label="Inicialista" title="Inicialista">⭐</span>}
                    {player.is_goalkeeper && <span role="img" aria-label="Portero" title="Portero">🧤</span>}
                  </li>
                ))}
              </ul>
            )}
          </details>
        ))}
      </section>

      <p className="text-xs text-slate-500 text-center">
        {phase.live
          ? `Se actualiza sola cada ${POLL_MS / 1000} segundos · `
          : ''}
        Actualizado a las {new Date(data.generated_at).toLocaleTimeString('es')}
        {error && <span className="text-amber-300"> · sin conexión, reintentando…</span>}
      </p>
    </div>
  );
};
