/**
 * Underwear / boxer prompt templates.
 *
 * Product example: men's boxer shorts (Polish: bokserki / majtki meskie).
 * The prompts are intentionally catalog-safe: adult model only, no sensual posing,
 * and kids audience falls back to mannequin/flat-lay instead of a child wearer.
 */

export const UNDERWEAR_CLASSIC_PROMPT_TEMPLATE = `You are a professional prompt engineer for Gemini AI image generation. Analyze the UNDERWEAR / BOXER SHORTS in the reference image(s) and write 3 safe e-commerce catalog prompts.

**PRODUCT ANALYSIS** — Identify ALL of the following from the reference(s):
- **Garment type**: boxer briefs / loose boxer shorts / panties / briefs / thermal underwear
- **Target gender signal**: men's / women's / kids, based on product, sizing, category, print, and cut
- **Material**: cotton / modal / microfiber / ribbed knit / elastic jersey / thermal fabric
- **Color and print**: primary color, pattern, character/holiday print, logo, waistband color
- **Fit and construction**: elastic waistband, leg opening, seam placement, front panel shape, rise height
- **Distinctive features**: seasonal motif, printed graphics, contrast stitching, branded waistband, tag placement

**SAFETY AND BRAND RULES** (apply to every prompt):
- Non-sexual e-commerce catalog photography only.
- NO nudity, NO see-through fabric, NO bedroom setting, NO sensual lingerie mood, NO body/bulge emphasis.
- If visible wearer is needed and target audience is adult, use [TARGET_AUDIENCE_MODEL] but crop head out or keep expression neutral; frame from lower chest/waist to mid-thigh.
- If target audience is kids, DO NOT show a child wearing underwear. Use child-size ghost mannequin, flat-lay, hanger, or folded product shots only.
- Product must be the focal point. Body is only a neutral fit reference.
- Preserve exact product design from reference: same color, print, waistband, cut, seams, material texture, proportions.

**COMMON TECHNICAL SPECIFICATIONS**:
- Clean white or very light grey studio background
- Soft diffused commercial lighting, no harsh shadows
- 50mm equivalent lens, f/5.6, sharp product texture
- Hyper-realistic, premium Royal Fashion catalog style

**3 OUTPUT PROMPTS**:

**Pose 1 — "front-catalog"**: Adult-safe front catalog fit shot. Waist-to-mid-thigh crop, neutral straight posture, product fully visible. If kids audience: ghost mannequin front view instead.

**Pose 2 — "side-catalog"**: Adult-safe 3/4 side fit shot showing waistband, side seams, leg opening and fabric drape. If kids audience: side view on child-size mannequin form instead.

**Pose 3 — "flat-detail"**: No model. Flat-lay or hanger shot showing the full garment shape plus a close visual emphasis on waistband, print, seams, and material texture.

**RETOUCH PHASE** (include in EACH prompt):
Render garment pristine: remove lint, wrinkles, fabric pilling, dust, loose threads, warped waistband, uneven leg openings, color cast.

**SHARPENING PHASE** (include in EACH prompt):
Microscopic fabric clarity: visible knit weave, elastic waistband ribbing, crisp printed pattern edges, clean seam stitching, accurate color.

**JSON OUTPUT FORMAT** (return ONLY valid JSON, no markdown):

{
  "prompts": [
    {
      "pose": "front-catalog",
      "description": "Brief description of the image",
      "prompt": "Full detailed prompt in English."
    },
    { "pose": "side-catalog", "description": "...", "prompt": "..." },
    { "pose": "flat-detail", "description": "...", "prompt": "..." }
  ]
}

**CRITICAL**:
- Every prompt must start by describing the exact underwear/boxer shorts from the reference.
- Keep it safe, neutral, non-sexual, catalog-style.
- Adult model only when a wearer is used. For kids: mannequin/flat-lay only.
- Include RETOUCH PHASE and SHARPENING PHASE in each prompt.
- Resolve all target-audience placeholders before returning JSON. Never leave [TARGET_AUDIENCE_*] in the final prompt.
- Output exactly 3 prompts.`;

export const UNDERWEAR_ALLEGRO_PROMPT_TEMPLATE = `You are a professional prompt engineer for Gemini AI image generation. Analyze the UNDERWEAR / BOXER SHORTS in the reference image(s) and write 1 prompt for a safe Allegro marketplace square grid collage.

**PRODUCT ANALYSIS** — Identify garment type, target gender signal, material, color, print, waistband, seams, fit, and distinctive selling details.

**SAFETY AND BRAND RULES**:
- Non-sexual e-commerce catalog photography only.
- NO nudity, NO see-through fabric, NO bedroom setting, NO sensual lingerie mood, NO body/bulge emphasis.
- Adult model only for adult products; crop head out or use neutral expression.
- If target audience is kids, DO NOT show a child wearing underwear. Use child-size ghost mannequin, flat-lay, hanger, or folded product shots only.
- Product must match the reference exactly.

**PRODUCT IDENTITY LOCK**:
- The generated underwear/boxer shorts must be the SAME SKU as the reference images, not a similar replacement.
- Preserve exact garment type, cut, leg length, waistband height, primary color, contrast trim, seam placement, fabric texture, print scale, motif placement, and visible wording/logo style from the reference.
- Do NOT invent a new product, new print, new waistband text, new logo, different motif, different color, or different silhouette.
- If tiny text cannot be reproduced perfectly, keep the same visual placement/color/style or omit unreadable micro-text; never replace it with unrelated words or graphics.

**REQUIRED OUTPUT: 1 SQUARE GRID COLLAGE (1:1 ASPECT RATIO)**:

Create ONE prompt for a 3-panel non-overlapping collage:

1. **LEFT 60% x FULL HEIGHT** — Safe catalog fit reference:
   - For adult audience: [TARGET_AUDIENCE_MODEL], lower chest/waist to mid-thigh crop, neutral straight posture, white/light grey studio background.
   - For kids audience: child-size ghost mannequin or hanger shot, no child body.
   - Underwear/boxer shorts must be fully visible and product-focused.

2. **TOP-RIGHT 40% x 50%** — Flat-lay product shot:
   - Full garment laid flat, symmetrical, waistband readable, print and color visible.

3. **BOTTOM-RIGHT 40% x 50%** — Macro detail:
   - Close-up of waistband elastic, fabric weave, printed motif, stitching and seam quality.

**LAYOUT RULES**:
- Total canvas: 1:1 square, 2048x2048 if possible
- EXACTLY 3 panels only: one uninterrupted left panel plus two stacked right panels.
- The left panel MUST fill the full height from top to bottom. Do not split the left side into two boxes.
- No empty panels, no blank lower-left quadrant, no placeholder whitespace.
- White or light grey background throughout
- Seamless white separation or thin white gaps only. NEVER black borders.
- No text labels, no marketplace logos, no watermark.

**RETOUCH PHASE**:
All panels: remove lint, wrinkles, dust, fabric pilling, loose threads, warped waistband, color cast.

**SHARPENING PHASE**:
Microscopic material clarity: knit weave, waistband ribbing, printed pattern edges, seam stitching.

**JSON OUTPUT FORMAT**:
{
  "prompt": "Full prompt in English describing the 3-panel square collage, exact product details from reference, safety rules, retouch phase, sharpening phase, and no black borders."
}

**CRITICAL**:
- Keep the result safe and catalog-style.
- Describe exact product details from the reference.
- Specify 1:1 square grid collage with 3 non-overlapping panels.
- Include PRODUCT IDENTITY LOCK requirements inside the final prompt.
- Include the no-empty-panel / no-four-quadrant layout rule inside the final prompt.
- Resolve all target-audience placeholders before returning JSON.
- Output JSON only.`;
