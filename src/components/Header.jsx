"use client";

const NAV_ITEMS = [
    { label: "How it works", href: "#how-it-works" },
    { label: "Products", href: "#products" },
    { label: "Resume", href: "#resume" },
    { label: "About", href: "#about" },
];

const NAV_LINK = {
    color: "#6b7280",
    textDecoration: "none",
    fontSize: "0.875rem",
    fontWeight: 500,
    padding: "6px 12px",
    borderRadius: "6px",
    transition: "color 0.15s, background 0.15s",
};

function smoothScroll(e, href) {
    e.preventDefault();
    const id = href.replace("#", "");
    const el = document.getElementById(id);
    if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
}

export default function Header() {
    return (
        <header style={{
            position: "sticky", top: 0, zIndex: 50,
            backgroundColor: "#ffffff",
            borderBottom: "1px solid #e5e7eb",
            boxShadow: "0 1px 4px rgba(0,0,0,0.04)",
        }}>
            <div style={{
                maxWidth: 1100, margin: "0 auto",
                padding: "0 24px",
                height: 60,
                display: "flex", alignItems: "center", justifyContent: "space-between",
            }}>
                {/* Logo */}
                <a href="#" onClick={e => smoothScroll(e, "#home")}
                    style={{ display: "flex", alignItems: "center", gap: 10, textDecoration: "none" }}>
                    <div style={{
                        width: 32, height: 32, borderRadius: 8,
                        backgroundColor: "#111827",
                        display: "flex", alignItems: "center", justifyContent: "center",
                        flexShrink: 0,
                    }}>
                        <svg width={16} height={16} fill="none" stroke="white" strokeWidth={2.5} viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round"
                                d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909" />
                        </svg>
                    </div>
                    <span style={{ fontWeight: 700, fontSize: "1rem", color: "#111827", letterSpacing: "-0.02em" }}>
                        VisualMatch
                    </span>
                </a>

                {/* Nav */}
                <nav style={{ display: "flex", gap: 4 }}>
                    {NAV_ITEMS.map(({ label, href }) => (
                        <a key={label} href={href}
                            onClick={e => smoothScroll(e, href)}
                            style={NAV_LINK}
                            onMouseEnter={e => { e.currentTarget.style.color = "#111827"; e.currentTarget.style.background = "#f9fafb"; }}
                            onMouseLeave={e => { e.currentTarget.style.color = "#6b7280"; e.currentTarget.style.background = "transparent"; }}>
                            {label}
                        </a>
                    ))}
                </nav>

                {/* Right */}
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <div style={{
                        display: "flex", alignItems: "center", gap: 6,
                        fontSize: "0.75rem", color: "#6b7280",
                        border: "1px solid #e5e7eb", borderRadius: 999,
                        padding: "4px 12px",
                    }}>
                        <span style={{ width: 6, height: 6, borderRadius: "50%", backgroundColor: "#16a34a", display: "inline-block" }} />
                        200 products
                    </div>
                    <button style={{
                        backgroundColor: "#111827", color: "#fff",
                        fontSize: "0.8125rem", fontWeight: 600,
                        padding: "8px 18px", borderRadius: 8, border: "none",
                        cursor: "pointer", transition: "background 0.15s",
                    }}
                        onMouseEnter={e => e.currentTarget.style.backgroundColor = "#1f2937"}
                        onMouseLeave={e => e.currentTarget.style.backgroundColor = "#111827"}>
                        Try free
                    </button>
                </div>
            </div>
        </header>
    );
}
