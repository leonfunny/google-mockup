/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Triangle } from 'lucide-react';
import { Mode, ModeConfig, ModeUIProps, ProgressCallback, ProcessingResult } from '../../core/types/mode';
import { FileUploader } from '../../components/FileUploader';
import { createAllegroImagesParallel } from '../../services/modelPictureService';

/**
 * ALLgro E-Commerce Composite Mode
 * Generate multiple professional e-commerce images from shoe photos
 */

const config: ModeConfig = {
  id: 'allegro',
  name: 'ALLgro Flow',
  description: 'E-commerce composite images for Allegro marketplace',
  costPerImage: 0.37, // Base cost for 3 images
  icon: <Triangle className="w-5 h-5" />,
  color: 'emerald',
};

interface AllegroOptions {
  outputCount: number; // 1, 2, or 3
}

const AllegroModeUI: React.FC<ModeUIProps> = ({
  uploadedFiles,
  onFilesUploaded,
  onStartProcessing,
  isLoading,
  setModeOptions,
  getModeOptions,
}) => {
  const options = (getModeOptions() as AllegroOptions) || { outputCount: 3 };
  const outputCount = options.outputCount || 3;

  const handleOutputCountChange = (value: number) => {
    setModeOptions({ outputCount: value });
  };

  const getCostForCount = (count: number) => {
    if (count === 1) return 0.13;
    if (count === 2) return 0.25;
    return 0.37;
  };

  return (
    <div className="space-y-4">
      <div className="p-4 bg-emerald-900/20 border border-emerald-500/30 rounded-lg">
        <h3 className="text-lg font-semibold text-emerald-400 mb-2">ALLgro Flow</h3>
        <p className="text-sm text-zinc-400">
          Generate professional e-commerce composite images optimized for Allegro marketplace.
        </p>
        <p className="text-xs text-zinc-500 mt-2">
          Cost: ${getCostForCount(outputCount).toFixed(2)} per shoe ({outputCount} image{outputCount > 1 ? 's' : ''})
        </p>
      </div>

      <div className="p-3 bg-emerald-900/20 border border-emerald-500/30 rounded-lg">
        <label className="block text-xs font-medium text-emerald-400 mb-2">
          Number of Output Images
        </label>
        <div className="flex items-center gap-3">
          <input
            type="number"
            min="1"
            max="3"
            value={outputCount}
            onChange={(e) => {
              const value = parseInt(e.target.value);
              if (value >= 1 && value <= 3) {
                handleOutputCountChange(value);
              }
            }}
            className="w-20 px-3 py-2 bg-zinc-900 border border-emerald-500/50 rounded text-sm text-zinc-300 focus:outline-none focus:border-emerald-400"
          />
          <div className="flex-1">
            <div className="text-xs text-zinc-400">
              {outputCount === 1 && '1 image: Composite layout (all 3 views in one)'}
              {outputCount === 2 && '2 images: Model shot + Side view'}
              {outputCount === 3 && '3 images: Model + Side + Top view (default)'}
            </div>
          </div>
        </div>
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
          <p className="text-xs text-zinc-500 mb-3">
            Will generate {uploadedFiles.length * outputCount} total images
          </p>
          <button
            onClick={onStartProcessing}
            disabled={isLoading}
            className="w-full px-4 py-3 bg-emerald-600 hover:bg-emerald-700 disabled:bg-zinc-700 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
          >
            {isLoading ? 'Generating...' : 'Start ALLgro Generation'}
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
  const allegroOptions = options as AllegroOptions || { outputCount: 3 };
  const outputCount = allegroOptions.outputCount || 3;

  const allResults: ProcessingResult[] = [];

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    onProgress('processing', i + 1, files.length, `Processing ${file.name}`);

    try {
      const allegroResults = await createAllegroImagesParallel(
        file,
        (step, current, total, detail) => {
          onProgress(step as any, current, total, detail);
        },
        outputCount
      );

      // Convert to ProcessingResult format
      allegroResults.forEach((result, idx) => {
        allResults.push({
          id: `${Date.now()}_${i}_${idx}`,
          original_url: URL.createObjectURL(file),
          processed_url: result.image_url,
          mode: 'allegro',
          filename: `allegro_${file.name.split('.')[0]}_${idx + 1}.jpg`,
          timestamp: new Date().toISOString(),
          promptType: result.prompt.type,
          promptDescription: result.prompt.description,
        });
      });
    } catch (error) {
      console.error(`Error processing ${file.name}:`, error);
      onProgress('error', i + 1, files.length, `Failed: ${file.name}`);
    }
  }

  return allResults;
};

const estimateCost = (fileCount: number, options?: Record<string, any>): number => {
  const allegroOptions = options as AllegroOptions || { outputCount: 3 };
  const outputCount = allegroOptions.outputCount || 3;

  const costPerImage = outputCount === 1 ? 0.13 : outputCount === 2 ? 0.25 : 0.37;
  return fileCount * costPerImage;
};

const estimateTime = (fileCount: number, options?: Record<string, any>): number => {
  // Approximately 35 seconds per shoe (parallel processing)
  return fileCount * 35;
};

export const allegroMode: Mode = {
  config,
  renderUI: (props) => <AllegroModeUI {...props} />,
  processFiles,
  estimateCost,
  estimateTime,
};
