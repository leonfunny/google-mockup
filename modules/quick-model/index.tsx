/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Camera } from 'lucide-react';
import { Mode, ModeConfig, ModeUIProps, ProgressCallback, ProcessingResult } from '../../core/types/mode';
import { FileUploader } from '../../components/FileUploader';
import { createPictureModelCompleteParallel } from '../../services/modelPictureService';
import { enhanceImageBatchParallelChunked } from '../../services/retouchService';

/**
 * Quick Model Mode
 * Packshot + Classic model wearing the product
 */

const config: ModeConfig = {
  id: 'quick-model',
  name: 'Quick Model',
  description: 'Packshot + Classic model picture',
  costPerImage: 0.51,
  icon: <Camera className="w-5 h-5" />,
  color: 'cyan',
};

const QuickModelModeUI: React.FC<ModeUIProps> = ({
  uploadedFiles,
  onFilesUploaded,
  onStartProcessing,
  isLoading,
}) => {
  return (
    <div className="space-y-4">
      <div className="p-4 bg-cyan-900/20 border border-cyan-500/30 rounded-lg">
        <h3 className="text-lg font-semibold text-cyan-400 mb-2">Quick Model</h3>
        <p className="text-sm text-zinc-400">
          Generate packshot + 1 classic model picture wearing your product.
        </p>
        <p className="text-xs text-zinc-500 mt-2">
          Cost: ${config.costPerImage} per product (packshot + 1 model image)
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
            Will generate {uploadedFiles.length * 2} total images (packshot + model)
          </p>
          <button
            onClick={onStartProcessing}
            disabled={isLoading}
            className="w-full px-4 py-3 bg-cyan-600 hover:bg-cyan-700 disabled:bg-zinc-700 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
          >
            {isLoading ? 'Generating...' : 'Generate Quick Model'}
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
      mode: 'quick-model-packshot',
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
        'classic' // Use classic template
      );

      // Add model images to results
      modelResults.forEach((modelResult, idx) => {
        allResults.push({
          id: `model_${Date.now()}_${i}_${idx}`,
          original_url: packshot.processed_url,
          processed_url: modelResult.image_url,
          mode: 'quick-model',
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

export const quickModelMode: Mode = {
  config,
  renderUI: (props) => <QuickModelModeUI {...props} />,
  processFiles,
  estimateCost,
  estimateTime,
};
