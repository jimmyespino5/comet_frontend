import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import type { CalendarRound } from '../../types/calendar';
import type { KnockoutMethod, KnockoutRoundPayload, KnockoutSuggestion, PoolEntry } from '../../types/knockout';
import { Button, Input, Select } from '../ui';
import { roundTitle } from '../calendar/RoundSection';

interface KnockoutWizardProps {
  tournamentId: number;
  rounds: CalendarRound[];
  onSubmit: (payload: KnockoutRoundPayload) => Promise<boolean>;
  onCancel: () => void;
}

interface EditablePair {
  slot: number;
  home: string;
  away: string;
  warning: string | null;
}

const METHOD_LABEL: Record<KnockoutMethod, string> = {
  cross_groups: 'Cruzado por grupos (1.º de un grupo vs 2.º de otro)',
  seeded: 'Por ranking (el mejor contra el peor)',
};

const selectClass =
  'w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm focus:outline-none focus:border-emerald-500 focus-visible:ring-2 focus-visible:ring-emerald-500/30 transition';

const entryLabel = (entry: PoolEntry): string => {
  const extra = [entry.group_name, entry.seed ? `semilla ${entry.seed}` : null].filter(Boolean).join(' · ');
  return extra ? `${entry.team.name} (${extra})` : entry.team.name;
};

/**
 * Asistente de la fase final: propone los cruces (desde los clasificados o desde los ganadores de la ronda anterior)
 * y deja ajustarlos antes de crear la ronda. La ronda nace en borrador.
 */
export const KnockoutWizard: React.FC<KnockoutWizardProps> = ({ tournamentId, rounds, onSubmit, onCancel }) => {
  const knockoutRounds = rounds
    .filter((round) => round.games.some((game) => game.decides_winner))
    .sort((a, b) => a.round_number - b.round_number);
  const lastKnockout = knockoutRounds[knockoutRounds.length - 1];

  const [source, setSource] = useState<string>(lastKnockout ? `round:${lastKnockout.id}` : 'groups');
  const [requestedMethod, setRequestedMethod] = useState<KnockoutMethod | null>(null);
  const [suggestion, setSuggestion] = useState<KnockoutSuggestion | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [pairs, setPairs] = useState<EditablePair[]>([]);
  const [name, setName] = useState('');
  const [startDate, setStartDate] = useState('');
  const [matchTime, setMatchTime] = useState('19:00');
  const [slotMinutes, setSlotMinutes] = useState('60');
  const [venue, setVenue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const [kind, roundId] = source.split(':');
        const response = await api.get(`/api/tournaments/${tournamentId}/knockout/suggestion`, {
          params: {
            source: kind,
            ...(roundId ? { round_id: roundId } : {}),
            ...(requestedMethod ? { method: requestedMethod } : {}),
          },
        });
        if (cancelled) return;

        const data: KnockoutSuggestion = response.data;
        setSuggestion(data);
        setName(data.round_name ?? '');
        setPairs(
          data.pairs.map((pair) => ({
            slot: pair.slot,
            home: String(pair.home_registration_id),
            away: String(pair.away_registration_id),
            warning: pair.warning,
          }))
        );
      } catch (err: any) {
        if (!cancelled) {
          setSuggestion(null);
          setError(err.response?.data?.message || 'No se pudo obtener la propuesta de cruces.');
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [tournamentId, source, requestedMethod]);

  const byeIds = new Set((suggestion?.byes ?? []).map((bye) => bye.registration_id));
  const poolById = new Map((suggestion?.pool ?? []).map((entry) => [entry.registration_id, entry]));
  const selectable = (suggestion?.pool ?? []).filter((entry) => !byeIds.has(entry.registration_id));

  const updatePair = (index: number, patch: Partial<EditablePair>) =>
    setPairs((current) => current.map((pair, i) => (i === index ? { ...pair, ...patch, warning: null } : pair)));

  const submit = async () => {
    if (!suggestion) return;

    const chosen = pairs.flatMap((pair) => [pair.home, pair.away]);
    if (chosen.some((id) => id === '')) return setError('Elige los dos equipos de cada partido.');
    if (new Set(chosen).size !== chosen.length) return setError('Un equipo no puede aparecer dos veces en la misma ronda.');
    if (!name.trim()) return setError('Indica el nombre de la ronda.');
    if (!startDate) return setError('Indica la fecha de los partidos.');
    setError(null);

    setBusy(true);
    await onSubmit({
      name: name.trim(),
      pairs: pairs.map((pair) => ({
        home_registration_id: Number(pair.home),
        away_registration_id: Number(pair.away),
        slot: pair.slot,
      })),
      byes: suggestion.byes.map((bye) => ({ registration_id: bye.registration_id, slot: bye.slot })),
      start_date: startDate,
      match_time: matchTime,
      slot_minutes: Number(slotMinutes) || 60,
      venue: venue.trim() || null,
    });
    setBusy(false);
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Select
          label="¿Qué ronda quieres armar?"
          value={source}
          onChange={(e) => {
            setSource(e.target.value);
            setRequestedMethod(null);
          }}
        >
          <option value="groups">Primera ronda (desde la fase de grupos)</option>
          {knockoutRounds.map((round) => (
            <option key={round.id} value={`round:${round.id}`}>
              Siguiente fase, tras «{roundTitle(round)}»
            </option>
          ))}
        </Select>

        {suggestion && suggestion.methods.length > 1 && (
          <Select
            label="Tipo de cruce"
            value={suggestion.method ?? ''}
            onChange={(e) => setRequestedMethod(e.target.value as KnockoutMethod)}
          >
            {suggestion.methods.map((method) => (
              <option key={method} value={method}>
                {METHOD_LABEL[method]}
              </option>
            ))}
          </Select>
        )}
      </div>

      {isLoading && (
        <p className="text-sm text-slate-400" role="status">
          Calculando los cruces...
        </p>
      )}

      {!isLoading && suggestion?.champion && (
        <p className="text-sm text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-4">
          🏆 ¡La fase final terminó! Campeón: <span className="font-bold">{suggestion.champion.name}</span>
        </p>
      )}

      {!isLoading && suggestion && suggestion.messages.length > 0 && (
        <ul
          className={`text-xs rounded-xl p-3 space-y-1 border ${
            suggestion.ready
              ? 'text-amber-300 bg-amber-500/10 border-amber-500/30'
              : 'text-slate-300 bg-slate-950 border-slate-800'
          }`}
        >
          {suggestion.messages.map((message) => (
            <li key={message}>{message}</li>
          ))}
        </ul>
      )}

      {!isLoading && suggestion?.ready && (
        <>
          {suggestion.byes.length > 0 && (
            <p className="text-xs text-slate-300 bg-slate-950 border border-slate-800 rounded-xl p-3">
              <span className="font-semibold">Pasan directo a la siguiente ronda: </span>
              {suggestion.byes.map((bye) => poolById.get(bye.registration_id)?.team.name).join(', ')}
            </p>
          )}

          <div className="space-y-3">
            <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Cruces (puedes cambiarlos)</h4>
            {pairs.map((pair, index) => (
              <div key={pair.slot} className="border border-slate-800 rounded-xl p-3 bg-slate-950 space-y-2">
                <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-2">
                  <select
                    aria-label={`Partido ${index + 1}: local`}
                    value={pair.home}
                    onChange={(e) => updatePair(index, { home: e.target.value })}
                    className={selectClass}
                  >
                    <option value="">Elige un equipo</option>
                    {selectable.map((entry) => (
                      <option key={entry.registration_id} value={entry.registration_id}>
                        {entryLabel(entry)}
                      </option>
                    ))}
                  </select>
                  <span className="text-center text-xs font-bold text-slate-500">VS</span>
                  <select
                    aria-label={`Partido ${index + 1}: visitante`}
                    value={pair.away}
                    onChange={(e) => updatePair(index, { away: e.target.value })}
                    className={selectClass}
                  >
                    <option value="">Elige un equipo</option>
                    {selectable.map((entry) => (
                      <option key={entry.registration_id} value={entry.registration_id}>
                        {entryLabel(entry)}
                      </option>
                    ))}
                  </select>
                </div>
                {pair.warning && <p className="text-xs text-amber-300">⚠️ {pair.warning}</p>}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Nombre de la ronda" value={name} onChange={(e) => setName(e.target.value)} />
            <Input label="Fecha" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            <Input label="Hora del primer partido" type="time" value={matchTime} onChange={(e) => setMatchTime(e.target.value)} />
            <Input
              label="Minutos entre partidos"
              type="number"
              min={15}
              value={slotMinutes}
              onChange={(e) => setSlotMinutes(e.target.value)}
            />
          </div>
          <Input label="Cancha (opcional)" value={venue} onChange={(e) => setVenue(e.target.value)} />

          <p className="text-xs text-slate-400">
            La ronda se crea como borrador, y luego puedes ajustar fechas y publicarla. Los partidos serán eliminatorias: no
            pueden terminar empatados y se definen por penales.
          </p>
        </>
      )}

      {error && (
        <p role="alert" className="text-sm text-red-400">
          {error}
        </p>
      )}

      <div className="flex justify-end gap-3 pt-2">
        <Button variant="secondary" onClick={onCancel} disabled={busy}>
          {suggestion?.ready ? 'Cancelar' : 'Cerrar'}
        </Button>
        {suggestion?.ready && (
          <Button loading={busy} onClick={submit}>
            Crear ronda
          </Button>
        )}
      </div>
    </div>
  );
};
