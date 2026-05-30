/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ReactElement } from 'react';

/**
 * Mode configuration and metadata
 */
export interface ModeConfig {
  /** Unique identifier for the mode */
  id: string;
  /** Display name shown in UI */
  name: string;
  /** Short description of mode functionality */
  description: string;
  /** Cost per image in USD */
  costPerImage: number;
  /** Icon component from lucide-react */
  icon: ReactElement;
  /** Color theme for the mode (CSS class suffix) */
  color: string;
}

/**
 * Processing progress callback
 */
export type ProgressCallback = (
  step: string,
  current?: number,
  total?: number,
  detail?: string
) => void;

/**
 * Processing result from any mode
 */
export interface ProcessingResult {
  id: string;
  original_url: string;
  processed_url: string;
  mode: string;
  filename: string;
  timestamp: string;
  error?: string;
  [key: string]: any; // Allow mode-specific additional fields
}

/**
 * Mode interface - all modes must implement this
 */
export interface Mode {
  /** Mode configuration */
  config: ModeConfig;

  /**
   * Render mode-specific UI component
   * @param props Component props including handlers and state
   */
  renderUI: (props: ModeUIProps) => ReactElement;

  /**
   * Process uploaded files for this mode
   * @param files Files to process
   * @param onProgress Progress callback
   * @param options Mode-specific options
   */
  processFiles: (
    files: File[],
    onProgress: ProgressCallback,
    options?: Record<string, any>
  ) => Promise<ProcessingResult[]>;

  /**
   * Estimate processing cost
   * @param fileCount Number of files to process
   * @param options Mode-specific options
   */
  estimateCost: (fileCount: number, options?: Record<string, any>) => number;

  /**
   * Estimate processing time in seconds
   * @param fileCount Number of files to process
   * @param options Mode-specific options
   */
  estimateTime: (fileCount: number, options?: Record<string, any>) => number;
}

/**
 * Props passed to mode UI components
 */
export interface ModeUIProps {
  /** Currently uploaded files */
  uploadedFiles: File[];
  /** File upload handler */
  onFilesUploaded: (files: File[]) => void;
  /** Start processing handler */
  onStartProcessing: () => void;
  /** Loading state */
  isLoading: boolean;
  /** Mode-specific state setter */
  setModeOptions: (options: Record<string, any>) => void;
  /** Mode-specific state getter */
  getModeOptions: () => Record<string, any>;
}
