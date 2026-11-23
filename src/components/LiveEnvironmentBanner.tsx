import React, { useEffect, useState, useCallback } from 'react';
import {
  fetchLimaWeather,
  fetchExchangeRate,
  LimaWeatherData,
  ExchangeRateData,
} from '../services/externalApiService';
import { CloudSun, CloudRain, RefreshCw, DollarSign, MapPin, AlertCircle } from 'lucide-react';

export const LiveEnvironmentBanner: React.FC = () => {
  const [weather, setWeather] = useState<LimaWeatherData | null>(null);
  const [exchange, setExchange] = useState<ExchangeRateData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const loadLiveApis = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const [weatherResult, exchangeResult] = await Promise.all([
        fetchLimaWeather(),
        fetchExchangeRate(),
      ]);
      setWeather(weatherResult);
      setExchange(exchangeResult);
    } catch (err) {
      setError(
        err instanceof Error
          ? 'No se pudo conectar con el servicio meteorológico en este momento.'
          : 'Error al consultar APIs externas.'
      );
      // Aun si falla el clima, intentamos mantener el tipo de cambio de respaldo
      try {
        const fallbackExchange = await fetchExchangeRate();
        setExchange(fallbackExchange);
      } catch {
        // Ignorar
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    const initLiveApis = async () => {
      try {
        const [weatherResult, exchangeResult] = await Promise.all([
          fetchLimaWeather(),
          fetchExchangeRate(),
        ]);
        if (!cancelled) {
          setWeather(weatherResult);
          setExchange(exchangeResult);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? 'No se pudo conectar con el servicio meteorológico en este momento.'
              : 'Error al consultar APIs externas.'
          );
          try {
            const fallbackExchange = await fetchExchangeRate();
            if (!cancelled) setExchange(fallbackExchange);
          } catch {
            // Ignorar
          }
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    initLiveApis();
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto p-3.5 rounded-xl bg-stone-900/90 border border-stone-800 flex items-center justify-center gap-2.5 text-xs text-stone-400">
        <RefreshCw className="w-3.5 h-3.5 text-amber-400 animate-spin" />
        <span>Consultando clima de Lima y tipo de cambio en tiempo real...</span>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto rounded-xl bg-stone-900/90 border border-stone-800 p-3.5 sm:px-5 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs shadow-sm">
      {/* Bloque 1: Clima en vivo y recomendación de zona */}
      <div className="flex items-start sm:items-center gap-3">
        <div
          className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border ${
            error
              ? 'bg-rose-500/10 border-rose-500/30 text-rose-400'
              : weather?.isOutdoorFriendly
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                : 'bg-sky-500/10 border-sky-500/30 text-sky-400'
          }`}
        >
          {error ? (
            <AlertCircle className="w-4 h-4" />
          ) : weather?.isOutdoorFriendly ? (
            <CloudSun className="w-4 h-4" />
          ) : (
            <CloudRain className="w-4 h-4" />
          )}
        </div>

        <div>
          {error ? (
            <div>
              <span className="font-semibold text-stone-200 block">
                Servicio de Clima en Espera
              </span>
              <span className="text-[11px] text-stone-400">{error}</span>
            </div>
          ) : (
            weather && (
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-stone-100 flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-amber-400" />
                    Miraflores, Lima: {weather.temperature}°C
                  </span>
                  <span className="text-stone-400">· {weather.conditionText}</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-mono">
                    EN VIVO
                  </span>
                </div>
                <p className="text-[11px] text-amber-300/90 mt-0.5">
                  {weather.zoneRecommendation}
                </p>
              </div>
            )
          )}
        </div>
      </div>

      {/* Bloque 2: Tipo de cambio referencial + botón actualizar */}
      <div className="flex items-center justify-between md:justify-end gap-3 pt-2 md:pt-0 border-t md:border-t-0 border-stone-800 shrink-0">
        {exchange && (
          <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-stone-950 border border-stone-800">
            <DollarSign className="w-3.5 h-3.5 text-amber-400" />
            <div className="leading-tight">
              <span className="text-[10px] text-stone-500 block">Tipo de cambio ref.</span>
              <span className="font-mono font-semibold text-stone-200 text-[11px]">
                1 USD = S/. {exchange.penPerUsd.toFixed(2)}
              </span>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={loadLiveApis}
          title="Actualizar datos en tiempo real"
          className="px-2.5 py-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-300 hover:text-amber-300 transition-colors flex items-center gap-1.5 cursor-pointer text-[11px] font-medium"
        >
          <RefreshCw className="w-3 h-3" />
          <span className="hidden sm:inline">Actualizar</span>
        </button>
      </div>
    </div>
  );
};