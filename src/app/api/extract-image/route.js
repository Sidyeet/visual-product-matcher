export async function GET(request) {
    const { searchParams } = new URL(request.url);
    const pageUrl = searchParams.get("url");

    if (!pageUrl) {
        return Response.json({ error: "Missing url parameter" }, { status: 400 });
    }

    // If it already looks like a direct image URL, just return it as-is
    const imageExtensions = /\.(jpg|jpeg|png|webp|gif|avif|bmp|svg)(\?.*)?$/i;
    if (imageExtensions.test(pageUrl)) {
        return Response.json({ imageUrl: pageUrl });
    }

    try {
        const res = await fetch(pageUrl, {
            headers: {
                // Mimic a real browser to avoid bot-blocking
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
                "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
                "Accept-Language": "en-US,en;q=0.5",
            },
            // 8 second timeout
            signal: AbortSignal.timeout(8000),
        });

        if (!res.ok) {
            return Response.json({ error: `Page returned ${res.status}` }, { status: 502 });
        }

        const html = await res.text();

        // Priority order for image extraction:
        // 1. og:image  2. twitter:image  3. First large <img> src
        const matchers = [
            /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i,
            /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i,
            /<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']+)["']/i,
            /<meta[^>]+content=["']([^"']+)["'][^>]+name=["']twitter:image["']/i,
            // Fallback: first <img src="..."> that looks like a real image
            /<img[^>]+src=["'](https?:\/\/[^"']+\.(?:jpg|jpeg|png|webp)[^"']*)["']/i,
        ];

        for (const re of matchers) {
            const match = html.match(re);
            if (match?.[1]) {
                let found = match[1].trim();
                // Resolve relative URLs
                if (found.startsWith("//")) found = "https:" + found;
                else if (found.startsWith("/")) {
                    const base = new URL(pageUrl);
                    found = base.origin + found;
                }
                return Response.json({ imageUrl: found });
            }
        }

        return Response.json({ error: "No image found on this page." }, { status: 404 });
    } catch (err) {
        const msg = err.name === "TimeoutError"
            ? "Request timed out — the page took too long to respond."
            : "Could not reach the page. It may block automated access.";
        return Response.json({ error: msg }, { status: 502 });
    }
}
