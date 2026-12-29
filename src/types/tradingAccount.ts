export type AccountCurrency = "USD" | "THB";
export type AccountType = "DEMO" | "REAL";

export interface TradingAccount {
  id: string;
  user_id: string;
  account_name: string;
  broker_name: string | null;
  account_type: AccountType;
  account_currency: AccountCurrency;
  initial_balance: number;
  created_at: string;
  updated_at: string;
}