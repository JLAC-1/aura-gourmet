export const API_BASE_URL = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
export const API_MODE = (import.meta.env.VITE_API_MODE || 'node').trim().toLowerCase();