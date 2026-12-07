import React, { useState } from 'react';
import type { LineupEntry, SheetTeam } from '../../types/sheet';
import { Button } from '../ui';

interface LineupFormProps {
  team: SheetTeam;
  onSubmit: (players: LineupEntry[]) => Promise<boolean>;
  onCancel: () => void;
}

interface Row {
  selected: boolean;
  jersey: string;
  starter: boolean;
  goalkeeper: boolean;
}

/** Elige los jugadores que participan, su franela de ese día, los inicialistas y el portero. */
export const LineupForm: React.FC<LineupFormProps> = ({ team, onSubmit, onCancel }) => {
  const [rows, setRows] = useState<Record<string, Row>>(() => {
    const initial: Record<string, Row> = {};
    team.roster.forEach((player) => {
      const entry = team.lineup.find((l) => l.player_id === player.player_id);
      initial[player.player_id] = {
        selected: !!entry,
        // La franela de la plantilla del torneo es el valor sugerido
        jersey: String(entry?.jersey_number ?? player.jersey_number ?? ''),
        starter: entry?.is_starter ?? false,
        goalkeeper: entry?.is_goalkeeper ?? false,
      };
    });
    return initial;
  });
  const [busy, setBusy] = useState(false);

  const update = (playerId: number, patch: Partial<Row>) =>
    setRows((current) => ({ ...current, [playerId]: { ...current[playerId], ...patch } }));

  // Un solo portero a la vez
  const setGoalkeeper = (playerId: number, checked: boolean) =>
    setRows((current) => {
      const next: Record<string, Row> = {};
      Object.entries(current).forEach(([id, row]) => {
        next[Number(id)] = { ...row, goalkeeper: Number(id) === playerId ? checked : false };
      });
      return next;
    });

  const selectedCount = Object.values<Row>(rows).filter((row) => row.selected).length;

  const submit = async () => {
    const players: LineupEntry[] = team.roster
      .filter((player) => rows[player.player_id].selected)
      .map((player) => {
        const row = rows[player.player_id];
        return {
          player_id: player.player_id,
          jersey_number: row.jersey === '' ? null : Number(row.jersey),
          is_starter: row.starter,
          is_goalkeeper: row.goalkeeper,
        };
      });

    setBusy(true);
    await onSubmit(players);
    setBusy(false);
  };

  if (team.roster.length === 0) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-slate-400 bg-slate-950 border border-slate-800 rounded-xl p-4">
          Este equipo no tiene jugadores en su plantilla del torneo. El delegado debe inscribirlos primero.
        </p>
        <div className="flex justify-end">
          <Button variant="secondary" onClick={onCancel}>
            Cerrar
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-xs text-slate-400">
        Marca a quienes juegan hoy. Participan: <span className="text-white font-semibold">{selectedCount}</span>
      </p>

      <div className="overflow-x-auto border border-slate-800 rounded-xl">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-xs uppercase tracking-wider text-slate-400 bg-slate-950/50">
              <th scope="col" className="py-2.5 pl-4 pr-2 text-left">Juega</th>
              <th scope="col" className="py-2.5 px-2 text-left">Jugador</th>
              <th scope="col" className="py-2.5 px-2 text-center">Franela</th>
              <th scope="col" className="py-2.5 px-2 text-center">Inicialista</th>
              <th scope="col" className="py-2.5 pl-2 pr-4 text-center">Portero</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {team.roster.map((player) => {
              const row = rows[player.player_id];
              return (
                <tr key={player.player_id} className={row.selected ? 'bg-emerald-500/5' : undefined}>
                  <td className="py-2 pl-4 pr-2">
                    <input
                      type="checkbox"
                      checked={row.selected}
                      onChange={(e) => update(player.player_id, { selected: e.target.checked })}
                      aria-label={`${player.name} juega`}
                      className="w-4 h-4 rounded bg-slate-900 border-slate-700 text-emerald-600 focus:ring-emerald-500"
                    />
                  </td>
                  <td className="py-2 px-2 text-white">{player.name}</td>
                  <td className="py-2 px-2 text-center">
                    <input
                      type="number"
                      min={0}
                      max={99}
                      inputMode="numeric"
                      value={row.jersey}
                      disabled={!row.selected}
                      onChange={(e) => update(player.player_id, { jersey: e.target.value })}
                      aria-label={`Franela de ${player.name}`}
                      className="w-16 px-2 py-1 rounded-lg bg-slate-950 border border-slate-700 text-center text-white text-sm disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/30"
                    />
                  </td>
                  <td className="py-2 px-2 text-center">
                    <input
                      type="checkbox"
                      checked={row.starter}
                      disabled={!row.selected}
                      onChange={(e) => update(player.player_id, { starter: e.target.checked })}
                      aria-label={`${player.name} es inicialista`}
                      className="w-4 h-4 rounded bg-slate-900 border-slate-700 text-emerald-600 focus:ring-emerald-500 disabled:opacity-40"
                    />
                  </td>
                  <td className="py-2 pl-2 pr-4 text-center">
                    <input
                      type="checkbox"
                      checked={row.goalkeeper}
                      disabled={!row.selected}
                      onChange={(e) => setGoalkeeper(player.player_id, e.target.checked)}
                      aria-label={`${player.name} es portero`}
                      className="w-4 h-4 rounded bg-slate-900 border-slate-700 text-emerald-600 focus:ring-emerald-500 disabled:opacity-40"
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="flex justify-end gap-3 pt-2">
        <Button variant="secondary" onClick={onCancel} disabled={busy}>
          Cancelar
        </Button>
        <Button loading={busy} onClick={submit}>
          Guardar lista
        </Button>
      </div>
    </div>
  );
};
