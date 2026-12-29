
export type TradeResultType =
  | "WIN"
  | "LOSS"
  | "BREAK_EVEN";

export interface TradeResult {
  trade_id: string;

  quote_to_account_rate: number;
  pip_size: number;
  pip_value_per_lot: number;

  pips: number;
  gross_profit: number;

  commission: number;
  swap: number;

  net_profit: number;
  result: TradeResultType;

  calculated_at: string;
  created_at: string;
  updated_at: string;
}
