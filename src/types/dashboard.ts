import type { GameStatus } from './calendar';

export interface DashTeam {
  id: number;
  name: string;
  logo_url?: string | null;
  logo_path?: string | null;
  primary_color?: string | null;
}

export interface DashGame {
  id: number;
  status: GameStatus;
  scheduled_at: string | null;
  venue: string | null;
  round_name: string;
  decides_winner: boolean;
  home_score: number;
  away_score: number;
  home_penalties: number | null;
  away_penalties: number | null;
  home_team: DashTeam;
  away_team: DashTeam;
  /** Juega alguno de los equipos del usuario */
  is_mine: boolean;
  /** Programado con fecha ya pasada y sin jugarse */
  is_overdue: boolean;
}

export type DashTab = 'matches' | 'standings' | 'finances' | 'tournaments' | 'teams' | 'registration';

export interface DashAlert {
  level: 'info' | 'warning';
  tab: DashTab;
  message: string;
}

export interface DashStandingRow {
  registration_id: number;
  position: number;
  team: DashTeam;
  played: number;
  points: number;
  gd: number;
  qualification: 'qualified' | 'wildcard' | 'wildcard_out' | null;
  tied: boolean;
}

export interface DashboardData {
  tournament: { id: number; name: string; edition: string | null; status: string };
  is_admin: boolean;
  kpis: {
    teams: number;
    games_played: number;
    games_total: number;
    goals: number;
    goals_per_game: number | null;
    rounds_published: number;
    rounds_total: number;
    current_round: string | null;
    total_due: number;
    teams_with_debt: number;
    pending_verification: number;
  };
  alerts: DashAlert[];
  live: DashGame[];
  upcoming: DashGame[];
  recent: DashGame[];
  standings_preview: { group_name: string | null; is_final: boolean; rows: DashStandingRow[] }[];
  top_scorers: { rank: number; player_id: number; name: string; goals: number; team: DashTeam }[];
  debtors: { registration_id: number; team: DashTeam; total_due: number }[];
  my_teams: {
    registration_id: number;
    team: DashTeam;
    group_name: string | null;
    position: number | null;
    played: number;
    points: number;
    qualification: DashStandingRow['qualification'];
    total_due: number;
    next_game: DashGame | null;
  }[];
  generated_at: string;
}