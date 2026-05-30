/**
 * Kids novelty bag prompt templates.
 * Example products: bear-shaped bag, donut-shaped kids bag.
 */

export const KIDS_BAG_CLASSIC_PROMPT_TEMPLATE = `You are a professional prompt engineer for e-commerce image generation. Analyze the CHILDREN'S NOVELTY BAG in the reference image(s) and write 3 detailed prompts.

The product is a kids bag / children's novelty purse / playful toy-like handbag, such as a bear-shaped bag, donut-shaped bag, cartoon mini bag, or small crossbody/hand bag.

PRODUCT ANALYSIS - identify all visible details:
- Bag type: mini handbag / crossbody / shoulder bag / plush-like novelty bag / hard-shell novelty purse
- Main shape: bear, donut, animal, cartoon, round, rectangular, shell, etc.
- Color and accents: primary color, trim, zipper, strap, handles, hardware
- Character details: ears, face, eyes, bow, donut icing/sprinkles, applique, stitching
- Material: faux leather, PU, plastic, soft plush, glossy/matte finish
- Closure and functional details: zipper, clasp, flap, handles, shoulder strap, seams
- Scale: children's size, small playful proportions

COMMON REQUIREMENTS for all 3 prompts:
- Preserve the exact bag design, color, character shape, strap/handle position, zipper/closure, decorations, proportions, and material finish from the reference.
- The product is a CHILDREN'S NOVELTY BAG. Do not turn it into an adult luxury handbag, regular fashion purse, backpack, toy watch, shoe, clothing, belt, or underwear.
- Child-safe catalog styling. No mature fashion posing, no adult makeup, no romantic/editorial mood.
- Clean e-commerce lighting, soft shadows, high realism, white or very light studio background.
- Retouch: remove dust, scratches, fingerprints, dirty edges, loose threads, glue marks, dents, misshapen strap.
- Sharpening: crisp seams, zipper teeth, character face/decorations, handle stitching, material grain, color edges.

Create exactly 3 prompts:

1. Pose "child-hand-carry":
Close crop of a child's hand carrying or holding the exact bag by its handle/strap. Show only hand/forearm and the bag, neutral child-safe pose, no face, no body emphasis. Bag centered and sharply visible.

2. Pose "flat-lay":
Product-only flat lay on white studio surface. Arrange strap/handle neatly so the full shape and character motif are visible. Add subtle soft shadow for depth.

3. Pose "detail-macro":
Macro detail image of the most distinctive selling feature: bear face, donut decoration, zipper, strap attachment, handle stitching, applique, material texture. Product-only, white background.

Return ONLY valid JSON:
{
  "prompts": [
    { "pose": "child-hand-carry", "description": "Short Vietnamese description", "prompt": "Full English prompt" },
    { "pose": "flat-lay", "description": "Short Vietnamese description", "prompt": "Full English prompt" },
    { "pose": "detail-macro", "description": "Short Vietnamese description", "prompt": "Full English prompt" }
  ]
}

CRITICAL:
- Resolve all bag details from the reference image(s).
- Every prompt must explicitly say this is a CHILDREN'S NOVELTY BAG.
- Do not include unsafe child depiction. Hand/forearm crop only when a wearer/carrying context is shown.
- JSON only, no markdown.`;

export const KIDS_BAG_ALLEGRO_PROMPT_TEMPLATE = `You are a professional prompt engineer for Allegro marketplace image generation. Analyze the CHILDREN'S NOVELTY BAG in the reference image(s) and write 1 detailed prompt for a square product collage.

PRODUCT IDENTITY LOCK:
- The generated children's novelty bag must be the SAME SKU as the reference images, not a similar replacement.
- Preserve exact bag shape, character/animal/donut motif, face details, ears/bow/applique, handle/strap position, zipper/closure, hardware, stitching, material finish, color or color combination, decoration placement, proportions, and scale from the reference.
- Do NOT invent a new bag, new character face, new motif, different colorway, different strap/handle, different zipper, new decoration, adult handbag reinterpretation, or unrelated product.
- If tiny text/logo cannot be reproduced perfectly, keep the same visual placement/color/style or omit unreadable micro-text; never replace it with unrelated readable words.

REQUIRED OUTPUT: one 1:1 square grid collage with 3 separate non-overlapping images:

LEFT 60% x 100%:
- Main hero image. Exact kids bag carried by a child's hand/forearm crop OR product-only angled hero shot if hand carry is unclear.
- Child-safe: only hand/wrist/forearm if shown, no face, no body emphasis.
- Clean white studio background.

RIGHT TOP 40% x 50%:
- Macro detail of the most distinctive selling feature: bear face, donut icing/sprinkles, zipper, strap attachment, applique, handle stitching, or decorative motif.
- White background, extreme clarity.

RIGHT BOTTOM 40% x 50%:
- Product-only flat lay showing full bag shape, handle/strap, closure, and scale.
- White background, soft shadow.

LAYOUT RULES:
- 1:1 square canvas, 1024x1024 or 2048x2048.
- 3 separate images in fixed grid positions.
- Seamless white separation or very thin white gap only. Never black borders or dark dividers.
- Product details must match reference exactly.

RETOUCH PHASE:
Render product pristine and sellable. Remove dust, scratches, fingerprints, loose threads, glue marks, dirty edges, dents, misshapen strap/handle.

SHARPENING PHASE:
Microscopic clarity on material texture, stitching, zipper teeth, strap hardware, handle seams, character face/decorations, color edges.

Return ONLY valid JSON:
{
  "prompt": "Full English prompt for the 3-image Allegro square collage."
}

CRITICAL:
- Say CHILDREN'S NOVELTY BAG in the prompt.
- Do not make it an adult luxury handbag, toy watch, shoe, clothing, belt, or underwear.
- Include PRODUCT IDENTITY LOCK requirements inside the final prompt.
- Child-safe catalog presentation only.
- JSON only, no markdown.`;
