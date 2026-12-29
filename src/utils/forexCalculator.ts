import type { TradeDirection } from "../types/trade";
import type { TradeResultType } from "../types/tradeResult";

// ขนาดสัญญามาตรฐาน Forex
const CONTRACT_SIZE = 100000;

// 1. แยกคู่เงินเป็น Base Currency และ Quote Currency
export function parseCurrencyPair(pair: string): {
  baseCurrency: string;
  quoteCurrency: string;
} {
  const normalizedPair = pair
    .replace("/", "")
    .trim()
    .toUpperCase();

  if (!/^[A-Z]{6}$/.test(normalizedPair)) {
    throw new Error(
      "รูปแบบคู่เงินไม่ถูกต้อง เช่น EUR/USD"
    );
  }

  const baseCurrency = normalizedPair.slice(0, 3);
  const quoteCurrency = normalizedPair.slice(3, 6);

  if (baseCurrency === quoteCurrency) {
    throw new Error("สกุลเงินทั้งสองด้านต้องไม่เหมือนกัน");
  }

  return {
    baseCurrency,
    quoteCurrency,
  };
}

// 2. หาขนาด Pip ของคู่เงิน
export function getPipSize(pair: string, pipSizeOverride?: number): number {
  if (pipSizeOverride !== undefined) {
    if (!Number.isFinite(pipSizeOverride) || pipSizeOverride <= 0) {
      throw new Error("Pip Size ต้องเป็นตัวเลขที่มากกว่า 0");
    }
    return pipSizeOverride;
  }

  const { quoteCurrency } = parseCurrencyPair(pair);

  return quoteCurrency === "JPY" ? 0.01 : 0.0001;
}

// 2. คำนวณจำนวน Pips
export function calculatePips(
  direction: TradeDirection,
  entryPrice: number,
  exitPrice: number,
  pipSize: number
): number {
  if (
    !Number.isFinite(entryPrice) ||
    !Number.isFinite(exitPrice) ||
    !Number.isFinite(pipSize) ||
    entryPrice <= 0 ||
    exitPrice <= 0 ||
    pipSize <= 0
  ) {
    throw new Error("ราคาและ Pip Size ต้องมากกว่า 0");
  }

  const difference =
    direction === "BUY"
      ? exitPrice - entryPrice
      : entryPrice - exitPrice;

  const pips = difference / pipSize;
  if (!Number.isFinite(pips)) {
    throw new Error("ผลการคำนวณ Pips ไม่ใช่ตัวเลขที่รองรับ");
  }
  return Number(pips.toFixed(4));
}


// 3. คำนวณมูลค่า Pip ต่อ 1 Lot
export function calculatePipValuePerLot(
  pair: string,
  accountCurrency: string,
  quoteToAccountRate?: number,
  pipSizeOverride?: number,
  contractSize = CONTRACT_SIZE,
): number {
  const { quoteCurrency } = parseCurrencyPair(pair);
  const pipSize = getPipSize(pair, pipSizeOverride);

  if (!Number.isFinite(contractSize) || contractSize <= 0) {
    throw new Error("Contract Size ต้องเป็นตัวเลขที่มากกว่า 0");
  }
  if (!accountCurrency.trim()) {
    throw new Error("กรุณาระบุสกุลเงินของบัญชี");
  }

  // ถ้าสกุลเงิน Quote ตรงกับสกุลเงินบัญชี
  // ไม่จำเป็นต้องแปลงค่า อัตราแลกเปลี่ยน = 1
  let rate = 1;
  if (quoteCurrency !== accountCurrency.toUpperCase()) {
    // ถ้าสกุลเงินไม่ตรงกัน ต้องมีอัตราแปลง
    if (
      quoteToAccountRate === undefined ||
      !Number.isFinite(quoteToAccountRate) ||
      quoteToAccountRate <= 0
    ) {
      throw new Error(
        `กรุณาระบุอัตราแปลง ${quoteCurrency} เป็น ${accountCurrency}`
      );
    }
    rate = quoteToAccountRate;
  }

  const pipValue = contractSize * pipSize * rate;
  if (!Number.isFinite(pipValue) || pipValue <= 0) {
    throw new Error("ผลการคำนวณ Pip Value ไม่ใช่ตัวเลขที่รองรับ");
  }
  return pipValue;
}


// 4. คำนวณกำไรและขาดทุน
export function calculateProfit(
  pips: number,
  pipValuePerLot: number,
  lotSize: number,
  commission: number,
  swap: number
) {
  if (
    !Number.isFinite(pips) ||
    !Number.isFinite(pipValuePerLot) ||
    !Number.isFinite(lotSize) ||
    !Number.isFinite(commission) ||
    !Number.isFinite(swap) ||
    lotSize <= 0 ||
    pipValuePerLot <= 0
  ) {
    throw new Error("Lot Size และ Pip Value ต้องมากกว่า 0");
  }

  const grossProfit = pips * pipValuePerLot * lotSize;

  const netProfit = grossProfit - commission + swap;
  if (!Number.isFinite(grossProfit) || !Number.isFinite(netProfit)) {
    throw new Error("ผลการคำนวณเกินช่วงตัวเลขที่รองรับ");
  }

  let result: TradeResultType;

  if (netProfit > 0) {
    result = "WIN";
  } else if (netProfit < 0) {
    result = "LOSS";
  } else {
    result = "BREAK_EVEN";
  }

  return {
    grossProfit: Number(grossProfit.toFixed(8)),
    netProfit: Number(netProfit.toFixed(8)),
    result,
  };
}
