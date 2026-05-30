/**
 * Batch queue public API.
 * Stable surface for both UI hooks AND future Claude Code skill endpoints.
 */
export type { BatchItem, BatchQueueState } from './types';
export { EMPTY_BATCH } from './types';
export { extractProductIds, formatBatchProgress } from './parser';

import type { BatchQueueState, BatchItem } from './types';

/**
 * Pure state transformers — no side effects, easy to test + reuse from anywhere
 * (UI hook, Vuex store, REST endpoint controller).
 */

export const buildBatch = (productIds: number[], rawText?: string): BatchQueueState => ({
  items: productIds.map<BatchItem>(id => ({ productId: id, status: 'pending' })),
  currentIndex: -1,
  rawText,
});

export const beginBatch = (state: BatchQueueState): BatchQueueState => {
  if (state.items.length === 0) return state;
  const items = state.items.map((it, i) => i === 0 ? { ...it, status: 'in_progress' as const, startedAt: new Date().toISOString() } : it);
  return { ...state, items, currentIndex: 0, startedAt: new Date().toISOString() };
};

/**
 * Mark current item as done/skipped/failed, advance to next pending item.
 * Returns new state. If no more pending items, currentIndex = -1 (finished).
 */
export const advanceBatch = (state: BatchQueueState, finalStatus: 'done' | 'skipped' | 'failed' = 'done'): BatchQueueState => {
  if (state.currentIndex < 0 || state.currentIndex >= state.items.length) return state;
  const items = [...state.items];
  items[state.currentIndex] = {
    ...items[state.currentIndex],
    status: finalStatus,
    finishedAt: new Date().toISOString(),
  };
  // Find next pending
  const nextIdx = items.findIndex((it, i) => i > state.currentIndex && it.status === 'pending');
  if (nextIdx >= 0) {
    items[nextIdx] = { ...items[nextIdx], status: 'in_progress', startedAt: new Date().toISOString() };
    return { ...state, items, currentIndex: nextIdx };
  }
  return { ...state, items, currentIndex: -1 };
};

export const isBatchFinished = (state: BatchQueueState): boolean => {
  return state.items.length > 0 && state.currentIndex < 0 && state.items.every(it => it.status === 'done' || it.status === 'skipped' || it.status === 'failed');
};

export const getCurrentItem = (state: BatchQueueState): BatchItem | null => {
  if (state.currentIndex < 0) return null;
  return state.items[state.currentIndex] ?? null;
};

export const remainingCount = (state: BatchQueueState): number => {
  return state.items.filter(it => it.status === 'pending' || it.status === 'in_progress').length;
};
