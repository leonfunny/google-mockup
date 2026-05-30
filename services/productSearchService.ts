/**
 * Product Search Service
 * Fetch product images from RFTools backend by Product ID
 */

export interface ProductImage {
  id: number;
  file_name: string;
  url: string;
  local_url: string;
  priority: number;
}

export interface ProductClassificationContext {
  name: string;
  short_description?: string;
}

export interface ProductSearchResult {
  id: number;
  code: string;
  name: string;
  classification_context?: ProductClassificationContext;
  pictures: ProductImage[];
}

export interface LoadedProductInfo {
  id: number;
  code: string;
  name: string;
  classificationContext?: ProductClassificationContext;
}

const API_BASE_URL = '/api';

function getApiKey(): string {
  return localStorage.getItem('mockup_api_key') || 'rf_mockup_361a27352e8e4e109af5f93c';
}

/**
 * Search product by ID and return image URLs
 */
export const searchProductById = async (productId: string): Promise<ProductSearchResult> => {
  try {
    const response = await fetch(`${API_BASE_URL}/mockup/product/${productId}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'X-Mockup-Api-Key': getApiKey(),
      },
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || `Product not found (${response.status})`);
    }

    const data = await response.json();

    if (!data.results || data.results.length === 0) {
      throw new Error('Product not found');
    }

    return data.results[0] as ProductSearchResult;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error('searchProductById Error:', errorMessage);
    throw new Error(`Failed to search product: ${errorMessage}`);
  }
};

/**
 * Fetch image from URL and convert to File object
 * Uses proxy endpoint to bypass CORS for external images
 */
export const urlToFile = async (url: string, filename: string): Promise<File> => {
  try {
    // Use proxy for external images to bypass CORS (GCS, IdoSell, RoyalFashion)
    let fetchUrl = url;
    const needsProxy = url.includes('storage.googleapis.com') ||
                       url.includes('idosell.com') ||
                       url.includes('royalfashion.pl');  // All royalfashion.pl URLs need proxy

    if (needsProxy) {
      fetchUrl = `${API_BASE_URL}/mockup/image-proxy?url=${encodeURIComponent(url)}`;
    }

    const response = await fetch(fetchUrl, {
      headers: { 'X-Mockup-Api-Key': getApiKey() },
    });
    if (!response.ok) {
      throw new Error(`Failed to fetch image: ${response.status}`);
    }

    const blob = await response.blob();
    const mimeType = blob.type || 'image/jpeg';
    return new File([blob], filename, { type: mimeType });
  } catch (error) {
    console.error('urlToFile Error:', error);
    throw error;
  }
};

/**
 * Get image dimension from URL
 */
export const getImageDimensions = (url: string): Promise<{width: number; height: number}> => {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.onload = () => resolve({ width: img.width, height: img.height });
    img.onerror = () => resolve({ width: 0, height: 0 });
    img.src = url;
  });
};

/**
 * Load all product images as File objects with previews and dimensions
 */
export const loadProductImages = async (
  productId: string,
  onProgress?: (current: number, total: number, detail: string) => void
): Promise<{
  files: File[];
  previews: string[];
  dimensions: {width: number; height: number}[];
  productInfo: LoadedProductInfo;
}> => {
  // Step 1: Fetch product data
  onProgress?.(0, 1, 'Searching product...');
  const product = await searchProductById(productId);

  if (!product.pictures || product.pictures.length === 0) {
    throw new Error('Product has no images');
  }

  const files: File[] = [];
  const previews: string[] = [];
  const dimensions: {width: number; height: number}[] = [];
  const total = product.pictures.length;

  // Step 2: Load each image
  for (let i = 0; i < product.pictures.length; i++) {
    const pic = product.pictures[i];
    const imageUrl = pic.url || pic.local_url;

    onProgress?.(i + 1, total, `Loading ${pic.file_name}...`);

    try {
      // Fetch file
      const file = await urlToFile(imageUrl, pic.file_name);
      files.push(file);

      // Create preview URL
      const previewUrl = URL.createObjectURL(file);
      previews.push(previewUrl);

      // Get dimensions
      const dim = await getImageDimensions(previewUrl);
      dimensions.push(dim);
    } catch (error) {
      console.error(`Failed to load image ${pic.file_name}:`, error);
      // Continue with other images
    }
  }

  if (files.length === 0) {
    throw new Error('Failed to load any images');
  }

  return {
    files,
    previews,
    dimensions,
    productInfo: {
      id: product.id,
      code: product.code,
      name: product.name,
      classificationContext: product.classification_context,
    }
  };
};
