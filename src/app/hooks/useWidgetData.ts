"use client";

import { useEffect, useRef, useState } from "react";

type State = {
    data: any;
    loading: boolean;
    error: string | null;
    lastUpdatedAt: number | null;
};

export function useWidgetData(apiUrl: string, refreshSec: number) {
    const [state, setState] = useState<State>({
        data: null,
        loading: true,
        error: null,
        lastUpdatedAt: null,
    });

    const timerRef = useRef<number | null>(null);
    const abortRef = useRef<AbortController | null>(null);

    async function load() {
        abortRef.current?.abort();
        const ac = new AbortController();
        abortRef.current = ac;

        setState((s) => ({ ...s, loading: s.lastUpdatedAt === null, error: null }));

        try {
            const res = await fetch("/api/proxy", {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({ url: apiUrl }),
                signal: ac.signal,
            });

            const json = await res.json();

            if (!res.ok) {
                setState((s) => ({
                    ...s,
                    loading: false,
                    error: json?.error ?? "API error",
                    data: json?.data ?? null,
                    lastUpdatedAt: Date.now(),
                }));
                return;
            }

            setState({
                data: json?.data ?? null,
                loading: false,
                error: null,
                lastUpdatedAt: Date.now(),
            });
        } catch (e: any) {
            if (e?.name === "AbortError") return;
            setState((s) => ({
                ...s,
                loading: false,
                error: e?.message ?? "Network error",
                lastUpdatedAt: Date.now(),
            }));
        }
    }

    useEffect(() => {
        if (!apiUrl) return;

        load();

        const ms = Math.max(5, Number(refreshSec) || 15) * 1000;

        timerRef.current = window.setInterval(() => {
            load();
        }, ms);

        return () => {
            if (timerRef.current) window.clearInterval(timerRef.current);
            abortRef.current?.abort();
        };
    }, [apiUrl, refreshSec]);

    return { ...state, refetch: load };
}
