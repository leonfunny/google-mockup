/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Aperture } from 'lucide-react';
import { Mode, ModeConfig, ModeUIProps, ProgressCallback, ProcessingResult } from '../../core/types/mode';
import { FileUploader } from '../../components/FileUploader';
import { createPictureModelCompleteParallel } from '../../services/modelPictureService';
import { enhanceImageBatchParallelChunked } from '../../services/retouchService';

/**
 * Dynamic Model Mode
 * Packshot + 2 dynamic model poses wearing the product
 */

const config: ModeConfig = {
  id: 'dynamic-model-studio', // Match existing App.tsx ID
  name: 'Dynamic Model Studio',
  description: 'Packshot + 2 dynamic model poses',
  costPerImage: 0.51,
  icon: <Aperture className="w-5 h-5" />,
  color: 'cyan', // Match existing UI color
};

const DynamicModelModeUI: React.FC<ModeUIProps> = ({
  uploadedFiles,
  onFilesUploaded,
  onStartProcessing,
  isLoading,
}) => {
  return (
    <div className="space-y-4">
      <div className="p-4 bg-violet-900/20 border border-violet-500/30 rounded-lg">
        <h3 className="text-lg font-semibold text-violet-400 mb-2">Dynamic Model Studio</h3>
        <p className="text-sm text-zinc-400">
          Generate packshot + 2 dynamic model pictures in different poses wearing your product.
        </p>
        <p className="text-xs text-zinc-500 mt-2">
          Cost: ${config.costPerImage} per product (packshot + 2 model images)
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
            {uploadedFiles.length} product image(s) selected
          </p>
          <p className="text-xs text-zinc-500 mb-3">
            Will generate {uploadedFiles.length * 3} total images (packshot + 2 model poses)
          </p>
          <button
            onClick={onStartProcessing}
            disabled={isLoading}
            className="w-full px-4 py-3 bg-violet-600 hover:bg-violet-700 disabled:bg-zinc-700 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
          >
            {isLoading ? 'Generating...' : 'Generate Dynamic Model'}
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
  const allResults: ProcessingResult[] = [];

  // Step 1: Enhance all images to packshots
  onProgress('enhancing', 0, files.length, 'Creating packshots...');
  const packshotResults = await enhanceImageBatchParallelChunked(
    files,
    'packshot',
    (current, total, detail) => {
      onProgress('enhancing', current, total, detail);
    }
  );

  // Step 2: Generate model pictures for each packshot
  for (let i = 0; i < packshotResults.length; i++) {
    const packshot = packshotResults[i];
    const packshotId = `packshot_${Date.now()}_${i}`;

    // Add packshot to results
    allResults.push({
      id: packshotId,
      original_url: packshot.original_url,
      processed_url: packshot.processed_url,
      mode: 'dynamic-model-packshot',
      filename: packshot.filename,
      timestamp: new Date().toISOString(),
    });

    try {
      // Convert packshot URL to File
      const response = await fetch(packshot.processed_url);
      const blob = await response.blob();
      const file = new File([blob], packshot.filename, { type: 'image/png' });

      // Generate model pictures
      onProgress('generating', i + 1, packshotResults.length, `Generating models for ${packshot.filename}`);
      const modelResults = await createPictureModelCompleteParallel(
        file,
        (step, current, total, detail) => {
          onProgress(step, current, total, detail);
        },
        'dynamic' // Use dynamic template
      );

      // Add model images to results
      modelResults.forEach((modelResult, idx) => {
        allResults.push({
          id: `model_${Date.now()}_${i}_${idx}`,
          original_url: packshot.processed_url,
          processed_url: modelResult.image_url,
          mode: 'dynamic-model',
          filename: `model_${packshotId}_${idx + 1}.jpg`,
          timestamp: new Date().toISOString(),
          pose: modelResult.prompt.pose,
          promptDescription: modelResult.prompt.description,
        });
      });
    } catch (error) {
      console.error(`Failed to generate models for ${packshot.filename}:`, error);
    }
  }

  return allResults;
};

const estimateCost = (fileCount: number, options?: Record<string, any>): number => {
  return fileCount * config.costPerImage;
};

const estimateTime = (fileCount: number, options?: Record<string, any>): number => {
  // Approximately 45 seconds per product (parallel processing)
  return fileCount * 45;
};

export const dynamicModelMode: Mode = {
  config,
  renderUI: (props) => <DynamicModelModeUI {...props} />,
  processFiles,
  estimateCost,
  estimateTime,
};
