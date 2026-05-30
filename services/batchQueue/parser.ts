/**
 * Extract product IDs from arbitrary text.
 *
 * Royal Fashion product IDs are 5-7 digit numbers, typically:
 *   - 6 digits: most common range (e.g. 472556, 534052)
 *   - 7 digits: newer products
 *   - 5 digits: legacy products
 *
 * Strategy:
 *   1. Find all 5-7 digit numeric runs
 *   2. Filter out year-like (1900-2099) — too many false positives
 *   3. Dedupe preserving order
 *   4. Limit to 100 (sanity cap)
 */

const PRODUCT_ID_REGEX = /\b(\d{5,7})\b/g;
const MAX_QUEUE_SIZE = 100;

// Reject obvious non-product-IDs to reduce false positives
const isLikelyProductId = (n: number): boolean => {
  // Years 1900-2099 → likely date, not product
  if (n >= 1900 && n <= 2099) return false;
  // Sub-10000 → too low to be RFTools product (legacy threshold)
  if (n < 10000) return false;
  // Above 10M → likely timestamp/random
  if (n > 9999999) return false;
  return true;
};

export const extractProductIds = (text: string): number[] => {
  if (!text || typeof text !== 'string') return [];
  const matches = text.matchAll(PRODUCT_ID_REGEX);
  const seen = new Set<number>();
  const out: number[] = [];
  for (const m of matches) {
    const n = parseInt(m[1], 10);
    if (!isLikelyProductId(n)) continue;
    if (seen.has(n)) continue;
    seen.add(n);
    out.push(n);
    if (out.length >= MAX_QUEUE_SIZE) break;
  }
  return out;
};

/**
 * Pretty-print queue progress for status UI.
 *   "[3/7] product 472556 (4 pending, 3 done)"
 */
export const formatBatchProgress = (state: { items: { status: string }[]; currentIndex: number }): string => {
  const total = state.items.length;
  if (total === 0) return 'Queue rỗng';
  const done = state.items.filter(i => i.status === 'done').length;
  const skipped = state.items.filter(i => i.status === 'skipped').length;
  const failed = state.items.filter(i => i.status === 'failed').length;
  const pos = state.currentIndex >= 0 ? state.currentIndex + 1 : total;
  return `[${pos}/${total}] · ${done} done · ${skipped} skipped · ${failed} failed`;
};
