import { NextResponse } from "next/server";

export const runtime = "nodejs";

const MAX_BYTES = 200_000;

function safeInjectApiKey(url: string) {
    const key = process.env.FINBOARD_API_KEY ?? "";
    return url.replaceAll("{{API_KEY}}", encodeURIComponent(key));
}

export async function POST(req: Request) {
    try {
        const { url } = (await req.json()) as { url?: string };

        if (!url || typeof url !== "string") {
            return NextResponse.json({ error: "Missing url" }, { status: 400 });
        }

        const finalUrl = safeInjectApiKey(url);

        const res = await fetch(finalUrl, {
            method: "GET",
            headers: { "accept": "application/json" },
        });

        const text = await res.text();
        const clipped = text.length > MAX_BYTES ? text.slice(0, MAX_BYTES) : text;

        let data: unknown = clipped;
        try {
            data = JSON.parse(clipped);
        } catch { }

        if (!res.ok) {
            return NextResponse.json(
                { error: `API Error (${res.status})`, status: res.status, data },
                { status: 502 }
            );
        }

        return NextResponse.json({ ok: true, data }, { status: 200 });
    } catch (e: any) {
        console.log(e)
        return NextResponse.json(
            { error: e?.message ?? "Proxy failed" },
            { status: 500 }
        );
    }
}
