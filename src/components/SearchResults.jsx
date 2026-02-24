"use client";

import ProductCard from "./ProductCard";
import SkeletonCard from "./SkeletonCard";

export default function SearchResults({ results, loading, filters }) {
    /* ── Loading ── */
    if (loading) {
        return (
            <div>
                <div style={{
                    display: "flex", alignItems: "center", gap: 10,
                    fontSize: "0.875rem", color: "#6b7280",
                    marginBottom: 24,
                    padding: "12px 16px",
                    backgroundColor: "#f9fafb",
                    border: "1px solid #e5e7eb",
                    borderRadius: 10,
                }}>
                    <svg style={{ width: 16, height: 16, flexShrink: 0, color: "#16a34a", animation: "spin 1s linear infinite" }}
                        fill="none" viewBox="0 0 24 24">
                        <circle cx={12} cy={12} r={10} stroke="currentColor" strokeWidth={4} style={{ opacity: 0.25 }} />
                        <path fill="currentColor" style={{ opacity: 0.75 }}
                            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Analysing image and ranking matches…
                    <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
                </div>
                <div style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))",
                    gap: 16,
                }}>
                    {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
                </div>
            </div>
        );
    }

    if (!results || results.length === 0) return null;

    /* ── Filter & sort ── */
    let items = results.filter(p => p.score >= (filters?.minScore ?? 0));
    if (filters?.category && filters.category !== "All") {
        items = items.filter(p => p.category === filters.category);
    }
    const by = filters?.sortBy || "score";
    const sorted = [...items].sort((a, b) => {
        if (by === "score") return b.score - a.score;
        if (by === "price_asc") return a.price - b.price;
        if (by === "price_desc") return b.price - a.price;
        if (by === "rating") return b.rating - a.rating;
        return 0;
    });

    /* ── Empty state ── */
    if (sorted.length === 0) {
        return (
            <div style={{
                display: "flex", flexDirection: "column", alignItems: "center",
                justifyContent: "center", padding: "64px 24px", textAlign: "center",
            }}>
                <div style={{
                    width: 52, height: 52, borderRadius: 12,
                    backgroundColor: "#f9fafb", border: "1px solid #e5e7eb",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    marginBottom: 16,
                }}>
                    <svg width={22} height={22} fill="none" stroke="#9ca3af" strokeWidth={1.5} viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round"
                            d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 15.803 7.5 7.5 0 0015.803 15.803z" />
                    </svg>
                </div>
                <p style={{ fontSize: "0.875rem", fontWeight: 600, color: "#374151", marginBottom: 4 }}>
                    No results match your filters
                </p>
                <p style={{ fontSize: "0.8125rem", color: "#6b7280" }}>
                    Lower the minimum similarity threshold or change the category.
                </p>
            </div>
        );
    }

    return (
        <div>
            {/* Count bar */}
            <div style={{
                display: "flex", alignItems: "center", justifyContent: "space-between",
                paddingBottom: 16, marginBottom: 16,
                borderBottom: "1px solid #f3f4f6",
            }}>
                <p style={{ fontSize: "0.875rem", color: "#6b7280" }}>
                    <strong style={{ color: "#111827" }}>{sorted.length}</strong> products found
                </p>
                <div style={{ display: "flex", gap: 4 }}>
                    {sorted.slice(0, 3).map(p => (
                        <span key={p.id} style={{
                            fontSize: 11, fontWeight: 600,
                            backgroundColor: "#f0fdf4", color: "#16a34a",
                            border: "1px solid #bbf7d0",
                            borderRadius: 999, padding: "2px 8px",
                        }}>
                            {Math.round(p.score * 100)}%
                        </span>
                    ))}
                </div>
            </div>

            {/* Grid */}
            <div style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))",
                gap: 16,
            }}>
                {sorted.map((product, i) => (
                    <div key={product.id} className="fade-up" style={{ animationDelay: `${i * 30}ms` }}>
                        <ProductCard product={product} />
                    </div>
                ))}
            </div>
        </div>
    );
}
