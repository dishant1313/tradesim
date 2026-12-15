import { Paise } from '../types/simulation';

/**
 * Convert Rupees (e.g. 100.20) to integer Paise (e.g. 10020).
 */
export function rupeesToPaise(rupees: number): Paise {
  return Math.round(rupees * 100);
}

/**
 * Convert integer Paise to Rupees.
 */
export function paiseToRupees(paise: Paise): number {
  return paise / 100;
}

/**
 * Format integer Paise as Indian Rupee currency string (e.g. ₹15,000 or ₹100.20).
 */
export function formatINR(paise: Paise, options?: { decimals?: number; showSign?: boolean }): string {
  const decimals = options?.decimals ?? (paise % 100 === 0 ? 0 : 2);
  const absRupees = Math.abs(paise) / 100;
  const formatted = absRupees.toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

  if (paise < 0) {
    return `−₹${formatted}`;
  }
  if (options?.showSign && paise > 0) {
    return `+₹${formatted}`;
  }
  return `₹${formatted}`;
}

/**
 * Format Paise always with 2 decimal places (ideal for prices/spreads).
 */
export function formatPriceINR(paise: Paise | null): string {
  if (paise === null) return '—';
  return formatINR(paise, { decimals: 2 });
}

/**
 * Format integer quantities with Indian grouping.
 */
export function formatQty(qty: number): string {
  return qty.toLocaleString('en-IN');
}

/**
 * Format percentage with sign.
 */
export function formatPct(value: number): string {
  const sign = value > 0 ? '+' : value < 0 ? '−' : '';
  return `${sign}${Math.abs(value).toFixed(2)}%`;
}

/**
 * Deterministic-friendly timestamp helper for UI logs.
 */
export function nowTimestamp(): string {
  const d = new Date();
  return d.toLocaleTimeString('en-IN', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}
