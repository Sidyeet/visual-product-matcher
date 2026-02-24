"use client";

export default function SkeletonCard() {
    return (
        <div style={{
            backgroundColor: "#fff",
            border: "1px solid #e5e7eb",
            borderRadius: 12,
            overflow: "hidden",
            boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
        }}>
            {/* Image placeholder */}
            <div className="skeleton" style={{ width: "100%", aspectRatio: "1 / 1" }} />

            {/* Content */}
            <div style={{ padding: "14px 14px 16px" }}>
                {/* Category + score row */}
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
                    <div className="skeleton" style={{ height: 12, width: 60 }} />
                    <div className="skeleton" style={{ height: 20, width: 44, borderRadius: 999 }} />
                </div>
                {/* Name lines */}
                <div className="skeleton" style={{ height: 14, width: "80%", marginBottom: 6 }} />
                <div className="skeleton" style={{ height: 14, width: "55%", marginBottom: 14 }} />
                {/* Price + rating */}
                <div style={{ borderTop: "1px solid #f3f4f6", paddingTop: 12, display: "flex", justifyContent: "space-between" }}>
                    <div className="skeleton" style={{ height: 18, width: 56 }} />
                    <div className="skeleton" style={{ height: 14, width: 60 }} />
                </div>
            </div>
        </div>
    );
}
