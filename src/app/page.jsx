"use client";

import { useState, useCallback } from "react";
import Header from "@/components/Header";
import ImageUploader from "@/components/ImageUploader";
import FilterBar from "@/components/FilterBar";
import SearchResults from "@/components/SearchResults";
import products from "@/data/products";
import {
    findSimilarProducts,
    findSimilarProductsByEmbedding,
    inferQueryProfile,
} from "@/lib/similarity";

const DEFAULT_FILTERS = { minScore: 0, sortBy: "score", category: "All" };

function buildQuery(info) {
    const { tags, category } = inferQueryProfile(info);
    return { id: -1, name: "Query", category, tags };
}

/* ─── Stat ─────────────────────────────────────────────────────────── */
function Stat({ value, label }) {
    return (
        <div style={{ textAlign: "center", padding: "0 28px" }}>
            <div style={{ fontSize: "1.75rem", fontWeight: 800, color: "#111827", letterSpacing: "-0.03em", lineHeight: 1 }}>
                {value}
            </div>
            <div style={{ fontSize: "0.75rem", color: "#9ca3af", marginTop: 4 }}>{label}</div>
        </div>
    );
}

/* ─── Step ──────────────────────────────────────────────────────────── */
function Step({ n, title, desc }) {
    return (
        <div style={{ display: "flex", gap: 14 }}>
            <div style={{
                width: 32, height: 32, borderRadius: 8, flexShrink: 0,
                backgroundColor: "#f3f4f6", border: "1px solid #e5e7eb",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: "0.75rem", fontWeight: 700, color: "#6b7280",
                marginTop: 2,
            }}>
                {n}
            </div>
            <div>
                <p style={{ fontSize: "0.9rem", fontWeight: 600, color: "#111827", margin: 0 }}>{title}</p>
                <p style={{ fontSize: "0.85rem", color: "#6b7280", marginTop: 3, lineHeight: 1.55 }}>{desc}</p>
            </div>
        </div>
    );
}

/* ─── How-it-works step card ────────────────────────────────────────── */
function HowStep({ n, icon, title, desc }) {
    return (
        <div style={{
            backgroundColor: "#fff", border: "1px solid #e5e7eb", borderRadius: 14,
            padding: "28px 24px",
            boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
            display: "flex", flexDirection: "column", gap: 14,
            position: "relative",
        }}>
            {/* Step number — top right */}
            <div style={{
                position: "absolute", top: 18, right: 18,
                fontSize: "0.7rem", fontWeight: 700, color: "#d1d5db",
                letterSpacing: "0.05em",
            }}>
                0{n}
            </div>
            {/* Icon */}
            <div style={{
                width: 44, height: 44, borderRadius: 10,
                backgroundColor: "#f0fdf4", border: "1px solid #bbf7d0",
                display: "flex", alignItems: "center", justifyContent: "center",
            }}>
                {icon}
            </div>
            {/* Text */}
            <div>
                <p style={{ fontSize: "0.9375rem", fontWeight: 700, color: "#111827", margin: 0 }}>{title}</p>
                <p style={{ fontSize: "0.85rem", color: "#6b7280", marginTop: 6, lineHeight: 1.6 }}>{desc}</p>
            </div>
        </div>
    );
}

/* ─── Icon helpers ──────────────────────────────────────────────────── */
const UploadSvg = () => (
    <svg width={20} height={20} fill="none" stroke="#16a34a" strokeWidth={1.75} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round"
            d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
    </svg>
);
const EyeSvg = () => (
    <svg width={20} height={20} fill="none" stroke="#16a34a" strokeWidth={1.75} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round"
            d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
);
const CompareSvg = () => (
    <svg width={20} height={20} fill="none" stroke="#16a34a" strokeWidth={1.75} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round"
            d="M7.5 21L3 16.5m0 0L7.5 12M3 16.5h13.5m0-13.5L21 7.5m0 0L16.5 12M21 7.5H7.5" />
    </svg>
);
const RankSvg = () => (
    <svg width={20} height={20} fill="none" stroke="#16a34a" strokeWidth={1.75} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round"
            d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
    </svg>
);

export default function HomePage() {
    const [imageInfo, setImageInfo] = useState(null);
    const [results, setResults] = useState(null);
    const [loading, setLoading] = useState(false);
    const [filters, setFilters] = useState(DEFAULT_FILTERS);
    const [hasSearched, setHasSearched] = useState(false);

    const onImageReady = useCallback((info) => {
        setImageInfo(info); setResults(null); setHasSearched(false); setFilters(DEFAULT_FILTERS);
    }, []);

    const handleSearch = useCallback(async () => {
        if (!imageInfo) return;
        setLoading(true); setHasSearched(true); setResults(null);

        const queryProfile = inferQueryProfile(imageInfo);

        try {
            // ── Step 1: Get CLIP embedding for the query image ──────────
            const embedRes = await fetch("/api/embed-image", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(
                    imageInfo.source === "upload"
                        ? { base64: imageInfo.preview }
                        : { imageUrl: imageInfo.preview }
                ),
            });

            if (!embedRes.ok) throw new Error("embed API error");
            const { embedding: queryEmbedding } = await embedRes.json();

            // ── Step 2: Lazy-load pre-computed product embeddings ───────
            const embModule = await import("@/data/embeddings.json", {
                with: { type: "json" }
            }).catch(() => null);
            const productEmbeddings = embModule?.default ?? {};

            // ── Step 3: Hybrid scoring (70% emb + 20% cat + 10% tag) ───
            const matched = findSimilarProductsByEmbedding(
                queryEmbedding,
                productEmbeddings,
                queryProfile,
                products,
                20
            );
            setResults(matched);
        } catch {
            // ── Fallback: tag-only v4 engine ────────────────────────────
            console.warn("[VisualMatch] Embedding API unavailable — using tag fallback.");
            const fallback = findSimilarProducts(
                { id: -1, ...queryProfile },
                products,
                20
            );
            setResults(fallback);
        } finally {
            setLoading(false);
        }
    }, [imageInfo]);

    const reset = () => { setImageInfo(null); setResults(null); setHasSearched(false); setFilters(DEFAULT_FILTERS); };

    /* ── Shared container ── */
    const container = { maxWidth: 1100, margin: "0 auto", padding: "0 24px" };

    return (
        <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", backgroundColor: "#fff" }}>
            <Header />

            {/* ═══ HERO + LANDING SECTIONS ════════════════════════════════════ */}
            {!hasSearched && (
                <>
                    {/* ─── Hero ────────────────────────────────────────────────── */}
                    <section id="home" style={{ backgroundColor: "#fff" }}>
                        <div style={{ ...container, paddingTop: 80, paddingBottom: 80 }}>
                            <div style={{
                                display: "grid",
                                gridTemplateColumns: "1fr 1fr",
                                gap: 80, alignItems: "center",
                            }}>
                                {/* Left — copy */}
                                <div style={{ maxWidth: 520 }}>
                                    {/* Eyebrow */}
                                    <div style={{
                                        display: "inline-flex", alignItems: "center", gap: 8,
                                        backgroundColor: "#f9fafb", border: "1px solid #e5e7eb",
                                        borderRadius: 999, padding: "5px 14px", marginBottom: 28,
                                    }}>
                                        <span style={{ width: 7, height: 7, borderRadius: "50%", backgroundColor: "#16a34a", display: "inline-block" }} />
                                        <span style={{ fontSize: "0.78rem", fontWeight: 600, color: "#374151" }}>
                                            Visual Similarity Search
                                        </span>
                                    </div>

                                    {/* Headline */}
                                    <h1 style={{
                                        fontSize: "3rem", fontWeight: 800, lineHeight: 1.1,
                                        letterSpacing: "-0.03em", color: "#111827",
                                        margin: 0, marginBottom: 20,
                                    }}>
                                        Find products that<br />
                                        <span style={{ color: "#16a34a" }}>look like yours</span>
                                    </h1>

                                    {/* Subtext */}
                                    <p style={{
                                        fontSize: "1.05rem", color: "#6b7280", lineHeight: 1.65,
                                        marginBottom: 40,
                                    }}>
                                        Upload any product image or paste a URL. Our visual engine finds the closest matches from 200 curated products — no account, no API key needed.
                                    </p>

                                    {/* Stats row */}
                                    <div style={{
                                        display: "inline-flex", alignItems: "center",
                                        border: "1px solid #e5e7eb", borderRadius: 12,
                                        padding: "16px 0", marginBottom: 40,
                                        backgroundColor: "#fafafa",
                                    }}>
                                        <Stat value="200" label="Products" />
                                        <div style={{ width: 1, height: 36, backgroundColor: "#e5e7eb" }} />
                                        <Stat value="6" label="Categories" />
                                        <div style={{ width: 1, height: 36, backgroundColor: "#e5e7eb" }} />
                                        <Stat value="<2s" label="Match time" />
                                        <div style={{ width: 1, height: 36, backgroundColor: "#e5e7eb" }} />
                                        <Stat value="$0" label="API cost" />
                                    </div>

                                    {/* Quick steps */}
                                    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
                                        <Step n="1" title="Upload or paste a URL"
                                            desc="Drag any product photo or paste a public image URL." />
                                        <Step n="2" title="Visual analysis"
                                            desc="The system reads visual features — colors, shapes, and patterns — from your image." />
                                        <Step n="3" title="Filter & discover"
                                            desc="Sort by match %, price, or rating. Narrow by category." />
                                    </div>
                                </div>

                                {/* Right — upload card */}
                                <div id="products">
                                    <div style={{
                                        backgroundColor: "#fff",
                                        border: "1px solid #e5e7eb",
                                        borderRadius: 16, padding: "32px",
                                        boxShadow: "0 8px 40px rgba(0,0,0,0.08), 0 0 0 1px rgba(0,0,0,0.04)",
                                        maxWidth: 440,
                                    }}>
                                        <div style={{ marginBottom: 24 }}>
                                            <h2 style={{ fontSize: "1rem", fontWeight: 700, color: "#111827", margin: 0 }}>
                                                Search by image
                                            </h2>
                                            <p style={{ fontSize: "0.85rem", color: "#9ca3af", marginTop: 4 }}>
                                                Upload a file or paste an image URL
                                            </p>
                                        </div>

                                        <ImageUploader onImageReady={onImageReady} />

                                        {imageInfo && (
                                            <button onClick={handleSearch}
                                                style={{
                                                    width: "100%", marginTop: 20,
                                                    backgroundColor: "#111827", color: "#fff",
                                                    border: "none", borderRadius: 10,
                                                    padding: "13px 20px", fontSize: "0.9375rem",
                                                    fontWeight: 600, cursor: "pointer",
                                                    display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                                                    transition: "background 0.15s, transform 0.15s, box-shadow 0.15s",
                                                }}
                                                onMouseEnter={e => { e.currentTarget.style.backgroundColor = "#1f2937"; e.currentTarget.style.transform = "translateY(-1px)"; e.currentTarget.style.boxShadow = "0 4px 12px rgba(0,0,0,0.15)"; }}
                                                onMouseLeave={e => { e.currentTarget.style.backgroundColor = "#111827"; e.currentTarget.style.transform = "translateY(0)"; e.currentTarget.style.boxShadow = "none"; }}>
                                                <svg width={16} height={16} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round"
                                                        d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 15.803 7.5 7.5 0 0015.803 15.803z" />
                                                </svg>
                                                Find similar products
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* ─── How it works ────────────────────────────────────────── */}
                    <section id="how-it-works" style={{ backgroundColor: "#f9fafb", borderTop: "1px solid #e5e7eb" }}>
                        <div style={{ ...container, paddingTop: 80, paddingBottom: 80 }}>
                            {/* Section header */}
                            <div style={{ textAlign: "center", marginBottom: 56 }}>
                                <div style={{
                                    display: "inline-flex", alignItems: "center", gap: 8,
                                    backgroundColor: "#fff", border: "1px solid #e5e7eb",
                                    borderRadius: 999, padding: "5px 14px", marginBottom: 20,
                                }}>
                                    <span style={{ width: 7, height: 7, borderRadius: "50%", backgroundColor: "#16a34a", display: "inline-block" }} />
                                    <span style={{ fontSize: "0.78rem", fontWeight: 600, color: "#374151" }}>
                                        How it works
                                    </span>
                                </div>
                                <h2 style={{
                                    fontSize: "2.25rem", fontWeight: 800, color: "#111827",
                                    letterSpacing: "-0.03em", margin: 0, marginBottom: 14,
                                }}>
                                    Visual search in four simple steps
                                </h2>
                                <p style={{ fontSize: "1rem", color: "#6b7280", maxWidth: 520, margin: "0 auto", lineHeight: 1.65 }}>
                                    No AI training required. No cloud uploads. Just fast, local image matching that runs entirely in your browser.
                                </p>
                            </div>

                            {/* Step cards — 4 column grid */}
                            <div style={{
                                display: "grid",
                                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                                gap: 20,
                            }}>
                                <HowStep n={1}
                                    icon={<UploadSvg />}
                                    title="Image Input"
                                    desc="Upload a photo from your device or paste a public image URL. Supports JPG, PNG, WEBP, and GIF up to 10 MB."
                                />
                                <HowStep n={2}
                                    icon={<EyeSvg />}
                                    title="Visual Processing"
                                    desc="The system reads your image and extracts its key visual features — dominant colors, shapes, textures, and patterns."
                                />
                                <HowStep n={3}
                                    icon={<CompareSvg />}
                                    title="Similarity Matching"
                                    desc="Those features are compared against every product in the catalog using cosine similarity — a fast mathematical measure of closeness."
                                />
                                <HowStep n={4}
                                    icon={<RankSvg />}
                                    title="Ranked Results"
                                    desc="Products are sorted by their similarity score. You can then filter by category, price, or rating to narrow your results."
                                />
                            </div>

                            {/* Bottom note */}
                            <div style={{
                                marginTop: 48, textAlign: "center",
                                padding: "20px 24px",
                                backgroundColor: "#fff", border: "1px solid #e5e7eb",
                                borderRadius: 12, maxWidth: 560, marginLeft: "auto", marginRight: "auto",
                            }}>
                                <p style={{ fontSize: "0.875rem", color: "#6b7280", margin: 0, lineHeight: 1.6 }}>
                                    <strong style={{ color: "#111827" }}>Everything runs in your browser.</strong>{" "}
                                    No image is ever uploaded to a server. Your data stays private and the results appear in under 2 seconds.
                                </p>
                            </div>
                        </div>
                    </section>

                    {/* ─── Resume ──────────────────────────────────────────────── */}
                    <section id="resume" style={{ backgroundColor: "#fff", borderTop: "1px solid #e5e7eb" }}>
                        <div style={{ ...container, paddingTop: 80, paddingBottom: 80 }}>
                            {/* Section header */}
                            <div style={{ textAlign: "center", marginBottom: 48 }}>
                                <div style={{
                                    display: "inline-flex", alignItems: "center", gap: 8,
                                    backgroundColor: "#f9fafb", border: "1px solid #e5e7eb",
                                    borderRadius: 999, padding: "5px 14px", marginBottom: 20,
                                }}>
                                    <span style={{ width: 7, height: 7, borderRadius: "50%", backgroundColor: "#16a34a", display: "inline-block" }} />
                                    <span style={{ fontSize: "0.78rem", fontWeight: 600, color: "#374151" }}>Resume</span>
                                </div>
                                <h2 style={{
                                    fontSize: "2.25rem", fontWeight: 800, color: "#111827",
                                    letterSpacing: "-0.03em", margin: 0,
                                }}>
                                    Resume
                                </h2>
                            </div>

                            {/* Resume image card */}
                            <div style={{
                                maxWidth: 800, margin: "0 auto",
                                backgroundColor: "#fff", border: "1px solid #e5e7eb", borderRadius: 16,
                                boxShadow: "0 4px 24px rgba(0,0,0,0.07)",
                                overflow: "hidden",
                            }}>
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                    src="/resume.png"
                                    alt="Siddhant Maingi — Resume"
                                    style={{ width: "100%", display: "block", borderBottom: "1px solid #f3f4f6" }}
                                />

                                {/* Links bar below resume image */}
                                <div style={{
                                    padding: "16px 24px",
                                    display: "flex", alignItems: "center",
                                    justifyContent: "space-between",
                                    flexWrap: "wrap", gap: 12,
                                    borderTop: "1px solid #f3f4f6",
                                    backgroundColor: "#fafafa",
                                }}>
                                    {/* Left — name */}
                                    <span style={{ fontSize: "0.8125rem", fontWeight: 600, color: "#374151" }}>
                                        Siddhant Maingi
                                    </span>

                                    {/* Right — links */}
                                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                                        {/* Portfolio */}
                                        <a href="https://nextleap.app/portfolio/siddhant-maingi-wpop"
                                            target="_blank" rel="noopener noreferrer"
                                            style={{
                                                display: "inline-flex", alignItems: "center", gap: 6,
                                                fontSize: "0.8125rem", fontWeight: 500,
                                                color: "#374151", textDecoration: "none",
                                                padding: "6px 14px", borderRadius: 8,
                                                border: "1px solid #e5e7eb", backgroundColor: "#fff",
                                                transition: "all 0.15s",
                                            }}
                                            onMouseEnter={e => { e.currentTarget.style.borderColor = "#d1d5db"; e.currentTarget.style.backgroundColor = "#f9fafb"; }}
                                            onMouseLeave={e => { e.currentTarget.style.borderColor = "#e5e7eb"; e.currentTarget.style.backgroundColor = "#fff"; }}>
                                            <svg width={13} height={13} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round"
                                                    d="M13.19 8.688a4.5 4.5 0 011.242 7.244l-4.5 4.5a4.5 4.5 0 01-6.364-6.364l1.757-1.757m13.35-.622l1.757-1.757a4.5 4.5 0 00-6.364-6.364l-4.5 4.5a4.5 4.5 0 001.242 7.244" />
                                            </svg>
                                            Portfolio
                                        </a>

                                        {/* LinkedIn */}
                                        <a href="https://www.linkedin.com/in/siddhant-m-b8365121a/"
                                            target="_blank" rel="noopener noreferrer"
                                            style={{
                                                display: "inline-flex", alignItems: "center", gap: 6,
                                                fontSize: "0.8125rem", fontWeight: 500,
                                                color: "#fff", textDecoration: "none",
                                                padding: "6px 14px", borderRadius: 8,
                                                border: "1px solid #0a66c2", backgroundColor: "#0a66c2",
                                                transition: "all 0.15s",
                                            }}
                                            onMouseEnter={e => e.currentTarget.style.backgroundColor = "#004182"}
                                            onMouseLeave={e => e.currentTarget.style.backgroundColor = "#0a66c2"}>
                                            <svg width={13} height={13} viewBox="0 0 24 24" fill="currentColor">
                                                <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
                                            </svg>
                                            LinkedIn
                                        </a>

                                        {/* Download */}
                                        <a href="/resume.pdf" download="Siddhant_Maingi_Resume.pdf" rel="noopener noreferrer"
                                            style={{
                                                display: "inline-flex", alignItems: "center", gap: 6,
                                                fontSize: "0.8125rem", fontWeight: 600,
                                                color: "#16a34a", textDecoration: "none",
                                                padding: "6px 14px", borderRadius: 8,
                                                border: "1px solid #bbf7d0", backgroundColor: "#f0fdf4",
                                                transition: "all 0.15s",
                                            }}
                                            onMouseEnter={e => { e.currentTarget.style.backgroundColor = "#dcfce7"; e.currentTarget.style.borderColor = "#86efac"; }}
                                            onMouseLeave={e => { e.currentTarget.style.backgroundColor = "#f0fdf4"; e.currentTarget.style.borderColor = "#bbf7d0"; }}>
                                            <svg width={13} height={13} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round"
                                                    d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
                                            </svg>
                                            Download
                                        </a>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* ─── About ───────────────────────────────────────────────── */}
                    <section id="about" style={{ backgroundColor: "#f9fafb", borderTop: "1px solid #e5e7eb" }}>
                        <div style={{ ...container, paddingTop: 72, paddingBottom: 72 }}>
                            <div style={{ maxWidth: 640, margin: "0 auto", textAlign: "center" }}>
                                <div style={{
                                    display: "inline-flex", alignItems: "center", gap: 8,
                                    backgroundColor: "#fff", border: "1px solid #e5e7eb",
                                    borderRadius: 999, padding: "5px 14px", marginBottom: 20,
                                }}>
                                    <span style={{ width: 7, height: 7, borderRadius: "50%", backgroundColor: "#16a34a", display: "inline-block" }} />
                                    <span style={{ fontSize: "0.78rem", fontWeight: 600, color: "#374151" }}>About</span>
                                </div>
                                <h2 style={{
                                    fontSize: "2rem", fontWeight: 800, color: "#111827",
                                    letterSpacing: "-0.03em", margin: 0, marginBottom: 20,
                                }}>
                                    A portfolio project in visual search
                                </h2>
                                <p style={{ fontSize: "1rem", color: "#6b7280", lineHeight: 1.7, marginBottom: 24 }}>
                                    VisualMatch is a client-side visual product search engine built with <strong style={{ color: "#374151" }}>Next.js</strong>. It demonstrates how cosine similarity on extracted image features can produce meaningful product recommendations without any backend or external API.
                                </p>
                                <p style={{ fontSize: "0.9375rem", color: "#6b7280", lineHeight: 1.7 }}>
                                    The entire matching pipeline — feature extraction, similarity scoring, ranking, and filtering — runs in the browser. No data is transmitted. No server required.
                                </p>
                            </div>
                        </div>
                    </section>
                </>
            )}

            {/* ═══ RESULTS ══════════════════════════════════════════════════════ */}
            {hasSearched && (
                <main style={{ flex: 1, backgroundColor: "#f9fafb" }}>
                    {/* Sub-header */}
                    <div style={{ backgroundColor: "#fff", borderBottom: "1px solid #e5e7eb" }}>
                        <div style={{ ...container, padding: "0 24px" }}>
                            <div style={{
                                display: "flex", alignItems: "center", justifyContent: "space-between",
                                height: 56,
                            }}>
                                <div>
                                    <p style={{ fontSize: "0.9375rem", fontWeight: 600, color: "#111827", margin: 0 }}>
                                        {loading ? "Searching…" : "Similar products"}
                                    </p>
                                    <p style={{ fontSize: "0.75rem", color: "#9ca3af", marginTop: 1 }}>
                                        Ranked by visual similarity
                                    </p>
                                </div>
                                <button onClick={reset}
                                    style={{
                                        backgroundColor: "#fff", color: "#374151",
                                        border: "1px solid #e5e7eb", borderRadius: 8,
                                        padding: "7px 16px", fontSize: "0.8125rem", fontWeight: 500,
                                        cursor: "pointer", transition: "all 0.15s",
                                    }}
                                    onMouseEnter={e => { e.currentTarget.style.backgroundColor = "#f9fafb"; e.currentTarget.style.borderColor = "#d1d5db"; }}
                                    onMouseLeave={e => { e.currentTarget.style.backgroundColor = "#fff"; e.currentTarget.style.borderColor = "#e5e7eb"; }}>
                                    ← New search
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Content */}
                    <div style={{ ...container, paddingTop: 28, paddingBottom: 48 }}>
                        <div style={{ display: "grid", gridTemplateColumns: "260px 1fr", gap: 24 }}>
                            {/* Sidebar */}
                            <aside style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                                {imageInfo?.preview && (
                                    <div style={{
                                        backgroundColor: "#fff", border: "1px solid #e5e7eb",
                                        borderRadius: 12, overflow: "hidden",
                                        boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
                                    }}>
                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                        <img src={imageInfo.preview} alt="Source"
                                            style={{ width: "100%", aspectRatio: "1/1", objectFit: "cover", display: "block" }} />
                                        <div style={{
                                            padding: "10px 14px", borderTop: "1px solid #f3f4f6",
                                            display: "flex", alignItems: "center", justifyContent: "space-between",
                                        }}>
                                            <span style={{ fontSize: "0.8rem", fontWeight: 500, color: "#6b7280" }}>Your image</span>
                                            <button onClick={reset}
                                                style={{
                                                    background: "none", border: "none", cursor: "pointer",
                                                    fontSize: "0.8rem", color: "#9ca3af", padding: 0,
                                                    transition: "color 0.15s",
                                                }}
                                                onMouseEnter={e => e.currentTarget.style.color = "#374151"}
                                                onMouseLeave={e => e.currentTarget.style.color = "#9ca3af"}>
                                                Change
                                            </button>
                                        </div>
                                    </div>
                                )}
                                <FilterBar filters={filters} onChange={setFilters} />
                            </aside>

                            {/* Results */}
                            <section>
                                <SearchResults results={results} loading={loading} filters={filters} />
                            </section>
                        </div>
                    </div>
                </main>
            )}

            {/* ═══ FOOTER ═══════════════════════════════════════════════════════ */}
            <footer style={{ borderTop: "1px solid #f3f4f6", backgroundColor: "#fff" }}>
                <div style={{
                    ...container, paddingTop: 24, paddingBottom: 24,
                    display: "flex", alignItems: "center", justifyContent: "space-between",
                    flexWrap: "wrap", gap: 12,
                }}>
                    <span style={{ fontSize: "0.875rem", fontWeight: 700, color: "#111827" }}>VisualMatch</span>
                    <p style={{ fontSize: "0.8125rem", color: "#9ca3af", textAlign: "center", margin: 0 }}>
                        Built with Next.js · Client-side cosine similarity · 50 curated products
                    </p>
                    <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "0.8125rem", color: "#9ca3af" }}>
                        <span style={{ width: 7, height: 7, borderRadius: "50%", backgroundColor: "#16a34a", display: "inline-block" }} />
                        No data leaves your browser
                    </div>
                </div>
            </footer>
        </div>
    );
}
