/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Module Loader
 * Import and register all processing modes
 */

import { modeRegistry } from './registry';
import { generalMode } from './general';
import { shoeMode } from './shoe';
import { clothingMode } from './clothing';
import { packshotMode } from './packshot';
import { quickModelMode } from './quick-model';
import { dynamicModelMode } from './dynamic-model';
import { allegroMode } from './allegro';

/**
 * Initialize all modes by registering them
 * Call this once at app startup
 */
export function initializeModes(): void {
  // Register all modes
  modeRegistry.register(generalMode);
  modeRegistry.register(shoeMode);
  modeRegistry.register(clothingMode);
  modeRegistry.register(packshotMode);
  modeRegistry.register(quickModelMode);
  modeRegistry.register(dynamicModelMode);
  modeRegistry.register(allegroMode);

  console.log('✓ Registered modes:', modeRegistry.getAllIds().join(', '));
}

// Re-export registry for convenience
export { modeRegistry } from './registry';
export type { Mode } from '../core/types/mode';
