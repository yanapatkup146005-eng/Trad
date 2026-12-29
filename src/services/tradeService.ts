
import { supabase } from "../lib/supabaseClient";
import type { Trade } from "../types/trade";

// ข้อมูลที่จำเป็นสำหรับสร้างรายการ Trade ใหม่
export type CreateTradeInput = Omit<
  Trade,
  "id" | "user_id" | "created_at" | "updated_at"
>;

// ข้อมูลที่อนุญาตให้แก้ไข
export type UpdateTradeInput = Partial<CreateTradeInput>;

// 1. ดึงรายการ Trade ของผู้ใช้
export async function getTrades(): Promise<Trade[]> {
  const { data, error } = await supabase
    .from("trades")
    .select("*")
    .order("closed_at", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []) as Trade[];
}

// 2. เพิ่มรายการ Trade ใหม่
export async function createTrade(
  trade: CreateTradeInput
): Promise<Trade> {
  // ตรวจสอบผู้ใช้ที่เข้าสู่ระบบ
  const { data: userData, error: userError } =
    await supabase.auth.getUser();

  if (userError || !userData.user) {
    throw new Error("กรุณาเข้าสู่ระบบก่อนบันทึกข้อมูล");
  }

  const { data, error } = await supabase
    .from("trades")
    .insert({
      ...trade,
      user_id: userData.user.id,
    })
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data as Trade;
}

// 3. แก้ไขรายการ Trade
export async function updateTrade(
  tradeId: string,
  updates: UpdateTradeInput
): Promise<Trade> {
  const { data, error } = await supabase
    .from("trades")
    .update({
      ...updates,
      updated_at: new Date().toISOString(),
    })
    .eq("id", tradeId)
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data as Trade;
}

// 4. ลบรายการ Trade
export async function deleteTrade(
  tradeId: string
): Promise<void> {
  const { error } = await supabase
    .from("trades")
    .delete()
    .eq("id", tradeId);

  if (error) {
    throw new Error(error.message);
  }
}
