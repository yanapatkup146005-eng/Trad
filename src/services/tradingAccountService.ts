
import { supabase } from "../lib/supabaseClient";
import type { TradingAccount } from "../types/tradingAccount";

export interface CreateTradingAccountInput {
  account_name: string;
  broker_name?: string;
  account_type: "Demo" | "Real";
  account_currency: TradingAccount["account_currency"];
  initial_balance: number;
}

export type UpdateTradingAccountInput = CreateTradingAccountInput;

type SupabaseErrorDetails = {
  message?: unknown;
  code?: unknown;
  details?: unknown;
  hint?: unknown;
  status?: unknown;
  statusCode?: unknown;
};

function getErrorDetails(error: unknown): SupabaseErrorDetails {
  if (typeof error !== "object" || error === null) return {};
  return error as SupabaseErrorDetails;
}

function describeSupabaseError(operation: string, error: unknown): Error {
  const details = getErrorDetails(error);
  const message = typeof details.message === "string"
    ? details.message
    : error instanceof Error ? error.message : String(error);
  const code = typeof details.code === "string" ? details.code : undefined;
  const extraDetails = typeof details.details === "string" ? details.details : undefined;
  const hint = typeof details.hint === "string" ? details.hint : undefined;
  const status = details.status ?? details.statusCode;
  const diagnostic = [
    code ? `code=${code}` : undefined,
    status !== undefined ? `status=${String(status)}` : undefined,
    extraDetails ? `details=${extraDetails}` : undefined,
    hint ? `hint=${hint}` : undefined,
  ].filter(Boolean).join("; ");

  return new Error(`${operation}: ${message}${diagnostic ? ` (${diagnostic})` : ""}`);
}

async function requireUserId(): Promise<string> {
  const { data, error } = await supabase.auth.getUser();
  if (error) throw describeSupabaseError("Supabase auth.getUser() failed", error);
  if (!data.user) throw new Error("No authenticated user session found (code=AUTH_REQUIRED).");
  return data.user.id;
}

// ดึงบัญชีเทรดของผู้ใช้ที่เข้าสู่ระบบ
export async function getTradingAccounts(): Promise<TradingAccount[]> {
  const userId = await requireUserId();

  // ดึงเฉพาะบัญชีของผู้ใช้คนนี้
  const { data, error } = await supabase
    .from("trading_accounts")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("ไม่สามารถดึงบัญชีเทรดได้:", error);
    throw describeSupabaseError("Unable to load trading accounts", error);
  }

  return (data ?? []) as TradingAccount[];
}

// ดึงบัญชีเทรดตาม ID
export async function getTradingAccountById(
  id: string
): Promise<TradingAccount> {
  const userId = await requireUserId();

  const { data, error } = await supabase
    .from("trading_accounts")
    .select("*")
    .eq("id", id)
    .eq("user_id", userId)
    .single();

  if (error) {
    console.error("ไม่พบข้อมูลบัญชีเทรด:", error);
    throw error;
  }

  return data as TradingAccount;
}

// เพิ่มบัญชีเทรดใหม่
export async function createTradingAccount(
  input: CreateTradingAccountInput
): Promise<TradingAccount> {

  const userId = await requireUserId();

  validateAccountInput(input);

  // บันทึกข้อมูลลง Supabase
  const { data, error } = await supabase
    .from("trading_accounts")
    .insert({
      user_id: userId,
      account_name: input.account_name.trim(),
      broker_name: input.broker_name?.trim() || null,
      account_type: input.account_type.toUpperCase(),
      account_currency: input.account_currency,
      initial_balance: input.initial_balance,
    })
    .select("*")
    .single();

  if (error) {
    console.error("เพิ่มบัญชีเทรดไม่สำเร็จ:", error);
    throw error;
  }

  return data as TradingAccount;
}

export async function updateTradingAccount(
  id: string,
  input: UpdateTradingAccountInput,
): Promise<TradingAccount> {
  const userId = await requireUserId();
  validateAccountInput(input);
  const { data, error } = await supabase
    .from("trading_accounts")
    .update({
      account_name: input.account_name.trim(),
      broker_name: input.broker_name?.trim() || null,
      account_type: input.account_type.toUpperCase(),
      account_currency: input.account_currency,
      initial_balance: input.initial_balance,
    })
    .eq("id", id)
    .eq("user_id", userId)
    .select("*")
    .single();
  if (error) throw error;
  return data as TradingAccount;
}

export async function deleteTradingAccount(id: string): Promise<void> {
  const userId = await requireUserId();
  const { error } = await supabase
    .from("trading_accounts")
    .delete()
    .eq("id", id)
    .eq("user_id", userId);
  if (error) throw error;
}

function validateAccountInput(input: CreateTradingAccountInput): void {
  if (!input.account_name.trim()) throw new Error("Account name is required.");
  if (!Number.isFinite(input.initial_balance) || input.initial_balance < 0) {
    throw new Error("Initial balance must be a valid non-negative number.");
  }
  if (input.account_type !== "Demo" && input.account_type !== "Real") {
    throw new Error("Select Demo or Real account type.");
  }
  if (input.account_currency !== "USD" && input.account_currency !== "THB") {
    throw new Error("Select USD or THB currency.");
  }
}
