import { api } from './api';

/** Inscribe un jugador en un equipo. Devuelve el jugador creado. */
export const addPlayer = async (teamId: number, formData: FormData) => {
  const response = await api.post(`/api/teams/${teamId}/players`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data.player || response.data;
};

export interface RosterPatch {
  tournament_id: number;
  /** null = quitar el dorsal */
  jersey_number?: number | null;
  /** false = dar de baja de la plantilla; true = reactivar */
  is_active?: boolean;
}

/** Cambia el dorsal de un jugador en la plantilla del equipo, o lo da de baja / lo reactiva. */
export const updateRoster = async (teamId: number, playerId: number, payload: RosterPatch) => {
  const response = await api.patch(`/api/teams/${teamId}/players/${playerId}`, payload);
  return response.data.player as { id: number; jersey_number: number | null; is_active: boolean };
};