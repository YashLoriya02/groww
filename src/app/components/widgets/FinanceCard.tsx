"use client";

import type { WidgetConfig } from "../../types/dashboard";
import { useWidgetData } from "../../hooks/useWidgetData";
import { getByPath } from "../../utils/jsonPath";
import { formatValue } from "../../utils/format";
import { useState } from "react";
import { useDashboardStore } from "@/app/store/dashboard.store";
import EditWidgetModal from "./EditWidgetModal";
import { Pencil, PencilLine, RefreshCcw, Trash2 } from "lucide-react";
import DeleteWidgetModal from "./DeleteWidgetModal";

function timeAgo(ts: number) {
    const s = Math.floor((Date.now() - ts) / 1000);
    if (s < 5) return "just now";
    if (s < 60) return `${s}s ago`;
    const m = Math.floor(s / 60);
    if (m < 60) return `${m}m ago`;
    const h = Math.floor(m / 60);
    return `${h}h ago`;
}

export default function FinanceCard({ widget }: { widget: WidgetConfig }) {
    const { data, loading, error, lastUpdatedAt, refetch } = useWidgetData(
        widget.apiUrl,
        widget.refreshSec
    );

    const [editOpen, setEditOpen] = useState(false);
    const [deleteOpen, setDeleteOpen] = useState(false);
    const deleteWidget = useDashboardStore((s) => s.deleteWidget);

    const fields = widget.fields.slice(0, 4);

    return (
        <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <div className="truncate text-base font-semibold">{widget.title}</div>
                    {widget.description ? (
                        <div className="mt-1 line-clamp-2 text-xs text-white/60">
                            {widget.description}
                        </div>
                    ) : (
                        <div className="mt-1 text-xs text-white/50">{widget.apiUrl}</div>
                    )}
                </div>

                <div className="flex items-center gap-2">
                    <button
                        onClick={refetch}
                        className="rounded-xl bg-white/10 p-2 hover:bg-white/15 transition"
                        title="Refresh"
                    >
                        <RefreshCcw className="h-4 w-4 text-white/80" />
                    </button>

                    <button
                        onClick={() => setEditOpen(true)}
                        className="rounded-xl bg-white/10 p-2 hover:bg-white/15 transition"
                        title="Edit widget"
                    >
                        <Pencil className="h-4 w-4 text-white/80" />
                    </button>

                    <button
                        onClick={() => setDeleteOpen(true)}
                        className="rounded-xl bg-white/10 p-2 hover:bg-white/15 transition"
                        title="Delete widget"
                    >
                        <Trash2 className="h-4 w-4 text-rose-300" />
                    </button>
                </div>

                <EditWidgetModal
                    open={editOpen}
                    onClose={() => setEditOpen(false)}
                    widget={widget}
                />

                <DeleteWidgetModal
                    open={deleteOpen}
                    onClose={() => setDeleteOpen(false)}
                    title="Delete this widget?"
                    message={`"${widget.title}" will be removed from your dashboard.`}
                    onConfirm={() => {
                        deleteWidget(widget.id);
                        setDeleteOpen(false);
                    }}
                />
            </div>

            <div className="mt-3 flex items-center justify-between text-[11px] text-white/50">
                <div>Refresh: {widget.refreshSec}s</div>
                <div>{lastUpdatedAt ? `Updated ${timeAgo(lastUpdatedAt)}` : "—"}</div>
            </div>

            <div className="mt-4 rounded-xl border border-white/10 bg-black/20 p-3">
                {loading && (
                    <div className="text-sm text-white/70">
                        Loading data…
                        <div className="mt-2 h-2 w-full rounded bg-white/10" />
                        <div className="mt-2 h-2 w-3/4 rounded bg-white/10" />
                    </div>
                )}

                {!loading && error && (
                    <div className="text-sm text-rose-300">
                        {error}
                    </div>
                )}

                {!loading && !error && (
                    <div className="space-y-3">
                        {fields.length === 0 ? (
                            <div className="text-sm text-white/70">
                                No fields selected.
                                <div className="mt-1 text-xs text-white/50">
                                    Edit widget and choose fields from the JSON Explorer.
                                </div>
                            </div>
                        ) : (
                            fields.map((f) => {
                                const raw = getByPath(data, f.path);
                                const val = formatValue(raw, f.formatting);
                                return (
                                    <div key={f.path} className="flex items-center justify-between gap-3">
                                        <div className="text-xs text-white/60">{f.label}</div>
                                        <div className="truncate text-sm font-semibold text-white">
                                            {val}
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
