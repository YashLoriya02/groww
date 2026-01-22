"use client";

import { useMemo, useState } from "react";
import type { WidgetConfig } from "../../types/dashboard";
import { useWidgetData } from "../../hooks/useWidgetData";
import { deriveRows } from "../../utils/deriveRows";
import { getByPath } from "../../utils/jsonPath";
import { formatValue } from "../../utils/format";
import { RxReload } from "react-icons/rx";
import EditWidgetModal from "./EditWidgetModal";
import { Pencil, RefreshCcw, Trash2 } from "lucide-react";
import { useDashboardStore } from "@/app/store/dashboard.store";
import DeleteWidgetModal from "./DeleteWidgetModal";

const PAGE_SIZE = 10;

function normalizeRowPath(path: string) {
    return path
        .replace(/^root\[\d+\]\./, "")
        .replace(/^[a-zA-Z_$][\w$]*\[\d+\]\./, "")
        .replace(/^\[\d+\]\./, "");
}

export default function FinanceTable({ widget }: { widget: WidgetConfig }) {
    const { data, loading, error, lastUpdatedAt, refetch } = useWidgetData(
        widget.apiUrl,
        widget.refreshSec
    );

    const [editOpen, setEditOpen] = useState(false);
    const [deleteOpen, setDeleteOpen] = useState(false);
    const deleteWidget = useDashboardStore((s) => s.deleteWidget);

    const [q, setQ] = useState("");
    const [page, setPage] = useState(1);

    const rows = useMemo(() => deriveRows(data), [data]);

    const filtered = useMemo(() => {
        const query = q.trim().toLowerCase();
        if (!query) return rows;

        return rows.filter((r) => {
            try {
                const s = JSON.stringify(r).toLowerCase();
                return s.includes(query);
            } catch {
                return false;
            }
        });
    }, [rows, q]);

    const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));

    const pageRows = useMemo(() => {
        const safePage = Math.min(Math.max(1, page), totalPages);
        const start = (safePage - 1) * PAGE_SIZE;
        return filtered.slice(start, start + PAGE_SIZE);
    }, [filtered, page, totalPages]);

    const columns = useMemo(() => {
        if (widget.fields.length > 0) {
            return widget.fields.map((f) => ({
                ...f,
                _rowPath: normalizeRowPath(f.path),
            }));
        }

        const first = rows?.[0];
        if (!first || typeof first !== "object") {
            return [
                { path: "__key", label: "Key", formatting: { type: "none", currency: "USD", decimals: 2 } as any, _rowPath: "__key" },
                { path: "__value", label: "Value", formatting: { type: "number", currency: "USD", decimals: 2 } as any, _rowPath: "__value" },
            ];
        }

        const keys = Object.keys(first)
            .filter((k) => !k.startsWith("__"))
            .slice(0, 6);

        return keys.map((k) => ({
            path: k,
            label: k,
            formatting: { type: "none", currency: "USD", decimals: 2 } as any,
            _rowPath: k,
        }));
    }, [widget.fields, rows]);


    return (
        <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <div className="truncate text-base font-semibold">{widget.title}</div>
                    <div className="mt-1 text-xs text-white/50">
                        Rows: {rows.length} • Refresh: {widget.refreshSec}s
                    </div>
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

            <div className="mt-3 flex flex-wrap items-center gap-3">
                <input
                    value={q}
                    onChange={(e) => {
                        setQ(e.target.value);
                        setPage(1);
                    }}
                    placeholder="Search rows…"
                    className="w-full md:w-65 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm outline-none focus:border-white/25"
                />

                <div className="ml-auto text-[11px] text-white/50">
                    {lastUpdatedAt ? `Updated` : ""} {lastUpdatedAt ? new Date(lastUpdatedAt).toLocaleTimeString() : "—"}
                </div>
            </div>

            <div className="mt-4 overflow-hidden rounded-xl border border-white/10">
                {loading && (
                    <div className="p-4 text-sm text-white/70">Loading table…</div>
                )}

                {!loading && error && (
                    <div className="p-4 text-sm text-rose-300">{error}</div>
                )}

                {!loading && !error && (
                    <>
                        {columns.length === 0 ? (
                            <div className="p-4 text-sm text-white/70">
                                No columns selected. Edit widget and choose fields.
                            </div>
                        ) : pageRows.length === 0 ? (
                            <div className="p-4 text-sm text-white/70">
                                No rows found.
                            </div>
                        ) : (
                            <div className="overflow-auto">
                                <table className="min-w-full text-sm">
                                    <thead className="bg-black/30">
                                        <tr>
                                            {columns.map((c) => (
                                                <th
                                                    key={c.path}
                                                    className="whitespace-nowrap px-3 py-2 text-left text-xs font-semibold text-white/70"
                                                >
                                                    {c.label}
                                                </th>
                                            ))}
                                        </tr>
                                    </thead>

                                    <tbody>
                                        {pageRows.map((r, idx) => (
                                            <tr key={idx} className="border-t border-white/5">
                                                {columns.map((c) => {
                                                    const raw = getByPath(r, c._rowPath);
                                                    const val = formatValue(raw, c.formatting);
                                                    return (
                                                        <td key={c.path} className="whitespace-nowrap px-3 py-2 text-white/85">
                                                            {val}
                                                        </td>
                                                    );
                                                })}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </>
                )}
            </div>

            <div className="mt-3 flex items-center justify-between text-xs text-white/60">
                <div>
                    Showing {(page - 1) * PAGE_SIZE + 1}-{Math.min(page * PAGE_SIZE, filtered.length)} of {filtered.length}
                </div>

                <div className="flex items-center gap-2">
                    <button
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                        disabled={page <= 1}
                        className="rounded-lg bg-white/10 px-3 py-1.5 disabled:opacity-40 hover:bg-white/15"
                    >
                        Prev
                    </button>
                    <div>
                        Page <span className="text-white/80">{page}</span> / {totalPages}
                    </div>
                    <button
                        onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                        disabled={page >= totalPages}
                        className="rounded-lg bg-white/10 px-3 py-1.5 disabled:opacity-40 hover:bg-white/15"
                    >
                        Next
                    </button>
                </div>
            </div>
        </div>
    );
}
