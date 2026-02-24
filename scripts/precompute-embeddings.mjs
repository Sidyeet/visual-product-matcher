/**
 * scripts/precompute-embeddings.mjs
 *
 * ONE-TIME script: generates 512-dim CLIP embeddings for every product image
 * and writes them to src/data/embeddings.json.
 *
 * Run with:   node scripts/precompute-embeddings.mjs
 *
 * First run downloads Xenova/clip-vit-base-patch32 (~170 MB, cached).
 * Subsequent runs use the cache and complete in ~2 min for 200 products.
 */

import { pipeline, env } from "@xenova/transformers";
import { writeFile, readFile } from "fs/promises";
import { join, dirname } from "path";
import { fileURLToPath, pathToFileURL } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));

// Resolve path to products.js and import via file URL (required on Windows)
const productsUrl = pathToFileURL(
    join(__dirname, "../src/data/products.js")
).href;

// products.js uses ESM `export default` so we import it as a module
const { default: products } = await import(productsUrl);

console.log(`Loaded ${products.length} products.`);

/* ── Configure Transformers.js cache ─────────────────────────────────── */
// Store model cache inside the project so it survives deploys
env.cacheDir = join(__dirname, "../.model-cache");

console.log("Loading CLIP model (Xenova/clip-vit-base-patch32) …");
console.log("First run: downloads ~170 MB (cached after that).\n");

const extractor = await pipeline(
    "image-feature-extraction",
    "Xenova/clip-vit-base-patch32",
    { revision: "main" }
);

console.log("Model ready. Extracting product embeddings …\n");

const embeddings = {};
let ok = 0;
let fail = 0;

for (const product of products) {
    const { id, name, imageUrl } = product;
    process.stdout.write(`  [${id.toString().padStart(3)}] ${name.substring(0, 40).padEnd(40)} … `);

    try {
        const result = await extractor(imageUrl, { pooling: "mean", normalize: true });
        embeddings[id] = Array.from(result.data);
        process.stdout.write(`✓  (${result.data.length}-dim)\n`);
        ok++;
    } catch (err) {
        process.stdout.write(`✗  ${err.message.split("\n")[0]}\n`);
        fail++;
    }

    // Small delay to avoid rate-limiting from Unsplash CDN
    await new Promise(r => setTimeout(r, 150));
}

const outPath = join(__dirname, "../src/data/embeddings.json");
await writeFile(outPath, JSON.stringify(embeddings));

console.log(`\n✅  Done. ${ok} succeeded, ${fail} failed.`);
console.log(`📄  Written to: ${outPath}`);
console.log(`📦  File size: ~${Math.round(JSON.stringify(embeddings).length / 1024)} KB`);
