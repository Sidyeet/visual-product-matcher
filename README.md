# VisualMatch — Visual Product Matcher

> Upload any image or paste a product URL and instantly find the most visually similar products from a catalog of 200 items — powered by CLIP semantic embeddings + hybrid scoring.

---

## ✨ Features

| Feature | Details |
|---|---|
| 🖼 **Image Upload** | Drag-and-drop or click-to-browse (JPG, PNG, WEBP, GIF, max 10 MB) |
| 🔗 **URL Input** | Paste any publicly accessible image URL or product page URL |
| 🧠 **CLIP Embeddings** | Semantic visual similarity via `@xenova/transformers` (ViT-B/32) |
| 🎯 **Object-Type Gating** | 25-type incompatibility matrix prevents cross-category false positives |
| 🔍 **Smart Filters** | Filter by similarity %, sort by score/price/rating, filter by category |
| 📱 **Mobile-First** | Fully responsive across all screen sizes |
| 💀 **Loading States** | Skeleton UI during search for smooth UX |
| ❌ **Error Handling** | Graceful fallback to tag-based engine if embedding API is unavailable |

---

## 🗂 Project Structure

```
visual-product-matcher/
├── src/
│   ├── app/
│   │   ├── api/embed-image/route.js   # CLIP embedding API (server-side)
│   │   ├── layout.jsx                 # Root layout + SEO metadata
│   │   ├── page.jsx                   # Main page (upload → search → results)
│   │   └── globals.css                # Global styles
│   ├── components/
│   │   ├── Header.jsx                 # Sticky app header
│   │   ├── ImageUploader.jsx          # Upload (file/URL) + preview
│   │   ├── ProductCard.jsx            # Individual product card
│   │   ├── SearchResults.jsx          # Results grid + sort/filter
│   │   ├── FilterBar.jsx              # Similarity slider + sort + categories
│   │   └── SkeletonCard.jsx           # Animated loading skeleton
│   ├── data/
│   │   ├── products.js                # 200 products with Unsplash images
│   │   └── embeddings.json            # Pre-computed 512-dim CLIP embeddings
│   └── lib/
│       └── similarity.js             # Hybrid similarity engine (v6)
├── scripts/
│   └── precompute-embeddings.mjs     # One-time script to regenerate embeddings
├── next.config.ts
├── .gitignore
└── README.md
```

---

## 🚀 Local Setup

### Prerequisites
- Node.js ≥ 18
- npm ≥ 9

### Install & Run

```bash
# 1. Clone the repository
git clone https://github.com/<your-username>/visual-product-matcher.git
cd visual-product-matcher

# 2. Install dependencies
npm install

# 3. Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

> **Note:** The first search request will take 30–60 seconds while the CLIP model (~170 MB) downloads and caches. Subsequent searches are fast (~200 ms).

---

## 🔬 How Matching Works

### Similarity Engine (v6 — Hybrid CLIP + Object-Type Gating)

**Step 1 — Query Embedding**
When you upload an image or paste a URL, the app sends it to `/api/embed-image` (Next.js API route). The server runs CLIP ViT-B/32 via `@xenova/transformers` to produce a 512-dimensional semantic embedding.

**Step 2 — Product Embeddings**
Pre-computed 512-dim CLIP embeddings for all 200 products are stored in `src/data/embeddings.json` (~1.8 MB). These are generated once using `npm run embed:products`.

**Step 3 — Hybrid Scoring**

```
score = 0.55 × (calibrated_CLIP × object_type_compatibility)
      + 0.25 × same_object_type_bonus
      + 0.15 × semantic_tag_similarity
      + 0.05 × category_hint
```

**Object-Type Gating** — The engine classifies each product and the query into one of 25 fine-grained visual types (`flying_drone`, `display_screen`, `audio_speaker`, `racket_sport`, etc.) and applies an incompatibility multiplier:
- `drone ↔ monitor` → ×0.12 (12% of CLIP score counts)
- `racket ↔ speaker` → ×0.08
- `same type` → ×1.00

**Score Calibration** — Raw CLIP cosines are floored at 0.25 (the "style noise floor" shared by studio product photos) via `(raw - 0.25) / 0.55`.

**Deduplication** — Products with embedding cosine > 0.96 are deduplicated; only the highest-scoring one appears.

**Fallback** — If the embedding API is unavailable, the engine falls back to a tag-only cosine similarity with the same object-type gating.

---

## 🛠 Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router) |
| Styling | Vanilla CSS |
| Font | Inter (Google Fonts) |
| Images | Unsplash CDN |
| ML Model | CLIP ViT-B/32 via `@xenova/transformers` |
| Deployment | Vercel / Local |

---

## 📦 Regenerate Product Embeddings

If you add new products to `src/data/products.js`:

```bash
npm run embed:products
```

This downloads the CLIP model (cached after first run) and generates a new `embeddings.json`.

---

## 📄 License

MIT
