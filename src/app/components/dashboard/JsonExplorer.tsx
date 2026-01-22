"use client";

import { useMemo, useState } from "react";

type Json = any;

type Props = {
    data: Json;
    onPick: (path: string, sampleValue: unknown) => void;
    maxDepth?: number;
};

function isPrimitive(v: any) {
    return v === null || ["string", "number", "boolean"].includes(typeof v);
}

function preview(v: any) {
    if (v === null) return "null";
    if (typeof v === "string") return v.length > 40 ? v.slice(0, 40) + "…" : v;
    if (typeof v === "number" || typeof v === "boolean") return String(v);
    if (Array.isArray(v)) return `Array(${v.length})`;
    if (typeof v === "object") return "Object";
    return String(v);
}

function joinPath(base: string, key: string) {
    return base ? `${base}.${key}` : key;
}

function joinIndex(base: string, idx: number) {
    return `${base}[${idx}]`;
}

type NodeProps = {
    label: string;
    value: any;
    path: string;
    depth: number;
    maxDepth: number;
    onPick: (path: string, sampleValue: unknown) => void;
};

function Node({ label, value, path, depth, maxDepth, onPick }: NodeProps) {
    const [open, setOpen] = useState(depth < 2);

    const canExpand =
        value !== null &&
        typeof value === "object" &&
        (Array.isArray(value) ? value.length > 0 : Object.keys(value).length > 0);

    const isLeaf = isPrimitive(value);

    return (
        <div className="pl-3">
            <div className="flex items-center gap-2 py-1">
                {canExpand ? (
                    <button
                        type="button"
                        onClick={() => setOpen((v) => !v)}
                        className="h-5 w-5 rounded bg-white/10 text-xs hover:bg-white/15"
                        aria-label={open ? "Collapse" : "Expand"}
                    >
                        {open ? "−" : "+"}
                    </button>
                ) : (
                    <div className="h-5 w-5" />
                )}

                <div className="flex min-w-0 mr-2 flex-1 items-center gap-2">
                    <div className="truncate text-xs text-white/80">
                        <span className="text-white/60">{label}</span>
                        <span className="text-white/40">:</span>{" "}
                        <span className="text-white/75">{preview(value)}</span>
                    </div>

                    {isLeaf && (
                        <button
                            type="button"
                            onClick={() => onPick(path, value)}
                            className="ml-auto rounded-lg bg-emerald-500/90 px-2 py-1 text-[11px] font-semibold text-black hover:bg-emerald-400"
                            title={`Add field: ${path}`}
                        >
                            Add
                        </button>
                    )}
                </div>
            </div>

            {canExpand && open && depth < maxDepth && (
                <div className="border-l border-white/10">
                    {Array.isArray(value)
                        ? value.slice(0, 20).map((item, idx) => (
                            <Node
                                key={idx}
                                label={`[${idx}]`}
                                value={item}
                                path={joinIndex(path, idx)}
                                depth={depth + 1}
                                maxDepth={maxDepth}
                                onPick={onPick}
                            />
                        ))
                        : Object.entries(value).map(([k, v]) => (
                            <Node
                                key={k}
                                label={k}
                                value={v}
                                path={joinPath(path, k)}
                                depth={depth + 1}
                                maxDepth={maxDepth}
                                onPick={onPick}
                            />
                        ))}
                </div>
            )}

            {canExpand && open && depth >= maxDepth && (
                <div className="pl-7 pb-2 text-[11px] text-white/40">
                    Max depth reached (increase maxDepth if needed)
                </div>
            )}
        </div>
    );
}

export default function JsonExplorer({ data, onPick, maxDepth = 6 }: Props) {
    const rootEntries = useMemo(() => {
        // show a stable root
        if (data === null || data === undefined) return [];
        if (Array.isArray(data)) return [["root", data]] as any;
        if (typeof data === "object") return Object.entries(data);
        return [["value", data]];
    }, [data]);

    return (
        <div className="rounded-2xl border border-white/10 bg-black/20 p-3">
            <div className="mb-2 flex items-center justify-between">
                <div className="text-sm font-semibold">JSON Explorer</div>
                <div className="text-[11px] text-white/50">Click “Add” on any value</div>
            </div>

            <div className="max-h-95 overflow-auto rounded-xl border border-white/10 bg-black/30 p-2">
                {rootEntries.length === 0 ? (
                    <div className="p-3 text-xs text-white/60">No data to explore.</div>
                ) : (
                    <div className="text-xs">
                        {rootEntries.map(([k, v]: any) => (
                            <Node
                                key={k}
                                label={k}
                                value={v}
                                path={k}
                                depth={0}
                                maxDepth={maxDepth}
                                onPick={onPick}
                            />
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
