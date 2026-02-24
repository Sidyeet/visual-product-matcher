"use client";

import { useState, useCallback, useRef } from "react";

const UploadIcon = ({ color = "#9ca3af" }) => (
    <svg width={24} height={24} fill="none" stroke={color} strokeWidth={1.5} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round"
            d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
    </svg>
);

const AlertIcon = () => (
    <svg width={16} height={16} fill="none" stroke="#dc2626" strokeWidth={2} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round"
            d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
    </svg>
);

export default function ImageUploader({ onImageReady }) {
    const [tab, setTab] = useState("upload");
    const [preview, setPreview] = useState(null);
    const [url, setUrl] = useState("");
    const [error, setError] = useState("");
    const [drag, setDrag] = useState(false);
    const fileRef = useRef(null);

    const handleFile = useCallback((file) => {
        setError("");
        if (!file) return;
        if (!file.type.startsWith("image/")) { setError("Please choose a valid image (JPG, PNG, WEBP, GIF)."); return; }
        if (file.size > 10 * 1024 * 1024) { setError("File must be under 10 MB."); return; }
        const r = new FileReader();
        r.onload = e => {
            setPreview(e.target.result);
            onImageReady({ preview: e.target.result, fileName: file.name, source: "upload" });
        };
        r.readAsDataURL(file);
    }, [onImageReady]);

    const handleDrop = useCallback((e) => {
        e.preventDefault(); setDrag(false);
        handleFile(e.dataTransfer.files?.[0]);
    }, [handleFile]);

    const [extracting, setExtracting] = useState(false);

    const isDirectImage = (u) =>
        /\.(jpg|jpeg|png|webp|gif|avif|bmp|svg)(\?.*)?$/i.test(u);

    const handleUrl = async () => {
        setError("");
        const t = url.trim();
        if (!t) { setError("Please enter a URL."); return; }
        try { new URL(t); } catch { setError("Please enter a valid URL starting with https://"); return; }

        if (isDirectImage(t)) {
            // Direct image URL — load immediately as before
            setPreview(t);
            onImageReady({ preview: t, fileName: t, source: "url" });
        } else {
            // Webpage URL — extract image server-side
            setExtracting(true);
            try {
                const res = await fetch(`/api/extract-image?url=${encodeURIComponent(t)}`);
                const data = await res.json();
                if (!res.ok || data.error) {
                    setError(data.error || "Could not extract an image from that page.");
                } else {
                    setPreview(data.imageUrl);
                    onImageReady({ preview: data.imageUrl, fileName: t, source: "url" });
                }
            } catch {
                setError("Network error — please check your connection.");
            } finally {
                setExtracting(false);
            }
        }
    };

    const reset = () => { setPreview(null); setUrl(""); setError(""); setExtracting(false); onImageReady(null); };

    /* ── Preview state ── */
    if (preview) {
        return (
            <div style={{ position: "relative" }}>
                <div style={{
                    borderRadius: 12, overflow: "hidden",
                    border: "2px solid #16a34a",
                    boxShadow: "0 0 0 4px rgba(22,163,74,0.08)",
                    aspectRatio: "1/1", position: "relative",
                }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={preview} alt="Uploaded" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                        onError={() => { setError("Could not load image from URL."); setPreview(null); onImageReady(null); }} />
                </div>
                <button onClick={reset} style={{
                    position: "absolute", top: 8, right: 8,
                    width: 28, height: 28, borderRadius: 8,
                    backgroundColor: "#fff", border: "1px solid #e5e7eb",
                    boxShadow: "0 1px 4px rgba(0,0,0,0.1)",
                    color: "#6b7280", fontSize: 13, cursor: "pointer",
                    display: "flex", alignItems: "center", justifyContent: "center",
                }}>✕</button>
                <div style={{
                    marginTop: 10, display: "flex", alignItems: "center", gap: 6,
                    fontSize: "0.8125rem", color: "#6b7280",
                }}>
                    <span style={{ width: 8, height: 8, borderRadius: "50%", backgroundColor: "#16a34a", display: "inline-block", flexShrink: 0 }} />
                    Image ready. Click &quot;Find matches&quot; to search.
                </div>
            </div>
        );
    }

    /* ── Tabs ── */
    return (
        <div>
            {/* Tab bar */}
            <div style={{
                display: "flex", gap: 4, padding: 4,
                backgroundColor: "#f3f4f6", borderRadius: 10,
                marginBottom: 16,
            }}>
                {[["upload", "Upload file"], ["url", "Paste URL"]].map(([t, label]) => (
                    <button key={t} onClick={() => { setTab(t); setError(""); }}
                        style={{
                            flex: 1, padding: "8px 12px", borderRadius: 7, border: "none",
                            fontSize: "0.8125rem", fontWeight: 500, cursor: "pointer",
                            transition: "all 0.15s",
                            backgroundColor: tab === t ? "#fff" : "transparent",
                            color: tab === t ? "#111827" : "#6b7280",
                            boxShadow: tab === t ? "0 1px 3px rgba(0,0,0,0.08)" : "none",
                        }}>
                        {label}
                    </button>
                ))}
            </div>

            {/* Upload zone */}
            {tab === "upload" ? (
                <div onClick={() => fileRef.current?.click()}
                    onDragOver={e => { e.preventDefault(); setDrag(true); }}
                    onDragLeave={() => setDrag(false)}
                    onDrop={handleDrop}
                    style={{
                        display: "flex", flexDirection: "column", alignItems: "center",
                        justifyContent: "center", gap: 16,
                        minHeight: 200, borderRadius: 12, cursor: "pointer",
                        border: `2px dashed ${drag ? "#16a34a" : "#d1d5db"}`,
                        backgroundColor: drag ? "#f0fdf4" : "#f9fafb",
                        padding: "32px 24px", transition: "all 0.2s",
                    }}>
                    <div style={{
                        width: 52, height: 52, borderRadius: 12,
                        backgroundColor: drag ? "#dcfce7" : "#fff",
                        border: `1px solid ${drag ? "#86efac" : "#e5e7eb"}`,
                        display: "flex", alignItems: "center", justifyContent: "center",
                        transition: "all 0.2s",
                    }}>
                        <UploadIcon color={drag ? "#16a34a" : "#9ca3af"} />
                    </div>
                    <div style={{ textAlign: "center" }}>
                        <p style={{ fontSize: "0.9rem", fontWeight: 500, color: drag ? "#16a34a" : "#374151", margin: 0 }}>
                            {drag ? "Drop your image here" : "Drag & drop or click to upload"}
                        </p>
                        <p style={{ fontSize: "0.8rem", color: "#9ca3af", marginTop: 4 }}>
                            JPG, PNG, WEBP, GIF · max 10 MB
                        </p>
                    </div>
                    <input ref={fileRef} type="file" accept="image/*" style={{ display: "none" }}
                        onChange={e => handleFile(e.target.files?.[0])} />
                </div>
            ) : (
                /* URL input */
                <div style={{
                    backgroundColor: "#f9fafb", border: "1px solid #e5e7eb",
                    borderRadius: 12, padding: "20px",
                }}>
                    <label style={{ display: "block", fontSize: "0.875rem", fontWeight: 500, color: "#374151", marginBottom: 8 }}>
                        Image URL or Webpage URL
                    </label>
                    <div style={{ display: "flex", gap: 8 }}>
                        <input type="url" value={url}
                            onChange={e => setUrl(e.target.value)}
                            onKeyDown={e => e.key === "Enter" && handleUrl()}
                            placeholder="https://example.com/image.jpg or any page URL"
                            style={{
                                flex: 1, padding: "9px 12px", border: "1px solid #e5e7eb",
                                borderRadius: 8, fontSize: "0.875rem", color: "#111827",
                                backgroundColor: "#fff", outline: "none",
                            }}
                            onFocus={e => e.currentTarget.style.borderColor = "#16a34a"}
                            onBlur={e => e.currentTarget.style.borderColor = "#e5e7eb"}
                        />
                        <button onClick={handleUrl} disabled={extracting} style={{
                            backgroundColor: extracting ? "#9ca3af" : "#16a34a", color: "#fff", border: "none",
                            borderRadius: 8, padding: "9px 18px",
                            fontSize: "0.875rem", fontWeight: 600, cursor: extracting ? "default" : "pointer",
                            flexShrink: 0, transition: "background 0.15s",
                            display: "flex", alignItems: "center", gap: 6,
                        }}
                            onMouseEnter={e => { if (!extracting) e.currentTarget.style.backgroundColor = "#15803d"; }}
                            onMouseLeave={e => { if (!extracting) e.currentTarget.style.backgroundColor = "#16a34a"; }}>
                            {extracting ? (
                                <>
                                    <span style={{
                                        width: 12, height: 12, borderRadius: "50%",
                                        border: "2px solid rgba(255,255,255,0.4)",
                                        borderTopColor: "#fff",
                                        display: "inline-block",
                                        animation: "spin 0.7s linear infinite",
                                    }} />
                                    Extracting…
                                </>
                            ) : "Load"}
                        </button>
                    </div>
                    <p style={{ fontSize: "0.75rem", color: "#9ca3af", marginTop: 10 }}>
                        Paste a direct image URL <em>or</em> any webpage — we&apos;ll extract the best image automatically.
                    </p>
                </div>
            )}

            {/* Error */}
            {error && (
                <div style={{
                    display: "flex", alignItems: "flex-start", gap: 10,
                    marginTop: 12, padding: "10px 14px",
                    backgroundColor: "#fef2f2", border: "1px solid #fecaca",
                    borderRadius: 8, fontSize: "0.8125rem", color: "#dc2626",
                }}>
                    <div style={{ flexShrink: 0, marginTop: 1 }}><AlertIcon /></div>
                    {error}
                </div>
            )}
        </div>
    );
}
