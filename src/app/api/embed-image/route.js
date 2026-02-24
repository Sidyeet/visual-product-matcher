/**
 * POST /api/embed-image
 *
 * Accepts either:
 *   { imageUrl: "https://..." }        — for URL-based images
 *   { base64:   "data:image/...;base64,..." }  — for uploaded files
 *
 * Returns:
 *   { embedding: number[] }            — 512-dim CLIP float32 vector (normalised)
 *   { error: string }                  — on failure
 *
 * The CLIP model (Xenova/clip-vit-base-patch32) is lazy-loaded and cached
 * as a module-level singleton, so subsequent requests are fast (~200 ms).
 */

import { NextResponse } from "next/server";

/* ── Singleton extractor — initialised once per server lifecycle ─────── */
let extractorPromise = null;

function getExtractor() {
    if (!extractorPromise) {
        extractorPromise = (async () => {
            const { pipeline, env } = await import("@xenova/transformers");
            const path = await import("path");
            const { fileURLToPath } = await import("url");

            // Cache models in project directory for portability
            env.cacheDir = path.join(process.cwd(), ".model-cache");

            console.log("[embed-image] Loading CLIP model …");
            const extractor = await pipeline(
                "image-feature-extraction",
                "Xenova/clip-vit-base-patch32",
                { revision: "main" }
            );
            console.log("[embed-image] CLIP model ready ✓");
            return extractor;
        })();
    }
    return extractorPromise;
}

export async function POST(request) {
    try {
        const body = await request.json();
        const { imageUrl, base64 } = body;

        const input = base64 || imageUrl;
        if (!input) {
            return NextResponse.json({ error: "Provide imageUrl or base64." }, { status: 400 });
        }

        const extractor = await getExtractor();

        const result = await extractor(input, { pooling: "mean", normalize: true });
        const embedding = Array.from(result.data);

        return NextResponse.json({ embedding });
    } catch (err) {
        console.error("[embed-image] Error:", err.message);
        return NextResponse.json(
            { error: "Embedding failed: " + err.message },
            { status: 500 }
        );
    }
}
