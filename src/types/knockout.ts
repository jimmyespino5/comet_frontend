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
}

export interface KnockoutRoundPayload {
  name: string;
  pairs: { home_registration_id: number; away_registration_id: number; slot: number }[];
  byes: { registration_id: number; slot: number }[];
  start_date: string;
  match_time: string;
  slot_minutes: number;
  venue: string | null;
}
