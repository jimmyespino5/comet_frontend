import React, { useCallback, useEffect, useState } from 'react';
import { api } from '../services/api';
import { GAME_STATUS } from '../constants/matchStatus';
import { formatMatchTime } from '../utils/matchDate';
import type { SheetMatch } from '../types/sheet';
import { Badge, Button, Input, PageHeader } from '../components/ui';
import { MatchSheet } from './MatchSheet';

const todayLocal = () => {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

/** Partidos del día para llenar su planilla. Lo usan la mesa técnica y el admin. */
export const SheetsManagement: React.FC = () => {
  const [date, setDate] = useState(todayLocal());
  const [matches, setMatches] = useState<SheetMatch[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedGameId, setSelectedGameId] = useState<number | null>(null);

  const loadMatches = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await api.get('/api/table/matches', { params: { date } });
      setMatches(response.data);
    } catch (err: any) {
      setMatches([]);
      alert(err.response?.data?.message || 'No se pudieron cargar los partidos.');
    } finally {
      setIsLoading(false);
    }
  }, [date]);

  useEffect(() => {
    if (selectedGameId === null) loadMatches();
  }, [loadMatches, selectedGameId]);

  if (selectedGameId !== null) {
    return <MatchSheet gameId={selectedGameId} onBack={() => setSelectedGameId(null)} />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Planillas de juego"
        description="Elige el partido y llena su planilla durante el juego o al terminar. El marcador sale de los goles registrados."
      />

      <div className="flex flex-wrap items-end gap-3 bg-slate-900 border border-slate-800 p-4 rounded-2xl">
        <div className="w-full sm:w-56">
          <Input label="Fecha" type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
        </div>
        <Button variant="secondary" onClick={() => setDate(todayLocal())}>
          Hoy
        </Button>
      </div>

      {isLoading && (
        <div className="text-center text-slate-400 py-16 text-sm" role="status">
          Cargando partidos...
        </div>
      )}

      {!isLoading && matches.length === 0 && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-10 text-center space-y-2">
          <div className="text-4xl" aria-hidden="true">📋</div>
          <h3 className="text-lg font-bold text-white">No hay partidos para esta fecha</h3>
          <p className="text-xs text-slate-400">
            Solo aparecen los partidos de jornadas publicadas. Revisa la fecha o pide que publiquen la jornada.
          </p>
        </div>
      )}

      {!isLoading && matches.length > 0 && (
        <ul className="space-y-3">
          {matches.map((match) => {
            const status = GAME_STATUS[match.status];
            const closed = !!match.sheet?.closed_at;
            const showScore = match.status === 'in_progress' || match.status === 'completed';

            return (
              <li
                key={match.id}
                className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col md:flex-row md:items-center gap-4"
              >
                <div className="md:w-28 shrink-0">
                  <p className="text-xl font-bold text-white tabular-nums">{formatMatchTime(match.scheduled_at)}</p>
                  {match.venue && <p className="text-xs text-slate-400">{match.venue}</p>}
                </div>

                <div className="flex-1 min-w-0 space-y-1">
                  <p className="text-sm sm:text-base font-semibold text-white">
                    {match.home_registration.team.name}
                    <span className="text-slate-500 font-normal">
                      {showScore ? `  ${match.home_score} - ${match.away_score}  ` : '  vs  '}
                    </span>
                    {match.away_registration.team.name}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                    <span>
                      {match.round.tournament.name} · {match.round.name || `Jornada ${match.round.round_number}`}
                    </span>
                    <Badge tone={status.tone}>{status.label}</Badge>
                    {closed && <Badge tone="blue">Planilla cerrada</Badge>}
                  </div>
                </div>

                <Button variant={closed ? 'secondary' : 'primary'} onClick={() => setSelectedGameId(match.id)}>
                  {closed ? 'Ver planilla' : 'Abrir planilla'}
                </Button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};
