import React from 'react';

export interface Scorer {
  rank: number;
  player_id: number;
  name: string;
  goals: number;
  team: { id: number; name: string; primary_color?: string | null };
}

/** Tabla de goleadores: sale de los goles de las planillas de juego. */
export const ScorersTable: React.FC<{ scorers: Scorer[] }> = ({ scorers }) => (
  <section className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden" aria-label="Goleadores">
    <div className="px-5 py-4 border-b border-slate-800">
      <h3 className="text-base font-bold text-white">Goleadores</h3>
      <p className="text-xs text-slate-400 mt-0.5">Según los goles registrados en las planillas (sin autogoles)</p>
    </div>

    {scorers.length === 0 ? (
      <p className="text-sm text-slate-400 p-6 text-center">Aún no hay goles registrados.</p>
    ) : (
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <caption className="sr-only">Tabla de goleadores</caption>
          <thead>
            <tr className="text-xs uppercase tracking-wider text-slate-400 bg-slate-950/50">
              <th scope="col" className="py-3 pl-5 pr-2 text-left w-10">#</th>
              <th scope="col" className="py-3 px-2 text-left">Jugador</th>
              <th scope="col" className="py-3 px-2 text-left">Equipo</th>
              <th scope="col" className="py-3 pl-2 pr-5 text-center text-white">Goles</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {scorers.map((scorer) => (
              <tr key={scorer.player_id}>
                <td className="py-3 pl-5 pr-2 font-bold text-slate-300 tabular-nums">{scorer.rank}</td>
                <td className="py-3 px-2 text-white font-medium">{scorer.name}</td>
                <td className="py-3 px-2 text-slate-300">
                  <span className="flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: scorer.team.primary_color || '#334155' }}
                    />
                    {scorer.team.name}
                  </span>
                </td>
                <td className="py-3 pl-2 pr-5 text-center font-extrabold text-white tabular-nums">{scorer.goals}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}
  </section>
);
