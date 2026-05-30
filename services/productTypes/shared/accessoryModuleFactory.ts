import type { ProductAudience } from '../../productAudience';
import { runCatalogAllegroFlow, runCatalogModelFlow, type CatalogFlowConfig } from './catalogFlow';
import type { ModuleCapabilities, PicturePrompt, ProductTypeModule, RunOpts } from '../types';
import { productFidelityPromptContract } from './productFidelity';

interface PoseInstruction {
  id: string;
  descriptionVi: string;
  instruction: string;
}

export interface AccessoryModuleConfig {
  id: string;
  label: { vi: string; en: string };
  emoji: string;
  subject: string;
  refSubject: string;
  openAiSubject: string;
  productDescription: string;
  analysisBullets: string[];
  preserveDetails: string;
  avoidText: string;
  poseInstructions: [PoseInstruction, PoseInstruction, PoseInstruction];
  detailExamples: string;
  defaultAudience?: ProductAudience;
  forceAudience?: ProductAudience;
  audienceMode?: 'wearable' | 'object';
  threeDDetailPrompt?: string;
}

const bullets = (items: string[]): string => items.map(item => `- ${item}`).join('\n');

const poseJsonRows = (poses: PoseInstruction[]): string =>
  poses.map(p => `    { "pose": "${p.id}", "description": "${p.descriptionVi}", "prompt": "Full English prompt" }`).join(',\n');

const poseInstructionRows = (poses: PoseInstruction[]): string =>
  poses.map((p, index) => `${index + 1}. Pose "${p.id}":\n${p.instruction}`).join('\n\n');

const objectLabelTextRule = (config: AccessoryModuleConfig): string =>
  config.audienceMode === 'object'
    ? `
VISIBLE LABEL / TEXT RULES:
- If the reference product has a visible label, logo, package text, icon, or printed claim, preserve the same layout, placement, color blocks, and approximate visual style.
- Do not invent new readable brand names, new claims, new ingredient text, new warning icons, new scent names, new capacity numbers, or fake certification marks.
- If small text cannot be reproduced accurately, keep it as neutral unreadable micro-text in the same position, or omit it. Never replace it with unrelated readable text.`
    : '';

const buildClassicPromptTemplate = (config: AccessoryModuleConfig): string => `You are a professional prompt engineer for e-commerce product image generation. Analyze the ${config.subject} in the reference image(s) and write 3 detailed prompts.

PRODUCT DESCRIPTION:
${config.productDescription}

PRODUCT ANALYSIS - identify all visible details:
${bullets(config.analysisBullets)}

COMMON REQUIREMENTS for all 3 prompts:
- Preserve the exact ${config.preserveDetails} from the reference.
- The product is ${config.subject}. Do not turn it into ${config.avoidText}.
- Clean e-commerce lighting, realistic catalog rendering, white or very light studio background.
- Keep styling simple so the product remains the focal point.
- Retouch: remove dust, scratches, lint, fingerprints, loose threads, dirty edges, dents, glue marks, and accidental wrinkles.
- Sharpening: crisp edges, material texture, stitching, hardware, seams, print, decorative details, and color boundaries.
${productFidelityPromptContract(config.subject, `Preserve exact ${config.preserveDetails} from the reference.`)}

Create exactly 3 prompts:

${poseInstructionRows(config.poseInstructions)}

Return ONLY valid JSON:
{
  "prompts": [
${poseJsonRows(config.poseInstructions)}
  ]
}

CRITICAL:
- Resolve all product details from the reference image(s).
- Every prompt must explicitly say ${config.subject}.
- JSON only, no markdown.`;

const buildAllegroPromptTemplate = (config: AccessoryModuleConfig): string => `You are a professional prompt engineer for Allegro marketplace image generation. Analyze the ${config.subject} in the reference image(s) and write 1 detailed prompt for a square product collage.

PRODUCT DESCRIPTION:
${config.productDescription}

PRODUCT IDENTITY LOCK:
- The generated ${config.subject} must be the SAME SKU as the reference images, not a similar replacement.
- Preserve exact shape, proportions, size relationship, color or color combination, pattern, material finish, hardware, stitching, seams, closures, decorative elements, print placement, and distinctive construction from the reference.
- Do not invent a new product, new motif, new colorway, new hardware shape, new logo, new pattern, different silhouette, different packaging, or unrelated accessory.
- If a detail is unclear, keep it simple and faithful to the visible reference instead of guessing a new feature.
${objectLabelTextRule(config)}
${productFidelityPromptContract(config.subject, `Preserve exact ${config.preserveDetails} from the reference.`)}

REQUIRED OUTPUT: one 1:1 square grid collage with 3 separate non-overlapping images:

LEFT 60% x 100%:
- Main hero image of the exact ${config.subject}.
- Use the best catalog view from the reference and preserve the product shape, proportions, color, material, and distinctive construction.
- Clean white studio background.

RIGHT TOP 40% x 50%:
- Macro detail of the most distinctive selling feature: ${config.detailExamples}.
- White background, extreme clarity.

RIGHT BOTTOM 40% x 50%:
- Secondary view showing scale, back/side/inside construction, or a neat product-only arrangement.
- White background, soft shadow.

LAYOUT RULES:
- 1:1 square canvas, 1024x1024 or 2048x2048.
- 3 separate images in fixed grid positions.
- Seamless white separation or very thin white gap only. Never black borders or dark dividers.
- Product details must match reference exactly.

RETOUCH PHASE:
Render product pristine and sellable. Remove dust, scratches, lint, fingerprints, loose threads, dirty edges, glue marks, dents, and accidental deformation.

SHARPENING PHASE:
Microscopic clarity on material texture, stitching, seams, hardware, print, decorative elements, and color edges.

Return ONLY valid JSON:
{
  "prompt": "Full English prompt for the 3-image Allegro square collage."
}

CRITICAL:
- Say ${config.subject} in the prompt.
- Do not make it ${config.avoidText}.
- Include the PRODUCT IDENTITY LOCK requirements inside the final prompt.
- For visible labels/text, preserve layout and style but do not invent readable replacement text.
- JSON only, no markdown.`;

export const createAccessoryProductModule = (config: AccessoryModuleConfig): ProductTypeModule => {
  const flowConfig: CatalogFlowConfig = {
    id: config.id,
    subject: config.subject,
    refSubject: config.refSubject,
    openAiSubject: config.openAiSubject,
    promptTemplate: buildClassicPromptTemplate(config),
    allegroTemplate: buildAllegroPromptTemplate(config),
    allowedPoses: config.poseInstructions.map(p => p.id),
    defaultAudience: config.defaultAudience,
    forceAudience: config.forceAudience,
    audienceMode: config.audienceMode,
  };

  const capabilities: ModuleCapabilities = {
    poseStyles: [
      { id: 'classic', label: { vi: 'Catalog 3 shot', en: 'Catalog 3-shot' }, poseCount: 3 },
    ],
    leatherMode: false,
    threeDDetail: config.threeDDetailPrompt ? { prompt: config.threeDDetailPrompt } : false,
    packshotEnabled: true,
  };

  const withForcedAudience = (opts: RunOpts): RunOpts =>
    config.forceAudience ? { ...opts, targetAudience: config.forceAudience } : opts;

  return {
    id: config.id,
    label: config.label,
    emoji: config.emoji,
    capabilities,

    async runModelFlow(refs: File[], opts: RunOpts): Promise<Array<{ prompt: PicturePrompt; image_url: string }>> {
      return runCatalogModelFlow(refs, withForcedAudience(opts), flowConfig);
    },

    async runAllegroFlow(refs: File[], opts: RunOpts) {
      return runCatalogAllegroFlow(refs, withForcedAudience(opts), flowConfig);
    },
  };
};
