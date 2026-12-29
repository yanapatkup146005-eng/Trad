
import { supabase } from "../lib/supabaseClient";
import type { CurrencyPair } from "../types/currencyPair";

type SupabaseErrorInfo = {
  message?: unknown;
  code?: unknown;
  details?: unknown;
  hint?: unknown;
  status?: unknown;
  statusCode?: unknown;
};

function describeSupabaseError(operation: string, error: unknown): Error {
  const info = typeof error === "object" && error !== null
    ? error as SupabaseErrorInfo
    : {};
  const message = typeof info.message === "string"
    ? info.message
    : error instanceof Error ? error.message : String(error);
  const diagnostics = [
    typeof info.code === "string" ? `code=${info.code}` : undefined,
    info.status !== undefined || info.statusCode !== undefined
      ? `status=${String(info.status ?? info.statusCode)}`
      : undefined,
    typeof info.details === "string" ? `details=${info.details}` : undefined,
    typeof info.hint === "string" ? `hint=${info.hint}` : undefined,
  ].filter(Boolean).join("; ");

  return new Error(`${operation}: ${message}${diagnostics ? ` (${diagnostics})` : ""}`);
}

async function requireAuthenticatedUser(): Promise<void> {
  const { data, error } = await supabase.auth.getUser();
  if (error) throw describeSupabaseError("Supabase auth.getUser() failed", error);
  if (!data.user) throw new Error("No authenticated user session found (code=AUTH_REQUIRED).");
}

// ดึงรายการคู่เงินทั้งหมดจาก Supabase
export async function getCurrencyPairs(): Promise<CurrencyPair[]> {
  await requireAuthenticatedUser();

  const { data, error } = await supabase
    .from("currency_pairs")
    .select("*")
    .order("symbol", { ascending: true });

  if (error) {
    console.error("ไม่สามารถดึงข้อมูลคู่เงินได้:", error);
    throw describeSupabaseError("Unable to load currency pairs", error);
  }

  return (data ?? []) as CurrencyPair[];
}

// ดึงข้อมูลคู่เงินตาม ID
export async function getCurrencyPairById(
  id: string
): Promise<CurrencyPair> {
  await requireAuthenticatedUser();

  const { data, error } = await supabase
    .from("currency_pairs")
    .select("*")
    .eq("id", id)
    .single();

  if (error) {
    console.error("ไม่พบข้อมูลคู่เงิน:", error);
    throw describeSupabaseError("Unable to load currency pair", error);
  }

  return data as CurrencyPair;
}
