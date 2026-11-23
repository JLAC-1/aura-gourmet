// Servicio para consumo de APIs externas en tiempo real y conexión opcional con backend local (PHP/MySQL)

export interface LimaWeatherData {
  temperature: number;
  windSpeed: number;
  weatherCode: number;
  conditionText: string;
  zoneRecommendation: string;
  isOutdoorFriendly: boolean;
  updatedAt: string;
}

export interface ExchangeRateData {
  usdPerPen: number;
  penPerUsd: number;
  updatedAt: string;
  source: 'live' | 'fallback';
}

// Traduce códigos meteorológicos WMO de Open-Meteo a texto legible
function interpretWeatherCode(code: number): { label: string; outdoorOk: boolean } {
  if (code === 0) return { label: 'Cielo despejado', outdoorOk: true };
  if (code >= 1 && code <= 3) return { label: 'Parcialmente nublado', outdoorOk: true };
  if (code === 45 || code === 48) return { label: 'Neblina costera', outdoorOk: true };
  if (code >= 51 && code <= 67) return { label: 'Llovizna ligera', outdoorOk: false };
  if (code >= 71 && code <= 86) return { label: 'Lluvia moderada', outdoorOk: false };
  if (code >= 95) return { label: 'Tormenta eléctrica', outdoorOk: false };
  return { label: 'Clima templado', outdoorOk: true };
}

/**
 * Consulta en tiempo real el clima de Lima (Miraflores) usando la API pública Open-Meteo.
 */
export async function fetchLimaWeather(): Promise<LimaWeatherData> {
  const url =
    'https://api.open-meteo.com/v1/forecast?latitude=-12.1191&longitude=-77.0311&current=temperature_2m,weather_code,wind_speed_10m&timezone=America%2FLima';

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Error HTTP ${response.status} al consultar el servicio de clima`);
  }

  const data = await response.json();
  const current = data.current;

  const temp = typeof current?.temperature_2m === 'number' ? current.temperature_2m : 20;
  const wind = typeof current?.wind_speed_10m === 'number' ? current.wind_speed_10m : 10;
  const code = typeof current?.weather_code === 'number' ? current.weather_code : 1;

  const { label, outdoorOk } = interpretWeatherCode(code);
  const isOutdoorFriendly = outdoorOk && temp >= 16 && wind < 28;

  const zoneRecommendation = isOutdoorFriendly
    ? 'Clima ideal para disfrutar nuestra Terraza Jardín al aire libre.'
    : 'Ambiente fresco en Lima: recomendamos Salón Central o Ventanales Panorámicos.';

  const updatedAt = new Date().toLocaleTimeString('es-PE', {
    hour: '2-digit',
    minute: '2-digit',
  });

  return {
    temperature: Math.round(temp * 10) / 10,
    windSpeed: Math.round(wind),
    weatherCode: code,
    conditionText: label,
    zoneRecommendation,
    isOutdoorFriendly,
    updatedAt,
  };
}

/**
 * Obtiene el tipo de cambio referencial PEN <-> USD en tiempo real.
 * Si no hay conexión o la API externa falla, devuelve un tipo de cambio de respaldo.
 */
export async function fetchExchangeRate(): Promise<ExchangeRateData> {
  const nowStr = new Date().toLocaleTimeString('es-PE', {
    hour: '2-digit',
    minute: '2-digit',
  });

  try {
    const response = await fetch('https://open.er-api.com/v6/latest/USD');
    if (!response.ok) {
      throw new Error(`Error HTTP ${response.status}`);
    }
    const data = await response.json();
    const penRate = data?.rates?.PEN;

    if (typeof penRate === 'number' && penRate > 0) {
      return {
        penPerUsd: Math.round(penRate * 100) / 100,
        usdPerPen: Math.round((1 / penRate) * 1000) / 1000,
        updatedAt: nowStr,
        source: 'live',
      };
    }
    throw new Error('Formato de tasa inválido');
  } catch {
    // Respaldo operativo si el servicio externo no responde
    return {
      penPerUsd: 3.75,
      usdPerPen: 0.267,
      updatedAt: nowStr,
      source: 'fallback',
    };
  }
}

/**
 * Cliente REST para consumir el endpoint local de XAMPP (PHP/MySQL) cuando esté configurado.
 * Por defecto usa un timeout corto para no bloquear la interfaz si solo se ejecuta en frontend/Vercel.
 */
export async function fetchLocalApiMesas(
  apiUrl = import.meta.env.VITE_API_URL || ''
): Promise<{ connected: boolean; count: number; data: unknown[] }> {
  if (!apiUrl) {
    return { connected: false, count: 0, data: [] };
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 2500);

  try {
    const response = await fetch(`${apiUrl}/mesas.php`, {
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (!response.ok) {
      return { connected: false, count: 0, data: [] };
    }

    const json = await response.json();
    const list = Array.isArray(json) ? json : [];
    return { connected: true, count: list.length, data: list };
  } catch {
    clearTimeout(timeoutId);
    return { connected: false, count: 0, data: [] };
  }
}