export type Currency = 'USD' | 'VES';
export type PaymentMethod = 'cash' | 'mobile_payment' | 'transfer' | 'other';
export type PaymentStatus = 'pending' | 'approved' | 'rejected';
export type PaymentConcept = 'entry_fee' | 'referee_fee' | 'team_fine' | 'other' | 'card_fine';

/** Una forma de pago. Un mismo pago puede combinar varias (p. ej. $5 en efectivo + Bs por pago móvil). */
export interface PaymentLinePayload {
  currency: Currency;
  method: PaymentMethod;
  amount: number;
  /** Bs por cada $1; solo en pagos en bolívares */
  exchange_rate?: number;
  reference_number?: string | null;
}

export interface PaymentRow {
  id: number;
  /** team = abono del equipo; card = pago de una multa por tarjeta */
  kind: 'team' | 'card';
  concept: PaymentConcept;
  match_id: number | null;
  sanction_id: number | null;
  currency: Currency;
  method: PaymentMethod;
  amount: number;
  exchange_rate: number | null;
  amount_usd: number;
  reference_number: string | null;
  status: PaymentStatus;
  payment_date: string;
}

export interface Category {
  charge: number;
  paid: number;
  /** Positivo = debe; negativo = saldo a favor */
  balance: number;
}

export interface Statement {
  registration_id: number;
  team: {
    id: number;
    name: string;
    logo_url?: string | null;
    logo_path?: string | null;
    primary_color?: string | null;
  };
  group_name: string | null;
  entry: Category;
  referee: Category & {
    matches: { match_id: number; label: string; amount: number; paid: number; pending: number }[];
  };
  fines: Category & {
    items: { id: number; reason: string; amount: number; match_id: number | null; notes: string | null }[];
  };
  cards: Category & {
    items: { sanction_id: number; player: string; card_type: 'yellow' | 'red' | 'blue'; amount: number; paid: number }[];
  };
  total_due: number;
  credit: number;
  pending_verification: number;
  payments: PaymentRow[];
}

export interface FinanceData {
  tournament: {
    id: number;
    name: string;
    edition: string | null;
    entry_fee: number;
    referee_fee_per_match: number;
    yellow_fine: number;
    red_fine: number;
    blue_fine: number;
  };
  statements: Statement[];
  can_manage: boolean;
  last_exchange_rate: number | null;
}
