/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Gemini Proxy Service
 * Gọi API thông qua PHP backend proxy thay vì trực tiếp gọi Gemini
 * API key được bảo vệ an toàn ở server-side
 */

// Backend API URL
const API_BASE_URL = '/api/gemini';

/**
 * Get the Mockup API key used to authenticate against the Laravel backend.
 * Matches the pattern used by productSearchService / uploadService / evaluateService.
 */
function getApiKey(): string {
  return localStorage.getItem('mockup_api_key') || 'rf_mockup_361a27352e8e4e109af5f93c';
}

/**
 * Interface matching Gemini API response
 */
interface GeminiResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        text?: string;
        thought?: boolean;
        inlineData?: {
          data: string;
          mimeType: string;
        };
      }>;
    };
  }>;
}

/**
 * Extract the actual text response from Gemini, skipping thinking parts.
 * When thinkingConfig is enabled, Gemini returns thinking parts (thought: true)
 * before the actual JSON response. This helper finds the right part.
 */
export const extractTextFromResponse = (response: GeminiResponse): string | null => {
  const candidates = response.candidates;
  if (!candidates || !candidates[0]?.content?.parts) return null;

  // First pass: look for non-thinking text parts (the actual response)
  for (const part of candidates[0].content.parts) {
    if (part.text && !part.thought) {
      return part.text;
    }
  }

  // Fallback: try the last text part (sometimes thought flag is missing)
  const textParts = candidates[0].content.parts.filter(p => p.text);
  if (textParts.length > 0) {
    return textParts[textParts.length - 1].text!;
  }

  return null;
};

/**
 * Generate content using Gemini API via PHP proxy
 * Thay thế trực tiếp GoogleGenAI.generateContent()
 */
export const generateContentViaProxy = async (params: {
  model: string;
  contents: {
    parts: Array<{
      text?: string;
      inlineData?: {
        mimeType: string;
        data: string;
      };
    }>;
  };
  config?: {
    thinkingConfig?: {
      thinkingLevel?: string;
    };
    responseMimeType?: string;
    responseModalities?: string[];
    generationConfig?: Record<string, any>;
    imageConfig?: {
      aspectRatio?: string;
      imageSize?: string;
    };
  };
  tools?: Array<{
    googleSearch?: Record<string, never>;
    [key: string]: any;
  }>;
}): Promise<GeminiResponse> => {
  try {
    const response = await fetch(`${API_BASE_URL}/generate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'X-Mockup-Api-Key': getApiKey(),
      },
      body: JSON.stringify({
        model: params.model,
        contents: params.contents,
        config: params.config || {},
        ...(params.tools && { tools: params.tools }),
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        errorData.error ||
        errorData.message ||
        `API request failed with status ${response.status}`
      );
    }

    const data = await response.json();
    return data as GeminiResponse;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error('Gemini Proxy Error:', errorMessage);
    throw new Error(`Failed to generate content: ${errorMessage}`);
  }
};

/**
 * Batch request type for parallel generation
 */
export interface BatchRequest {
  model: string;
  contents: {
    parts: Array<{
      text?: string;
      inlineData?: {
        mimeType: string;
        data: string;
      };
    }>;
  };
  config?: {
    thinkingConfig?: {
      thinkingLevel?: string;
    };
    responseMimeType?: string;
    responseModalities?: string[];
    generationConfig?: Record<string, any>;
    imageConfig?: {
      aspectRatio?: string;
      imageSize?: string;
    };
  };
}

/**
 * Batch response from backend
 */
export interface BatchResult {
  index: number;
  status: 'success' | 'error';
  data?: GeminiResponse;
  error?: string;
  code?: number;
  details?: any;
}

export interface BatchResponse {
  success: boolean;
  results: BatchResult[];
  timing: {
    total: number;
    per_request: number;
  };
  keys_used: number;
}

/**
 * Generate multiple contents in parallel using 3 API keys
 * Giảm thời gian từ 94s xuống 31s (3x nhanh hơn)
 */
export const generateContentBatch = async (
  requests: BatchRequest[]
): Promise<BatchResponse> => {
  try {
    const response = await fetch(`${API_BASE_URL}/generate-batch`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'X-Mockup-Api-Key': getApiKey(),
      },
      body: JSON.stringify({
        requests: requests,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        errorData.error ||
        errorData.message ||
        `Batch API request failed with status ${response.status}`
      );
    }

    const data = await response.json();
    return data as BatchResponse;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error('Gemini Batch Proxy Error:', errorMessage);
    throw new Error(`Failed to generate batch content: ${errorMessage}`);
  }
};

/**
 * Check if backend API key is configured
 */
export const checkApiKey = async (): Promise<{ configured: boolean; valid: boolean }> => {
  try {
    const response = await fetch(`${API_BASE_URL}/check`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'X-Mockup-Api-Key': getApiKey(),
      },
    });

    if (!response.ok) {
      return { configured: false, valid: false };
    }

    return await response.json();
  } catch (error) {
    console.error('API Key check failed:', error);
    return { configured: false, valid: false };
  }
};
