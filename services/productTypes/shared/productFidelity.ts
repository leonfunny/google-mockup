const baseDetailList = [
  'shape',
  'proportions',
  'silhouette',
  'color or color combination',
  'material finish and texture',
  'pattern, print scale, motif placement, and color boundaries',
  'stitching, seams, edges, trim, and construction lines',
  'closures, straps, handles, pockets, buckles, hardware, soles, heels, caps, lids, labels, and packaging layout when visible',
  'logo, label, icon, tag, embossing, engraving, or tiny text placement when visible',
  'distinctive product features visible in the references',
];

export const productFidelityPromptContract = (subject: string, extra?: string): string => {
  const extraLine = extra?.trim() ? `\n- ${extra.trim()}` : '';

  return `

PRODUCT FIDELITY CONTRACT:
- The original product reference image(s) are the only source of truth for the exact ${subject} SKU.
- The final prompt must explicitly preserve these product details exactly as visible: ${baseDetailList.join('; ')}.
- Do not redesign, simplify, stylize, upscale into a different premium version, change subtype, change colorway, change material, change silhouette, add/remove parts, add/remove pockets, add/remove straps, add/remove hardware, add/remove logos, add readable replacement text, or create a similar substitute product.
- Retouch only accidental defects such as dust, lint, scratches, glue marks, fingerprints, dirt, dents, loose threads, and accidental deformation. Preserve designed wrinkles, grain, texture, seams, stitching, construction, labels, prints, and decorative details.
- If a detail is unclear or hidden, preserve all visible details and keep the unclear area neutral and simple. Never guess new unseen features.
- If tiny logo/label/text cannot be reproduced accurately, preserve the same placement, layout, color blocks, size, and approximate visual style, or keep it unreadable. Never replace it with unrelated readable words.
- Model, hand, pose, background, lighting, crop, and Allegro layout references must not override product identity.${extraLine}`;
};

export const productFidelityRenderLock = (
  subject: string,
  productReferenceCount: number,
  extra?: string
): string => {
  const referenceWord = productReferenceCount === 1 ? 'reference image' : 'reference images';
  const extraLine = extra?.trim() ? `\n- ${extra.trim()}` : '';

  return `

FINAL PRODUCT FIDELITY LOCK:
- Use only the first ${productReferenceCount} product ${referenceWord} as the source of truth for the exact ${subject} SKU.
- Preserve every visible product detail exactly: ${baseDetailList.join('; ')}.
- Do not change the product in any way: no new design, subtype, colorway, material, silhouette, closure, strap, handle, pocket, buckle, hardware, sole, heel, cap, lid, label, logo, pattern, print, package, set contents, or readable text.
- Retouch accidental defects only. Do not remove or alter intentional texture, grain, wrinkles, stitching, seams, construction, labels, prints, decorative pieces, or wearability features.
- If the render includes a selected/default model reference, that reference controls only the person/model identity. It is not a product reference and cannot change the product.
- If any later prompt text conflicts with the product references, the product references win.${extraLine}`;
};
