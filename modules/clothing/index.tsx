/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Shirt } from 'lucide-react';
import { Mode, ModeConfig, ModeUIProps, ProgressCallback, ProcessingResult } from '../../core/types/mode';
import { FileUploader } from '../../components/FileUploader';
import { enhanceImageBatchParallelChunked } from '../../services/retouchService';

/**
 * Clothing Image Enhancement Mode
 * Specialized AI enhancement for clothing product photos
 */

const config: ModeConfig = {
  id: 'clothing',
  name: 'Clothing',
  description: 'Specialized clothing image enhancement',
  costPerImage: 0.08,
  icon: <Shirt className="w-5 h-5" />,
  color: 'pink',
};

const ClothingModeUI: React.FC<ModeUIProps> = ({
  uploadedFiles,
  onFilesUploaded,
  onStartProcessing,
  isLoading,
}) => {
  return (
    <div className="space-y-4">
      <div className="p-4 bg-pink-900/20 border border-pink-500/30 rounded-lg">
        <h3 className="text-lg font-semibold text-pink-400 mb-2">Clothing Enhancement</h3>
        <p className="text-sm text-zinc-400">
          Specialized AI enhancement for clothing product photos with fabric detail preservation.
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
            {uploadedFiles.length} clothing image(s) selected
          </p>
          <button
            onClick={onStartProcessing}
            disabled={isLoading}
            className="w-full px-4 py-3 bg-pink-600 hover:bg-pink-700 disabled:bg-zinc-700 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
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
    'clothing',
    (current, total, detail) => {
      onProgress('processing', current, total, detail);
    }
  );

  return results.map((result, index) => ({
    id: `clothing_${Date.now()}_${index}`,
    original_url: result.original_url,
    processed_url: result.processed_url,
    mode: 'clothing',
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

export const clothingMode: Mode = {
  config,
  renderUI: (props) => <ClothingModeUI {...props} />,
  processFiles,
  estimateCost,
  estimateTime,
};
