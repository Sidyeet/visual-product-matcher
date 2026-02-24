"use client";

import Image from "next/image";
import { useState } from "react";

function StarRow({ rating }) {
    const full = Math.floor(rating);
    return (
        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
            <div style={{ display: "flex", gap: 1 }}>
                {[1, 2, 3, 4, 5].map(i => (
                    <svg key={i} width={12} height={12} viewBox="0 0 24 24"
                        fill={i <= full ? "#f59e0b" : "none"}
                        stroke="#f59e0b" strokeWidth={1.5}>
                        <path strokeLinecap="round" strokeLinejoin="round"
                            d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.385a.562.562 0 00-.182-.557l-4.204-3.602a.562.562 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z" />
                    </svg>
                ))}
            </div>
            <span style={{ fontSize: 11, color: "#9ca3af" }}>{rating.toFixed(1)}</span>
        </div>
    );
}

export default function ProductCard({ product }) {
    const { name, category, price, rating, imageUrl, score } = product;
    const pct = score !== undefined ? Math.round(score * 100) : null;
    const [hovered, setHovered] = useState(false);

    return (
        <div
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            style={{
                backgroundColor: "#fff",
                border: `1px solid ${hovered ? "#d1d5db" : "#e5e7eb"}`,
                borderRadius: 12,
                overflow: "hidden",
                boxShadow: hovered
                    ? "0 4px 14px rgba(0,0,0,0.09)"
                    : "0 1px 3px rgba(0,0,0,0.06)",
                transform: hovered ? "translateY(-2px)" : "translateY(0)",
                transition: "all 0.2s ease",
                cursor: "pointer",
                display: "flex",
                flexDirection: "column",
            }}
        >
            {/* Image */}
            <div style={{ position: "relative", aspectRatio: "1/1", backgroundColor: "#f9fafb", overflow: "hidden" }}>
                <Image src={imageUrl} alt={name} fill
                    style={{
                        objectFit: "cover", transition: "transform 0.3s ease",
                        transform: hovered ? "scale(1.04)" : "scale(1)"
                    }}
                    sizes="(max-width: 640px) 50vw, 25vw"
                    unoptimized />

                {/* Score badge */}
                {pct !== null && (
                    <div style={{
                        position: "absolute", top: 8, right: 8,
                        backgroundColor: pct >= 65 ? "#f0fdf4" : "#f9fafb",
                        color: pct >= 65 ? "#16a34a" : "#9ca3af",
                        border: `1px solid ${pct >= 65 ? "#bbf7d0" : "#e5e7eb"}`,
                        borderRadius: 999, padding: "3px 8px",
                        fontSize: 11, fontWeight: 600,
                    }}>
                        {pct}%
                    </div>
                )}

                {/* Category */}
                <div style={{
                    position: "absolute", bottom: 8, left: 8,
                    backgroundColor: "rgba(255,255,255,0.92)",
                    border: "1px solid rgba(0,0,0,0.06)",
                    borderRadius: 6, padding: "2px 8px",
                    fontSize: 11, fontWeight: 500, color: "#374151",
                    backdropFilter: "blur(4px)",
                }}>
                    {category}
                </div>
            </div>

            {/* Content */}
            <div style={{ padding: "12px 14px 14px", display: "flex", flexDirection: "column", flex: 1 }}>
                <p style={{
                    fontSize: "0.8125rem", fontWeight: 500, color: "#111827",
                    display: "-webkit-box", WebkitLineClamp: 2,
                    WebkitBoxOrient: "vertical", overflow: "hidden",
                    lineHeight: 1.5,
                    transition: "color 0.15s",
                    ...(hovered ? { color: "#16a34a" } : {}),
                }}>
                    {name}
                </p>
                <div style={{
                    marginTop: "auto", paddingTop: 10,
                    borderTop: "1px solid #f3f4f6",
                    display: "flex", alignItems: "center", justifyContent: "space-between",
                    marginBlockStart: 10,
                }}>
                    <span style={{ fontSize: "0.9rem", fontWeight: 700, color: "#111827" }}>
                        ${price.toFixed(2)}
                    </span>
                    <StarRow rating={rating} />
                </div>
            </div>
        </div>
    );
}
