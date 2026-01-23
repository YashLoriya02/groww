const cache = new Map<string, { data: any; timestamp: number }>();
const CACHE_DURATION = 60000;

export async function fetchWidgetData(
    url: string,
    apiKey?: string,
    useCache: boolean = true
): Promise<{ data?: any; error?: string }> {
    const cacheKey = `${url}-${apiKey || ''}`;

    if (useCache) {
        const cached = cache.get(cacheKey);
        if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
            return { data: cached.data };
        }
    }

    const result = await testApiConnection(url, apiKey);

    if (result.success && result.data) {
        cache.set(cacheKey, { data: result.data, timestamp: Date.now() });
        return { data: result.data };
    }

    return { error: result.error };
}

export async function testApiConnection(url: string, apiKey?: string): Promise<{ success: boolean; data?: any; error?: string }> {
    try {
        const headers: HeadersInit = {
            'Accept': 'application/json',
        };

        if (apiKey) {
            headers['Authorization'] = `Bearer ${apiKey}`;
        }

        // Handle API key in URL for some providers
        let finalUrl = url;
        if (apiKey && url.includes('{API_KEY}')) {
            finalUrl = url.replace('{API_KEY}', apiKey);
        }

        const response = await fetch(finalUrl, { headers });

        if (!response.ok) {
            if (response.status === 429) {
                return { success: false, error: 'Rate limit exceeded. Please try again later.' };
            }
            if (response.status === 401) {
                return { success: false, error: 'Invalid API key or unauthorized access.' };
            }
            return { success: false, error: `HTTP ${response.status}: ${response.statusText}` };
        }

        const data = await response.json();
        return { success: true, data };
    } catch (error) {
        if (error instanceof TypeError && error.message.includes('fetch')) {
            return { success: false, error: 'Network error. Please check the URL and your connection.' };
        }
        return { success: false, error: error instanceof Error ? error.message : 'Unknown error occurred' };
    }
}