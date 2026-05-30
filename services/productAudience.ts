export type ProductAudience = 'female' | 'male' | 'kids';

export const DEFAULT_PRODUCT_AUDIENCE: ProductAudience = 'female';

export const PRODUCT_AUDIENCE_OPTIONS: Array<{
  value: ProductAudience;
  labelVi: string;
  labelEn: string;
  descriptionVi: string;
}> = [
  {
    value: 'female',
    labelVi: 'Nữ',
    labelEn: 'Women',
    descriptionVi: 'Mặc định cho sản phẩm nữ',
  },
  {
    value: 'male',
    labelVi: 'Nam',
    labelEn: 'Men',
    descriptionVi: 'Người mẫu / styling nam',
  },
  {
    value: 'kids',
    labelVi: 'Trẻ con',
    labelEn: 'Kids',
    descriptionVi: 'Sản phẩm trẻ em',
  },
];

export const AUDIENCE_PROMPT_PROFILES: Record<ProductAudience, {
  promptLabel: string;
  modelLabel: string;
  legsLabel: string;
  handsLabel: string;
  clothingLabel: string;
  beltLabel: string;
  modelInstruction: string;
  styleInstruction: string;
}> = {
  female: {
    promptLabel: "women's / female adult",
    modelLabel: 'adult female model',
    legsLabel: 'adult female legs/feet',
    handsLabel: 'adult female hands',
    clothingLabel: 'adult female model wearing the garment',
    beltLabel: 'adult female model wearing the belt',
    modelInstruction: 'Use an adult female model, female legs, or female hands whenever a visible wearer/model is required.',
    styleInstruction: 'Styling can be feminine, elegant, and beauty-oriented, but keep the product as the focal point.',
  },
  male: {
    promptLabel: "men's / male adult",
    modelLabel: 'adult male model',
    legsLabel: 'adult male legs/feet',
    handsLabel: 'adult male hands',
    clothingLabel: 'adult male model wearing the garment',
    beltLabel: 'adult male model wearing the belt',
    modelInstruction: 'Use an adult male model, male legs, or male hands whenever a visible wearer/model is required.',
    styleInstruction: 'Styling should be masculine or clean neutral, with confident but natural e-commerce poses.',
  },
  kids: {
    promptLabel: "children's / kids",
    modelLabel: 'child model or child mannequin',
    legsLabel: "child legs/feet",
    handsLabel: "child hands",
    clothingLabel: 'child model or child mannequin wearing the garment',
    beltLabel: 'child model or child mannequin wearing the belt',
    modelInstruction: "Use a child-appropriate presentation whenever a visible wearer/model is required. For footwear, crop to children's legs/feet; for clothing, use a child model or child mannequin.",
    styleInstruction: 'Keep poses age-appropriate and non-fashion-sensual. Do not use adult styling, adult makeup, mature body emphasis, or romantic/editorial poses.',
  },
};

export const getProductAudienceOption = (audience?: ProductAudience) => {
  return PRODUCT_AUDIENCE_OPTIONS.find(option => option.value === audience)
    ?? PRODUCT_AUDIENCE_OPTIONS.find(option => option.value === DEFAULT_PRODUCT_AUDIENCE)!;
};

export const getProductAudienceSubject = (
  audience?: ProductAudience,
  subject: string = 'product'
): string => {
  const profile = AUDIENCE_PROMPT_PROFILES[audience ?? DEFAULT_PRODUCT_AUDIENCE];
  return `${profile.promptLabel} ${subject}`;
};

export const getProductAudiencePromptProfile = (
  audience?: ProductAudience
) => AUDIENCE_PROMPT_PROFILES[audience ?? DEFAULT_PRODUCT_AUDIENCE];

export const buildProductAudienceInstruction = (
  audience?: ProductAudience,
  subject: string = 'product'
): string => {
  const profile = AUDIENCE_PROMPT_PROFILES[audience ?? DEFAULT_PRODUCT_AUDIENCE];

  return `MANDATORY TARGET AUDIENCE OVERRIDE:
- Target audience for this ${subject}: ${profile.promptLabel}.
- Visible model/wearer: ${profile.modelLabel}.
- Footwear crop: ${profile.legsLabel}.
- Hand detail crop: ${profile.handsLabel}.
- Clothing wearer phrase: ${profile.clothingLabel}.
- Belt wearer phrase: ${profile.beltLabel}.
- ${profile.modelInstruction}
- ${profile.styleInstruction}
- Replace placeholders like [TARGET_AUDIENCE_MODEL], [TARGET_AUDIENCE_LEGS], [TARGET_AUDIENCE_CLOTHING_MODEL], [TARGET_AUDIENCE_BELT_MODEL], or [GENDER] with the audience above.
- If any later instruction, example, or inferred product analysis conflicts with this target audience, this override wins. Do not default to female unless target audience is female.
- Preserve the exact product design, color, material, proportions, and details from the reference images.`;
};

export const applyProductAudiencePlaceholders = (
  prompt: string,
  audience?: ProductAudience
): string => {
  const profile = getProductAudiencePromptProfile(audience);

  return prompt
    .replace(/\[TARGET_AUDIENCE_MODEL\]/g, profile.modelLabel)
    .replace(/\[TARGET_AUDIENCE_LEGS\]/g, profile.legsLabel)
    .replace(/\[TARGET_AUDIENCE_HANDS\]/g, profile.handsLabel)
    .replace(/\[TARGET_AUDIENCE_CLOTHING_MODEL\]/g, profile.clothingLabel)
    .replace(/\[TARGET_AUDIENCE_BELT_MODEL\]/g, profile.beltLabel)
    .replace(/\[GENDER\]/g, profile.modelLabel);
};

export const withProductAudienceInstruction = (
  prompt: string,
  audience?: ProductAudience,
  subject: string = 'product'
): string => {
  const resolvedPrompt = applyProductAudiencePlaceholders(prompt, audience);

  return `${buildProductAudienceInstruction(audience, subject)}

${resolvedPrompt}`;
};
