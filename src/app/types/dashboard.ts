export type WidgetKind = "card" | "table" | "chart";

export type WidgetFormatting = {
    type: "none" | "currency" | "percentage" | "number";
    currency?: string; // e.g. "USD", "INR"
    decimals?: number;
};

export type WidgetField = {
    path: string;        // JSON path like "data.price"
    label: string;       // user-friendly label
    formatting?: WidgetFormatting;
};

export type WidgetConfig = {
    id: string;
    title: string;
    description?: string;

    apiUrl: string;
    refreshSec: number;

    kind: WidgetKind;

    // fields chosen from API response (we’ll build selector in later steps)
    fields: WidgetField[];
};

export type LayoutItem = {
    id: string;   // widget id
    x: number;
    y: number;
    w: number;
    h: number;
};
