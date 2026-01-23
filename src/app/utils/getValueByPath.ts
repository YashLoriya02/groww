export function getValueByPath(obj: any, path: string): any {
    if (!path || !obj) return undefined;

    const keys = path.replace(/\[(\d+)\]/g, '.$1').split('.');
    let result = obj;

    for (const key of keys) {
        if (result === null || result === undefined) return undefined;
        result = result[key];
    }

    return result;
}