export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || 'https://sefer-sa.com/api';

// Use local proxy to avoid CORS issues
export const USE_PROXY = true;
export const PROXY_PATH = '/api';
