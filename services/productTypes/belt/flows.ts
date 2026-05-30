/**
 * Belt flows — orchestrate prompt generation + image generation for /auto.
 */
import { generateContentViaProxy } from '../../geminiProxyService';
import { buildInlineRefParts, buildRefHeader } from '../../modelPictureService';
import { generateImageWithOpenAI } from '../../openaiImageService';
import { getProductAudienceSubject } from '../../productAudience';
import { generateDynamicAllegroComposite } from '../shared/dynamicAllegro';
import {
  generateBeltPicturePrompts,
  generateBeltAllegroPrompt,
  generateBeltModelImages,
} from './generators';
import type { RunOpts, PicturePrompt } from '../types';

// base64ToObjectURL is not exported from modelPictureService, so we inline a copy here.
const base64ToObjectURL = (base64Data: string, mimeType: string = 'image/jpeg'): string => {
  const byteCharacters = atob(base64Data);
  const byteArray = new Uint8Array(byteCharacters.length);
  for (let i = 0; i < byteCharacters.length; i++) byteArray[i] = byteCharacters.charCodeAt(i);
  return URL.createObjectURL(new Blob([byteArray], { type: mimeType }));
};

const beltReferenceRoleInstruction = (opts: RunOpts, productReferenceCount: number): string => {
  const custom = opts.referenceRoleInstruction?.trim();
  if (custom) return custom;

  const productRange = productReferenceCount > 1
    ? `Reference image(s) 1-${productReferenceCount}`
    : 'Reference image 1';
  const modelLine = opts.modelReferenceFile
    ? `\n- If a selected/default model reference is appended as reference image ${productReferenceCount + 1}, it controls person identity, pose family, crop, and studio continuity only; it is not a belt/product reference. Ignore any belt, accessory, clothing, or styling visible in the model reference unless also present in the product references.`
    : '';

  return `- ${productRange} are the belt product source of truth: exact SKU, strap width, strap color, material texture, decorative/embossed/crosshatch/woven surface pattern, buckle shape, buckle corner radius, buckle thickness, buckle metal color, buckle attachment, hole count/spacing/alignment, stitching, keeper loop, edge finish, logo/embossing, studs/eyelets/chain details, end taper, and proportions.
- If any generated anchor, model reference, outfit, layout instruction, or inferred product analysis conflicts with the belt product reference(s), the belt product reference(s) always win.
- Do not create a similar belt, new buckle, new metal finish, new strap width, new hole pattern, new decoration, new logo/text, generic smooth leather, generic pebbled leather, bag strap, handbag strap, shoe, jewelry, scarf, or unrelated accessory.${modelLine}`;
};

const selectedModelPromptContract = (opts: RunOpts): string => {
  if (!opts.modelReferenceFile || !opts.modelProfile) return '';
  const profileLabel = opts.modelProfile.label_en || opts.modelProfile.label_vi;
  return `MODEL IDENTITY CONTRACT FOR THE FINAL PROMPT:
- The image render step will append the selected/default model reference as the last reference image.
- The final prompt must explicitly use that last reference image as the same person/model.
- If model traits are needed, write: "same face, hair length, hairstyle, hair color, skin tone, age range, and expression as the last selected model reference."
- The selected model reference controls only the person, crop, and pose continuity; belt identity remains controlled by the belt product references.
- Do not invent a different generic model, different face, different hairstyle, different hair color, different skin tone, different age range, or conflicting outfit.
- Model profile: ${profileLabel}; crop=${opts.modelProfile.crop_policy}; human_policy=${opts.modelProfile.human_policy}.`;
};

const selectedModelRenderInstruction = (opts: RunOpts): string => {
  if (!opts.modelReferenceFile || !opts.modelProfile) return '';
  const negatives = opts.modelProfile.negative_terms?.length
    ? ` Avoid: ${opts.modelProfile.negative_terms.join(', ')}.`
    : '';
  return `SELECTED MODEL REFERENCE LOCK:
- The last reference image is the selected/default model identity, not a product reference.
- Use the same person from that model reference in every model/worn output.
- Preserve same face, hair length, hairstyle, hair color, skin tone, age range, and general expression; vary only the belt pose/camera angle lightly.
- Do not shorten, lengthen, recolor, restyle, hide, or replace the selected model's hair.
- Ignore any belt, accessory, or clothing visible in the selected model reference unless it is also present in the belt product references.
- Category model profile: ${opts.modelProfile.label_en || opts.modelProfile.label_vi}; crop=${opts.modelProfile.crop_policy}; human_policy=${opts.modelProfile.human_policy}.
- Belt model override: use the selected model for person identity only. Frame the wearer from upper/lower chest to mid-thigh with the waist/belt centered and unobstructed; ignore any headwear/hat-specific instruction from the fallback model profile.${negatives}`;
};

/**
 * Belt model flow — generate 3 (classic) or 4 (dynamic) poses with model wearing the belt.
 */
export const runBeltModelFlow = async (
  refs: File[],
  opts: RunOpts
): Promise<Array<{ prompt: PicturePrompt; image_url: string }>> => {
  // Step 1: Analyze belt → generate pose prompts (always Gemini — needs thinking mode for JSON output)
  opts.onProgress({ step: 'prompts', detail: '[belt] Analyzing belt and generating pose prompts...' });
  const referenceRoleText = beltReferenceRoleInstruction(opts, refs.length);
  const referenceRoleLock = `REFERENCE ROLE LOCK:\n${referenceRoleText}`;
  const modelPromptContract = selectedModelPromptContract(opts);
  const renderInstruction = [referenceRoleLock, selectedModelRenderInstruction(opts)].filter(Boolean).join('\n\n');
  const renderRefs = opts.modelReferenceFile ? [...refs, opts.modelReferenceFile] : refs;
  const prompts = await generateBeltPicturePrompts(
    refs,
    opts.poseStyle,
    opts.promptModel,
    opts.targetAudience,
    referenceRoleText,
    modelPromptContract
  );
  const limitedPrompts = prompts.slice(0, Math.max(1, Math.min(opts.modelLimit || prompts.length, prompts.length)));

  // Step 2: Generate images — branch by provider
  const total = limitedPrompts.length;
  opts.onProgress({ step: 'images', current: 0, total, detail: '[belt] Generating model images...' });

  if (opts.imageProvider === 'openai') {
    // Sequential calls to OpenAI (parallel = burst rate limit)
    const out: Array<{ prompt: PicturePrompt; image_url: string }> = [];
    for (let i = 0; i < limitedPrompts.length; i++) {
      const p = limitedPrompts[i];
      opts.onProgress({ step: 'images', current: i, total, detail: `[belt/openai] ${p.pose}` });
      try {
        const r = await generateImageWithOpenAI({
          prompt: `${buildRefHeader(refs.length, 'belt')} ${renderInstruction} Subject: BELT (${getProductAudienceSubject(opts.targetAudience, 'belt')}). ${p.prompt}`,
          refs: renderRefs,
          model: opts.openaiModel || (opts.imageModel as any) || 'gpt-image-2',
          quality: opts.openaiQuality || 'medium',
          size: opts.openaiModelSize || opts.openaiSize || '1024x1536',
        });
        out.push({ prompt: p, image_url: r.objectUrl });
        console.log(`[belt/openai] ${p.pose} OK ${r.elapsedMs}ms ~$${r.costUsd.toFixed(3)}`);
      } catch (e) {
        console.error(`[belt/openai] ${p.pose} FAILED:`, e);
      }
    }
    opts.onProgress({ step: 'images', current: total, total, detail: '[belt/openai] done' });
    return out;
  }

  // Default: Gemini
  const results = await generateBeltModelImages(
    limitedPrompts,
    renderRefs,
    (current, t, pose) => {
      opts.onProgress({ step: 'images', current, total: t, detail: `[belt/gemini] ${pose}` });
    },
    opts.imageModel,
    renderInstruction,
    refs.length
  );
  return results
    .filter(r => r.image_url && !r.error)
    .map(r => ({ prompt: r.prompt, image_url: r.image_url }));
};

/**
 * Belt Allegro flow — single 1:1 grid composite (model + buckle + flat lay).
 */
export const runBeltAllegroFlow = async (
  refs: File[],
  opts: RunOpts
): Promise<{ prompt: string; image_url: string }> => {
  const productReferenceCount = refs.length;
  const productRange = productReferenceCount > 1 ? `1-${productReferenceCount}` : '1';
  return generateDynamicAllegroComposite(refs, opts, {
    id: 'belt',
    subject: 'BELT',
    refSubject: 'belt',
    audienceMode: 'wearable',
    defaultAudience: opts.targetAudience,
    subtypeHints: ['pin buckle belt', 'plate buckle belt', 'automatic belt', 'elastic belt', 'decorative chain belt', 'bag strap if not waist belt'],
    hardRules: [
      'This is a waist belt unless the reference clearly shows another strap product.',
      `Original belt reference image(s) ${productRange} are the absolute product source of truth. If any model reference, generated anchor, layout idea, or inferred analysis conflicts with them, the original belt references win.`,
      'If a selected/default model reference is appended as the last reference image, it controls only the person identity, crop, pose family, and studio continuity. Do not infer belt shape, buckle, strap color, material, holes, stitching, logo, or styling from the model reference.',
      'Use the same clean Royal Fashion white-studio standard as the footwear, bag, and headwear model images: white backdrop, white blocks/steps when useful, crisp diffused light, subtle light-grey shadow depth, premium e-commerce styling.',
      'Hero panel should use a target-audience upper/lower chest to mid-thigh waist crop wearing the exact belt; product must be more important than face, outfit, or hands.',
      'When a selected/default model reference exists, the hero panel must use the same face, hair length, hairstyle, hair color, skin tone, age range, and expression as that last selected model reference.',
      'Use a simple neutral e-commerce outfit only. Do not invent crop top, blue denim, dark belt, visible brand logos, jewelry emphasis, busy prints, outdoor styling, or extra accessories unless required by the product references and not distracting.',
      'Belt plus waist area should occupy roughly 60-70% of the hero panel; keep buckle, strap width, holes, stitching, edge finish, and material readable.',
      'Preserve exact buckle shape, buckle corner radius, buckle thickness, metal color, strap width, strap color, decorative/embossed/crosshatch/woven surface pattern, hole spacing, hole alignment, stitching, keeper loop, edge finish, logo/embossing, studs/eyelets/chain details, and end taper.',
      'Do not simplify textured/embossed belts into generic smooth leather or generic pebbled leather. The visible surface pattern from the original references must remain readable on the hero belt and product-only panels.',
      'All panels must show the exact same belt SKU. The hero belt, buckle macro, and flat-lay/secondary belt must share identical strap width, strap color, material, surface pattern, buckle, holes, stitching, keeper loop, logo/embossing, hardware, edge finish, and proportions.',
      'Right-side panels should show buckle macro plus product-only curved/loop flat lay; no lifestyle props, no marketplace logos, no price tags.',
      'Do not turn the belt into shoes, a bag strap, handbag, jewelry, scarf, clothing item, or unrelated accessory.',
    ],
  });
};
