import { useEffect, useMemo, useState } from "react";
import { Plus, RefreshCw, X } from "lucide-react";

import AppLayout from "../components/AppLayout";
import { getTrades } from "../services/tradeService";
import { getTradingAccounts } from "../services/tradingAccountService";
import { getCurrencyPairs } from "../services/currencyPairService";
import type { Trade, TradeDirection } from "../types/trade";
import type { TradingAccount } from "../types/tradingAccount";
import type { CurrencyPair } from "../types/currencyPair";
import {
  calculatePips,
  calculatePipValuePerLot,
  calculateProfit,
  getPipSize,
} from "../utils/forexCalculator";

type TradeFormData = {
  accountId: string;
  pairId: string;
  direction: TradeDirection;
  entryPrice: string;
  exitPrice: string;
  lotSize: string;
  stopLoss: string;
  takeProfit: string;
  commission: string;
  swap: string;
  quoteToAccountRate: string;
  openedAt: string;
  closedAt: string;
  notes: string;
};

const initialFormData: TradeFormData = {
  accountId: "",
  pairId: "",
  direction: "BUY",
  entryPrice: "",
  exitPrice: "",
  lotSize: "0.01",
  stopLoss: "",
  takeProfit: "",
  commission: "0",
  swap: "0",
  quoteToAccountRate: "",
  openedAt: "",
  closedAt: "",
  notes: "",
};

const inputClass = "mt-2 w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2.5 text-white outline-none transition placeholder:text-slate-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20";

function parseNumber(value: string): number | null {
  if (value.trim() === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function displayNumber(value: number | null, digits = 2): string {
  if (value === null || !Number.isFinite(value)) return "—";
  return value.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: digits,
  });
}

function Trades() {
  const [trades, setTrades] = useState<Trade[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);
  const [accounts, setAccounts] = useState<TradingAccount[]>([]);
  const [currencyPairs, setCurrencyPairs] = useState<CurrencyPair[]>([]);
  const [loadingAccounts, setLoadingAccounts] = useState(false);
  const [loadingCurrencyPairs, setLoadingCurrencyPairs] = useState(false);
  const [accountLoadError, setAccountLoadError] = useState("");
  const [currencyPairLoadError, setCurrencyPairLoadError] = useState("");
  const [formData, setFormData] = useState<TradeFormData>(initialFormData);

  async function loadTrades() {
    try {
      setLoading(true);
      setError("");
      setTrades(await getTrades());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load trades.");
    } finally {
      setLoading(false);
    }
  }

  async function loadAccounts() {
    setLoadingAccounts(true);
    setAccountLoadError("");
    try {
      setAccounts(await getTradingAccounts());
    } catch (err) {
      setAccounts([]);
      setAccountLoadError(
        err instanceof Error ? err.message : `Trading accounts request failed: ${String(err)}`,
      );
    } finally {
      setLoadingAccounts(false);
    }
  }

  async function loadCurrencyPairs() {
    setLoadingCurrencyPairs(true);
    setCurrencyPairLoadError("");
    try {
      setCurrencyPairs(await getCurrencyPairs());
    } catch (err) {
      setCurrencyPairs([]);
      setCurrencyPairLoadError(
        err instanceof Error ? err.message : `Currency pairs request failed: ${String(err)}`,
      );
    } finally {
      setLoadingCurrencyPairs(false);
    }
  }

  useEffect(() => {
    void loadTrades();
  }, []);

  function handleFormChange<K extends keyof TradeFormData>(field: K, value: TradeFormData[K]) {
    setFormData((current) => ({ ...current, [field]: value }));
  }

  const selectedAccount = accounts.find((account) => account.id === formData.accountId);
  const selectedPair = currencyPairs.find((pair) => pair.id === formData.pairId);
  const quoteCurrency = selectedPair?.quote_currency?.toUpperCase() ?? "";
  const accountCurrency = selectedAccount?.account_currency ?? "";
  const requiresConversion = Boolean(accountCurrency && quoteCurrency && accountCurrency !== quoteCurrency);

  const calculation = useMemo(() => {
    const result = {
      pips: null as number | null,
      pipValue: null as number | null,
      grossProfit: null as number | null,
      netProfit: null as number | null,
      tradeResult: null as "WIN" | "LOSS" | "BREAK_EVEN" | null,
      issue: "",
    };

    if (!selectedPair) return result;

    const entryPrice = parseNumber(formData.entryPrice);
    const exitPrice = parseNumber(formData.exitPrice);
    const lotSize = parseNumber(formData.lotSize);
    const commission = parseNumber(formData.commission);
    const swap = parseNumber(formData.swap);
    const quoteToAccountRate = requiresConversion
      ? parseNumber(formData.quoteToAccountRate)
      : 1;

    const rawPipSize = selectedPair.pip_size;
    if (rawPipSize !== undefined && rawPipSize !== null && (!Number.isFinite(rawPipSize) || rawPipSize <= 0)) {
      result.issue = "Currency pair has an invalid pip size.";
      return result;
    }
    let pipSize: number;
    try {
      pipSize = rawPipSize ?? getPipSize(selectedPair.symbol);
    } catch {
      result.issue = "Currency pair has an invalid pip size.";
      return result;
    }

    const optionalPrices = [formData.stopLoss, formData.takeProfit]
      .map(parseNumber)
      .filter((value): value is number => value !== null);
    if (optionalPrices.some((price) => price < 0)) {
      result.issue = "Stop loss and take profit cannot be negative.";
      return result;
    }

    if (entryPrice !== null && exitPrice !== null) {
      if (entryPrice <= 0 || exitPrice <= 0) {
        result.issue = "Entry and exit prices must be greater than zero.";
      } else {
        try {
          result.pips = calculatePips(formData.direction, entryPrice, exitPrice, pipSize);
        } catch (err) {
          result.issue = err instanceof Error ? err.message : "Unable to calculate pips.";
        }
      }
    }

    if (accountCurrency) {
      if (requiresConversion && quoteToAccountRate === null) {
        result.issue = "Enter a valid quote-to-account conversion rate.";
      } else if (requiresConversion && quoteToAccountRate !== null && quoteToAccountRate <= 0) {
        result.issue = "Conversion rate must be greater than zero.";
      } else {
        try {
          const rawContractSize = selectedPair.contract_size;
          if (rawContractSize !== undefined && rawContractSize !== null && (!Number.isFinite(rawContractSize) || rawContractSize <= 0)) {
            result.issue = "Currency pair has an invalid contract size.";
            return result;
          }
          const contractSize = rawContractSize ?? undefined;
          result.pipValue = calculatePipValuePerLot(
            selectedPair.symbol,
            accountCurrency,
            quoteToAccountRate ?? undefined,
            pipSize,
            contractSize,
          );
        } catch (err) {
          result.issue = err instanceof Error ? err.message : "Unable to calculate pip value.";
        }
      }
    }

    if (result.pips !== null && result.pipValue !== null && lotSize !== null) {
      if (lotSize <= 0) {
        result.issue = "Lot size must be greater than zero.";
      } else if (commission === null || swap === null) {
        result.issue = "Enter valid commission and swap amounts.";
      } else {
        try {
          const profit = calculateProfit(result.pips, result.pipValue, lotSize, commission, swap);
          result.grossProfit = profit.grossProfit;
          result.netProfit = profit.netProfit;
          result.tradeResult = profit.result;
        } catch (err) {
          result.issue = err instanceof Error ? err.message : "Unable to calculate profit.";
        }
      }
    } else if (formData.lotSize !== "" && lotSize !== null && lotSize <= 0) {
      result.issue = "Lot size must be greater than zero.";
    }

    return result;
  }, [
    accountCurrency,
    formData.commission,
    formData.direction,
    formData.entryPrice,
    formData.exitPrice,
    formData.lotSize,
    formData.quoteToAccountRate,
    formData.stopLoss,
    formData.takeProfit,
    formData.swap,
    requiresConversion,
    selectedPair,
  ]);

  function openAddForm() {
    setFormData(initialFormData);
    setShowAddForm(true);
    void loadAccounts();
    void loadCurrencyPairs();
  }

  return (
    <AppLayout>
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold">My Trades</h1>
          <p className="mt-2 text-slate-400">Manage your Forex trading journal.</p>
        </div>
        <button type="button" onClick={openAddForm} className="flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-3 font-medium hover:bg-blue-700">
          <Plus size={18} /> Add Trade
        </button>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900 p-6">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Trade History</h2>
          <button type="button" onClick={() => void loadTrades()} disabled={loading} className="flex items-center gap-2 text-slate-400 hover:text-white disabled:opacity-50">
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} /> Refresh
          </button>
        </div>

        {loading ? <p className="text-slate-400">Loading trades...</p> : error ? (
          <div><p className="mb-3 text-red-400">{error}</p><button type="button" onClick={() => void loadTrades()} className="text-blue-400 hover:text-blue-300">Try again</button></div>
        ) : trades.length === 0 ? (
          <div className="py-12 text-center"><p className="font-medium text-slate-300">No trades yet</p><p className="mt-2 text-sm text-slate-500">Your trading records will appear here.</p></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-800 text-slate-400"><tr><th className="py-3 pr-4">Pair</th><th className="py-3 pr-4">Direction</th><th className="py-3 pr-4">Entry</th><th className="py-3 pr-4">Exit</th><th className="py-3 pr-4">Lot</th><th className="py-3 pr-4">Result</th><th className="py-3">Closed At</th></tr></thead>
              <tbody>{trades.map((trade) => <tr key={trade.id} className="border-b border-slate-800 text-slate-300"><td className="py-4 pr-4 font-medium text-white">{trade.currency_pair ?? trade.pair_id}</td><td className={`py-4 pr-4 ${trade.direction === "BUY" ? "text-emerald-400" : "text-rose-400"}`}>{trade.direction}</td><td className="py-4 pr-4">{trade.entry_price}</td><td className="py-4 pr-4">{trade.exit_price}</td><td className="py-4 pr-4">{trade.lot_size}</td><td className="py-4 pr-4">{trade.result ?? "-"}</td><td className="py-4">{new Date(trade.closed_at).toLocaleDateString("th-TH")}</td></tr>)}</tbody>
            </table>
          </div>
        )}
      </div>

      {showAddForm && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/70 p-3 sm:p-6" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowAddForm(false); }}>
          <div role="dialog" aria-modal="true" aria-labelledby="add-trade-title" className="mx-auto my-3 w-full max-w-4xl rounded-xl border border-slate-700 bg-slate-900 p-5 shadow-2xl sm:my-8 sm:p-7">
            <div className="mb-6 flex items-start justify-between gap-4">
              <div><h2 id="add-trade-title" className="text-xl font-bold">Add New Trade</h2><p className="mt-1 text-sm text-slate-400">Enter trade details to preview the Forex result.</p></div>
              <button type="button" onClick={() => setShowAddForm(false)} aria-label="Close add trade form" className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-white"><X size={20} /></button>
            </div>

            {accountLoadError && <div role="alert" className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-rose-900 bg-rose-950/40 px-4 py-3 text-sm text-rose-300"><span><strong>Trading accounts:</strong> {accountLoadError}</span><button type="button" onClick={() => void loadAccounts()} disabled={loadingAccounts} className="shrink-0 underline disabled:opacity-50">{loadingAccounts ? "Retrying…" : "Retry accounts"}</button></div>}
            {currencyPairLoadError && <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-rose-900 bg-rose-950/40 px-4 py-3 text-sm text-rose-300"><span><strong>Currency pairs:</strong> {currencyPairLoadError}</span><button type="button" onClick={() => void loadCurrencyPairs()} disabled={loadingCurrencyPairs} className="shrink-0 underline disabled:opacity-50">{loadingCurrencyPairs ? "Retrying…" : "Retry pairs"}</button></div>}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <label className="text-sm text-slate-300">Trading account<select disabled={loadingAccounts} value={formData.accountId} onChange={(event) => handleFormChange("accountId", event.target.value)} className={inputClass}><option value="">{loadingAccounts ? "Loading accounts…" : accountLoadError ? "Could not load accounts" : "Select account"}</option>{accounts.map((account) => <option key={account.id} value={account.id}>{account.account_name} ({account.account_currency})</option>)}</select>{!loadingAccounts && !accountLoadError && accounts.length === 0 && <span className="mt-1 block text-xs text-slate-500">No trading accounts found.</span>}</label>
              <label className="text-sm text-slate-300">Currency pair<select disabled={loadingCurrencyPairs} value={formData.pairId} onChange={(event) => handleFormChange("pairId", event.target.value)} className={inputClass}><option value="">{loadingCurrencyPairs ? "Loading pairs…" : currencyPairLoadError ? "Could not load pairs" : "Select pair"}</option>{currencyPairs.map((pair) => <option key={pair.id} value={pair.id}>{pair.symbol}</option>)}</select>{!loadingCurrencyPairs && !currencyPairLoadError && currencyPairs.length === 0 && <span className="mt-1 block text-xs text-slate-500">No currency pairs found.</span>}</label>
              <label className="text-sm text-slate-300">Direction<select value={formData.direction} onChange={(event) => handleFormChange("direction", event.target.value as TradeDirection)} className={inputClass}><option value="BUY">BUY</option><option value="SELL">SELL</option></select></label>

              <label className="text-sm text-slate-300">Entry price<input type="number" min="0" step="any" inputMode="decimal" value={formData.entryPrice} onChange={(event) => handleFormChange("entryPrice", event.target.value)} placeholder="0.00000" className={inputClass} /></label>
              <label className="text-sm text-slate-300">Exit price<input type="number" min="0" step="any" inputMode="decimal" value={formData.exitPrice} onChange={(event) => handleFormChange("exitPrice", event.target.value)} placeholder="0.00000" className={inputClass} /></label>
              <label className="text-sm text-slate-300">Lot size<input type="number" min="0" step="any" inputMode="decimal" value={formData.lotSize} onChange={(event) => handleFormChange("lotSize", event.target.value)} className={inputClass} /></label>

              <label className="text-sm text-slate-300">Stop loss <span className="text-slate-500">(optional)</span><input type="number" min="0" step="any" inputMode="decimal" value={formData.stopLoss} onChange={(event) => handleFormChange("stopLoss", event.target.value)} placeholder="—" className={inputClass} /></label>
              <label className="text-sm text-slate-300">Take profit <span className="text-slate-500">(optional)</span><input type="number" min="0" step="any" inputMode="decimal" value={formData.takeProfit} onChange={(event) => handleFormChange("takeProfit", event.target.value)} placeholder="—" className={inputClass} /></label>
              <label className="text-sm text-slate-300">Commission<input type="number" step="any" inputMode="decimal" value={formData.commission} onChange={(event) => handleFormChange("commission", event.target.value)} className={inputClass} /></label>
              <label className="text-sm text-slate-300">Swap<input type="number" step="any" inputMode="decimal" value={formData.swap} onChange={(event) => handleFormChange("swap", event.target.value)} className={inputClass} /></label>

              <label className="text-sm text-slate-300">Opened at<input type="datetime-local" value={formData.openedAt} onChange={(event) => handleFormChange("openedAt", event.target.value)} className={inputClass} /></label>
              <label className="text-sm text-slate-300">Closed at<input type="datetime-local" value={formData.closedAt} onChange={(event) => handleFormChange("closedAt", event.target.value)} className={inputClass} /></label>

              {selectedAccount && <div className="rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-3 text-sm sm:col-span-2 lg:col-span-1"><p className="text-slate-500">Account currency</p><p className="mt-1 font-semibold text-white">{selectedAccount.account_currency}</p></div>}
              {requiresConversion && <label className="text-sm text-slate-300">{quoteCurrency} to {accountCurrency} rate<input type="number" min="0" step="any" inputMode="decimal" value={formData.quoteToAccountRate} onChange={(event) => handleFormChange("quoteToAccountRate", event.target.value)} placeholder="Enter conversion rate" className={inputClass} /></label>}

              <label className="text-sm text-slate-300 sm:col-span-2 lg:col-span-3">Notes<textarea rows={3} value={formData.notes} onChange={(event) => handleFormChange("notes", event.target.value)} placeholder="Add notes about this trade" className={inputClass} /></label>
            </div>

            <section aria-live="polite" className="mt-6 rounded-xl border border-slate-800 bg-slate-950/70 p-4 sm:p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold">Live calculation</h3><span className="text-sm text-slate-400">Currency: <strong className="text-slate-200">{accountCurrency || "—"}</strong></span></div>
              {calculation.issue && <p className="mb-3 text-sm text-amber-300">{calculation.issue}</p>}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                <div className="rounded-lg bg-slate-900 p-3"><p className="text-xs text-slate-500">Pips</p><p className="mt-1 font-semibold tabular-nums">{displayNumber(calculation.pips, 4)}</p></div>
                <div className="rounded-lg bg-slate-900 p-3"><p className="text-xs text-slate-500">Pip value / lot</p><p className="mt-1 font-semibold tabular-nums">{calculation.pipValue === null ? "—" : `${accountCurrency} ${displayNumber(calculation.pipValue, 6)}`}</p></div>
                <div className="rounded-lg bg-slate-900 p-3"><p className="text-xs text-slate-500">Gross profit</p><p className="mt-1 font-semibold tabular-nums">{calculation.grossProfit === null ? "—" : `${accountCurrency} ${displayNumber(calculation.grossProfit, 2)}`}</p></div>
                <div className="rounded-lg bg-slate-900 p-3"><p className="text-xs text-slate-500">Net profit</p><p className={`mt-1 font-semibold tabular-nums ${calculation.netProfit === null ? "" : calculation.netProfit > 0 ? "text-emerald-400" : calculation.netProfit < 0 ? "text-rose-400" : "text-slate-200"}`}>{calculation.netProfit === null ? "—" : `${accountCurrency} ${displayNumber(calculation.netProfit, 2)}`}</p></div>
                <div className="rounded-lg bg-slate-900 p-3"><p className="text-xs text-slate-500">Result</p><p className={`mt-1 font-semibold ${calculation.tradeResult === "WIN" ? "text-emerald-400" : calculation.tradeResult === "LOSS" ? "text-rose-400" : "text-slate-200"}`}>{calculation.tradeResult ?? "—"}</p></div>
              </div>
              {selectedPair && <p className="mt-3 text-xs text-slate-500">Using pip size {displayNumber(selectedPair.pip_size, 8)} and contract size {displayNumber(selectedPair.contract_size, 2)} from this currency pair.</p>}
            </section>

            <div className="mt-6 flex flex-col-reverse gap-3 border-t border-slate-800 pt-5 sm:flex-row sm:justify-end">
              <button type="button" onClick={() => setShowAddForm(false)} className="rounded-lg border border-slate-700 px-4 py-2.5 text-sm text-slate-300 hover:bg-slate-800">Close</button>
              <p className="self-center text-center text-xs text-slate-500 sm:mr-auto">Preview only — this form does not save trades yet.</p>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}

export default Trades;
