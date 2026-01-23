import { JsonField } from "../types/widget";

export function parseJsonStructure(data: any, prefix: string = ''): JsonField[] {
    const fields: JsonField[] = [];

    if (data === null || data === undefined) {
        return fields;
    }

    if (Array.isArray(data)) {
        fields.push({
            path: prefix || 'root',
            type: 'array',
            value: data,
            isArray: true,
            arrayLength: data.length,
            children: data.length > 0 ? parseJsonStructure(data[0], `${prefix}[0]`) : []
        });
    } else if (typeof data === 'object') {
        Object.keys(data).forEach((key) => {
            const path = prefix ? `${prefix}.${key}` : key;
            const value = data[key];
            const type = Array.isArray(value) ? 'array' : typeof value;

            const field: JsonField = {
                path,
                type,
                value,
                isArray: Array.isArray(value),
                arrayLength: Array.isArray(value) ? value.length : undefined,
            };

            if (typeof value === 'object' && value !== null) {
                field.children = parseJsonStructure(value, path);
            }

            fields.push(field);
        });
    } else {
        fields.push({
            path: prefix || 'value',
            type: typeof data,
            value: data,
            isArray: false,
        });
    }

    return fields;
}