/**
 * Batch queue — sequential workflow for processing many products in one session.
 *
 * Designed to be driven by both:
 *   1. Human via UI (paste IDs → Begin → manual work → Finish → next)
 *   2. Claude Code skill via REST endpoints (POST batch, GET next, POST finish)
 *
 * State is currently client-side only. Phase 2 will add backend endpoints
 * `/api/mockup/batch/{sessionId}` for cross-device + skill access.
 */

export interface BatchItem {
  productId: number;
  status: 'pending' | 'in_progress' | 'done' | 'skipped' | 'failed';
  startedAt?: string;
  finishedAt?: string;
  notes?: string;
}

export interface BatchQueueState {
  items: BatchItem[];
  currentIndex: number; // -1 if not started or finished
  startedAt?: string;
  rawText?: string; // Original paste for re-parse
}

export const EMPTY_BATCH: BatchQueueState = {
  items: [],
  currentIndex: -1,
};
