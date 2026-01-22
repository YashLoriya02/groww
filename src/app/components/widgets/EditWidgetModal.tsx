"use client";

import { useEffect, useMemo, useState } from "react";
import { useDashboardStore } from "../../store/dashboard.store";
import type { WidgetConfig, WidgetField, WidgetKind } from "../../types/dashboard";
import JsonExplorer from "../dashboard/JsonExplorer";

type Props = {
    open: boolean;
    onClose: () => void;
    widget: WidgetConfig;
};

const kindOptions: { value: WidgetKind; label: string; hint: string }[] = [
    { value: "card", label: "Finance Card", hint: "Single metric / watchlist style card" },
    { value: "table", label: "Table", hint: "Paginated list / grid (we’ll build next)" },
    { value: "chart", label: "Chart", hint: "Line / candle chart (we’ll build later)" },
];

export default function EditWidgetModal({ open, onClose, widget }: Props) {
    const updateWidget = useDashboardStore((s) => s.updateWidget);

    const [title, setTitle] = useState(widget.title ?? "");
    const [fields, setFields] = useState<WidgetField[]>(widget.fields ?? []);
    const [description, setDescription] = useState(widget.description ?? "");
    const [apiUrl, setApiUrl] = useState(widget.apiUrl ?? "");
    const [refreshSec, setRefreshSec] = useState<number>(widget.refreshSec ?? 15);
    const [kind, setKind] = useState<WidgetKind>(widget.kind ?? "card");

    const [testing, setTesting] = useState(false);
    const [testError, setTestError] = useState<string | null>(null);
    const [testData, setTestData] = useState<any>(null);

    // When modal opens for a different widget, sync values
    useEffect(() => {
        if (!open) return;
        setTitle(widget.title ?? "");
        setFields(widget.fields ?? []);
        setDescription(widget.description ?? "");
        setApiUrl(widget.apiUrl ?? "");
        setRefreshSec(widget.refreshSec ?? 15);
        setKind(widget.kind ?? "card");
        setTestData(null);
        setTestError(null);
    }, [open, widget]);

    const canSave = useMemo(() => {
        const baseOk = title.trim().length >= 2 && apiUrl.trim().startsWith("http");

        const fieldsOk =
            kind === "card" ? fields.length >= 1 :
                kind === "table" ? fields.length >= 1 :
                    fields.length >= 2;

        return baseOk && fieldsOk;
    }, [title, apiUrl, fields.length, kind]);

    async function testApi() {
        setTesting(true);
        setTestError(null);
        setTestData(null);

        try {
            const res = await fetch("/api/proxy", {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({ url: apiUrl.trim() }),
            });

            const json = await res.json();
            if (!res.ok) {
                setTestError(json?.error ?? "API test failed");
                setTestData(json?.data ?? null);
            } else {
                setTestData(json?.data ?? null);
                setFields([]); // same behavior as AddWidgetModal: retest => reselect fields
            }
        } catch (e: any) {
            setTestError(e?.message ?? "Network error");
        } finally {
            setTesting(false);
        }
    }

    function addField(path: string, sampleValue: unknown) {
        setFields((prev) => {
            if (prev.some((f) => f.path === path)) return prev;

            const label = path.split(".").slice(-1)[0] || path;

            return [
                ...prev,
                {
                    path,
                    label,
                    formatting: {
                        type: typeof sampleValue === "number" ? "number" : "none",
                        currency: "USD",
                        decimals: 2,
                    },
                },
            ];
        });
    }

    function removeField(path: string) {
        setFields((prev) => prev.filter((f) => f.path !== path));
    }

    function updateField(path: string, patch: Partial<WidgetField>) {
        setFields((prev) => prev.map((f) => (f.path === path ? { ...f, ...patch } : f)));
    }

    function normalizeFormatting(fmt: WidgetField["formatting"] | undefined) {
        return {
            type: fmt?.type ?? "none",
            currency: fmt?.currency ?? "USD",
            decimals: typeof fmt?.decimals === "number" ? fmt.decimals : 2,
        } as const;
    }

    function save() {
        if (!canSave) return;

        updateWidget(widget.id, {
            title: title.trim(),
            description: description.trim() || undefined,
            apiUrl: apiUrl.trim(),
            refreshSec: Math.max(5, Math.min(3600, Number(refreshSec) || 15)),
            kind,
            fields,
        });

        onClose();
    }

    if (!open) return null;

    return (
        <div className="fixed inset-0 z-50 backdrop-blur-[2px] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/60" onClick={onClose} />

            <div className="relative w-full max-w-6xl max-h-[90vh] overflow-x-hidden overflow-y-auto no-scrollbar rounded-2xl bg-[#161722] bxsd-class">
                <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
                    <div>
                        <div className="text-lg font-semibold">Edit Widget</div>
                        <div className="text-xs text-white/60">
                            Update widget configuration and fields.
                        </div>
                    </div>

                    <button
                        onClick={onClose}
                        className="rounded-lg px-3 py-2 text-sm text-white/70 hover:bg-white/10"
                    >
                        ✕
                    </button>
                </div>

                <div className="grid gap-8 p-5 md:grid-cols-2">
                    {/* left: form */}
                    <div className="space-y-4">
                        <div>
                            <label className="text-xs text-white/60">Widget Title</label>
                            <input
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                placeholder="e.g., Market Gainers"
                                className="mt-1 w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm outline-none focus:border-white/25"
                            />
                        </div>

                        <div>
                            <label className="text-xs text-white/60">Description (optional)</label>
                            <input
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                placeholder="Short note about this widget"
                                className="mt-1 w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm outline-none focus:border-white/25"
                            />
                        </div>

                        <div>
                            <label className="text-xs text-white/60">
                                API URL (use <span className="text-white/80">{`{{API_KEY}}`}</span> if needed)
                            </label>
                            <input
                                value={apiUrl}
                                onChange={(e) => setApiUrl(e.target.value)}
                                placeholder="https://...apikey={{API_KEY}}"
                                className="mt-1 w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm outline-none focus:border-white/25"
                            />
                            <div className="mt-1 ml-1 text-[11px] text-white/50">
                                *This app supports multiple finance APIs (stocks).
                            </div>
                        </div>

                        <div className="flex flex-col gap-3">
                            <div>
                                <label className="text-xs text-white/60">Refresh (seconds)</label>
                                <input
                                    type="number"
                                    value={refreshSec}
                                    onChange={(e) => setRefreshSec(Number(e.target.value))}
                                    min={5}
                                    max={3600}
                                    className="mt-1 w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm outline-none focus:border-white/25"
                                />
                                <div className="mt-1 ml-1 text-[11px] text-white/50">
                                    Configurable interval required.
                                </div>
                            </div>

                            <div>
                                <label className="text-xs text-white/60">Widget Type</label>
                                <select
                                    value={kind}
                                    onChange={(e) => setKind(e.target.value as WidgetKind)}
                                    className="mt-1 w-full rounded-xl border border-white/10 bg-[#0b1220] px-3 py-2 text-sm outline-none focus:border-white/25"
                                >
                                    {kindOptions.map((k) => (
                                        <option key={k.value} value={k.value}>
                                            {k.label}
                                        </option>
                                    ))}
                                </select>
                                <div className="mt-1 ml-1 text-[11px] text-white/50">
                                    Cards / Tables / Charts are required widget types.
                                </div>
                            </div>
                        </div>

                        <div className="flex gap-3 pt-2">
                            <button
                                onClick={testApi}
                                disabled={testing || !apiUrl.trim().startsWith("http")}
                                className="rounded-xl bg-white/10 px-8 py-2 text-sm font-semibold hover:bg-white/15 disabled:opacity-40"
                            >
                                {testing ? "Testing..." : "Test API"}
                            </button>

                            <button
                                onClick={save}
                                disabled={!canSave}
                                className="rounded-xl bg-emerald-500 px-8 py-2 text-sm font-semibold text-black hover:bg-emerald-400 disabled:opacity-40"
                            >
                                Save Changes
                            </button>
                        </div>

                        {(testError || testData) && (
                            <div className="rounded-xl border border-white/10 bg-black/20 p-3 text-sm">
                                {testError ? (
                                    <div className="text-rose-300">
                                        {testError}
                                        <div className="mt-1 text-xs text-white/60">
                                            Rate limits / invalid key / CORS are common errors.
                                        </div>
                                    </div>
                                ) : (
                                    <div className="text-emerald-200">API looks good ✅</div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* right side */}
                    <div className="space-y-3">
                        {/* Selected fields */}
                        <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
                            <div className="flex items-center justify-between">
                                <div className="font-semibold">Selected Fields</div>
                                <div className="text-xs text-white/60">{fields.length} selected</div>
                            </div>

                            {fields.length === 0 ? (
                                <div className="mt-3 rounded-xl border border-white/10 bg-black/30 p-3 text-xs text-white/60">
                                    Test the API, then pick fields from the JSON Explorer below (click <b>Add</b>).
                                </div>
                            ) : (
                                <div className="mt-3 space-y-3">
                                    {fields.map((f) => (
                                        <div key={f.path} className="rounded-xl border border-white/10 bg-black/30 p-3">
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="min-w-0">
                                                    <div className="text-xs text-white/50">Path</div>
                                                    <div className="truncate text-sm text-white/85">{f.path}</div>
                                                </div>

                                                <button
                                                    type="button"
                                                    onClick={() => removeField(f.path)}
                                                    className="rounded-lg bg-white/10 px-2 py-1 text-xs text-white/80 hover:bg-white/15"
                                                >
                                                    Remove
                                                </button>
                                            </div>

                                            <div className="mt-3 grid grid-cols-2 gap-3">
                                                <div>
                                                    <div className="text-xs text-white/50">Label</div>
                                                    <input
                                                        value={f.label}
                                                        onChange={(e) => updateField(f.path, { label: e.target.value })}
                                                        className="mt-1 w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm outline-none focus:border-white/25"
                                                    />
                                                </div>

                                                <div>
                                                    <div className="text-xs text-white/50">Format</div>
                                                    <select
                                                        value={f.formatting?.type ?? "none"}
                                                        onChange={(e) =>
                                                            updateField(f.path, {
                                                                formatting: {
                                                                    ...(f.formatting ?? { currency: "USD", decimals: 2 }),
                                                                    type: e.target.value as any,
                                                                },
                                                            })
                                                        }
                                                        className="mt-1 w-full rounded-lg border border-white/10 bg-[#0b1220] px-3 py-2 text-sm outline-none focus:border-white/25"
                                                    >
                                                        <option value="none">None</option>
                                                        <option value="number">Number</option>
                                                        <option value="currency">Currency</option>
                                                        <option value="percentage">Percentage</option>
                                                    </select>
                                                </div>

                                                {(f.formatting?.type === "currency" ||
                                                    f.formatting?.type === "number" ||
                                                    f.formatting?.type === "percentage") && (
                                                        <>
                                                            {f.formatting?.type === "currency" && (
                                                                <div>
                                                                    <div className="text-xs text-white/50">Currency</div>
                                                                    <input
                                                                        value={f.formatting?.currency ?? "USD"}
                                                                        onChange={(e) =>
                                                                            updateField(f.path, {
                                                                                formatting: {
                                                                                    ...normalizeFormatting(f.formatting),
                                                                                    type: "currency",
                                                                                    currency: e.target.value.toUpperCase(),
                                                                                },
                                                                            })
                                                                        }
                                                                        className="mt-1 w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm outline-none focus:border-white/25"
                                                                        placeholder="USD / INR"
                                                                    />
                                                                </div>
                                                            )}

                                                            <div>
                                                                <div className="text-xs text-white/50">Decimals</div>
                                                                <input
                                                                    type="number"
                                                                    min={0}
                                                                    max={8}
                                                                    value={f.formatting?.decimals ?? 2}
                                                                    onChange={(e) =>
                                                                        updateField(f.path, {
                                                                            formatting: {
                                                                                ...normalizeFormatting(f.formatting),
                                                                                type: f.formatting?.type ?? "number",
                                                                                decimals: Number(e.target.value) || 0,
                                                                            },
                                                                        })
                                                                    }
                                                                    className="mt-1 w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm outline-none focus:border-white/25"
                                                                />
                                                            </div>
                                                        </>
                                                    )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* JSON Explorer */}
                        {testData ? (
                            <JsonExplorer data={testData} onPick={addField} />
                        ) : (
                            <div className="rounded-2xl border border-white/10 bg-black/20 p-4 text-sm text-white/70">
                                Test the API to unlock field selection.
                            </div>
                        )}

                        {/* Raw JSON Preview (debug) */}
                        <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
                            <div className="flex items-center justify-between">
                                <div className="font-semibold">Raw Preview</div>
                                <div className="text-xs text-white/60">for debugging</div>
                            </div>

                            <div className="mt-3 max-h-55 overflow-auto rounded-xl border border-white/10 bg-black/30 p-3 text-xs text-white/80">
                                <pre className="whitespace-pre-wrap wrap-break-word">
                                    {testData ? JSON.stringify(testData, null, 2) : "No data yet."}
                                </pre>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
