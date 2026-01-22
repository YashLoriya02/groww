import type { WidgetFormatting } from "../types/dashboard";

export function formatValue(value: unknown, fmt?: WidgetFormatting): string {
    if (value === null || value === undefined) return "—";

    const type = fmt?.type ?? "none";

    if (type === "none") {
        return typeof value === "string" ? value : String(value);
    }

    const num = typeof value === "number" ? value : Number(value);
    if (Number.isNaN(num)) return typeof value === "string" ? value : String(value);

    const decimals = typeof fmt?.decimals === "number" ? fmt.decimals : 2;

    if (type === "number") {
        return num.toFixed(decimals);
    }

    if (type === "percentage") {
        return `${num.toFixed(decimals)}%`;
    }

    if (type === "currency") {
        const currency = fmt?.currency ?? "USD";
        try {
            return new Intl.NumberFormat(undefined, {
                style: "currency",
                currency,
                maximumFractionDigits: decimals,
                minimumFractionDigits: decimals,
            }).format(num);
        } catch {
            // fallback
            return `${currency} ${num.toFixed(decimals)}`;
        }
    }

    return String(value);
}
