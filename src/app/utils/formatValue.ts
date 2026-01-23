export function formatValue(
    value: any,
    format?: 'currency' | 'percentage' | 'number' | 'text' | 'date',
    options?: { currencySymbol?: string; decimals?: number }
): string {
    if (value === null || value === undefined) return '-';

    const { currencySymbol = '$', decimals = 2 } = options || {};

    switch (format) {
        case 'currency':
            const numValue = parseFloat(value);
            if (isNaN(numValue)) return value.toString();
            return `${currencySymbol}${numValue.toLocaleString(undefined, {
                minimumFractionDigits: decimals,
                maximumFractionDigits: decimals
            })}`;

        case 'percentage':
            const pctValue = parseFloat(value);
            if (isNaN(pctValue)) return value.toString();
            return `${pctValue.toFixed(decimals)}%`;

        case 'number':
            const num = parseFloat(value);
            if (isNaN(num)) return value.toString();
            return num.toLocaleString(undefined, {
                minimumFractionDigits: decimals,
                maximumFractionDigits: decimals
            });

        case 'date':
            const date = new Date(value);
            if (isNaN(date.getTime())) return value.toString();
            return date.toLocaleDateString();

        default:
            return value.toString();
    }
}