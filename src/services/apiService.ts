import { MenuItem, ReservationData } from '../types';
import { API_BASE_URL, API_MODE } from '../utils/env';

const API_TIMEOUT_MS = 2500;

export function isApiConfigured(): boolean {
  return API_BASE_URL.length > 0;
}

function buildUrl(resource: 'platos' | 'reservas' | 'mesas', id?: string): string {
  if (API_MODE === 'php') {
    const base = `${API_BASE_URL}/${resource}.php`;
    return id ? `${base}?id=${encodeURIComponent(id)}` : base;
  }
  const base = `${API_BASE_URL}/${resource}`;
  return id ? `${base}/${encodeURIComponent(id)}` : base;
}

async function requestJson<T>(
  url: string,
  options: RequestInit = {}
): Promise<{ ok: boolean; data?: T }> {
  if (!isApiConfigured()) {
    return { ok: false };
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), API_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
      signal: controller.signal,
    });

    clearTimeout(timeoutId);
    if (!response.ok) {
      return { ok: false };
    }

    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return { ok: false };
    }

    const data = (await response.json()) as T;
    return { ok: true, data };
  } catch {
    clearTimeout(timeoutId);
    return { ok: false };
  }
}

export async function apiFetchDishes(): Promise<MenuItem[] | null> {
  const res = await requestJson<MenuItem[]>(buildUrl('platos'), { method: 'GET' });
  if (!res.ok || !Array.isArray(res.data)) return null;
  return res.data;
}

export async function apiCreateDish(dish: MenuItem): Promise<boolean> {
  const res = await requestJson<{ success?: boolean }>(buildUrl('platos'), {
    method: 'POST',
    body: JSON.stringify(dish),
  });
  return res.ok;
}

export async function apiUpdateDish(dish: MenuItem): Promise<boolean> {
  const res = await requestJson<{ success?: boolean }>(buildUrl('platos', dish.id), {
    method: 'PUT',
    body: JSON.stringify(dish),
  });
  return res.ok;
}

export async function apiDeleteDish(id: string): Promise<boolean> {
  const res = await requestJson<{ success?: boolean }>(buildUrl('platos', id), {
    method: 'DELETE',
    body: JSON.stringify({ id }),
  });
  return res.ok;
}

export async function apiFetchReservations(): Promise<ReservationData[] | null> {
  const res = await requestJson<ReservationData[]>(buildUrl('reservas'), { method: 'GET' });
  if (!res.ok || !Array.isArray(res.data)) return null;
  return res.data;
}

export async function apiCreateReservation(reservation: ReservationData): Promise<boolean> {
  const res = await requestJson<{ success?: boolean }>(buildUrl('reservas'), {
    method: 'POST',
    body: JSON.stringify(reservation),
  });
  return res.ok;
}

export async function apiUpdateReservation(
  id: string,
  updates: Partial<ReservationData>
): Promise<boolean> {
  const res = await requestJson<{ success?: boolean }>(buildUrl('reservas', id), {
    method: 'PUT',
    body: JSON.stringify({ id, ...updates }),
  });
  return res.ok;
}

export async function apiDeleteReservation(id: string): Promise<boolean> {
  const res = await requestJson<{ success?: boolean }>(buildUrl('reservas', id), {
    method: 'DELETE',
    body: JSON.stringify({ id }),
  });
  return res.ok;
}