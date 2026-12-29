import { useEffect, useState } from "react";
import { AlertCircle, Check, Pencil, Plus, RefreshCw, Settings2, Trash2, X } from "lucide-react";
import AppLayout from "../components/AppLayout";
import {
  createTradingAccount,
  deleteTradingAccount,
  getTradingAccounts,
  updateTradingAccount,
  type CreateTradingAccountInput,
} from "../services/tradingAccountService";
import type { TradingAccount } from "../types/tradingAccount";

type AccountForm = {
  account_name: string;
  broker_name: string;
  account_type: "Demo" | "Real";
  account_currency: "USD" | "THB";
  initial_balance: string;
};

const emptyForm: AccountForm = {
  account_name: "",
  broker_name: "",
  account_type: "Demo",
  account_currency: "USD",
  initial_balance: "0",
};

const inputClass = "mt-2 w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2.5 text-white outline-none transition placeholder:text-slate-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20";

function Settings() {
  const [accounts, setAccounts] = useState<TradingAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<TradingAccount | null>(null);
  const [form, setForm] = useState<AccountForm>(emptyForm);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState("");

  async function loadAccounts() {
    setLoading(true);
    setError("");
    try {
      setAccounts(await getTradingAccounts());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load trading accounts.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadAccounts();
  }, []);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setFormError("");
    setFormOpen(true);
  }

  function openEdit(account: TradingAccount) {
    setEditing(account);
    setForm({
      account_name: account.account_name,
      broker_name: account.broker_name ?? "",
      account_type: account.account_type === "Real" ? "Real" : "Demo",
      account_currency: account.account_currency,
      initial_balance: String(account.initial_balance),
    });
    setFormError("");
    setFormOpen(true);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    const balance = Number(form.initial_balance);
    if (!form.account_name.trim()) return setFormError("Enter an account name.");
    if (form.initial_balance.trim() === "" || !Number.isFinite(balance) || balance < 0) {
      return setFormError("Enter a valid non-negative initial balance.");
    }

    const payload: CreateTradingAccountInput = {
      account_name: form.account_name.trim(),
      broker_name: form.broker_name.trim(),
      account_type: form.account_type,
      account_currency: form.account_currency,
      initial_balance: balance,
    };
    setSaving(true);
    try {
      if (editing) {
        await updateTradingAccount(editing.id, payload);
        setSuccess("Trading account updated successfully.");
      } else {
        await createTradingAccount(payload);
        setSuccess("Trading account created successfully.");
      }
      setFormOpen(false);
      await loadAccounts();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Unable to save this account.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(account: TradingAccount) {
    if (!window.confirm(`Delete “${account.account_name}”? This action cannot be undone.`)) return;
    setDeletingId(account.id);
    setError("");
    setSuccess("");
    try {
      await deleteTradingAccount(account.id);
      setAccounts((current) => current.filter((item) => item.id !== account.id));
      setSuccess("Trading account deleted successfully.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete this account.");
    } finally {
      setDeletingId("");
    }
  }

  return (
    <AppLayout>
      <div className="mx-auto max-w-5xl">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2 text-blue-400">
              <Settings2 size={18} />
              <span className="text-sm font-medium">Preferences</span>
            </div>
            <h1 className="text-3xl font-bold">Settings</h1>
            <p className="mt-2 text-slate-400">Manage your trading accounts and starting balances.</p>
          </div>
          <button type="button" onClick={openCreate} className="flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-3 font-medium transition hover:bg-blue-500">
            <Plus size={18} /> Add account
          </button>
        </div>

        {success && <div role="status" className="mb-5 flex items-center gap-2 rounded-lg border border-emerald-900 bg-emerald-950/50 px-4 py-3 text-sm text-emerald-300"><Check size={17} />{success}<button type="button" aria-label="Dismiss message" onClick={() => setSuccess("")} className="ml-auto text-emerald-400 hover:text-white"><X size={16} /></button></div>}
        {error && <div role="alert" className="mb-5 flex items-center gap-2 rounded-lg border border-rose-900 bg-rose-950/40 px-4 py-3 text-sm text-rose-300"><AlertCircle size={17} />{error}<button type="button" onClick={loadAccounts} className="ml-auto underline">Try again</button></div>}

        <section className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
          <div className="flex items-center justify-between border-b border-slate-800 p-5 sm:px-6">
            <div><h2 className="font-semibold">Trading accounts</h2><p className="mt-1 text-sm text-slate-500">Accounts linked to your TradeNote profile</p></div>
            <button type="button" onClick={() => void loadAccounts()} disabled={loading} className="flex items-center gap-2 text-sm text-slate-400 hover:text-white disabled:opacity-50"><RefreshCw size={15} className={loading ? "animate-spin" : ""} />Refresh</button>
          </div>
          {loading ? <div className="p-10 text-center text-slate-400">Loading trading accounts…</div> : accounts.length === 0 ? (
            <div className="px-6 py-14 text-center"><div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-slate-800 text-slate-400"><Settings2 size={22} /></div><h3 className="font-medium text-slate-200">No trading accounts yet</h3><p className="mt-2 text-sm text-slate-500">Add an account to keep your trades organized.</p><button type="button" onClick={openCreate} className="mt-5 text-sm font-medium text-blue-400 hover:text-blue-300">Create your first account</button></div>
          ) : (
            <div className="divide-y divide-slate-800">
              {accounts.map((account) => <article key={account.id} className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold text-white">{account.account_name}</h3><span className={`rounded-full px-2.5 py-1 text-xs font-medium ${account.account_type === "Real" ? "bg-emerald-950 text-emerald-300" : "bg-blue-950 text-blue-300"}`}>{account.account_type}</span></div><p className="mt-1 text-sm text-slate-400">{account.broker_name || "Broker not specified"}</p></div>
                <div className="flex items-center justify-between gap-5 sm:justify-end"><div className="sm:text-right"><p className="text-xs text-slate-500">Initial balance</p><p className="mt-1 font-semibold tabular-nums text-slate-200">{account.account_currency} {Number(account.initial_balance).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p></div><div className="flex gap-2"><button type="button" onClick={() => openEdit(account)} aria-label={`Edit ${account.account_name}`} className="rounded-lg border border-slate-700 p-2.5 text-slate-300 hover:border-blue-500 hover:text-white"><Pencil size={16} /></button><button type="button" onClick={() => void handleDelete(account)} disabled={deletingId === account.id} aria-label={`Delete ${account.account_name}`} className="rounded-lg border border-slate-700 p-2.5 text-slate-300 hover:border-rose-500 hover:text-rose-300 disabled:opacity-50"><Trash2 size={16} /></button></div></div>
              </article>)}
            </div>
          )}
        </section>
      </div>

      {formOpen && <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) setFormOpen(false); }}>
        <form onSubmit={(event) => void handleSubmit(event)} className="my-8 w-full max-w-xl rounded-xl border border-slate-700 bg-slate-900 p-6 shadow-2xl sm:p-7">
          <div className="mb-6 flex items-start justify-between"><div><h2 className="text-xl font-bold">{editing ? "Edit trading account" : "Add trading account"}</h2><p className="mt-1 text-sm text-slate-400">Enter the details for this account.</p></div><button type="button" onClick={() => setFormOpen(false)} disabled={saving} aria-label="Close form" className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-white"><X size={20} /></button></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm text-slate-300 sm:col-span-2">Account name<input autoFocus required maxLength={100} value={form.account_name} onChange={(e) => setForm({ ...form, account_name: e.target.value })} placeholder="e.g. Main account" className={inputClass} /></label>
            <label className="text-sm text-slate-300 sm:col-span-2">Broker name <span className="text-slate-500">(optional)</span><input maxLength={100} value={form.broker_name} onChange={(e) => setForm({ ...form, broker_name: e.target.value })} placeholder="e.g. Broker name" className={inputClass} /></label>
            <label className="text-sm text-slate-300">Account type<select value={form.account_type} onChange={(e) => setForm({ ...form, account_type: e.target.value as AccountForm["account_type"] })} className={inputClass}><option value="Demo">Demo</option><option value="Real">Real</option></select></label>
            <label className="text-sm text-slate-300">Currency<select value={form.account_currency} onChange={(e) => setForm({ ...form, account_currency: e.target.value as AccountForm["account_currency"] })} className={inputClass}><option value="USD">USD — US Dollar</option><option value="THB">THB — Thai Baht</option></select></label>
            <label className="text-sm text-slate-300 sm:col-span-2">Initial balance<input required type="number" min="0" step="any" inputMode="decimal" value={form.initial_balance} onChange={(e) => setForm({ ...form, initial_balance: e.target.value })} className={inputClass} /></label>
          </div>
          {formError && <p role="alert" className="mt-4 rounded-lg border border-rose-900 bg-rose-950/40 px-3 py-2 text-sm text-rose-300">{formError}</p>}
          <div className="mt-6 flex justify-end gap-3"><button type="button" onClick={() => setFormOpen(false)} disabled={saving} className="rounded-lg border border-slate-700 px-4 py-2.5 text-sm text-slate-300 hover:bg-slate-800">Cancel</button><button type="submit" disabled={saving} className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-60">{saving ? "Saving…" : editing ? "Save changes" : "Create account"}</button></div>
        </form>
      </div>}
    </AppLayout>
  );
}

export default Settings;
