/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Scan } from 'lucide-react';
import { Mode, ModeConfig, ModeUIProps, ProgressCallback, ProcessingResult } from '../../core/types/mode';
import { FileUploader } from '../../components/FileUploader';
import { enhanceImageBatchParallelChunked } from '../../services/retouchService';

/**
 * Shoe Image Enhancement Mode
 * Specialized AI enhancement for shoe product photos
 */

const config: ModeConfig = {
  id: 'shoe',
  name: 'Shoe',
  description: 'Specialized shoe image enhancement',
  costPerImage: 0.06,
  icon: <Scan className="w-5 h-5" />,
  color: 'purple',
};

const ShoeModeUI: React.FC<ModeUIProps> = ({
  uploadedFiles,
  onFilesUploaded,
  onStartProcessing,
  isLoading,
}) => {
  return (
    <div className="space-y-4">
      <div className="p-4 bg-purple-900/20 border border-purple-500/30 rounded-lg">
        <h3 className="text-lg font-semibold text-purple-400 mb-2">Shoe Enhancement</h3>
        <p className="text-sm text-zinc-400">
          Specialized AI enhancement for shoe product photos with background removal and cleanup.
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
            {uploadedFiles.length} shoe image(s) selected
          </p>
          <button
            onClick={onStartProcessing}
            disabled={isLoading}
            className="w-full px-4 py-3 bg-purple-600 hover:bg-purple-700 disabled:bg-zinc-700 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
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
  const results = await enhanceImageBatchParallelChunked(
    files,
    'shoe',
    (current, total, detail) => {
      onProgress('processing', current, total, detail);
    }
  );

  return results.map((result, index) => ({
    id: `shoe_${Date.now()}_${index}`,
    original_url: result.original_url,
    processed_url: result.processed_url,
    mode: 'shoe',
    filename: result.filename,
    timestamp: new Date().toISOString(),
  }));
};

const estimateCost = (fileCount: number, options?: Record<string, any>): number => {
  return fileCount * config.costPerImage;
};

const estimateTime = (fileCount: number, options?: Record<string, any>): number => {
  return Math.ceil(fileCount / 3) * 8;
};

export const shoeMode: Mode = {
  config,
  renderUI: (props) => <ShoeModeUI {...props} />,
  processFiles,
  estimateCost,
  estimateTime,
};
