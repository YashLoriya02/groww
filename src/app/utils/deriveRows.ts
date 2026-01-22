export function deriveRows(data: any): any[] {
    if (!data) return [];

    if (Array.isArray(data)) return data;

    if (typeof data === "object") {
        for (const k of ["data", "result", "results", "items", "list"]) {
            if (Array.isArray((data as any)[k])) return (data as any)[k];
        }
    }

    if (typeof data === "object") {
        const tsKey = Object.keys(data).find((k) =>
            /Time Series|Weekly|Monthly/i.test(k)
        );
        if (tsKey && typeof data[tsKey] === "object") {
            const obj = data[tsKey];
            return Object.entries(obj).map(([date, row]) => {
                const cleaned: any = { __date: date };

                for (const [k, v] of Object.entries(row as any)) {
                    const cleanKey = String(k).replace(/^\d+\.\s*/, "");
                    cleaned[cleanKey] = v;
                    cleaned[k] = v;
                }

                return cleaned;
            });

        }
    }

    if (typeof data === "object" && !Array.isArray(data)) {
        const entries = Object.entries(data);
        if (entries.length > 0) {
            const primitives = entries.every(
                ([, v]) =>
                    v === null ||
                    ["string", "number", "boolean"].includes(typeof v)
            );
            if (primitives && entries.length >= 2) {
                return entries.map(([k, v]) => ({ __key: k, __value: v }));
            }
        }
    }

    // DFS search
    const queue: any[] = [data];
    let depth = 0;

    while (queue.length && depth < 5) {
        const next: any[] = [];
        for (const cur of queue) {
            if (!cur || typeof cur !== "object") continue;

            for (const v of Object.values(cur)) {
                if (Array.isArray(v)) return v;
                if (v && typeof v === "object") next.push(v);
            }

            for (const v of Object.values(cur)) {
                if (v && typeof v === "object" && !Array.isArray(v)) {
                    const entries = Object.entries(v);
                    if (entries.length > 0) {
                        const primitives = entries.every(
                            ([, vv]) =>
                                vv === null ||
                                ["string", "number", "boolean"].includes(typeof vv)
                        );
                        if (primitives && entries.length >= 2) {
                            return entries.map(([k, vv]) => ({ __key: k, __value: vv }));
                        }
                    }
                }
            }
        }
        queue.splice(0, queue.length, ...next);
        depth++;
    }

    return [];
}
