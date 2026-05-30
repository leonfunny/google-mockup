/**
 * REUP Service - Upload images to IdoSell
 * Handles uploading processed images from Auto Retouch to IdoSell marketplace
 */

const API_BASE_URL = '/api';

export interface ReupResult {
  success: boolean;
  message: string;
  product_id?: number;
  uploaded?: {
    model: number;
    packshot: number;
    allegro: number;
  };
}

/**
 * Convert blob URL to base64 data URL
 */
const blobUrlToDataUrl = async (blobUrl: string): Promise<string> => {
  const response = await fetch(blobUrl);
  const blob = await response.blob();

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
};

/**
 * Upload blob to temporary storage and get public URL
 * This is needed because IdoSell needs public URLs to download images
 */
const uploadToTempStorage = async (blobUrl: string, filename: string): Promise<string> => {
  try {
    const response = await fetch(blobUrl);
    const blob = await response.blob();

    const formData = new FormData();
    formData.append('image', blob, filename);

    const uploadResponse = await fetch(`${API_BASE_URL}/mockup/upload-temp-image`, {
      method: 'POST',
      body: formData,
    });

    if (!uploadResponse.ok) {
      throw new Error('Failed to upload temp image');
    }

    const data = await uploadResponse.json();
    return data.url;
  } catch (error) {
    console.error('Upload temp image error:', error);
    throw error;
  }
};

/**
 * REUP images to IdoSell
 * @param productId - Product ID to upload images to
 * @param modelImages - Array of Quick Model image URLs (blob: or https:)
 * @param packshotImages - Array of Packshot image URLs (blob: or https:)
 * @param allegroImage - Single Allegro composite image URL (optional)
 * @param onProgress - Progress callback
 */
export const reupImagesToIdosell = async (
  productId: number,
  modelImages: string[],
  packshotImages: string[],
  allegroImage: string | null,
  onProgress?: (step: string, detail: string) => void
): Promise<ReupResult> => {
  try {
    onProgress?.('preparing', 'Preparing images for upload...');

    // For now, we'll use the blob URLs directly
    // The backend will need to handle these or we need to convert them
    // Since blob URLs don't work for external services, we need to upload to GCS first

    // Convert blob URLs to uploadable format
    const processedModelImages: string[] = [];
    const processedPackshotImages: string[] = [];
    let processedAllegroImage: string | null = null;

    // Process Model images
    for (let i = 0; i < modelImages.length; i++) {
      const url = modelImages[i];
      onProgress?.('uploading', `Processing model image ${i + 1}/${modelImages.length}...`);

      if (url.startsWith('blob:')) {
        // Upload blob to temp storage first
        const publicUrl = await uploadBlobToGCS(url, `model_${productId}_${i}.png`);
        processedModelImages.push(publicUrl);
      } else {
        processedModelImages.push(url);
      }
    }

    // Process Packshot images
    for (let i = 0; i < packshotImages.length; i++) {
      const url = packshotImages[i];
      onProgress?.('uploading', `Processing packshot image ${i + 1}/${packshotImages.length}...`);

      if (url.startsWith('blob:')) {
        const publicUrl = await uploadBlobToGCS(url, `packshot_${productId}_${i}.png`);
        processedPackshotImages.push(publicUrl);
      } else {
        processedPackshotImages.push(url);
      }
    }

    // Process Allegro image
    if (allegroImage) {
      onProgress?.('uploading', 'Processing allegro image...');

      if (allegroImage.startsWith('blob:')) {
        processedAllegroImage = await uploadBlobToGCS(allegroImage, `allegro_${productId}.png`);
      } else {
        processedAllegroImage = allegroImage;
      }
    }

    // Call REUP API
    onProgress?.('uploading', 'Uploading to IdoSell...');

    const response = await fetch(`${API_BASE_URL}/mockup/reup-images`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({
        product_id: productId,
        model_images: processedModelImages,
        packshot_images: processedPackshotImages,
        allegro_image: processedAllegroImage,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Upload failed');
    }

    onProgress?.('complete', 'Upload completed!');

    return data as ReupResult;

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error('REUP Error:', errorMessage);
    throw new Error(`Failed to upload images: ${errorMessage}`);
  }
};

/**
 * Upload blob URL to Google Cloud Storage and return public URL
 */
const uploadBlobToGCS = async (blobUrl: string, filename: string): Promise<string> => {
  try {
    // Fetch the blob
    const response = await fetch(blobUrl);
    const blob = await response.blob();

    // Create form data
    const formData = new FormData();
    formData.append('file', blob, filename);
    formData.append('folder', 'mockup_temp');

    // Upload to GCS via API
    const apiKey = localStorage.getItem('mockup_api_key') || 'rf_mockup_361a27352e8e4e109af5f93c';
    const uploadResponse = await fetch(`${API_BASE_URL}/mockup/upload-to-gcs`, {
      method: 'POST',
      headers: { 'X-Mockup-Api-Key': apiKey },
      body: formData,
    });

    if (!uploadResponse.ok) {
      const errorData = await uploadResponse.json().catch(() => ({}));
      throw new Error(errorData.message || 'Failed to upload to GCS');
    }

    const data = await uploadResponse.json();
    return data.url;

  } catch (error) {
    console.error('Upload to GCS error:', error);
    throw error;
  }
};

/**
 * Check if product has results ready for REUP
 */
export const canReup = (
  packshotResults: { processed_url: string }[],
  modelResults: { image_url: string }[],
  allegroResult: { image_url: string } | null
): boolean => {
  return packshotResults.length > 0 || modelResults.length > 0 || allegroResult !== null;
};

/**
 * Get image counts for REUP preview
 */
export const getReupCounts = (
  packshotResults: { processed_url: string }[],
  modelResults: { image_url: string }[],
  allegroResult: { image_url: string } | null
): { packshot: number; model: number; allegro: number; total: number } => {
  const packshot = packshotResults.length;
  const model = modelResults.length;
  const allegro = allegroResult ? 1 : 0;

  return {
    packshot,
    model,
    allegro,
    total: packshot + model + allegro,
  };
};
