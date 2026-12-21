import React, { useCallback, useEffect, useState } from 'react';
import { api } from '../services/api';
import { useIsAdmin } from '../hooks/useIsAdmin';
import { usePolling } from '../hooks/usePolling';
import { useTournamentStore } from '../store/useTournamentStore';
import { formatUsd } from '../constants/payments';
import { formatMatchDay, formatMatchTime } from '../utils/matchDate';
import type { DashAlert, DashGame, DashTab, DashTeam, DashboardData } from '../types/dashboard';
import { Badge, Button, Modal } from '../components/ui';
import { MatchChronicle } from '../components/live/MatchChronicle';

interface OverviewDashboardProps {
  onNavigate: (tab: DashTab) => void;
}

const ROW_BORDER: Record<string, string> = {
  qualified: 'border-l-emerald-500',
  wildcard: 'border-l-blue-500',
  wildcard_out: 'border-l-amber-500/70',
};

const TeamName: React.FC<{ team: DashTeam; className?: string }> = ({ team, className = '' }) => (
  <span className={`inline-flex items-center gap-2 min-w-0 ${className}`}>
    <span
      aria-hidden="true"
      className="w-2.5 h-2.5 rounded-full shrink-0"
      style={{ backgroundColor: team.primary_color || '#334155' }}
    />
    <span className="truncate">{team.name}</span>
  </span>
);

const Panel: React.FC<{ title: string; action?: React.ReactNode; children: React.ReactNode }> = ({ title, action, children }) => (
  <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5" aria-label={title}>
    <div className="flex items-center justify-between gap-3 mb-4">
      <h3 className="text-base font-bold text-white">{title}</h3>
      {action}
    </div>
    {children}
  </section>
);

const Empty: React.FC<{ children: React.ReactNode }> = ({ children }) => <p className="text-sm text-slate-400 py-2">{children}</p>;

const KpiCard: React.FC<{ icon: string; label: string; value: React.ReactNode; sub: string; tone: string }> = ({
  icon,
  label,
  value,
  sub,
  tone,
}) => (
  <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex items-start gap-4">
    <div className={`w-11 h-11 rounded-xl flex items-center justify-center text-xl shrink-0 ${tone}`} aria-hidden="true">
      {icon}
    </div>
    <div className="min-w-0">
      <p className="text-xs text-slate-400">{label}</p>
      <p className="text-2xl font-extrabold text-white tabular-nums truncate">{value}</p>
      <p className="text-xs text-slate-400">{sub}</p>
    </div>
  </div>
);

/** Resultado o fecha de un partido, en una línea. */
const GameLine: React.FC<{ game: DashGame; onChronicle?: (id: number) => void }> = ({ game, onChronicle }) => {
  const started = game.status === 'in_progress' || game.status === 'completed';

  return (
    <li className="py-3 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
      <div className="sm:w-32 shrink-0 text-xs text-slate-400">
        {game.scheduled_at && (
          <>
            <span className="block text-slate-200 font-semibold">{formatMatchDay(game.scheduled_at)}</span>
            {formatMatchTime(game.scheduled_at)}
          </>
        )}
      </div>

      <div className="flex-1 min-w-0 text-sm text-white">
        <div className="flex items-center gap-2 flex-wrap">
          <TeamName team={game.home_team} />
          {started ? (
            <span className="font-extrabold tabular-nums whitespace-nowrap">
              {game.home_score} - {game.away_score}
              {game.decides_winner && game.home_score === game.away_score && game.home_penalties !== null && (
                <span className="ml-1 text-xs font-semibold text-amber-300">
                  ({game.home_penalties}-{game.away_penalties} pen.)
                </span>
              )}
            </span>
          ) : (
            <span className="text-slate-500 text-xs font-bold">VS</span>
          )}
          <TeamName team={game.away_team} />
        </div>
        <div className="mt-1 flex items-center gap-2 flex-wrap text-xs text-slate-400">
          <span>{game.round_name}</span>
          {game.venue && <span>· {game.venue}</span>}
          {game.is_overdue && <Badge tone="red">Fecha vencida</Badge>}
          {game.is_mine && <Badge tone="emerald">Tu equipo</Badge>}
          {game.decides_winner && <Badge tone="amber">Eliminatoria</Badge>}
        </div>
      </div>

      {started && onChronicle && (
        <Button size="sm" variant={game.status === 'in_progress' ? 'primary' : 'secondary'} onClick={() => onChronicle(game.id)}>
          {game.status === 'in_progress' ? '🔴 En vivo' : 'Crónica'}
        </Button>
      )}
    </li>
  );
};

const AlertBanner: React.FC<{ alert: DashAlert; onNavigate: (tab: DashTab) => void }> = ({ alert, onNavigate }) => (
  <div
    role="status"
    className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
      alert.level === 'warning'
        ? 'bg-amber-500/10 border-amber-500/30 text-amber-200'
        : 'bg-blue-500/10 border-blue-500/30 text-blue-200'
    }`}
  >
    <span>{alert.message}</span>
    <Button size="sm" variant="secondary" onClick={() => onNavigate(alert.tab)}>
      Ver
    </Button>
  </div>
);

/**
 * Pantalla de inicio: resumen del torneo en proceso con datos reales.
 *  - Admin: panorama completo, deudas y avisos de gestión.
 *  - Delegado: el torneo y el estado de sus propios equipos.
 * Se actualiza sola cada 30 segundos.
 */
export const OverviewDashboard: React.FC<OverviewDashboardProps> = ({ onNavigate }) => {
  const isAdmin = useIsAdmin();
  const tournamentId = useTournamentStore((state) => state.activeTournament?.id ?? null);

  const [data, setData] = useState<DashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [chronicleId, setChronicleId] = useState<number | null>(null);

  const load = useCallback(async () => {
    if (tournamentId === null) return;
    try {
      const response = await api.get(`/api/tournaments/${tournamentId}/dashboard`);
      setData(response.data);
      setError(null);
    } catch (err: any) {
      setError(err.response?.data?.message || 'No se pudo cargar el resumen.');
    } finally {
      setIsLoading(false);
    }
  }, [tournamentId]);

  useEffect(() => {
    setData(null);
    if (tournamentId === null) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    load();
  }, [tournamentId, load]);

  usePolling(load, 30_000, tournamentId !== null);

  // ---------- Sin torneo en proceso ----------
  if (tournamentId === null) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-10 text-center space-y-3">
        <div className="text-4xl" aria-hidden="true">🏆</div>
        <h2 className="text-lg font-bold text-white">No hay un torneo en proceso</h2>
        <p className="text-xs text-slate-400 max-w-md mx-auto">
          {isAdmin
            ? 'Activa un torneo (o crea uno nuevo) para ver aquí su resumen: partidos, tablas, goleadores y deudas.'
            : 'Cuando tu torneo esté en proceso, aquí verás su resumen y el estado de tus equipos.'}
        </p>
        {isAdmin && <Button onClick={() => onNavigate('tournaments')}>Ir a Gestión de Torneos</Button>}
      </div>
    );
  }

  if (isLoading) {
    return (
      <p className="text-center text-slate-400 py-16 text-sm" role="status">
        Cargando resumen...
      </p>
    );
  }

  if (!data) {
    return <p className="text-sm text-red-400 py-6">{error ?? 'No se pudo cargar el resumen.'}</p>;
  }

  const { kpis } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-bold text-white">
          {data.tournament.name}
          {data.tournament.edition ? ` (${data.tournament.edition})` : ''}
        </h2>
        <span className="text-xs text-slate-500">
          Actualizado a las {new Date(data.generated_at).toLocaleTimeString('es')}
          {error && <span className="text-amber-300"> · sin conexión, reintentando…</span>}
        </span>
      </div>

      {data.alerts.length > 0 && (
        <div className="space-y-2">
          {data.alerts.map((alert) => (
            <AlertBanner key={alert.message} alert={alert} onNavigate={onNavigate} />
          ))}
        </div>
      )}

      {data.live.length > 0 && (
        <Panel title="🔴 En vivo ahora">
          <ul className="divide-y divide-slate-800">
            {data.live.map((game) => (
              <GameLine key={game.id} game={game} onChronicle={setChronicleId} />
            ))}
          </ul>
        </Panel>
      )}

      {/* Cifras */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          icon="🛡️"
          label="Equipos inscritos"
          value={kpis.teams}
          sub={isAdmin ? 'en el torneo' : 'participan en el torneo'}
          tone="text-emerald-400 bg-emerald-500/10"
        />
        <KpiCard
          icon="📅"
          label="Jornada actual"
          value={kpis.current_round ?? '—'}
          sub={
            kpis.rounds_published === 0
              ? 'Aún no hay jornadas publicadas'
              : isAdmin
                ? `${kpis.rounds_published} publicadas de ${kpis.rounds_total}`
                : `${kpis.rounds_published} publicadas`
          }
          tone="text-blue-400 bg-blue-500/10"
        />
        <KpiCard
          icon="⚽"
          label="Goles anotados"
          value={kpis.goals}
          sub={`${kpis.games_played} de ${kpis.games_total} partidos jugados${
            kpis.goals_per_game !== null ? ` · prom. ${kpis.goals_per_game}` : ''
          }`}
          tone="text-purple-400 bg-purple-500/10"
        />
        <KpiCard
          icon={kpis.total_due > 0.005 ? '⚠️' : '✅'}
          label={isAdmin ? 'Por cobrar' : 'Tu saldo pendiente'}
          value={kpis.total_due > 0.005 ? formatUsd(kpis.total_due) : 'Al día'}
          sub={
            isAdmin
              ? `${kpis.teams_with_debt} ${kpis.teams_with_debt === 1 ? 'equipo' : 'equipos'} con deuda`
              : kpis.total_due > 0.005
                ? 'Revisa el detalle en Deudas'
                : 'No tienes deudas'
          }
          tone="text-amber-400 bg-amber-500/10"
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 space-y-6">
          <Panel
            title="Próximos partidos"
            action={
              <Button size="sm" variant="ghost" onClick={() => onNavigate('matches')}>
                Ver calendario
              </Button>
            }
          >
            {data.upcoming.length === 0 ? (
              <Empty>No hay partidos programados próximamente.</Empty>
            ) : (
              <ul className="divide-y divide-slate-800">
                {data.upcoming.map((game) => (
                  <GameLine key={game.id} game={game} />
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Resultados recientes">
            {data.recent.length === 0 ? (
              <Empty>Todavía no hay partidos finalizados.</Empty>
            ) : (
              <ul className="divide-y divide-slate-800">
                {data.recent.map((game) => (
                  <GameLine key={game.id} game={game} onChronicle={setChronicleId} />
                ))}
              </ul>
            )}
          </Panel>

          <Panel
            title="Tabla de posiciones"
            action={
              <Button size="sm" variant="ghost" onClick={() => onNavigate('standings')}>
                Ver tablas
              </Button>
            }
          >
            {data.standings_preview.length === 0 ? (
              <Empty>Aún no hay equipos en la tabla.</Empty>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {data.standings_preview.map((table) => (
                  <div key={table.group_name ?? 'general'}>
                    <p className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                      {table.group_name ?? 'Tabla general'}
                    </p>
                    <table className="w-full text-sm">
                      <caption className="sr-only">{table.group_name ?? 'Tabla general'}</caption>
                      <thead>
                        <tr className="text-xs text-slate-400">
                          <th scope="col" className="text-left py-1 w-8">#</th>
                          <th scope="col" className="text-left py-1">Equipo</th>
                          <th scope="col" className="text-center py-1" title="Partidos jugados">PJ</th>
                          <th scope="col" className="text-center py-1" title="Diferencia de goles">DG</th>
                          <th scope="col" className="text-center py-1 text-white" title="Puntos">Pts</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800">
                        {table.rows.map((row) => (
                          <tr key={row.registration_id}>
                            <td
                              className={`py-2 pl-2 border-l-4 text-slate-300 tabular-nums ${
                                (row.qualification && ROW_BORDER[row.qualification]) || 'border-l-transparent'
                              }`}
                            >
                              {row.position}
                            </td>
                            <td className="py-2 text-white max-w-[10rem]">
                              <TeamName team={row.team} />
                            </td>
                            <td className="py-2 text-center text-slate-300 tabular-nums">{row.played}</td>
                            <td className="py-2 text-center text-slate-300 tabular-nums">{row.gd > 0 ? `+${row.gd}` : row.gd}</td>
                            <td className="py-2 text-center font-bold text-white tabular-nums">{row.points}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ))}
              </div>
            )}
          </Panel>
        </div>

        <div className="space-y-6">
          {isAdmin ? (
            <Panel
              title="Equipos con mayor deuda"
              action={
                <Button size="sm" variant="ghost" onClick={() => onNavigate('finances')}>
                  Ver deudas
                </Button>
              }
            >
              {data.debtors.length === 0 ? (
                <Empty>Ningún equipo tiene deudas. 🎉</Empty>
              ) : (
                <ul className="divide-y divide-slate-800">
                  {data.debtors.map((debtor) => (
                    <li key={debtor.registration_id} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                      <TeamName team={debtor.team} className="text-white" />
                      <span className="font-bold text-red-400 tabular-nums">{formatUsd(debtor.total_due)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          ) : (
            <Panel title={data.my_teams.length === 1 ? 'Mi equipo' : 'Mis equipos'}>
              <ul className="space-y-4">
                {data.my_teams.map((team) => (
                  <li key={team.registration_id} className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-2">
                    <TeamName team={team.team} className="text-white font-semibold" />
                    <p className="text-xs text-slate-400">
                      {team.position !== null
                        ? `${team.position}.º${team.group_name ? ` en ${team.group_name}` : ''} · ${team.points} pts · ${team.played} PJ`
                        : 'Sin posición todavía'}
                    </p>
                    <p className={`text-xs font-semibold ${team.total_due > 0.005 ? 'text-red-400' : 'text-emerald-400'}`}>
                      {team.total_due > 0.005 ? `Debe ${formatUsd(team.total_due)}` : 'Al día'}
                    </p>
                    {team.next_game && team.next_game.scheduled_at && (
                      <p className="text-xs text-slate-300 border-t border-slate-800 pt-2">
                        Próximo: <span className="text-white">{team.next_game.home_team.name} vs {team.next_game.away_team.name}</span>
                        <br />
                        {formatMatchDay(team.next_game.scheduled_at)} · {formatMatchTime(team.next_game.scheduled_at)}
                        {team.next_game.is_overdue && <span className="text-red-300"> · fecha vencida, pendiente</span>}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            </Panel>
          )}

          <Panel
            title="Goleadores"
            action={
              <Button size="sm" variant="ghost" onClick={() => onNavigate('standings')}>
                Ver todos
              </Button>
            }
          >
            {data.top_scorers.length === 0 ? (
              <Empty>Aún no hay goles registrados.</Empty>
            ) : (
              <ol className="divide-y divide-slate-800">
                {data.top_scorers.map((scorer) => (
                  <li key={scorer.player_id} className="py-2.5 flex items-center gap-3 text-sm">
                    <span className="w-5 text-slate-500 tabular-nums">{scorer.rank}</span>
                    <span className="flex-1 min-w-0">
                      <span className="block text-white truncate">{scorer.name}</span>
                      <span className="block text-xs text-slate-400 truncate">{scorer.team.name}</span>
                    </span>
                    <span className="font-extrabold text-white tabular-nums">{scorer.goals}</span>
                  </li>
                ))}
              </ol>
            )}
          </Panel>
        </div>
      </div>

      <Modal open={chronicleId !== null} onClose={() => setChronicleId(null)} title="Crónica del partido" size="lg">
        {chronicleId !== null && <MatchChronicle gameId={chronicleId} />}
      </Modal>
    </div>
  );
};