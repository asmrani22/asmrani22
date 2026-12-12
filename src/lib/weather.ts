/**
 * Live weather via Open-Meteo (free, no API key required).
 * - Forecast: https://api.open-meteo.com/v1/forecast
 * - Geocoding (city name -> coordinates): https://geocoding-api.open-meteo.com/v1/search
 */

export interface WeatherInfo {
  temperature: number; // °C
  weatherCode: number; // WMO weather code
  humidity: number | null; // %
  windSpeed: number | null; // km/h
  isDay: boolean;
}

export interface GeoPlace {
  latitude: number;
  longitude: number;
  label: string;
}

const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';
const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';

/** Arabic/English label for a WMO weather code. */
export function getWeatherLabel(code: number, isDay: boolean, lang: 'ar' | 'en'): string {
  const en = lang === 'en';
  if (code === 0) return en ? (isDay ? 'Sunny' : 'Clear night') : isDay ? 'مشمس' : 'صافٍ';
  if (code === 1) return en ? 'Mostly clear' : 'صافٍ في الغالب';
  if (code === 2) return en ? 'Partly cloudy' : 'غائم جزئياً';
  if (code === 3) return en ? 'Overcast' : 'غائم كلياً';
  if (code === 45 || code === 48) return en ? 'Foggy' : 'ضبابي';
  if (code === 51 || code === 53 || code === 55 || code === 56 || code === 57) return en ? 'Light drizzle' : 'رذاذ خفيف';
  if (code === 61 || code === 63 || code === 65 || code === 66 || code === 67 || code === 80 || code === 81 || code === 82) {
    return en ? 'Rainy' : 'ممطر';
  }
  if (code === 71 || code === 73 || code === 75 || code === 77 || code === 85 || code === 86) return en ? 'Snowy' : 'ثلجي';
  if (code === 95 || code === 96 || code === 99) return en ? 'Thunderstorm' : 'عاصفة رعدية';
  return en ? 'Cloudy' : 'غائم';
}

/** Fetches current weather for coordinates. Throws on network/HTTP errors. */
export async function fetchWeather(latitude: number, longitude: number, signal?: AbortSignal): Promise<WeatherInfo> {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current: 'temperature_2m,weather_code,relative_humidity_2m,wind_speed_10m,is_day',
    timezone: 'auto',
  });
  const res = await fetch(`${FORECAST_URL}?${params.toString()}`, { signal });
  if (!res.ok) throw new Error(`Weather request failed: ${res.status}`);
  const data = await res.json();
  const current = data?.current;
  if (!current || typeof current.temperature_2m !== 'number') throw new Error('Invalid weather response');
  return {
    temperature: current.temperature_2m,
    weatherCode: current.weather_code ?? 3,
    humidity: typeof current.relative_humidity_2m === 'number' ? current.relative_humidity_2m : null,
    windSpeed: typeof current.wind_speed_10m === 'number' ? current.wind_speed_10m : null,
    isDay: current.is_day === undefined ? true : current.is_day === 1,
  };
}

/** Resolves a manually entered city name to coordinates via Open-Meteo geocoding. */
export async function geocodeCity(city: string, lang: 'ar' | 'en', signal?: AbortSignal): Promise<GeoPlace | null> {
  const params = new URLSearchParams({
    name: city.trim(),
    count: '1',
    language: lang,
    format: 'json',
  });
  const res = await fetch(`${GEOCODING_URL}?${params.toString()}`, { signal });
  if (!res.ok) return null;
  const data = await res.json();
  const first = data?.results?.[0];
  if (!first || typeof first.latitude !== 'number' || typeof first.longitude !== 'number') return null;
  const labelParts = [first.name, first.admin1 ? first.admin1 : null, first.country]
    .filter((p: unknown): p is string => typeof p === 'string' && p.length > 0);
  return {
    latitude: first.latitude,
    longitude: first.longitude,
    label: labelParts.length > 0 ? labelParts.join('، ') : city.trim(),
  };
}

/** Browser geolocation with a timeout. Rejects when denied/unavailable. */
export function getBrowserPosition(timeoutMs = 8000): Promise<{ latitude: number; longitude: number }> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('Geolocation not supported'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
      (err) => reject(err),
      { timeout: timeoutMs, maximumAge: 10 * 60 * 1000 }
    );
  });
}
