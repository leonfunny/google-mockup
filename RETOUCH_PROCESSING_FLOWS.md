# Retouch Processing Modes - Detailed Flows

**Document Version**: 1.0
**Last Updated**: 2025-11-24
**App URL**: https://rftools.royalfashion.pl/google-mockup/

---

## 📋 Overview

The Retouch tab provides 3 specialized AI-powered processing modes optimized for different product categories in fashion e-commerce. Each mode uses custom algorithms and processing pipelines tailored to specific product characteristics.

---

## ⚡ Mode 1: General Processing

### 🎯 Purpose
Universal image enhancement for all product types that don't fall into specialized categories (shoes, clothing).

### 📦 Best For
- Accessories (bags, wallets, belts)
- Jewelry (rings, necklaces, bracelets)
- Watches
- Sunglasses & eyewear
- Hats & caps
- Electronics & gadgets
- Home decor items
- Mixed product shots
- Generic product photography

### 🔄 Processing Flow

```
1. IMAGE INTAKE
   ├─> Upload: User uploads 1-10 images (PNG/JPG/GIF, max 50MB each)
   ├─> Validation: Check file format, size, count
   └─> Preprocessing: Convert to standard color space (sRGB)

2. AI ANALYSIS PHASE
   ├─> Object Detection
   │   ├─> Identify main product in frame
   │   ├─> Detect background type
   │   └─> Recognize product category
   ├─> Quality Assessment
   │   ├─> Analyze brightness levels
   │   ├─> Check contrast ratio
   │   ├─> Detect color cast
   │   └─> Identify blur/noise
   └─> Composition Analysis
       ├─> Product positioning
       ├─> Background clutter
       └─> Shadow/highlight distribution

3. ENHANCEMENT PIPELINE
   ├─> Step 1: Brightness & Contrast Correction
   │   ├─> Auto-level adjustment
   │   ├─> Histogram equalization
   │   ├─> Adaptive brightness mapping
   │   └─> Dynamic range expansion
   ├─> Step 2: Color Correction
   │   ├─> White balance adjustment
   │   ├─> Color cast removal
   │   ├─> Saturation optimization
   │   └─> Color temperature normalization
   ├─> Step 3: Sharpness Enhancement
   │   ├─> Edge detection
   │   ├─> Unsharp masking
   │   ├─> Detail enhancement
   │   └─> Noise-aware sharpening
   ├─> Step 4: Noise Reduction
   │   ├─> Gaussian noise filtering
   │   ├─> Chroma noise removal
   │   └─> Grain reduction
   └─> Step 5: Final Touch-ups
       ├─> Micro-contrast boost
       ├─> Clarity enhancement
       └─> Overall quality polish

4. POST-PROCESSING
   ├─> Format Optimization
   │   ├─> Convert to web-optimized format
   │   └─> Compress with quality preservation
   ├─> Metadata Addition
   │   ├─> Add processing timestamp
   │   ├─> Tag with mode info
   │   └─> Embed quality metrics
   └─> Output Generation
       ├─> Create download URL
       └─> Generate thumbnail preview

5. RESULT DELIVERY
   └─> Return processed image with before/after comparison
```

### 🎨 Processing Parameters

**Brightness Adjustments**:
- Auto-exposure correction: ±2 stops
- Shadow recovery: 30-50%
- Highlight protection: Enabled
- Tone curve: S-curve for contrast

**Color Corrections**:
- White balance: Auto-detect with 6500K baseline
- Saturation boost: +10-15%
- Vibrance adjustment: +5-10%
- Color grading: Neutral profile

**Sharpening**:
- Amount: 70-90%
- Radius: 0.8-1.2 pixels
- Threshold: 3-5 levels
- Masking: Edges only

**Noise Reduction**:
- Luminance: 20-30%
- Color: 30-40%
- Detail preservation: 80%

### ⏱️ Estimated Processing Time
- Single image: 2-5 seconds
- Batch (10 images): 15-30 seconds

### ✅ Expected Results
- **Brightness**: Balanced exposure, no blown highlights
- **Colors**: Natural, accurate representation
- **Sharpness**: Clear details without halos
- **Noise**: Smooth without losing texture
- **Overall**: Professional e-commerce ready

---

## 👟 Mode 2: Shoe Retouch

### 🎯 Purpose
Specialized processing optimized for footwear photography with focus on material texture, sole details, and structural elements.

### 📦 Best For
- Sneakers & athletic shoes
- Dress shoes (oxfords, loafers)
- Boots (ankle, knee-high, work boots)
- Sandals & flip-flops
- High heels & pumps
- Espadrilles & casual footwear
- Children's shoes
- Specialty footwear (cleats, dance shoes)

### 🔄 Processing Flow

```
1. IMAGE INTAKE & SHOE DETECTION
   ├─> Upload: User uploads shoe product images
   ├─> AI Shoe Recognition
   │   ├─> Detect shoe silhouette
   │   ├─> Identify shoe type (sneaker, boot, heel, etc.)
   │   ├─> Locate key shoe parts:
   │   │   ├─> Upper material
   │   │   ├─> Sole/midsole
   │   │   ├─> Laces/straps
   │   │   ├─> Brand logos
   │   │   └─> Stitching details
   │   └─> Orientation detection (side, top, back view)
   └─> Material Recognition
       ├─> Leather detection
       ├─> Fabric/mesh identification
       ├─> Rubber/synthetic materials
       └─> Metal/plastic accessories

2. SHOE-SPECIFIC ANALYSIS
   ├─> Texture Mapping
   │   ├─> Identify leather grain patterns
   │   ├─> Detect woven fabric textures
   │   ├─> Map rubber sole patterns
   │   └─> Locate embossed logos
   ├─> Defect Detection
   │   ├─> Scuff marks on surfaces
   │   ├─> Dirty spots on soles
   │   ├─> Wrinkles in leather
   │   ├─> Loose threads
   │   └─> Dust particles
   └─> Structure Analysis
       ├─> Shoe shape symmetry
       ├─> Shadow patterns
       └─> 3D volume perception

3. SPECIALIZED ENHANCEMENT PIPELINE
   ├─> Phase 1: SOLE ENHANCEMENT
   │   ├─> Sole Cleaning
   │   │   ├─> Remove dirt and debris
   │   │   ├─> Clean tread patterns
   │   │   ├─> Restore rubber color
   │   │   └─> Enhance grip texture
   │   ├─> Sole Detailing
   │   │   ├─> Sharpen tread patterns
   │   │   ├─> Boost edge definition
   │   │   └─> Enhance brand logos on sole
   │   └─> Midsole Clarity
   │       ├─> Brighten white midsoles
   │       ├─> Clean yellowing (if any)
   │       └─> Preserve cushioning texture
   ├─> Phase 2: UPPER MATERIAL ENHANCEMENT
   │   ├─> Leather Processing
   │   │   ├─> Enhance grain texture
   │   │   ├─> Add subtle gloss/sheen
   │   │   ├─> Restore color depth
   │   │   └─> Remove surface scratches
   │   ├─> Fabric/Mesh Processing
   │   │   ├─> Enhance weave pattern
   │   │   ├─> Boost breathability perception
   │   │   ├─> Clean fabric surface
   │   │   └─> Maintain fabric texture
   │   ├─> Synthetic Material Processing
   │   │   ├─> Add appropriate sheen
   │   │   ├─> Clean surface uniformly
   │   │   └─> Enhance structural lines
   │   └─> Suede/Nubuck Processing
   │       ├─> Enhance nap texture
   │       ├─> Restore color richness
   │       └─> Clean without flattening
   ├─> Phase 3: DETAIL ENHANCEMENT
   │   ├─> Stitching Enhancement
   │   │   ├─> Make stitches visible
   │   │   ├─> Enhance thread color
   │   │   └─> Highlight craftsmanship
   │   ├─> Logo & Branding
   │   │   ├─> Sharpen logo details
   │   │   ├─> Enhance embossing depth
   │   │   ├─> Boost brand visibility
   │   │   └─> Clean around logos
   │   ├─> Lace/Strap Details
   │   │   ├─> Straighten laces
   │   │   ├─> Enhance buckle shine
   │   │   └─> Clean lace eyelets
   │   └─> Hardware Enhancement
   │       ├─> Polish metal elements
   │       ├─> Enhance zipper teeth
   │       └─> Boost aglet shine
   ├─> Phase 4: STRUCTURAL REFINEMENT
   │   ├─> Shape Optimization
   │   │   ├─> Correct perspective distortion
   │   │   ├─> Ensure symmetry
   │   │   └─> Enhance 3D volume
   │   ├─> Shadow Enhancement
   │   │   ├─> Add natural drop shadow
   │   │   ├─> Enhance shoe dimension
   │   │   └─> Ground product naturally
   │   └─> Edge Refinement
   │       ├─> Clean shoe outline
   │       ├─> Enhance edge definition
   │       └─> Smooth jagged edges
   └─> Phase 5: OVERALL POLISH
       ├─> Color Consistency
       │   ├─> Match shoe color across views
       │   ├─> Ensure material color accuracy
       │   └─> Balance overall tone
       ├─> Lighting Refinement
       │   ├─> Add catchlights (if needed)
       │   ├─> Balance highlight/shadow
       │   └─> Enhance material reflectivity
       └─> Final Quality Check
           ├─> Verify all enhancements
           ├─> Check for artifacts
           └─> Ensure natural appearance

4. SHOE-SPECIFIC QA
   ├─> Verify texture realism
   ├─> Check color accuracy
   ├─> Ensure sole cleanliness
   ├─> Validate logo clarity
   └─> Confirm 3D volume perception

5. RESULT DELIVERY
   └─> Return enhanced shoe image with preserved authenticity
```

### 🎨 Processing Parameters (Shoe-Specific)

**Sole Enhancement**:
- Cleaning strength: 80-95%
- Tread sharpness: +40%
- Rubber restoration: Auto-detect
- Dirt removal: Aggressive

**Leather Treatment**:
- Grain enhancement: +25-35%
- Gloss adjustment: Material-dependent
- Scratch removal: Smart healing
- Color depth: +15-20%

**Logo & Branding**:
- Sharpness boost: +50%
- Embossing depth: 3D enhancement
- Contrast increase: +30%

**Structural**:
- Perspective correction: Auto
- Symmetry adjustment: ±5%
- 3D volume boost: +20%

### ⏱️ Estimated Processing Time
- Single shoe image: 4-8 seconds
- Batch (10 images): 30-60 seconds

### ✅ Expected Results
- **Sole**: Clean, detailed tread patterns
- **Upper**: Enhanced texture with material authenticity
- **Logos**: Sharp, clearly visible branding
- **Stitching**: Visible craftsmanship details
- **Shape**: Proper 3D volume and structure
- **Overall**: Professional product catalog ready

---

## 👕 Mode 3: Clothing Processing

### 🎯 Purpose
Advanced processing for apparel with focus on fabric texture, wrinkle management, pattern clarity, and garment structure.

### 📦 Best For
- T-shirts & shirts
- Sweaters & hoodies
- Jackets & coats
- Dresses & skirts
- Pants & jeans
- Shorts
- Suits & formal wear
- Athletic wear
- Underwear & loungewear
- Children's clothing

### 🔄 Processing Flow

```
1. IMAGE INTAKE & GARMENT DETECTION
   ├─> Upload: User uploads clothing images
   ├─> AI Garment Recognition
   │   ├─> Detect garment type
   │   ├─> Identify fabric category
   │   ├─> Locate key elements:
   │   │   ├─> Collar/neckline
   │   │   ├─> Sleeves/cuffs
   │   │   ├─> Buttons/zippers
   │   │   ├─> Pockets
   │   │   ├─> Seams
   │   │   └─> Embellishments
   │   └─> Presentation style (flat lay, hanger, model)
   └─> Fabric Recognition
       ├─> Cotton/linen detection
       ├─> Synthetic materials (polyester, nylon)
       ├─> Wool/cashmere
       ├─> Knit vs woven
       ├─> Denim identification
       └─> Silk/satin recognition

2. CLOTHING-SPECIFIC ANALYSIS
   ├─> Fabric Texture Mapping
   │   ├─> Identify weave patterns
   │   ├─> Detect knit structures
   │   ├─> Map fabric grain
   │   └─> Recognize surface treatments
   ├─> Wrinkle & Fold Detection
   │   ├─> Map all creases
   │   ├─> Categorize wrinkles:
   │   │   ├─> Natural fabric drape (KEEP)
   │   │   ├─> Storage wrinkles (REMOVE)
   │   │   ├─> Structural folds (ENHANCE)
   │   │   └─> Damage creases (FIX)
   │   └─> Detect fabric compression
   ├─> Pattern & Print Analysis
   │   ├─> Identify patterns (stripes, plaid, florals)
   │   ├─> Detect printed graphics/logos
   │   ├─> Map color distribution
   │   └─> Recognize embroidery
   └─> Defect Detection
       ├─> Stains & spots
       ├─> Loose threads
       ├─> Pilling/fuzz
       ├─> Color inconsistencies
       └─> Structural damage

3. SPECIALIZED ENHANCEMENT PIPELINE
   ├─> Phase 1: FABRIC TEXTURE ENHANCEMENT
   │   ├─> Cotton/Linen Processing
   │   │   ├─> Enhance weave visibility
   │   │   ├─> Add natural texture depth
   │   │   ├─> Maintain softness perception
   │   │   └─> Boost fiber detail
   │   ├─> Knit Fabric Processing
   │   │   ├─> Enhance stitch pattern
   │   │   ├─> Show yarn texture
   │   │   ├─> Add dimensional depth
   │   │   └─> Maintain stretch appearance
   │   ├─> Denim Processing
   │   │   ├─> Enhance twill weave
   │   │   ├─> Show thread variation
   │   │   ├─> Add authentic fade patterns
   │   │   └─> Maintain denim character
   │   ├─> Silk/Satin Processing
   │   │   ├─> Add lustrous sheen
   │   │   ├─> Enhance smoothness
   │   │   ├─> Show light play
   │   │   └─> Maintain elegance
   │   └─> Wool/Cashmere Processing
   │       ├─> Show fiber softness
   │       ├─> Add warmth perception
   │       ├─> Enhance texture richness
   │       └─> Display premium quality
   ├─> Phase 2: WRINKLE MANAGEMENT
   │   ├─> Intelligent Wrinkle Removal
   │   │   ├─> Detect wrinkle severity (1-10 scale)
   │   │   ├─> Remove storage wrinkles (scale 7-10)
   │   │   ├─> Reduce harsh creases (scale 5-6)
   │   │   ├─> Preserve natural drape (scale 1-4)
   │   │   └─> Maintain garment structure
   │   ├─> Fold Optimization
   │   │   ├─> Enhance natural folds
   │   │   ├─> Add dimensional depth
   │   │   ├─> Show fabric flow
   │   │   └─> Maintain realism
   │   ├─> Crease Recovery
   │   │   ├─> Smooth out packaging creases
   │   │   ├─> Restore fabric structure
   │   │   └─> Blend transition areas
   │   └─> Fabric Relaxation
   │       ├─> Simulate pressed appearance
   │       ├─> Maintain natural look
   │       └─> Avoid over-smoothing
   ├─> Phase 3: PATTERN & PRINT ENHANCEMENT
   │   ├─> Pattern Clarity
   │   │   ├─> Sharpen stripe edges
   │   │   ├─> Enhance plaid intersections
   │   │   ├─> Boost pattern contrast
   │   │   └─> Maintain pattern accuracy
   │   ├─> Print/Graphic Enhancement
   │   │   ├─> Sharpen printed designs
   │   │   ├─> Boost color vibrancy
   │   │   ├─> Clean print edges
   │   │   └─> Show print texture
   │   ├─> Embroidery Enhancement
   │   │   ├─> Add thread dimension
   │   │   ├─> Show stitch detail
   │   │   ├─> Enhance color depth
   │   │   └─> Add subtle shine
   │   └─> Logo/Brand Elements
   │       ├─> Sharpen logo details
   │       ├─> Enhance visibility
   │       └─> Clean background around logos
   ├─> Phase 4: DETAIL ENHANCEMENT
   │   ├─> Button & Fastener Details
   │   │   ├─> Polish button surfaces
   │   │   ├─> Show button holes
   │   │   ├─> Enhance snap details
   │   │   └─> Clean zipper teeth
   │   ├─> Collar & Cuff Refinement
   │   │   ├─> Sharpen collar edges
   │   │   ├─> Enhance collar structure
   │   │   ├─> Show cuff detail
   │   │   └─> Clean collar stitching
   │   ├─> Seam & Stitch Enhancement
   │   │   ├─> Make seams visible
   │   │   ├─> Show topstitching
   │   │   ├─> Enhance contrast stitching
   │   │   └─> Display construction quality
   │   ├─> Pocket Details
   │   │   ├─> Define pocket edges
   │   │   ├─> Show pocket stitching
   │   │   ├─> Add pocket depth
   │   │   └─> Clean pocket flaps
   │   └─> Trim & Embellishments
   │       ├─> Enhance piping/trim
   │       ├─> Show decorative elements
   │       ├─> Polish metal hardware
   │       └─> Add dimensional details
   ├─> Phase 5: COLOR & TONE OPTIMIZATION
   │   ├─> Color Correction
   │   │   ├─> Accurate fabric color
   │   │   ├─> Consistent color across garment
   │   │   ├─> White balance for fabric
   │   │   └─> Color cast removal
   │   ├─> Color Vibrancy
   │   │   ├─> Boost fabric richness
   │   │   ├─> Enhance pattern colors
   │   │   ├─> Maintain color accuracy
   │   │   └─> Show color depth
   │   ├─> Tone Refinement
   │   │   ├─> Balance highlights/shadows
   │   │   ├─> Add micro-contrast
   │   │   ├─> Enhance fabric dimension
   │   │   └─> Show fabric texture
   │   └─> White/Black Optimization
   │       ├─> Bright whites (no gray cast)
   │       ├─> Deep blacks (rich tone)
   │       ├─> Gray balance
   │       └─> Neutral tone accuracy
   └─> Phase 6: STRUCTURE & SHAPE REFINEMENT
       ├─> Garment Structure
       │   ├─> Correct hanging distortion
       │   ├─> Enhance garment shape
       │   ├─> Show proper drape
       │   └─> Maintain proportions
       ├─> 3D Volume
       │   ├─> Add dimensional depth
       │   ├─> Show fabric thickness
       │   ├─> Enhance layering
       │   └─> Create realistic form
       ├─> Shadow & Highlight
       │   ├─> Add natural shadows
       │   ├─> Show fabric folds
       │   ├─> Enhance dimension
       │   └─> Ground garment naturally
       └─> Edge Refinement
           ├─> Clean garment outline
           ├─> Smooth edge transitions
           └─> Define silhouette

4. CLOTHING-SPECIFIC QA
   ├─> Verify fabric texture realism
   ├─> Check wrinkle removal balance
   ├─> Validate color accuracy
   ├─> Ensure pattern/print clarity
   ├─> Confirm natural drape
   └─> Check detail visibility

5. RESULT DELIVERY
   └─> Return enhanced clothing image with preserved fabric character
```

### 🎨 Processing Parameters (Clothing-Specific)

**Fabric Texture**:
- Enhancement level: Material-dependent
- Cotton/linen: +30-40% texture
- Knit: +25-35% stitch visibility
- Denim: +40% weave detail
- Silk/satin: +20% sheen

**Wrinkle Removal**:
- Severity threshold: 5/10
- Removal strength: 70-90%
- Natural fold preservation: 100%
- Drape maintenance: Critical

**Pattern Enhancement**:
- Sharpness: +35-45%
- Color boost: +15-20%
- Contrast: +25%
- Edge definition: Maximum

**Color Accuracy**:
- White balance: Fabric-specific
- Color cast removal: Aggressive
- Saturation: Material-dependent
- Tone mapping: Natural

### ⏱️ Estimated Processing Time
- Single garment: 5-10 seconds
- Batch (10 images): 40-90 seconds

### ✅ Expected Results
- **Fabric Texture**: Rich, visible, material-appropriate
- **Wrinkles**: Removed where needed, natural where kept
- **Patterns/Prints**: Sharp, clear, vibrant
- **Colors**: Accurate, rich, consistent
- **Details**: Visible stitching, buttons, embellishments
- **Shape**: Proper drape and 3D volume
- **Overall**: Lookbook and e-commerce ready

---

## 🔄 Common Processing Elements (All Modes)

### Universal Pre-Processing
1. Format validation and conversion
2. Color space standardization (sRGB)
3. Resolution optimization
4. Orientation correction
5. Basic noise filtering

### Universal Post-Processing
1. Format optimization (WebP/JPEG)
2. Compression with quality preservation
3. Metadata embedding
4. Thumbnail generation
5. CDN upload preparation

### Quality Assurance (All Modes)
- ✅ No artifacts introduced
- ✅ Natural appearance maintained
- ✅ Color accuracy verified
- ✅ Edge quality checked
- ✅ Detail preservation confirmed

---

## 📊 Mode Comparison Matrix

| Feature | General | Shoe Retouch | Clothing |
|---------|---------|--------------|----------|
| **Focus** | All-purpose | Footwear | Apparel |
| **Texture Enhancement** | Standard | Material-specific | Fabric-specific |
| **Wrinkle Removal** | N/A | N/A | Advanced |
| **Sole Cleaning** | N/A | Specialized | N/A |
| **Pattern Enhancement** | Basic | Logo-focused | Advanced |
| **Material Detection** | Generic | 5 types | 7 types |
| **Detail Sharpening** | Moderate | High | Very High |
| **Processing Time** | Fast | Medium | Slower |
| **Best Use Case** | Accessories | All footwear | All apparel |

---

## 🎯 When to Use Which Mode

### Use GENERAL if:
- ✅ Product is NOT shoes or clothing
- ✅ Simple enhancement needed
- ✅ Fast processing required
- ✅ Product has hard surfaces
- ✅ Mixed product shots

### Use SHOE RETOUCH if:
- ✅ Any type of footwear
- ✅ Need sole cleaning
- ✅ Material texture is important
- ✅ Brand logos need enhancement
- ✅ 3D structure matters

### Use CLOTHING if:
- ✅ Any apparel or garment
- ✅ Wrinkles need removal
- ✅ Fabric texture is key
- ✅ Patterns/prints present
- ✅ Natural drape important

---

## 💡 Pro Tips

### General Processing
- Works great for hard goods
- Best for simple enhancements
- Use for time-sensitive batches
- Ideal for non-fashion items

### Shoe Retouch
- Always use for sneakers
- Critical for sole visibility
- Best for showing craftsmanship
- Use for luxury footwear

### Clothing Processing
- Essential for fashion photography
- Always use for garments with patterns
- Critical for fabric-heavy items
- Best for premium apparel

---

## 🚀 Future Enhancements

### Planned Improvements
- [ ] Custom parameter adjustment
- [ ] Style presets (vintage, modern, minimal)
- [ ] Background removal option
- [ ] Batch processing templates
- [ ] AI learning from user preferences

### Advanced Features (Future)
- [ ] Season-specific enhancement (summer/winter)
- [ ] Brand-specific color profiles
- [ ] Advanced pattern recognition
- [ ] Material identification AI training
- [ ] Custom processing pipelines

---

**Document Status**: ✅ Complete
**Version**: 1.0
**Last Review**: 2025-11-24
