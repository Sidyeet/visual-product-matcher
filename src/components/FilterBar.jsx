"use client";

import { useState } from "react";
import { CATEGORIES } from "@/data/products";

const SECTION = { marginBottom: 20 };
const LABEL = {
    fontSize: "0.7rem", fontWeight: 600,
    textTransform: "uppercase", letterSpacing: "0.07em",
    color: "#9ca3af", display: "block", marginBottom: 10,
};
const DIVIDER = { borderTop: "1px solid #f3f4f6", margin: "20px 0" };

export default function FilterBar({ filters, onChange }) {
    const { minScore, sortBy, category } = filters;
    const pct = Math.round(minScore * 100);

    return (
        <div style={{
            backgroundColor: "#fff",
            border: "1px solid #e5e7eb",
            borderRadius: 12,
            padding: "20px",
            boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
        }}>
            <span style={LABEL}>Filters</span>

            {/* ── Similarity slider ── */}
            <div style={SECTION}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                    <span style={{ fontSize: "0.875rem", fontWeight: 500, color: "#374151" }}>Min. match</span>
                    <span style={{
                        fontSize: "0.75rem", fontWeight: 600,
                        backgroundColor: "#f0fdf4", color: "#16a34a",
                        border: "1px solid #bbf7d0", borderRadius: 999,
                        padding: "2px 10px",
                    }}>
                        {pct}%
                    </span>
                </div>
                <input type="range" min={0} max={1} step={0.01} value={minScore}
                    onChange={e => onChange({ ...filters, minScore: parseFloat(e.target.value) })}
                    style={{
                        width: "100%", height: 6, borderRadius: 999,
                        background: `linear-gradient(to right, #16a34a ${pct}%, #e5e7eb ${pct}%)`,
                        outline: "none", border: "none",
                    }}
                />
                <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4 }}>
                    <span style={{ fontSize: 11, color: "#d1d5db" }}>Any</span>
                    <span style={{ fontSize: 11, color: "#d1d5db" }}>100%</span>
                </div>
            </div>

            <div style={DIVIDER} />

            {/* ── Sort ── */}
            <div style={SECTION}>
                <span style={LABEL}>Sort by</span>
                <select value={sortBy} onChange={e => onChange({ ...filters, sortBy: e.target.value })}
                    style={{
                        width: "100%", padding: "9px 12px",
                        border: "1px solid #e5e7eb", borderRadius: 8,
                        fontSize: "0.875rem", color: "#111827",
                        backgroundColor: "#fff", outline: "none",
                        cursor: "pointer",
                        transition: "border-color 0.15s",
                    }}
                    onFocus={e => e.currentTarget.style.borderColor = "#16a34a"}
                    onBlur={e => e.currentTarget.style.borderColor = "#e5e7eb"}>
                    <option value="score">Best match</option>
                    <option value="price_asc">Price: low → high</option>
                    <option value="price_desc">Price: high → low</option>
                    <option value="rating">Top rated</option>
                </select>
            </div>

            <div style={DIVIDER} />

            {/* ── Category chips ── */}
            <div>
                <span style={LABEL}>Category</span>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {CATEGORIES.map(cat => {
                        const active = category === cat;
                        return (
                            <button key={cat} onClick={() => onChange({ ...filters, category: cat })}
                                style={{
                                    fontSize: "0.75rem", fontWeight: 500,
                                    padding: "5px 12px", borderRadius: 999, border: "1px solid",
                                    cursor: "pointer", transition: "all 0.15s",
                                    backgroundColor: active ? "#111827" : "#fff",
                                    color: active ? "#fff" : "#6b7280",
                                    borderColor: active ? "#111827" : "#e5e7eb",
                                }}>
                                {cat}
                            </button>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}
