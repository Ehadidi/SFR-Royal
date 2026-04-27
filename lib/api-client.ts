import { API_BASE_URL, USE_PROXY, PROXY_PATH } from '@/lib/config';

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
type QueryValue = string | number | boolean | null | undefined;

interface ApiRequestOptions<TBody = unknown> {
  method?: HttpMethod;
  endpoint: string;
  query?: Record<string, QueryValue>;
  body?: TBody | FormData;
  headers?: HeadersInit;
  token?: string;
  tokenStorageKey?: string;
  signal?: AbortSignal;
  noAuth?: boolean;
}

export class ApiError extends Error {
  status: number;
  data: unknown;

  constructor(message: string, status: number, data: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

const buildUrl = (endpoint: string, query?: Record<string, QueryValue>) => {
  let base: string;
  
  if (endpoint.startsWith('http')) {
    base = endpoint;
  } else {
    // Use local proxy in browser to avoid CORS
    if (USE_PROXY && typeof window !== 'undefined') {
      const cleanEndpoint = endpoint.replace(/^\//, '');
      base = `${PROXY_PATH}/${cleanEndpoint}`;
    } else {
      base = `${API_BASE_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;
    }
  }

  if (!query || Object.keys(query).length === 0) {
    return base;
  }

  const params = new URLSearchParams();
  Object.entries(query).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return;
    params.append(key, String(value));
  });

  const queryString = params.toString();
  return queryString ? `${base}${base.includes('?') ? '&' : '?'}${queryString}` : base;
};

const getStoredToken = (key: string) => {
  if (typeof window === 'undefined') return '';
  return localStorage.getItem(key) || '';
};

const parseResponseBody = async (response: Response) => {
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    return response.json().catch(() => null);
  }
  return response.text().catch(() => '');
};

export const request = async <TResponse = unknown, TBody = unknown>({
  method = 'GET',
  endpoint,
  query,
  body,
  headers,
  token,
  tokenStorageKey = 'token',
  signal,
  noAuth = false,
}: ApiRequestOptions<TBody>): Promise<TResponse> => {
  const requestHeaders = new Headers(headers);
  if (!requestHeaders.has('Accept')) {
    requestHeaders.set('Accept', 'application/json');
  }
  // Prevent browser from caching API responses
  if (!requestHeaders.has('Cache-Control')) {
    requestHeaders.set('Cache-Control', 'no-cache, no-store, must-revalidate');
    requestHeaders.set('Pragma', 'no-cache');
  }

  const authToken = token || getStoredToken(tokenStorageKey);
  if (!noAuth && authToken && !requestHeaders.has('Authorization')) {
    requestHeaders.set('Authorization', `Bearer ${authToken}`);
  }

  let requestBody: BodyInit | undefined;
  if (body !== undefined && body !== null) {
    if (body instanceof FormData) {
      requestBody = body;
    } else {
      requestBody = JSON.stringify(body);
      if (!requestHeaders.has('Content-Type')) {
        requestHeaders.set('Content-Type', 'application/json');
      }
    }
  }

  // Add cache-busting timestamp for GET requests to prevent disk cache
  let url = buildUrl(endpoint, query);
  if (method === 'GET') {
    url += (url.includes('?') ? '&' : '?') + `_t=${Date.now()}`;
  }

  const response = await fetch(url, {
    method,
    headers: requestHeaders,
    body: requestBody,
    signal,
    cache: 'no-store',
  });

  const data = await parseResponseBody(response);

  // Global unauthenticated handler: clear user data and redirect to /auth
  const isUnauthenticated =
    response.status === 401 ||
    (typeof data === 'object' && data !== null && 'key' in data &&
      (data as Record<string, unknown>).key === 'unauthenticated');

  if (isUnauthenticated && typeof window !== 'undefined') {
    localStorage.removeItem('provider_token');
    localStorage.removeItem('token');
    localStorage.removeItem('provider_user');
    document.cookie = 'token=; path=/; max-age=0';
    window.location.replace('/auth');
    throw new ApiError('Unauthenticated', response.status, data);
  }

  if (!response.ok) {
    const message =
      (typeof data === 'object' && data && 'msg' in data && typeof data.msg === 'string' && data.msg) ||
      `Request failed with status ${response.status}`;
    throw new ApiError(message, response.status, data);
  }

  return data as TResponse;
};

export const api = {
  get: <TResponse = unknown>(
    endpoint: string,
    options?: Omit<ApiRequestOptions, 'endpoint' | 'method' | 'body'>
  ) => request<TResponse>({ ...options, endpoint, method: 'GET' }),

  post: <TResponse = unknown, TBody = unknown>(
    endpoint: string,
    body?: TBody | FormData,
    options?: Omit<ApiRequestOptions<TBody>, 'endpoint' | 'method' | 'body'>
  ) => request<TResponse, TBody>({ ...options, endpoint, method: 'POST', body }),

  postPublic: <TResponse = unknown, TBody = unknown>(
    endpoint: string,
    body?: TBody | FormData,
    options?: Omit<ApiRequestOptions<TBody>, 'endpoint' | 'method' | 'body' | 'noAuth'>
  ) => request<TResponse, TBody>({ ...options, endpoint, method: 'POST', body, noAuth: true }),

  put: <TResponse = unknown, TBody = unknown>(
    endpoint: string,
    body?: TBody | FormData,
    options?: Omit<ApiRequestOptions<TBody>, 'endpoint' | 'method' | 'body'>
  ) => request<TResponse, TBody>({ ...options, endpoint, method: 'PUT', body }),

  patch: <TResponse = unknown, TBody = unknown>(
    endpoint: string,
    body?: TBody | FormData,
    options?: Omit<ApiRequestOptions<TBody>, 'endpoint' | 'method' | 'body'>
  ) => request<TResponse, TBody>({ ...options, endpoint, method: 'PATCH', body }),

  delete: <TResponse = unknown>(
    endpoint: string,
    options?: Omit<ApiRequestOptions, 'endpoint' | 'method' | 'body'>
  ) => request<TResponse>({ ...options, endpoint, method: 'DELETE' }),
};
