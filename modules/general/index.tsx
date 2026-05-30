/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Sparkles } from 'lucide-react';
import { Mode, ModeConfig, ModeUIProps, ProgressCallback, ProcessingResult } from '../../core/types/mode';
import { FileUploader } from '../../components/FileUploader';
import { enhanceImageBatchParallelChunked } from '../../services/retouchService';

/**
 * General Image Enhancement Mode
 * Basic AI-powered image enhancement for product photos
 */

const config: ModeConfig = {
  id: 'general',
  name: 'General',
  description: 'AI-powered general image enhancement',
  costPerImage: 0.04,
  icon: <Sparkles className="w-5 h-5" />,
  color: 'blue',
};

const GeneralModeUI: React.FC<ModeUIProps> = ({
  uploadedFiles,
  onFilesUploaded,
  onStartProcessing,
  isLoading,
}) => {
  return (
    <div className="space-y-4">
      <div className="p-4 bg-blue-900/20 border border-blue-500/30 rounded-lg">
        <h3 className="text-lg font-semibold text-blue-400 mb-2">General Enhancement</h3>
        <p className="text-sm text-zinc-400">
          AI-powered general image enhancement for product photos.
        </p>
        <p className="text-xs text-zinc-500 mt-2">
          Cost: ${config.costPerImage} per image
        </p>
      </div>

      <FileUploader
        onFilesSelected={onFilesUploaded}
        accept="image/*"
        multiple={true}
      />

      {uploadedFiles.length > 0 && (
        <div className="p-4 bg-zinc-800 rounded-lg">
          <p className="text-sm text-zinc-300 mb-2">
            {uploadedFiles.length} file(s) selected
          </p>
          <button
            onClick={onStartProcessing}
            disabled={isLoading}
            className="w-full px-4 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-zinc-700 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
          >
            {isLoading ? 'Processing...' : 'Start Enhancement'}
          </button>
        </div>
      )}
    </div>
  );
};

const processFiles = async (
  files: File[],
  onProgress: ProgressCallback,
  options?: Record<string, any>
): Promise<ProcessingResult[]> => {
  // Call the enhancement service
  const results = await enhanceImageBatchParallelChunked(
    files,
    'general',
    (current, total, detail) => {
      onProgress('processing', current, total, detail);
    }
  );

  // Map to ProcessingResult interface
  return results.map((result, index) => ({
    id: `general_${Date.now()}_${index}`,
    original_url: result.original_url,
    processed_url: result.processed_url,
    mode: 'general',
    filename: result.filename,
    timestamp: new Date().toISOString(),
  }));
};

const estimateCost = (fileCount: number, options?: Record<string, any>): number => {
  return fileCount * config.costPerImage;
};

const estimateTime = (fileCount: number, options?: Record<string, any>): number => {
  // Approximately 8 seconds per image (parallel processing)
  return Math.ceil(fileCount / 3) * 8;
};

// Export the mode
export const generalMode: Mode = {
  config,
  renderUI: (props) => <GeneralModeUI {...props} />,
  processFiles,
  estimateCost,
  estimateTime,
};
