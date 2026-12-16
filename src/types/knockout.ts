import type { CalendarTeam } from './calendar';

export type KnockoutMethod = 'seeded' | 'cross_groups';

export interface PoolEntry {
  registration_id: number;
  team: CalendarTeam;
  group_name: string | null;
  seed: number | null;
  position: number | null;
}

export interface SuggestedPair {
  slot: number;
  home_registration_id: number;
  away_registration_id: number;
  /** Aviso, p. ej. si ya se enfrentaron en la fase de grupos */
  warning: string | null;
}

export interface SuggestedBye {
  slot: number;
  registration_id: number;
}

/** Partido opcional por el tercer puesto: lo juegan los perdedores de las semifinales */
export interface ThirdPlaceInfo {
  home_registration_id: number;
  away_registration_id: number;
  home: CalendarTeam;
  away: CalendarTeam;
}

export interface KnockoutSuggestion {
  ready: boolean;
  messages: string[];
  methods: KnockoutMethod[];
  method: KnockoutMethod | null;
  round_name: string | null;
  pool: PoolEntry[];
  pairs: SuggestedPair[];
  byes: SuggestedBye[];
  champion: CalendarTeam | null;
  third_place: ThirdPlaceInfo | null;
  /** Ronda de la final, si ya existe: el tercer puesto se puede agregar ahí */
  target_round: { id: number; name: string } | null;
}

export interface KnockoutRoundPayload {
  name: string;
  pairs: { home_registration_id: number; away_registration_id: number; slot: number }[];
  byes: { registration_id: number; slot: number }[];
  start_date: string;
  match_time: string;
  slot_minutes: number;
  venue: string | null;
  /** Incluye también el partido por el tercer puesto (opcional) */
  third_place?: { home_registration_id: number; away_registration_id: number };
}

export interface ThirdPlacePayload {
  home_registration_id: number;
  away_registration_id: number;
  /** Ronda a la que se agrega; null = crear una ronda aparte */
  round_id: number | null;
  name: string | null;
  start_date: string;
  match_time: string;
  venue: string | null;
}