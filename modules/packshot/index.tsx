/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Package, Sparkles, Check } from 'lucide-react';
import { Mode, ModeConfig, ModeUIProps, ProgressCallback, ProcessingResult } from '../../core/types/mode';
import { FileUploader } from '../../components/FileUploader';
import { enhanceImageBatchParallelChunked, createPackshotVariationsBatch } from '../../services/retouchService';

/**
 * Packshot Mode
 * Transform product images into luxury packshots with premium background
 * NEW: Packshot Create option - generates 3 professional packshot styles from any image
 */

const config: ModeConfig = {
  id: 'packshot',
  name: 'Packshot',
  description: 'Luxury packshot with premium background',
  costPerImage: 0.10,
  icon: <Package className="w-5 h-5" />,
  color: 'amber',
};

const PackshotModeUI: React.FC<ModeUIProps> = ({
  uploadedFiles,
  onFilesUploaded,
  onStartProcessing,
  isLoading,
  setModeOptions,
  getModeOptions,
}) => {
  // Initialize state from mode options (only on first render)
  const [packshotCreateEnabled, setPackshotCreateEnabled] = useState<boolean>(() => {
    const options = getModeOptions();
    return options.packshotCreate || false;
  });

  // Sync local state with mode options - use callback form to avoid stale closure
  useEffect(() => {
    setModeOptions((prev: Record<string, any>) => ({ ...prev, packshotCreate: packshotCreateEnabled }));
  }, [packshotCreateEnabled, setModeOptions]);

  // Calculate cost based on mode
  const getCost = () => {
    if (packshotCreateEnabled) {
      // 3 images per file × $0.10 = $0.30 per source image
      return uploadedFiles.length * 3 * config.costPerImage;
    }
    return uploadedFiles.length * config.costPerImage;
  };

  const getOutputCount = () => {
    if (packshotCreateEnabled) {
      return uploadedFiles.length * 3;
    }
    return uploadedFiles.length;
  };

  return (
    <div className="space-y-4">
      <div className="p-4 bg-amber-900/20 border border-amber-500/30 rounded-lg">
        <h3 className="text-lg font-semibold text-amber-400 mb-2">Luxury Packshot</h3>
        <p className="text-sm text-zinc-400">
          Transform your product into a professional luxury packshot with premium background and lighting.
        </p>
        <p className="text-xs text-zinc-500 mt-2">
          Cost: ${config.costPerImage.toFixed(2)} per image
        </p>
      </div>

      {/* Packshot Create Option */}
      <div className="p-4 bg-gradient-to-r from-purple-900/30 to-amber-900/30 border border-purple-500/30 rounded-lg">
        <label className="flex items-start gap-3 cursor-pointer group">
          <div className="relative mt-0.5">
            <input
              type="checkbox"
              checked={packshotCreateEnabled}
              onChange={(e) => setPackshotCreateEnabled(e.target.checked)}
              className="sr-only"
            />
            <div className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-all
              ${packshotCreateEnabled
                ? 'bg-purple-500 border-purple-500'
                : 'border-zinc-500 group-hover:border-purple-400'}`}
            >
              {packshotCreateEnabled && <Check size={14} className="text-white" />}
            </div>
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-purple-300">Packshot Create</span>
              <Sparkles size={16} className="text-purple-400" />
              <span className="text-xs px-2 py-0.5 bg-purple-500/30 text-purple-300 rounded-full">NEW</span>
            </div>
            <p className="text-sm text-zinc-400 mt-1">
              Tạo <strong className="text-purple-300">3 ảnh packshot chuyên nghiệp</strong> từ bất kỳ ảnh nào với 3 phong cách khác nhau:
            </p>
            <ul className="text-xs text-zinc-500 mt-2 space-y-1 ml-2">
              <li className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                <strong>Classic Studio:</strong> Clean white background, soft diffused lighting
              </li>
              <li className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-indigo-500"></span>
                <strong>Dramatic Contrast:</strong> Directional lighting, gradient background
              </li>
              <li className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-cyan-500"></span>
                <strong>Minimalist Modern:</strong> Ultra-clean, Apple-style aesthetic
              </li>
            </ul>
            {packshotCreateEnabled && (
              <p className="text-xs text-purple-300 mt-2 p-2 bg-purple-500/10 rounded">
                Mỗi ảnh sẽ tạo ra 3 packshot → {uploadedFiles.length > 0 ? `${uploadedFiles.length} ảnh = ${uploadedFiles.length * 3} packshots` : 'Upload ảnh để bắt đầu'}
              </p>
            )}
          </div>
        </label>
      </div>

      <FileUploader
        onFilesSelected={onFilesUploaded}
        accept="image/*"
        multiple={true}
      />

      {uploadedFiles.length > 0 && (
        <div className="p-4 bg-zinc-800 rounded-lg">
          <div className="flex justify-between items-center mb-3">
            <p className="text-sm text-zinc-300">
              {uploadedFiles.length} source image(s) selected
            </p>
            <div className="text-right">
              <p className="text-sm text-amber-400 font-semibold">
                Output: {getOutputCount()} packshot(s)
              </p>
              <p className="text-xs text-zinc-500">
                Est. cost: ${getCost().toFixed(2)}
              </p>
            </div>
          </div>
          <button
            onClick={onStartProcessing}
            disabled={isLoading}
            className={`w-full px-4 py-3 text-white rounded-lg transition-colors disabled:bg-zinc-700 disabled:cursor-not-allowed
              ${packshotCreateEnabled
                ? 'bg-gradient-to-r from-purple-600 to-amber-600 hover:from-purple-700 hover:to-amber-700'
                : 'bg-amber-600 hover:bg-amber-700'}`}
          >
            {isLoading
              ? 'Creating Packshots...'
              : packshotCreateEnabled
                ? `Create ${getOutputCount()} Packshots (3 styles each)`
                : 'Create Luxury Packshots'
            }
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
  // Check if Packshot Create mode is enabled
  const packshotCreateEnabled = options?.packshotCreate === true;

  if (packshotCreateEnabled) {
    // Use Packshot Create - generates 3 styles per image
    console.log('Packshot Create mode enabled - generating 3 styles per image');

    const results = await createPackshotVariationsBatch(
      files,
      (current, total, detail) => {
        onProgress('creating-variations', current, total, detail);
      }
    );

    return results.map((result, index) => ({
      id: `packshot_create_${Date.now()}_${index}`,
      original_url: result.original_url,
      processed_url: result.processed_url,
      mode: 'packshot',
      filename: result.filename,
      timestamp: new Date().toISOString(),
      style: result.style,
      styleName: result.styleName,
    }));
  } else {
    // Standard packshot enhancement
    const results = await enhanceImageBatchParallelChunked(
      files,
      'packshot',
      (current, total, detail) => {
        onProgress('processing', current, total, detail);
      }
    );

    return results.map((result, index) => ({
      id: `packshot_${Date.now()}_${index}`,
      original_url: result.original_url,
      processed_url: result.processed_url,
      mode: 'packshot',
      filename: result.filename,
      timestamp: new Date().toISOString(),
    }));
  }
};

const estimateCost = (fileCount: number, options?: Record<string, any>): number => {
  // Packshot Create generates 3 images per file
  const multiplier = options?.packshotCreate ? 3 : 1;
  return fileCount * multiplier * config.costPerImage;
};

const estimateTime = (fileCount: number, options?: Record<string, any>): number => {
  // Packshot Create takes longer (3 parallel generations)
  const multiplier = options?.packshotCreate ? 1.5 : 1;
  return Math.ceil((fileCount / 3) * 10 * multiplier);
};

export const packshotMode: Mode = {
  config,
  renderUI: (props) => <PackshotModeUI {...props} />,
  processFiles,
  estimateCost,
  estimateTime,
};
