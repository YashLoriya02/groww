import { NextResponse } from "next/server";

type CacheEntry = { data: any; timestamp: number };

const cache = new Map<string, CacheEntry>();
const DEFAULT_CACHE_DURATION_MS = 60_000; // 1 min

function withApiKeyInUrl(url: string, apiKey?: string) {
    if (!apiKey) return url;

    return url
        .replaceAll("{{API_KEY}}", apiKey)
        .replaceAll("{API_KEY}", apiKey);
}

function getCacheKey(url: string, apiKey?: string) {
    return `${url}::${apiKey ?? ""}`;
}

export async function POST(req: Request) {
    try {
        const body = await req.json().catch(() => null);

        const url = typeof body?.url === "string" ? body.url.trim() : "";
        const apiKey = typeof body?.apiKey === "string" ? body.apiKey.trim() : undefined;

        const useCache = body?.useCache !== false;

        const cacheDurationMs =
            typeof body?.cacheDurationMs === "number" && body.cacheDurationMs > 0
                ? Math.min(body.cacheDurationMs, 60 * 60_000) // cap at 1 hour
                : DEFAULT_CACHE_DURATION_MS;

        if (!url || !url.startsWith("http")) {
            return NextResponse.json(
                { ok: false, error: "Invalid URL. Must start with http/https." },
                { status: 400 }
            );
        }

        const finalUrl = withApiKeyInUrl(url, apiKey);
        const cacheKey = getCacheKey(finalUrl, apiKey);

        // cache hit
        if (useCache) {
            const cached = cache.get(cacheKey);
            if (cached && Date.now() - cached.timestamp < cacheDurationMs) {
                return NextResponse.json({ ok: true, data: cached.data, cached: true });
            }
        }

        const headers: HeadersInit = {
            Accept: "application/json",
        };

        if (apiKey) {
            headers["Authorization"] = `Bearer ${apiKey}`;
        }

        const res = await fetch(finalUrl, {
            method: "GET",
            headers,
            cache: "no-store",
        });

        const contentType = res.headers.get("content-type") || "";
        const isJson = contentType.toLowerCase().includes("application/json");

        let data: any = null;
        if (isJson) {
            data = await res.json().catch(() => null);
        } else {
            const text = await res.text().catch(() => "");
            data = text ? { raw: text } : null;
        }

        if (!res.ok) {
            if (res.status === 429) {
                return NextResponse.json(
                    { ok: false, error: "Rate limit exceeded. Please try again later.", data },
                    { status: 429 }
                );
            }

            if (res.status === 401) {
                return NextResponse.json(
                    { ok: false, error: "Invalid API key or unauthorized access.", data },
                    { status: 401 }
                );
            }

            return NextResponse.json(
                { ok: false, error: `HTTP ${res.status}: ${res.statusText}`, data },
                { status: res.status }
            );
        }

        cache.set(cacheKey, { data, timestamp: Date.now() });

        return NextResponse.json({ ok: true, data, cached: false });
    } catch (err: any) {
        const msg =
            err instanceof TypeError && String(err.message).toLowerCase().includes("fetch")
                ? "Network error. Please check the URL and your connection."
                : err?.message ?? "Unknown error occurred";

        return NextResponse.json({ ok: false, error: msg }, { status: 500 });
    }
}
