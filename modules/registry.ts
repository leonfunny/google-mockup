/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Mode } from '../core/types/mode';

/**
 * Mode Registry
 * Central registry for all processing modes
 */
class ModeRegistry {
  private modes: Map<string, Mode> = new Map();

  /**
   * Register a mode
   */
  register(mode: Mode): void {
    if (this.modes.has(mode.config.id)) {
      console.warn(`Mode ${mode.config.id} is already registered. Overwriting.`);
    }
    this.modes.set(mode.config.id, mode);
  }

  /**
   * Get a mode by ID
   */
  get(id: string): Mode | undefined {
    return this.modes.get(id);
  }

  /**
   * Get all registered modes
   */
  getAll(): Mode[] {
    return Array.from(this.modes.values());
  }

  /**
   * Get all mode IDs
   */
  getAllIds(): string[] {
    return Array.from(this.modes.keys());
  }

  /**
   * Check if a mode is registered
   */
  has(id: string): boolean {
    return this.modes.has(id);
  }

  /**
   * Unregister a mode
   */
  unregister(id: string): boolean {
    return this.modes.delete(id);
  }

  /**
   * Clear all registered modes
   */
  clear(): void {
    this.modes.clear();
  }
}

// Export singleton instance
export const modeRegistry = new ModeRegistry();

// Export class for testing
export { ModeRegistry };
