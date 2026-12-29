
import type { TradeResultType } from "./tradeResult";
import { createTrade } from "../services/tradeService";
import { supabase } from "../lib/supabaseClient";

import {
  getPipSize,
  calculatePips,
  calculatePipValuePerLot,
  calculateProfit,
} from "../utils/forexCalculator";


export type TradeDirection = "BUY" | "SELL";

export type AccountCurrency = "USD" | "THB";

export interface Trade {
  id: string;
  user_id: string;
  account_id: string;
  pair_id: string;

  currency_pair: string | null;
  direction: TradeDirection;

  entry_price: number;
  exit_price: number;
  lot_size: number;

  stop_loss: number | null;
  take_profit: number | null;

  account_currency: AccountCurrency;

  quote_to_account_rate: number;
  pip_size: number;
  pip_value_per_lot: number;

  commission: number;
  swap: number;

  pips: number;
  gross_profit: number;
  net_profit: number;
  result: TradeResultType;

  opened_at: string;
  closed_at: string;
  notes: string | null;

  created_at: string;
  updated_at: string;
}
