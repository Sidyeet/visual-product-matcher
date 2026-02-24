/**
 * Visual Product Matcher — Hybrid Similarity Engine v6
 *
 * Problem solved: CLIP cosine similarity is dominated by visual STYLE
 * (dark background, studio lighting, tech aesthetic) rather than object TYPE.
 * A drone and a monitor both look "dark and techy" — CLIP gives them 61% similarity.
 *
 * Solution architecture:
 * ┌─────────────────────────────────────────────────────────────────┐
 * │ 1. Infer coarse OBJECT TYPE from query (URL/filename keywords)  │
 * │ 2. Infer coarse OBJECT TYPE from each product's tags            │
 * │ 3. Apply INCOMPATIBILITY MULTIPLIER to CLIP cosine              │
 * │    (drone ↔ monitor → ×0.12, racket ↔ speaker → ×0.08)         │
 * │ 4. Calibrate cosine: (raw - 0.25) / 0.55  → remove style floor │
 * │ 5. Rebalanced weights: 0.55 CLIP×compat + 0.25 type-match       │
 * │    + 0.15 tag + 0.05 category                                   │
 * │ 6. Embedding-distance deduplication (cosine > 0.96 → keep one) │
 * └─────────────────────────────────────────────────────────────────┘
 */

/* ─────────────────────────────────────────────────────────────────────────
 * OBJECT TYPE DEFINITIONS
 * Fine-grained visual types, coarser than category, based on actual object
 * ───────────────────────────────────────────────────────────────────────── */
const OBJECT_TYPES = {
    // ── Sports ──
    racket_sport: ["tennis", "racket", "racquet", "badminton", "squash", "pickleball"],
    ball_sport: ["football", "soccer", "basketball", "volleyball", "baseball", "rugby"],
    gym_weights: ["dumbbell", "barbell", "kettlebell", "weight", "strength", "bench"],
    yoga_mat: ["yoga", "mat", "pilates", "meditation", "exercise mat"],
    cycling_gear: ["cycling", "bicycle", "bike", "helmet", "spin"],
    jump_rope: ["jump-rope", "jump rope", "skipping", "cardio rope"],
    // ── Electronics — subdivided ──
    flying_drone: ["drone", "dji", "quadcopter", "uav", "aerial", "multirotor"],
    display_screen: ["monitor", "display", "screen", "ultrawide", "curved monitor", "gaming monitor"],
    laptop_computer: ["laptop", "macbook", "notebook", "computer", "ultrabook"],
    tablet: ["tablet", "ipad", "surface", "e-reader"],
    smartphone: ["phone", "iphone", "samsung", "smartphone", "mobile", "android"],
    smartwatch: ["smartwatch", "smart watch", "fitbit", "garmin", "apple watch"],
    audio_headphone: ["headphone", "earphone", "earbuds", "airpods", "noise-cancelling"],
    audio_speaker: ["speaker", "soundbar", "bluetooth speaker", "bose", "jbl"],
    dslr_camera: ["camera", "dslr", "mirrorless", "action camera", "gopro", "4k camera"],
    gaming_peripheral: ["keyboard", "gaming mouse", "mechanical", "rgb keyboard", "controller"],
    charging_device: ["charger", "powerbank", "charging pad", "wireless charger"],
    storage_device: ["ssd", "hard drive", "flash drive", "sd card", "portable ssd"],
    microphone: ["microphone", "mic", "podcast mic", "studio mic"],
    projector: ["projector", "beamer", "mini projector"],
    security_camera: ["security camera", "cctv", "doorbell camera", "surveillance"],
    air_quality: ["air purifier", "purifier", "humidifier", "air quality"],
    power_bank: ["power bank", "powerbank", "20000mah", "10000mah", "portable charger"],
    // ── Fashion — subdivided ──
    footwear: ["shoe", "sneaker", "boot", "sandal", "loafer", "slipper"],
    handbag: ["handbag", "tote", "crossbody", "purse", "clutch"],
    backpack: ["backpack", "rucksack", "school bag", "daypack"],
    wallet: ["wallet", "card holder", "billfold"],
    sunglasses: ["sunglasses", "shades", "aviator", "wayfarer"],
    jewelry: ["necklace", "bracelet", "earring", "ring", "jewelry", "chain"],
    fashion_watch: ["wristwatch", "analog watch", "luxury watch", "timepiece"],
    hat: ["hat", "cap", "beanie", "snapback", "bucket hat"],
    outerwear: ["jacket", "coat", "blazer", "hoodie", "puffer"],
    // ── Home & Kitchen — subdivided ──
    coffee_maker: ["coffee maker", "espresso", "french press", "aeropress", "moka", "drip coffee", "pour over"],
    kettle: ["kettle", "electric kettle", "tea kettle"],
    cookware: ["skillet", "pan", "pot", "dutch oven", "wok", "cast iron", "cookware"],
    blender: ["blender", "mixer", "juicer", "food processor"],
    candle: ["candle", "diffuser", "aroma", "incense", "scent"],
    plant: ["plant", "succulent", "monstera", "cactus", "ceramic pot", "plant pot"],
    blanket: ["blanket", "throw", "linen blanket", "knit blanket"],
    cutting_board: ["cutting board", "bamboo board", "wooden board"],
    water_bottle_home: ["water bottle", "stainless bottle", "insulated bottle", "mug", "tumbler"],
    wall_art: ["wall art", "art print", "canvas print", "poster", "wall decor"],
    // ── Beauty — subdivided ──
    skincare: ["serum", "moisturizer", "cream", "cleanser", "toner", "face wash", "spf"],
    makeup_face: ["lipstick", "mascara", "foundation", "concealer", "blush", "lip gloss"],
    makeup_eye: ["eyeshadow", "eyeliner", "eye pencil", "eyebrow", "highlighter"],
    haircare: ["shampoo", "conditioner", "hair oil", "hair mask", "hair serum"],
    hair_tool: ["hair dryer", "blow dryer", "straightener", "curling iron"],
    perfume_beauty: ["perfume", "eau de parfum", "cologne", "body mist", "fragrance"],
    face_tool: ["jade roller", "gua sha", "face roller", "face massager"],
    // ── Books ──
    book: ["book", "novel", "paperback", "hardcover", "reading", "literature",
        "self-help", "self help", "atomic habits", "sapiens", "stoicism"],
};

/* Build a flat lookup: keyword → object type */
const KW_TO_TYPE = {};
for (const [type, kws] of Object.entries(OBJECT_TYPES)) {
    for (const kw of kws) KW_TO_TYPE[kw] = type;
}

/* ─────────────────────────────────────────────────────────────────────────
 * INCOMPATIBILITY MATRIX
 *
 * Multiplier applied to the CLIP cosine when object types differ.
 * 1.0 = perfectly compatible (same type)
 * 0.08–0.20 = visually incompatible
 * 0.30–0.50 = somewhat related (e.g. camera ↔ drone)
 * Anything not listed: 0.45 (mild penalty for unknown cross-type)
 *
 * Only list asymmetric relationships; lookup is symmetric.
 * ───────────────────────────────────────────────────────────────────────── */
const _COMPAT = {
    // Sports vs Electronics — very incompatible
    racket_sport: { display_screen: 0.06, laptop_computer: 0.06, tablet: 0.06, smartphone: 0.06, smartwatch: 0.08, audio_headphone: 0.08, audio_speaker: 0.08, flying_drone: 0.08, gaming_peripheral: 0.08, dslr_camera: 0.15, security_camera: 0.10, projector: 0.06, storage_device: 0.06, charging_device: 0.06, power_bank: 0.06, microphone: 0.08, candle: 0.10, blanket: 0.10, cookware: 0.08, coffee_maker: 0.08, kettle: 0.08, wall_art: 0.15, book: 0.15, skincare: 0.10, makeup_face: 0.10, hair_tool: 0.10, perfume_beauty: 0.10 },
    ball_sport: { display_screen: 0.06, laptop_computer: 0.06, tablet: 0.06, smartphone: 0.08, smartwatch: 0.10, audio_headphone: 0.10, audio_speaker: 0.08, flying_drone: 0.10, gaming_peripheral: 0.08, cookware: 0.10, candle: 0.10, blanket: 0.10, book: 0.20 },
    yoga_mat: { display_screen: 0.06, laptop_computer: 0.08, flying_drone: 0.08, audio_speaker: 0.10, cookware: 0.08, candle: 0.25, blanket: 0.20 },
    gym_weights: { display_screen: 0.06, laptop_computer: 0.08, flying_drone: 0.08, audio_speaker: 0.08, cookware: 0.06, candle: 0.08, wall_art: 0.10, book: 0.15 },

    // Drone vs everything non-drone
    flying_drone: { display_screen: 0.12, laptop_computer: 0.12, tablet: 0.15, smartphone: 0.12, smartwatch: 0.08, audio_headphone: 0.08, audio_speaker: 0.08, gaming_peripheral: 0.15, dslr_camera: 0.50, storage_device: 0.10, charging_device: 0.08, power_bank: 0.08, projector: 0.15, security_camera: 0.40, cookware: 0.05, candle: 0.05, blanket: 0.05, wall_art: 0.10, book: 0.08, skincare: 0.06, makeup_face: 0.06, footwear: 0.08, handbag: 0.08 },

    // Audio speaker vs non-audio
    audio_speaker: { display_screen: 0.20, laptop_computer: 0.18, tablet: 0.20, smartphone: 0.18, smartwatch: 0.12, flying_drone: 0.08, gaming_peripheral: 0.18, dslr_camera: 0.15, projector: 0.20, security_camera: 0.15, cookware: 0.06, candle: 0.10, blanket: 0.10, wall_art: 0.12, book: 0.15, skincare: 0.08, makeup_face: 0.06, footwear: 0.08, handbag: 0.10 },
    audio_headphone: { display_screen: 0.20, laptop_computer: 0.20, tablet: 0.20, smartphone: 0.22, smartwatch: 0.18, flying_drone: 0.08, gaming_peripheral: 0.22, dslr_camera: 0.15, cookware: 0.06, candle: 0.10, blanket: 0.10, book: 0.15, skincare: 0.08, footwear: 0.08 },

    // Display vs non-display
    display_screen: { audio_speaker: 0.20, audio_headphone: 0.20, flying_drone: 0.12, dslr_camera: 0.20, smartwatch: 0.22, smartphone: 0.25, tablet: 0.35, cookware: 0.05, candle: 0.05, blanket: 0.05, yoga_mat: 0.05, racket_sport: 0.06, ball_sport: 0.06, wall_art: 0.25, book: 0.12, skincare: 0.06, perfume_beauty: 0.06, footwear: 0.08 },

    // Laptop vs non-laptop
    laptop_computer: { audio_speaker: 0.18, audio_headphone: 0.20, flying_drone: 0.12, dslr_camera: 0.18, cookware: 0.05, candle: 0.05, blanket: 0.05, yoga_mat: 0.06, racket_sport: 0.06, wall_art: 0.15, footwear: 0.08, skincare: 0.06 },

    // Tablet — slightly more permissive (rectangular, visual overlap with books/screens)
    tablet: { flying_drone: 0.15, audio_speaker: 0.20, audio_headphone: 0.20, cookware: 0.06, candle: 0.06, yoga_mat: 0.06, racket_sport: 0.06, wall_art: 0.30, book: 0.30 },

    // Camera — somewhat compatible with drone (both capture gear)
    dslr_camera: { flying_drone: 0.50, display_screen: 0.20, audio_speaker: 0.15, audio_headphone: 0.15, cookware: 0.06, blanket: 0.06, yoga_mat: 0.06, racket_sport: 0.10, book: 0.12 },

    // Kitchen vs Electronics
    cookware: { display_screen: 0.05, laptop_computer: 0.05, flying_drone: 0.05, audio_speaker: 0.06, gaming_peripheral: 0.05, dslr_camera: 0.06, racket_sport: 0.08, blender: 0.60, coffee_maker: 0.55 },
    coffee_maker: { display_screen: 0.06, laptop_computer: 0.06, flying_drone: 0.05, audio_speaker: 0.06, gaming_peripheral: 0.05, racket_sport: 0.08, cookware: 0.55 },

    // Books vs everything physical
    book: { flying_drone: 0.08, display_screen: 0.12, laptop_computer: 0.15, audio_speaker: 0.15, audio_headphone: 0.15, cookware: 0.10, candle: 0.20, racket_sport: 0.15 },

    // Smartwatch — small device, somewhat similar to phones but not sport
    smartwatch: { flying_drone: 0.08, display_screen: 0.22, audio_speaker: 0.12, audio_headphone: 0.18, racket_sport: 0.08, cookware: 0.06, candle: 0.08, blanket: 0.06 },
};

function getCompatibility(typeA, typeB) {
    if (!typeA || !typeB || typeA === "unknown" || typeB === "unknown") return 1.0;
    if (typeA === typeB) return 1.0;
    const val = (_COMPAT[typeA]?.[typeB]) ?? (_COMPAT[typeB]?.[typeA]);
    return val ?? 0.45; // default mild penalty for unspecified cross-type
}

/* ─────────────────────────────────────────────────────────────────────────
 * inferObjectType — from tag array or raw text
 * ───────────────────────────────────────────────────────────────────────── */
function inferObjectType(tagsOrText) {
    const text = Array.isArray(tagsOrText)
        ? tagsOrText.join(" ").toLowerCase()
        : String(tagsOrText).toLowerCase();

    // Match longest keyword first to avoid partial mismatches
    const sortedKws = Object.keys(KW_TO_TYPE).sort((a, b) => b.length - a.length);
    for (const kw of sortedKws) {
        if (text.includes(kw)) return KW_TO_TYPE[kw];
    }
    return "unknown";
}

/* ─────────────────────────────────────────────────────────────────────────
 * KEYWORD → { semanticTags[], category } MAP
 * Used for query profiling from URL / filename
 * ───────────────────────────────────────────────────────────────────────── */
const KEYWORD_MAP = [
    // Electronics
    { kw: ["headphone", "earphone", "earbuds", "airpods"], tags: ["audio", "headphones", "wireless", "music", "noise-cancelling"], cat: "Electronics" },
    { kw: ["speaker", "bluetooth speaker", "soundbar", "jbl", "bose"], tags: ["audio", "speaker", "music", "portable", "bluetooth"], cat: "Electronics" },
    { kw: ["keyboard", "mechanical keyboard"], tags: ["keyboard", "gaming", "mechanical", "rgb", "tech"], cat: "Electronics" },
    { kw: ["gaming mouse", "mouse", "trackpad"], tags: ["mouse", "gaming", "wireless", "tech"], cat: "Electronics" },
    { kw: ["laptop", "macbook", "notebook"], tags: ["laptop", "computer", "tech", "portable", "slim", "premium"], cat: "Electronics" },
    { kw: ["monitor", "display", "screen", "ultrawide"], tags: ["monitor", "display", "tech", "ultrawide"], cat: "Electronics" },
    { kw: ["tablet", "ipad", "surface"], tags: ["tablet", "portable", "tech"], cat: "Electronics" },
    { kw: ["iphone", "samsung phone", "smartphone", "mobile phone"], tags: ["phone", "mobile", "tech"], cat: "Electronics" },
    { kw: ["smartwatch", "smart watch", "fitbit", "garmin"], tags: ["watch", "smart", "fitness", "wearable", "tech"], cat: "Electronics" },
    { kw: ["camera", "dslr", "mirrorless", "action camera", "gopro"], tags: ["camera", "4k", "action", "outdoor", "video"], cat: "Electronics" },
    { kw: ["drone", "dji", "quadcopter"], tags: ["drone", "camera", "tech", "outdoor"], cat: "Electronics" },
    { kw: ["microphone", "podcast mic"], tags: ["microphone", "recording", "studio", "tech"], cat: "Electronics" },
    { kw: ["wireless charger", "powerbank", "charging pad"], tags: ["charging", "wireless", "tech"], cat: "Electronics" },
    { kw: ["vr headset", "virtual reality", "oculus"], tags: ["gaming", "tech"], cat: "Electronics" },
    { kw: ["ssd", "portable ssd", "hard drive"], tags: ["portable", "tech"], cat: "Electronics" },
    { kw: ["projector", "mini projector"], tags: ["tech", "portable"], cat: "Electronics" },
    { kw: ["security camera", "smart camera"], tags: ["camera", "tech"], cat: "Electronics" },
    // Fashion
    { kw: ["sneaker", "running shoe", "loafer", "boot", "sandal"], tags: ["shoes", "footwear", "fashion", "casual"], cat: "Fashion" },
    { kw: ["leather jacket", "puffer jacket", "blazer", "hoodie"], tags: ["jacket", "fashion", "casual", "outerwear"], cat: "Fashion" },
    { kw: ["handbag", "tote bag", "crossbody bag"], tags: ["bag", "fashion", "leather", "accessory"], cat: "Fashion" },
    { kw: ["backpack", "rucksack"], tags: ["backpack", "bag", "fashion", "casual"], cat: "Fashion" },
    { kw: ["wallet", "card holder"], tags: ["wallet", "leather", "fashion", "accessory"], cat: "Fashion" },
    { kw: ["dress", "gown", "sundress"], tags: ["fashion", "elegant", "casual"], cat: "Fashion" },
    { kw: ["denim jeans", "cargo pants", "trousers"], tags: ["fashion", "casual", "denim"], cat: "Fashion" },
    { kw: ["baseball cap", "bucket hat", "beanie"], tags: ["hat", "fashion", "casual", "accessory"], cat: "Fashion" },
    { kw: ["sunglasses", "aviator glasses"], tags: ["sunglasses", "fashion", "accessory"], cat: "Fashion" },
    { kw: ["necklace", "bracelet", "earring", "ring", "jewelry"], tags: ["jewelry", "accessory", "fashion", "elegant"], cat: "Fashion" },
    { kw: ["wristwatch", "analog watch", "luxury watch", "timepiece"], tags: ["watch", "leather", "fashion", "accessory", "classic"], cat: "Fashion" },
    { kw: ["perfume", "cologne", "fragrance spray"], tags: ["perfume", "fragrance", "luxury"], cat: "Fashion" },
    // Home & Kitchen
    { kw: ["espresso machine", "coffee maker", "french press", "pour over", "moka"], tags: ["coffee", "brewing", "kitchen", "home"], cat: "Home & Kitchen" },
    { kw: ["electric kettle", "tea kettle"], tags: ["kettle", "electric", "kitchen", "tea", "coffee"], cat: "Home & Kitchen" },
    { kw: ["blender", "stand mixer", "food processor", "juicer"], tags: ["blender", "kitchen", "cooking"], cat: "Home & Kitchen" },
    { kw: ["cast iron skillet", "frying pan", "dutch oven", "wok"], tags: ["skillet", "cast-iron", "cooking", "kitchen", "cookware"], cat: "Home & Kitchen" },
    { kw: ["scented candle", "soy candle"], tags: ["candle", "scented", "home", "decor", "relaxing"], cat: "Home & Kitchen" },
    { kw: ["diffuser", "aroma diffuser"], tags: ["diffuser", "aroma", "home", "relaxing", "wellness"], cat: "Home & Kitchen" },
    { kw: ["plant pot", "ceramic pot", "monstera", "succulent"], tags: ["plant", "pot", "ceramic", "home", "decor"], cat: "Home & Kitchen" },
    { kw: ["throw blanket", "linen blanket"], tags: ["blanket", "linen", "home", "cozy", "decor", "soft"], cat: "Home & Kitchen" },
    { kw: ["cutting board", "bamboo board"], tags: ["cutting-board", "bamboo", "kitchen", "eco-friendly", "cooking"], cat: "Home & Kitchen" },
    { kw: ["water bottle", "stainless bottle"], tags: ["bottle", "water", "stainless-steel", "portable"], cat: "Home & Kitchen" },
    { kw: ["wall art", "art print", "canvas print"], tags: ["art", "print", "wall", "home", "decor", "minimalist"], cat: "Home & Kitchen" },
    { kw: ["mug", "coffee mug", "tumbler"], tags: ["coffee", "kitchen", "home"], cat: "Home & Kitchen" },
    // Sports
    { kw: ["tennis racket", "tennis racquet", "badminton racket", "squash racket"], tags: ["tennis", "racket", "sports", "outdoor", "professional"], cat: "Sports" },
    { kw: ["tennis", "racket", "racquet", "badminton", "squash"], tags: ["tennis", "racket", "sports", "outdoor"], cat: "Sports" },
    { kw: ["yoga mat", "pilates mat", "exercise mat"], tags: ["yoga", "mat", "fitness", "exercise", "sports", "wellness"], cat: "Sports" },
    { kw: ["dumbbell", "barbell", "kettlebell"], tags: ["dumbbell", "fitness", "weight", "sports", "gym", "strength"], cat: "Sports" },
    { kw: ["cycling helmet", "bike helmet"], tags: ["helmet", "cycling", "safety", "sports", "outdoor"], cat: "Sports" },
    { kw: ["gym gloves", "lifting gloves"], tags: ["gloves", "gym", "fitness", "sports", "grip"], cat: "Sports" },
    { kw: ["jump rope", "skipping rope"], tags: ["jump-rope", "cardio", "sports", "fitness", "portable"], cat: "Sports" },
    { kw: ["resistance band", "exercise band"], tags: ["resistance-band", "fitness", "sports", "exercise", "portable"], cat: "Sports" },
    { kw: ["foam roller", "massage roller"], tags: ["foam-roller", "recovery", "fitness", "sports", "massage"], cat: "Sports" },
    { kw: ["soccer ball", "football", "basketball", "volleyball"], tags: ["sports", "outdoor", "fitness"], cat: "Sports" },
    { kw: ["boxing gloves", "punching bag", "muay thai"], tags: ["gloves", "gym", "fitness", "sports", "grip"], cat: "Sports" },
    { kw: ["gym", "workout", "fitness", "exercise", "training", "sport"], tags: ["sports", "fitness", "exercise"], cat: "Sports" },
    // Beauty
    { kw: ["lipstick", "lip liner", "lip gloss", "lip balm"], tags: ["makeup", "cosmetics", "beauty", "face", "lips"], cat: "Beauty" },
    { kw: ["mascara", "eyeliner", "eyebrow pencil"], tags: ["makeup", "cosmetics", "beauty", "face"], cat: "Beauty" },
    { kw: ["foundation", "concealer", "bb cream"], tags: ["makeup", "cosmetics", "beauty", "face"], cat: "Beauty" },
    { kw: ["eyeshadow palette", "blush palette"], tags: ["eyeshadow", "palette", "makeup", "beauty"], cat: "Beauty" },
    { kw: ["face serum", "vitamin c serum", "retinol"], tags: ["serum", "skincare", "beauty", "facial", "premium"], cat: "Beauty" },
    { kw: ["moisturizer", "face cream", "night cream"], tags: ["serum", "moisturizer", "skincare", "beauty", "facial"], cat: "Beauty" },
    { kw: ["face wash", "micellar water", "toner", "cleanser"], tags: ["skincare", "beauty", "facial"], cat: "Beauty" },
    { kw: ["hair dryer", "blow dryer", "hair straightener"], tags: ["hair", "electric", "beauty", "hair-care", "tech"], cat: "Beauty" },
    { kw: ["shampoo", "conditioner", "hair mask", "hair oil"], tags: ["hair", "beauty", "hair-care", "organic"], cat: "Beauty" },
    { kw: ["perfume", "eau de parfum", "body mist"], tags: ["perfume", "fragrance", "beauty", "luxury", "floral"], cat: "Beauty" },
    { kw: ["face mask", "sheet mask", "clay mask"], tags: ["face-mask", "skincare", "beauty", "detox"], cat: "Beauty" },
    { kw: ["jade roller", "gua sha", "face roller"], tags: ["beauty", "skincare", "wellness", "natural"], cat: "Beauty" },
    { kw: ["sunscreen", "spf", "sun cream"], tags: ["sunscreen", "skincare", "beauty", "protection"], cat: "Beauty" },
    // Books
    { kw: ["atomic habits", "self help", "self-help", "productivity", "mindset", "discipline"], tags: ["book", "self-help", "habits", "reading"], cat: "Books" },
    { kw: ["zero to one", "startup", "lean startup"], tags: ["book", "business", "entrepreneurship", "reading"], cat: "Books" },
    { kw: ["rich dad poor dad", "think and grow rich"], tags: ["book", "finance", "money", "wealth", "reading"], cat: "Books" },
    { kw: ["thinking fast slow", "psychology of money", "kahneman"], tags: ["book", "psychology", "thinking", "learning", "reading"], cat: "Books" },
    { kw: ["sapiens", "brief history", "history book"], tags: ["book", "history", "biography", "reading", "classic"], cat: "Books" },
    { kw: ["meditations", "stoicism", "man search meaning"], tags: ["book", "philosophy", "stoicism", "wisdom", "reading"], cat: "Books" },
    { kw: ["clean code", "pragmatic programmer"], tags: ["book", "programming", "tech", "software", "reading"], cat: "Books" },
    { kw: ["book", "novel", "reading", "paperback", "hardcover"], tags: ["book", "reading", "learning", "classic"], cat: "Books" },
];

const COLOR_TAGS = new Set(["black", "white", "silver", "gold", "red", "blue", "green", "brown", "beige", "grey", "gray", "purple", "orange", "pink", "navy", "copper", "colorful", "yellow", "multicolor", "rose", "teal", "cream", "ivory", "charcoal"]);

/* ─────────────────────────────────────────────────────────────────────────
 * Helpers
 * ───────────────────────────────────────────────────────────────────────── */
function tokenise(str) {
    return (str || "").toLowerCase().replace(/[^a-z0-9\s-]/g, " ").replace(/\s+/g, " ").trim();
}

export function cosineSim(a, b) {
    if (Array.isArray(a) && Array.isArray(b)) {
        // Dense float32 vectors
        let dot = 0, magA = 0, magB = 0;
        const len = Math.min(a.length, b.length);
        for (let i = 0; i < len; i++) { dot += a[i] * b[i]; magA += a[i] * a[i]; magB += b[i] * b[i]; }
        if (!magA || !magB) return 0;
        return dot / (Math.sqrt(magA) * Math.sqrt(magB));
    }
    // Sparse tag vector
    const keysA = Object.keys(a);
    if (!keysA.length) return 0;
    let dot = 0, magA = 0, magB = 0;
    for (const k of keysA) { dot += (a[k] || 0) * (b[k] || 0); magA += a[k] ** 2; }
    for (const v of Object.values(b)) magB += v ** 2;
    if (!magA || !magB) return 0;
    return dot / (Math.sqrt(magA) * Math.sqrt(magB));
}

/**
 * calibrateCosine — removes the "style floor" from CLIP similarities.
 * Unrelated studio product photos share ~0.20-0.28 cosine due to lighting/bg.
 * Clamping below 0.25 and rescaling [0.25–0.80] → [0.0–1.0] separates true
 * visual matches from coincidental style overlap.
 */
function calibrateCosine(raw) {
    const FLOOR = 0.25;
    const CEIL = 0.80;
    return Math.max(0, Math.min(1, (raw - FLOOR) / (CEIL - FLOOR)));
}

function buildSemanticVector(tags) {
    const vec = {};
    for (const tag of (tags || [])) {
        if (!COLOR_TAGS.has(tag)) vec[tag] = (vec[tag] || 0) + 1;
    }
    return vec;
}

/* ─────────────────────────────────────────────────────────────────────────
 * inferQueryProfile — keyword-based profile from URL / filename
 * ───────────────────────────────────────────────────────────────────────── */
export function inferQueryProfile(info) {
    const text = tokenise([info.fileName || "", info.preview || ""].join(" "));
    const tagSet = new Set();
    const catScore = {};
    let matched = 0;

    for (const entry of KEYWORD_MAP) {
        for (const kw of entry.kw) {
            if (text.includes(kw)) {
                entry.tags.forEach(t => tagSet.add(t));
                catScore[entry.cat] = (catScore[entry.cat] || 0) + 1;
                matched++;
                break;
            }
        }
    }

    let category = null, best = 0;
    for (const [cat, score] of Object.entries(catScore)) {
        if (score > best) { best = score; category = cat; }
    }

    const tags = [...tagSet];
    const objectType = inferObjectType(text); // from URL/filename

    return { tags, category, objectType, hasStrongSignal: matched >= 1 };
}

export function inferTagsFromFileName(fileName) { return inferQueryProfile({ fileName, preview: "" }).tags; }
export function inferTagsFromUrl(url) { return inferQueryProfile({ fileName: url, preview: url }).tags; }

/* ─────────────────────────────────────────────────────────────────────────
 * findSimilarProductsByEmbedding  (PRIMARY — CLIP + object-type gating)
 * ───────────────────────────────────────────────────────────────────────── */
export function findSimilarProductsByEmbedding(
    queryEmbedding,
    productEmbeddings,
    queryProfile,
    allProducts,
    topN = 20
) {
    const { tags: qTags = [], category: qCat, objectType: qType } = queryProfile;
    const qVec = buildSemanticVector(qTags);

    const scored = allProducts.map(product => {
        const prodEmb = productEmbeddings[String(product.id)];

        // ── 1. CLIP similarity (calibrated) ───────────────────────────
        const rawCosine = prodEmb ? cosineSim(queryEmbedding, prodEmb) : 0;
        const calibCosine = calibrateCosine(rawCosine);

        // ── 2. Object-type compatibility ──────────────────────────────
        const prodType = inferObjectType(product.tags || []);
        const compat = getCompatibility(qType, prodType);
        const effectiveCLIP = calibCosine * compat;

        // ── 3. Object-type same-type bonus ────────────────────────────
        const typeSameBonus = (qType && qType !== "unknown" && prodType === qType) ? 1.0 : 0.0;

        // ── 4. Semantic tag overlap (colours excluded) ────────────────
        const pVec = buildSemanticVector(product.tags || []);
        const tagSim = cosineSim(qVec, pVec);

        // ── 5. Category hint ──────────────────────────────────────────
        const catBoost = (qCat && product.category === qCat) ? 1.0 : 0.0;

        // ── Hybrid score: 0.55 CLIP×compat + 0.25 type + 0.15 tag + 0.05 cat
        const raw = 0.55 * effectiveCLIP
            + 0.25 * typeSameBonus
            + 0.15 * tagSim
            + 0.05 * catBoost
            + (product.rating - 3.5) * 0.003; // tiny tiebreaker

        return { ...product, _raw: raw, _emb: prodEmb };
    });

    scored.sort((a, b) => b._raw - a._raw || b.rating - a.rating);

    // ── Deduplication 1: by imageUrl ────────────────────────────────────
    const seenUrl = new Set();
    let deduped = [];
    for (const p of scored) {
        if (seenUrl.has(p.imageUrl)) continue;
        seenUrl.add(p.imageUrl);
        deduped.push(p);
    }

    // ── Deduplication 2: by embedding similarity > 0.96 ────────────────
    // If two products have nearly identical CLIP embeddings, remove the lower one
    const finalList = [];
    for (const p of deduped) {
        const tooSimilar = finalList.some(kept =>
            kept._emb && p._emb && cosineSim(kept._emb, p._emb) > 0.96
        );
        if (!tooSimilar) finalList.push(p);
        if (finalList.length >= topN) break;
    }

    // ── Score = clamp(raw, 0.01, 0.99) — honest, no inflation ──────────
    return finalList.map(p => ({
        ...p,
        score: parseFloat(Math.min(0.99, Math.max(0.01, p._raw)).toFixed(3)),
        _raw: undefined,
        _emb: undefined,
    }));
}

/* ─────────────────────────────────────────────────────────────────────────
 * findSimilarProducts  (FALLBACK — tag + object-type, no embeddings)
 * ───────────────────────────────────────────────────────────────────────── */
export function findSimilarProducts(queryProduct, allProducts, topN = 20) {
    const { tags: qTags = [], category: qCat } = queryProduct;
    if (qTags.length === 0) return balancedFallback(allProducts, topN);

    const qVec = buildSemanticVector(qTags);
    if (Object.keys(qVec).length === 0) return balancedFallback(allProducts, topN);

    const qType = inferObjectType(qTags);

    const scored = allProducts
        .filter(p => p.id !== queryProduct.id)
        .map(p => {
            const pVec = buildSemanticVector(p.tags || []);
            const tagSim = cosineSim(qVec, pVec);
            const pType = inferObjectType(p.tags || []);
            const compat = getCompatibility(qType, pType);
            const sameTyp = (qType && qType !== "unknown" && pType === qType) ? 1.0 : 0.0;
            const catB = (qCat && p.category === qCat) ? 1.0 : 0.0;
            const raw = 0.45 * tagSim * compat + 0.30 * sameTyp + 0.20 * catB + (p.rating - 3.5) * 0.003;
            return { ...p, _raw: raw };
        })
        .sort((a, b) => b._raw - a._raw || b.rating - a.rating);

    const seen = new Set(), unique = [];
    for (const p of scored) {
        if (seen.has(p.imageUrl)) continue;
        seen.add(p.imageUrl);
        unique.push(p);
        if (unique.length >= topN) break;
    }

    const ABS_MAX = 0.95;
    return unique.map(p => ({
        ...p,
        score: parseFloat(Math.min(0.99, Math.max(0.01, p._raw / ABS_MAX * 0.99)).toFixed(3)),
        _raw: undefined,
    }));
}

/* ─────────────────────────────────────────────────────────────────────────
 * balancedFallback — no keyword match, no embeddings
 * ───────────────────────────────────────────────────────────────────────── */
function balancedFallback(allProducts, topN) {
    const byCategory = {};
    for (const p of allProducts) {
        (byCategory[p.category] = byCategory[p.category] || []).push(p);
    }
    const cats = Object.keys(byCategory);
    const perCat = Math.ceil(topN / cats.length);
    const pool = [];
    for (const cat of cats) {
        pool.push(...[...byCategory[cat]].sort((a, b) => b.rating - a.rating).slice(0, perCat));
    }
    const seen = new Set(), dedup = [];
    for (const p of pool) {
        if (seen.has(p.imageUrl)) continue;
        seen.add(p.imageUrl);
        dedup.push(p);
    }
    dedup.sort((a, b) => b.rating - a.rating);
    return dedup.slice(0, topN).map((p, i) => ({ ...p, score: parseFloat((0.55 - i * 0.004).toFixed(3)) }));
}

export function buildQueryProduct(info) {
    const { tags, category } = inferQueryProfile(info);
    return { id: -1, name: "Query", category, tags };
}
export async function extractColorsFromPreview() { return []; }
