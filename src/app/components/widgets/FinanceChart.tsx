"use client";

import { useMemo, useState } from "react";
import type { WidgetConfig } from "../../types/dashboard";
import { useWidgetData } from "../../hooks/useWidgetData";
import { deriveRows } from "../../utils/deriveRows";
import { getByPath } from "../../utils/jsonPath";
import { formatValue } from "../../utils/format";

import {
    Chart as ChartJS,
    LineElement,
    PointElement,
    LinearScale,
    CategoryScale,
    Tooltip,
    Legend,
} from "chart.js";
import { Line } from "react-chartjs-2";
import { RxReload } from "react-icons/rx";
import { useDashboardStore } from "@/app/store/dashboard.store";
import { Pencil, RefreshCcw, Trash2 } from "lucide-react";
import EditWidgetModal from "./EditWidgetModal";
import DeleteWidgetModal from "./DeleteWidgetModal";

ChartJS.register(LineElement, PointElement, LinearScale, CategoryScale, Tooltip, Legend);

type Interval = "daily" | "weekly" | "monthly";

function pickIntervalSubset(rows: any[], interval: Interval) {
    // naive downsampling: daily = all, weekly = every 7th, monthly = every 30th
    const step = interval === "daily" ? 1 : interval === "weekly" ? 7 : 30;
    return rows.filter((_, i) => i % step === 0);
}

export default function StockChart({ widget }: { widget: WidgetConfig }) {
    const { data, loading, error, lastUpdatedAt, refetch } = useWidgetData(
        widget.apiUrl,
        widget.refreshSec
    );

    const [editOpen, setEditOpen] = useState(false);
    const [deleteOpen, setDeleteOpen] = useState(false);

    const deleteWidget = useDashboardStore((s) => s.deleteWidget);

    const [interval, setInterval] = useState<Interval>("daily");

    const rows = useMemo(() => {
        const r = deriveRows(data);

        if (r.length && r[0]?.__date) {
            return [...r].sort((a, b) => String(a.__date).localeCompare(String(b.__date)));
        }
        return r;
    }, [data]);

    const hasTimeSeries = rows?.[0]?.__date != null;

    const xField = widget.fields[0] ?? (hasTimeSeries
        ? ({ path: "__date", label: "Date" } as any)
        : ({ path: "__key", label: "Key" } as any));

    const yField = widget.fields[1] ?? (hasTimeSeries
        ? ({ path: "close", label: "Close", formatting: { type: "number", currency: "USD", decimals: 2 } } as any)
        : ({ path: "__value", label: "Value" } as any));


    const subset = useMemo(() => pickIntervalSubset(rows, interval), [rows, interval]);

    const { labels, values } = useMemo(() => {
        if (!xField || !yField) return { labels: [], values: [] };

        const xf = xField.path.includes("__date") ? "__date" : xField.path;
        const yf = yField.path;

        const norm = (p: string) =>
            p.replace(/^root\[\d+\]\./, "").replace(/^[a-zA-Z_$][\w$]*\[\d+\]\./, "").replace(/^\[\d+\]\./, "");

        const nx = norm(xf);
        const ny = norm(yf);

        const labs: string[] = [];
        const vals: number[] = [];

        for (const r of subset) {
            const xRaw = getByPath(r, nx);
            const yRaw = getByPath(r, ny);

            const x = xRaw == null ? "" : String(xRaw);
            const y = typeof yRaw === "number" ? yRaw : Number(yRaw);

            if (!x) continue;
            if (Number.isNaN(y)) continue;

            labs.push(x);
            vals.push(y);
        }

        return { labels: labs, values: vals };
    }, [subset, xField, yField]);

    const chartData = useMemo(() => {
        return {
            labels,
            datasets: [
                {
                    label: yField?.label ?? "Value",
                    data: values,
                    tension: 0.25,
                    pointRadius: 0,
                    borderWidth: 2,
                },
            ],
        };
    }, [labels, values, yField?.label]);

    const options = useMemo(() => {
        return {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: true },
                tooltip: { enabled: true },
            },
            scales: {
                x: { ticks: { maxTicksLimit: 8 } },
                y: { ticks: { maxTicksLimit: 6 } },
            },
        } as const;
    }, []);

    return (
        <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <div className="truncate text-base font-semibold">{widget.title}</div>
                    <div className="mt-1 text-xs text-white/50">
                        Interval: {interval.toUpperCase()} • Refresh: {widget.refreshSec}s
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <select
                        value={interval}
                        onChange={(e) => setInterval(e.target.value as Interval)}
                        className="rounded-xl border border-white/10 bg-[#0b1220] px-3 py-2 text-xs outline-none focus:border-white/25"
                        title="Interval"
                    >
                        <option value="daily">Daily</option>
                        <option value="weekly">Weekly</option>
                        <option value="monthly">Monthly</option>
                    </select>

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
            </div>

            <div className="mt-3 text-[11px] text-white/50">
                {lastUpdatedAt ? `Updated ${new Date(lastUpdatedAt).toLocaleTimeString()}` : "—"}
            </div>

            <div className="mt-4 h-65 rounded-xl border border-white/10 bg-black/20 p-3">
                {loading && <div className="text-sm text-white/70">Loading chart…</div>}

                {!loading && error && <div className="text-sm text-rose-300">{error}</div>}

                {!loading && !error && (
                    <>
                        {!xField || !yField ? (
                            <div className="text-sm text-white/70">
                                Chart needs at least 2 selected fields:
                                <div className="mt-1 text-xs text-white/50">
                                    1) X-axis (date/symbol) and 2) Y-axis (price/value).
                                </div>
                            </div>
                        ) : labels.length === 0 ? (
                            <div className="text-sm text-white/70">
                                No valid points found.
                                <div className="mt-1 text-xs text-white/50">
                                    Tip: Ensure Y field is numeric. Current sample:{" "}
                                    {formatValue(getByPath(rows?.[0], yField.path), yField.formatting)}
                                </div>
                            </div>
                        ) : (
                            <Line data={chartData} options={options} />
                        )}
                    </>
                )}
            </div>
        </div>
    );
}
