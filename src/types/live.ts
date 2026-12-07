import type { GameStatus } from './calendar';

export type Phase = 'not_started' | 'first_half' | 'half_time' | 'second_half' | 'finished';

export interface LiveTeam {
  id: number;
  name: string;
  logo_url?: string | null;
  logo_path?: string | null;
  primary_color?: string | null;
  secondary_color?: string | null;
}

/** Resumen de un partido en juego (para actualizar el calendario) */
export interface LiveGame {
  id: number;
  status: GameStatus;
  home_score: number;
  away_score: number;
  home_penalties: number | null;
  away_penalties: number | null;
  decides_winner: boolean;
  phase: Phase;
  round_name: string;
  scheduled_at: string | null;
  venue: string | null;
  home_team: LiveTeam;
  away_team: LiveTeam;
}

export type ChronicleEventType =
  | 'kickoff'
  | 'half_time'
  | 'second_half'
  | 'full_time'
  | 'goal'
  | 'card'
  | 'penalties_start'
  | 'penalty_kick';

export interface ChronicleEvent {
  key: string;
  type: ChronicleEventType;
  half: number | null;
  minute: number | null;
  /** Hora (HH:MM) de los marcadores de tiempo */
  time?: string | null;
  side?: 'home' | 'away' | null;
  team_name?: string;
  player_name?: string | null;
  /** Gol: normal | penalty | own_goal. Tarjeta: yellow | blue | red */
  detail?: string;
  scored?: boolean;
  score_after?: { home: number; away: number };
}

export interface ChronicleTeam {
  side: 'home' | 'away';
  registration_id: number;
  team: LiveTeam;
  stats: {
    fouls_first_half: number;
    fouls_second_half: number;
    timeout_first_half: boolean;
    timeout_second_half: boolean;
    kicks_off: boolean;
    uniform_color: string | null;
  };
  lineup: { player_id: number; name: string; jersey_number: number | null; is_starter: boolean; is_goalkeeper: boolean }[];
}

export interface Chronicle {
  game: {
    id: number;
    status: GameStatus;
    scheduled_at: string | null;
    venue: string | null;
    round_name: string;
    tournament_name: string;
    tournament_edition: string | null;
    group_name: string | null;
    decides_winner: boolean;
  };
  phase: Phase;
  score: {
    home: number;
    away: number;
    first_half: { home: number; away: number };
    second_half: { home: number; away: number };
  };
  penalties: { home: number; away: number; decided: boolean; winner_registration_id: number | null } | null;
  teams: ChronicleTeam[];
  events: ChronicleEvent[];
  generated_at: string;
}
