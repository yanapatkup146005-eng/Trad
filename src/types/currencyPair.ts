export interface CurrencyPair {
  id: string;
  symbol: string;
  base_currency: string;
  quote_currency: string;
  pip_size: number;
  contract_size: number;
  created_at: string;
}