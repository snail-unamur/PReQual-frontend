type EndPoint = `/${string}`

interface RequestOptions {
    params?: Record<string, string | number | boolean>
}

function buildQueryString(params?: Record<string, string | number | boolean>) {
    if (!params || Object.keys(params).length === 0) return ''
    return `?${new URLSearchParams(params as Record<string, string>).toString()}`
}

async function checkStatus(response: Response) {
    if (response.ok) return;

    let errorDetail: string | undefined;
    try {
        const data = await response.json();
        errorDetail = data.detail;
    } catch {}

    throw new DOMException(errorDetail);
}

export const get = async (endpoint: EndPoint, options?: RequestOptions) => {
    const url = `${process.env.NEXT_PUBLIC_API_URL}${endpoint}${buildQueryString(options?.params)}`

    const response = await fetch(url, {
        method: 'GET',
        headers: {
            'Content-Type': 'application/json',
        },
    })

    await checkStatus(response)
    return response.json()
}