import type { CalendarGame } from './calendar';
import type { Currency, PaymentConcept, PaymentMethod, PaymentStatus, Statement } from './finance';

export type CardType = 'yellow' | 'red' | 'blue';
export type GoalType = 'normal' | 'penalty' | 'own_goal';

/** Partido tal como lo lista /api/table/matches */
export interface SheetMatch extends CalendarGame {
  sheet: { id: number; match_id: number; closed_at: string | null } | null;
  round: {
    id: number;
    tournament_id: number;
    round_number: number;
    name: string | null;
    tournament: { id: number; name: string; edition: string | null };
  };
}

export interface SheetPlayer {
  player_id: number;
  name: string;
  jersey_number: number | null;
}

export interface LineupEntry {
  player_id: number;
  jersey_number: number | null;
  is_starter: boolean;
  is_goalkeeper: boolean;
}

export interface TeamStats {
  kicks_off: boolean;
  uniform_color: string | null;
  fouls_first_half: number;
  fouls_second_half: number;
  timeout_first_half: boolean;
  timeout_second_half: boolean;
  delegate_name: string | null;
  pending_notes: string | null;
}

export interface SheetPayment {
  id: number;
  /** team = pago del equipo; card = pago de una multa por tarjeta */
  kind: 'team' | 'card';
  concept: PaymentConcept;
  /** El usuario actual puede anularlo (admin: cualquiera; mesa técnica: lo que registró hoy) */
  can_void: boolean;
  currency: Currency;
  method: PaymentMethod;
  amount: number;
  exchange_rate: number | null;
  amount_usd: number;
  reference_number: string | null;
  status: PaymentStatus;
}

export interface SheetFine {
  id: number;
  reason: string;
  amount: number;
  notes: string | null;
}

/** Arbitraje ("Canceló") y multas de un equipo en este partido */
export interface TeamFinance {
  referee_fee: number;
  paid_usd: number;
  due_usd: number;
  paid: boolean;
  last_exchange_rate: number | null;
  payments: SheetPayment[];
  fines: SheetFine[];
  /** Estado de cuenta completo del equipo: sirve para cobrar cualquier concepto desde la planilla */
  statement: Statement | null;
}

export interface SheetTeam {
  side: 'home' | 'away';
  registration_id: number;
  team: {
    id: number;
    name: string;
    logo_url?: string | null;
    logo_path?: string | null;
    primary_color?: string | null;
    secondary_color?: string | null;
  };
  delegate_default: string;
  stats: TeamStats;
  roster: SheetPlayer[];
  lineup: LineupEntry[];
  finance: TeamFinance;
}

interface SheetEventBase {
  id: number;
  team_id: number;
  player_id: number;
  player_name: string;
  half: number | null;
  minute: number | null;
}

export interface SheetGoal extends SheetEventBase {
  type: GoalType;
}

export interface SheetCard extends SheetEventBase {
  card_type: CardType;
}

export interface SheetInfo {
  referee_1: string | null;
  referee_2: string | null;
  table_official: string | null;
  first_half_start: string | null;
  first_half_end: string | null;
  second_half_start: string | null;
  second_half_end: string | null;
  observations: string | null;
}

export interface PenaltyKick {
  id: number;
  registration_id: number;
  player_id: number | null;
  player_name: string | null;
  sequence: number;
  scored: boolean;
}

/** Tanda de penales de una eliminatoria */
export interface Penalties {
  home: number;
  away: number;
  home_kicks: number;
  away_kicks: number;
  decided: boolean;
  winner_registration_id: number | null;
  kicks: PenaltyKick[];
}

export interface SheetScore {
  home: number;
  away: number;
  first_half: { home: number; away: number };
  second_half: { home: number; away: number };
}

export interface SheetData {
  game: {
    id: number;
    status: CalendarGame['status'];
    scheduled_at: string | null;
    venue: string | null;
    round_number: number;
    round_name: string | null;
    tournament_name: string;
    tournament_edition: string | null;
    group_name: string | null;
    decides_winner: boolean;
  };
  sheet: SheetInfo;
  teams: SheetTeam[];
  goals: SheetGoal[];
  cards: SheetCard[];
  score: SheetScore;
  /** Solo en partidos de eliminatoria */
  penalties: Penalties | null;
  closed: boolean;
  can_reopen: boolean;
}