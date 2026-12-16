import { readRecord, readText, writeJson, writeText } from '../../../core/storage';
import { isDashboardVisible, onDashboardReturn } from './visible';

// =============================================================================
// WEATHER SUITE WITH ACCURATE WMO CONDITIONS, DAY/NIGHT ICONS & WORLD MAP
// =============================================================================

const SVG_WX = {
    sun: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="4.5" fill="#fbbf24" stroke="#fbbf24" stroke-width="1.5"/>
        <g stroke="#fbbf24" stroke-width="2" stroke-linecap="round">
            <line x1="12" y1="2.2" x2="12" y2="4.2"/>
            <line x1="12" y1="19.8" x2="12" y2="21.8"/>
            <line x1="2.2" y1="12" x2="4.2" y2="12"/>
            <line x1="19.8" y1="12" x2="21.8" y2="12"/>
            <line x1="5.1" y1="5.1" x2="6.5" y2="6.5"/>
            <line x1="17.5" y1="17.5" x2="18.9" y2="18.9"/>
            <line x1="18.9" y1="5.1" x2="17.5" y2="6.5"/>
            <line x1="6.5" y1="17.5" x2="5.1" y2="18.9"/>
        </g>
    </svg>`,

    moon: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M19.5 14.5A7.5 7.5 0 0 1 9.5 4.5a7.5 7.5 0 1 0 10 10z" fill="#e2e8f0" stroke="#e2e8f0" stroke-width="1.5" stroke-linejoin="round"/>
        <circle cx="17.5" cy="6.5" r="1" fill="#fde68a"/>
        <circle cx="20" cy="9.5" r="0.7" fill="#e2e8f0"/>
    </svg>`,

    cloudSun: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="16" cy="8.5" r="3.6" fill="#fbbf24"/>
        <g stroke="#fbbf24" stroke-width="1.6" stroke-linecap="round">
            <line x1="16" y1="2.8" x2="16" y2="3.8"/>
            <line x1="21.7" y1="8.5" x2="20.7" y2="8.5"/>
            <line x1="20" y1="4.5" x2="19.2" y2="5.3"/>
            <line x1="12" y1="4.5" x2="12.8" y2="5.3"/>
        </g>
        <path d="M16.5 19H7.2a4.2 4.2 0 0 1-.4-8.38A5.2 5.2 0 0 1 16.9 12a3.5 3.5 0 0 1-.4 7z" fill="#cbd5e1" stroke="#f8fafc" stroke-width="1.2"/>
    </svg>`,

    cloudMoon: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M19.2 10.6A4.5 4.5 0 0 1 14 4.8a4.5 4.5 0 1 0 5.2 5.8z" fill="#fde68a"/>
        <path d="M16.5 19H7.2a4.2 4.2 0 0 1-.4-8.38A5.2 5.2 0 0 1 16.9 12a3.5 3.5 0 0 1-.4 7z" fill="#94a3b8" stroke="#e2e8f0" stroke-width="1.2"/>
    </svg>`,

    overcast: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M18.5 14H10a3.2 3.2 0 0 1-.3-6.38A4 4 0 0 1 17.5 8.5a2.8 2.8 0 0 1 1 5.5z" fill="#64748b" opacity="0.85"/>
        <path d="M16.5 19H7.2a4.2 4.2 0 0 1-.4-8.38A5.2 5.2 0 0 1 16.9 12a3.5 3.5 0 0 1-.4 7z" fill="#cbd5e1" stroke="#f1f5f9" stroke-width="1.2"/>
    </svg>`,

    fog: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M17.5 13H7a3.6 3.6 0 0 1-.4-7.18A4.6 4.6 0 0 1 15.6 7a3.2 3.2 0 0 1 1.9 6z" fill="#cbd5e1" opacity="0.9"/>
        <g stroke="#94a3b8" stroke-width="2" stroke-linecap="round">
            <line x1="4" y1="16" x2="20" y2="16"/>
            <line x1="6" y1="19.5" x2="18" y2="19.5"/>
        </g>
    </svg>`,

    drizzle: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M17.5 14.5H7a3.8 3.8 0 0 1-.4-7.58A4.8 4.8 0 0 1 16 8a3.3 3.3 0 0 1 1.5 6.5z" fill="#cbd5e1"/>
        <g stroke="#7dd3fc" stroke-width="1.8" stroke-linecap="round">
            <line x1="8.5" y1="17.2" x2="7.8" y2="19"/>
            <line x1="12.5" y1="17.2" x2="11.8" y2="19"/>
            <line x1="16.5" y1="17.2" x2="15.8" y2="19"/>
        </g>
    </svg>`,

    rain: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M17.5 14H7a3.8 3.8 0 0 1-.4-7.58A4.8 4.8 0 0 1 16 7.5a3.3 3.3 0 0 1 1.5 6.5z" fill="#cbd5e1"/>
        <g stroke="#38bdf8" stroke-width="2" stroke-linecap="round">
            <line x1="8.5" y1="16.5" x2="7" y2="20.5"/>
            <line x1="12.5" y1="16.5" x2="11" y2="20.5"/>
            <line x1="16.5" y1="16.5" x2="15" y2="20.5"/>
        </g>
    </svg>`,

    heavyRain: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M17.5 13.5H7a3.8 3.8 0 0 1-.4-7.58A4.8 4.8 0 0 1 16 7a3.3 3.3 0 0 1 1.5 6.5z" fill="#94a3b8" stroke="#cbd5e1" stroke-width="1.1"/>
        <g stroke="#0ea5e9" stroke-width="2.1" stroke-linecap="round">
            <line x1="7.5" y1="15.8" x2="5.8" y2="20.8"/>
            <line x1="11.2" y1="15.8" x2="9.5" y2="20.8"/>
            <line x1="14.9" y1="15.8" x2="13.2" y2="20.8"/>
            <line x1="18.4" y1="15.8" x2="16.7" y2="20.8"/>
        </g>
    </svg>`,

    sleet: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M17.5 13.5H7a3.8 3.8 0 0 1-.4-7.58A4.8 4.8 0 0 1 16 7a3.3 3.3 0 0 1 1.5 6.5z" fill="#cbd5e1"/>
        <line x1="8.5" y1="16" x2="7.2" y2="20" stroke="#38bdf8" stroke-width="2" stroke-linecap="round"/>
        <g stroke="#f8fafc" stroke-width="1.4" stroke-linecap="round">
            <line x1="15.5" y1="16" x2="15.5" y2="20.5"/>
            <line x1="13.5" y1="17.2" x2="17.5" y2="19.3"/>
            <line x1="17.5" y1="17.2" x2="13.5" y2="19.3"/>
        </g>
    </svg>`,

    snow: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M17.5 13.5H7a3.8 3.8 0 0 1-.4-7.58A4.8 4.8 0 0 1 16 7a3.3 3.3 0 0 1 1.5 6.5z" fill="#e2e8f0"/>
        <g stroke="#e0f2fe" stroke-width="1.4" stroke-linecap="round">
            <line x1="8.2" y1="16" x2="8.2" y2="20.4"/>
            <line x1="6.3" y1="17.1" x2="10.1" y2="19.3"/>
            <line x1="10.1" y1="17.1" x2="6.3" y2="19.3"/>
            <line x1="15.8" y1="16" x2="15.8" y2="20.4"/>
            <line x1="13.9" y1="17.1" x2="17.7" y2="19.3"/>
            <line x1="17.7" y1="17.1" x2="13.9" y2="19.3"/>
        </g>
        <circle cx="12" cy="20.5" r="1.1" fill="currentColor"/>
    </svg>`,

    thunder: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M17.5 13.5H7a3.8 3.8 0 0 1-.4-7.58A4.8 4.8 0 0 1 16 7a3.3 3.3 0 0 1 1.5 6.5z" fill="#64748b" stroke="#cbd5e1" stroke-width="1.1"/>
        <polygon points="13 13 9.5 18 12.2 18 11 22 15.5 16.5 12.6 16.5 13 13" fill="#fbbf24" stroke="#f59e0b" stroke-width="0.6" stroke-linejoin="round"/>
    </svg>`,

    thunderHail: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M17.5 13.5H7a3.8 3.8 0 0 1-.4-7.58A4.8 4.8 0 0 1 16 7a3.3 3.3 0 0 1 1.5 6.5z" fill="#64748b" stroke="#cbd5e1" stroke-width="1.1"/>
        <polygon points="12.5 13 9 17.5 11.5 17.5 10.5 21.5 14.8 16.2 12.1 16.2 12.5 13" fill="#fbbf24"/>
        <circle cx="7" cy="19.5" r="1.2" fill="#e0f2fe"/>
        <circle cx="17" cy="19.5" r="1.2" fill="#e0f2fe"/>
    </svg>`
};

interface LeafletMapInstance {
    setView(center: [number, number], zoom: number): LeafletMapInstance;
    invalidateSize(): void;
    on(event: string, fn: (e: { latlng: { lat: number; lng: number } }) => void): void;
}
interface LeafletMarkerInstance {
    setLatLng(latlng: [number, number]): LeafletMarkerInstance;
    addTo(map: LeafletMapInstance): LeafletMarkerInstance;
}
interface LeafletGlobal {
    map(el: string | HTMLElement, options?: Record<string, unknown>): LeafletMapInstance;
    tileLayer(url: string, options?: Record<string, unknown>): { addTo(map: LeafletMapInstance): void };
    marker(latlng: [number, number], options?: Record<string, unknown>): LeafletMarkerInstance;
}

let leafletLoadingPromise: Promise<void> | null = null;

function loadLeafletOnDemand(): Promise<void> {
    if (typeof L !== 'undefined') return Promise.resolve();
    if (leafletLoadingPromise) return leafletLoadingPromise;

    leafletLoadingPromise = new Promise((resolve, reject) => {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
        link.integrity = 'sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=';
        link.crossOrigin = '';
        document.head.appendChild(link);

        const script = document.createElement('script');
        script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
        script.integrity = 'sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=';
        script.crossOrigin = '';

        script.onload = (): void => {
            resolve();
        };

        script.onerror = (): void => {
            leafletLoadingPromise = null;
            link.remove();
            script.remove();
            reject(new Error('Failed to load Leaflet'));
        };

        document.head.appendChild(script);
    });

    return leafletLoadingPromise;
}

declare const L: LeafletGlobal | undefined;

/** Stands in the name field while a place is looked up. */
const LOCATING = 'Locating...';

export function initWeather(): void {
    const tempEl = document.getElementById('wx-temp');
    const condLabel = document.getElementById('wx-condition-label');
    const condPill = document.getElementById('wx-condition-pill');
    const uvEl = document.getElementById('wx-uv');
    const uvInline = document.getElementById('wx-uv-inline');
    const humidityEl = document.getElementById('wx-humidity');
    const windEl = document.getElementById('wx-wind');
    const barometerEl = document.getElementById('wx-barometer');
    const sunDot = document.getElementById('solar-sun-dot');
    const fiveDayStrip = document.getElementById('five-day-strip');
    const hourlyStrip = document.getElementById('hourly-strip');
    const locPill = document.getElementById('wx-location-pill');

    const openLocBtn = document.getElementById('wx-open-loc-btn');
    const modalLoc = document.getElementById('modal-weather-loc');
    const closeLocBtn = document.getElementById('modal-loc-close');
    const saveCoordsBtn = document.getElementById('btn-save-coords');
    const latInput = document.getElementById('coord-lat-input') as HTMLInputElement | null;
    const lonInput = document.getElementById('coord-lon-input') as HTMLInputElement | null;
    const nameInput = document.getElementById('coord-name-input') as HTMLInputElement | null;

    let lat = parseFloat(readText('everything:weather:lat:v1') || '59.3293');
    let lon = parseFloat(readText('everything:weather:lon:v1') || '18.0686');
    let locName = readText('everything:weather:city:v1') || 'Stockholm, SE';

    if (locPill) locPill.textContent = locName;

    if (hourlyStrip) {
        hourlyStrip.addEventListener(
            'wheel',
            (e: WheelEvent): void => {
                if (hourlyStrip.scrollWidth <= hourlyStrip.clientWidth) return;
                const move = e.deltaY + e.deltaX;
                // At either end the wheel goes on to the page
                const room =
                    move < 0
                        ? hourlyStrip.scrollLeft
                        : hourlyStrip.scrollWidth - hourlyStrip.clientWidth - hourlyStrip.scrollLeft;
                if (move !== 0 && room > 1) {
                    e.preventDefault();
                    hourlyStrip.scrollLeft += move;
                }
            },
            { passive: false }
        );
    }

    let leafletMap: LeafletMapInstance | null = null;
    let leafletMarker: LeafletMarkerInstance | null = null;
    /** Counts place-name lookups, so a slow answer for an earlier click is dropped. */
    let latestPlaceLookup = 0;

    function initLeafletMap(): void {
        const mapContainer = document.getElementById('real-weather-map');
        if (!mapContainer || leafletMap || typeof L === 'undefined') return;
        mapContainer.textContent = '';

        leafletMap = L.map('real-weather-map', {
            center: [lat, lon],
            zoom: 5,
            minZoom: 2,
            maxZoom: 18
        });

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            maxZoom: 19,
            subdomains: ['a', 'b', 'c'],
            // Required by OpenStreetMap for using its map
            attribution:
                '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors'
        }).addTo(leafletMap);

        leafletMarker = L.marker([lat, lon]).addTo(leafletMap);

        leafletMap.on('click', e => {
            const clickedLat = Number(e.latlng.lat.toFixed(4));
            // The map repeats sideways, so longitude has to be wrapped back into -180..180
            const clickedLon = Number((((((e.latlng.lng + 180) % 360) + 360) % 360) - 180).toFixed(4));

            if (latInput) latInput.value = String(clickedLat);
            if (lonInput) lonInput.value = String(clickedLon);
            if (leafletMarker) leafletMarker.setLatLng([clickedLat, clickedLon]);

            if (nameInput) {
                nameInput.value = LOCATING;
                const lookup = ++latestPlaceLookup;
                fetch(
                    `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${clickedLat}&longitude=${clickedLon}&localityLanguage=en`,
                    { signal: AbortSignal.timeout(8000) }
                )
                    .then(res => {
                        if (!res.ok) throw new Error();
                        return res.json();
                    })
                    .then((data: { city?: string; locality?: string; countryName?: string }) => {
                        if (lookup !== latestPlaceLookup) return;
                        const place = data.city || data.locality || data.countryName || `${clickedLat}, ${clickedLon}`;
                        nameInput.value =
                            data.countryName && !place.includes(data.countryName)
                                ? `${place}, ${data.countryName}`
                                : place;
                    })
                    .catch(() => {
                        if (lookup !== latestPlaceLookup) return;
                        const latFormatted = clickedLat > 0 ? `${clickedLat}°N` : `${Math.abs(clickedLat)}°S`;
                        const lonFormatted = clickedLon > 0 ? `${clickedLon}°E` : `${Math.abs(clickedLon)}°W`;
                        nameInput.value = `${latFormatted}, ${lonFormatted}`;
                    });
            }
        });
    }

    openLocBtn?.addEventListener('click', () => {
        if (modalLoc) modalLoc.style.display = 'flex';
        latestPlaceLookup++;
        if (latInput) latInput.value = String(lat);
        if (lonInput) lonInput.value = String(lon);
        if (nameInput) nameInput.value = locName;

        loadLeafletOnDemand()
            .then(() => {
                initLeafletMap();
                if (leafletMap) {
                    leafletMap.invalidateSize();
                    leafletMap.setView([lat, lon], 5);
                }
                if (leafletMarker) {
                    leafletMarker.setLatLng([lat, lon]);
                }
            })
            .catch(() => {
                const mapContainer = document.getElementById('real-weather-map');
                if (mapContainer && !leafletMap) {
                    mapContainer.textContent =
                        'The map could not be loaded. Type the coordinates below, or open this again to retry.';
                }
            });
    });

    function closeWeatherModal(): void {
        if (modalLoc) modalLoc.style.display = 'none';
    }

    closeLocBtn?.addEventListener('click', closeWeatherModal);

    window.addEventListener('keydown', (e: KeyboardEvent) => {
        if (e.key === 'Escape' && modalLoc && modalLoc.style.display === 'flex') {
            closeWeatherModal();
        }
    });

    saveCoordsBtn?.addEventListener('click', () => {
        if (!latInput || !lonInput) return;
        const newLat = parseFloat(latInput.value);
        const newLon = parseFloat(lonInput.value);
        const typed = nameInput?.value.trim();
        const newCity = typed && typed !== LOCATING ? typed : `${newLat.toFixed(2)}, ${newLon.toFixed(2)}`;

        if (Math.abs(newLat) <= 90 && Math.abs(newLon) <= 180) {
            writeText('everything:weather:lat:v1', String(newLat));
            writeText('everything:weather:lon:v1', String(newLon));
            writeText('everything:weather:city:v1', newCity);

            lat = newLat;
            lon = newLon;
            locName = newCity;

            if (locPill) locPill.textContent = locName;
            if (modalLoc) modalLoc.style.display = 'none';
            void fetchForecast();
        }
    });

    /** The service updates its figures every 15 minutes. */
    const FORECAST_MS = 15 * 60000;
    const FORECAST_KEY = 'everything:weather:forecast:v1';
    let latestRequest = 0;
    let lastLoadedAt = 0;

    interface WxResponse {
        utc_offset_seconds: number;
        /** The zone of the coordinates, such as Europe/Stockholm */
        timezone?: string;
        current: {
            time?: string;
            temperature_2m: number;
            relative_humidity_2m: number;
            weather_code: number;
            wind_speed_10m: number;
            pressure_msl?: number;
            is_day?: number;
        };
        daily: {
            time: string[];
            weather_code: number[];
            temperature_2m_max: number[];
            temperature_2m_min: number[];
            uv_index_max: number[];
            sunrise: string[];
            sunset: string[];
        };
        hourly: {
            time: string[];
            temperature_2m: number[];
            weather_code: number[];
            is_day?: number[];
        };
    }

    async function fetchForecast(): Promise<void> {
        const request = ++latestRequest;
        try {
            const res = await fetch(
                `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m,pressure_msl,is_day&hourly=temperature_2m,weather_code,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min,uv_index_max,sunrise,sunset&timezone=auto&forecast_days=5&wind_speed_unit=ms`,
                { signal: AbortSignal.timeout(10000) }
            );
            if (!res.ok) throw new Error();

            const data = (await res.json()) as WxResponse;
            // A slower answer for a previous location must not overwrite a newer one
            if (request !== latestRequest) return;
            lastLoadedAt = Date.now();
            showForecast(data);
            writeJson(FORECAST_KEY, { at: lastLoadedAt, lat, lon, data });
        } catch {
            if (request !== latestRequest) return;
            lastLoadedAt = 0;
            // Written to the container: the first forecast replaces the original label element
            if (condPill) condPill.textContent = 'Weather Offline';
        }
    }

    function showForecast(data: WxResponse): void {
        // The API answers in the location's own clock time; store real instants instead
        const toInstant = (local: string): string =>
            new Date(Date.parse(`${local}Z`) - data.utc_offset_seconds * 1000).toISOString();
        const sunrises = data.daily.sunrise.map(toInstant);
        const sunsets = data.daily.sunset.map(toInstant);

        if (sunsets[0]) {
            writeText('everything:weather:sunset:v1', sunsets[0]);
            writeText('everything:weather:timezone:v1', data.timezone ?? '');
            if (sunrises[0]) writeText('everything:weather:sunrise:v1', sunrises[0]);
            if (sunrises[1]) writeText('everything:weather:sunrise-next:v1', sunrises[1]);
            if (sunsets[1]) writeText('everything:weather:sunset-next:v1', sunsets[1]);
            window.dispatchEvent(new CustomEvent('sunset-updated'));
        }

        if (tempEl) tempEl.textContent = String(Math.round(data.current.temperature_2m));
        if (humidityEl) humidityEl.textContent = `${data.current.relative_humidity_2m}%`;
        if (windEl) windEl.textContent = `${data.current.wind_speed_10m.toFixed(1)} m/s`;
        if (barometerEl && data.current.pressure_msl !== undefined) {
            barometerEl.textContent = `${Math.round(data.current.pressure_msl)} hPa`;
        }

        const uv = data.daily.uv_index_max[0] ?? 1;
        if (uvInline) uvInline.textContent = `UV: ${uv.toFixed(1)}`;
        if (uvEl)
            uvEl.textContent = `${uv.toFixed(1)} (${uv < 3 ? 'Low' : uv < 6 ? 'Moderate' : uv < 8 ? 'High' : uv < 11 ? 'Very High' : 'Extreme'})`;

        const isDayNow = data.current.is_day !== 0;
        const condition = getConditionInfo(data.current.weather_code, isDayNow);
        if (condLabel) condLabel.textContent = condition.name;
        if (condPill) {
            condPill.innerHTML = `${condition.svg} <span style="font-weight:600;">${condition.name}</span>`;
        }

        if (sunDot && sunrises[0] && sunsets[0]) {
            const sr = Date.parse(sunrises[0]);
            const ss = Date.parse(sunsets[0]);
            const now = Date.now();
            const progress = Math.max(0, Math.min(1, (now - sr) / (ss - sr)));

            const angle = Math.PI * (1 - progress);
            const cx = 90 + 70 * Math.cos(angle);
            const cy = 85 - 70 * Math.sin(angle);
            sunDot.setAttribute('cx', cx.toFixed(1));
            sunDot.setAttribute('cy', cy.toFixed(1));
        }

        if (fiveDayStrip) {
            fiveDayStrip.innerHTML = '';
            const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
            for (let i = 0; i < 5; i++) {
                const dateStr = data.daily.time[i];
                if (!dateStr) continue;
                const [yr = NaN, mo = NaN, da = NaN] = dateStr.split('-').map(Number);
                const d = new Date(yr, mo - 1, da);
                const info = getConditionInfo(data.daily.weather_code[i] ?? 0, true);
                const max = Math.round(data.daily.temperature_2m_max[i] ?? 0);
                const min = Math.round(data.daily.temperature_2m_min[i] ?? 0);

                const col = document.createElement('div');
                col.className = 'day-mini-card';
                col.title = info.name;
                col.innerHTML = `
                    <span style="font-size:max(0.7rem, var(--fs-min, 0px)); font-family:var(--font-mono); font-weight:700;">${i === 0 ? 'Today' : dayNames[d.getDay()]}</span>
                    <div>${info.svg}</div>
                    <span style="font-size:0.75rem; font-family:var(--font-mono); font-weight:700;">${max}° <small style="color:var(--text-muted);">${min}°</small></span>
                `;
                fiveDayStrip.appendChild(col);
            }
        }

        if (hourlyStrip) {
            hourlyStrip.innerHTML = '';
            const currentHourPrefix = data.current.time ? data.current.time.slice(0, 13) : '';
            const matchedIdx = currentHourPrefix
                ? data.hourly.time.findIndex(t => t.startsWith(currentHourPrefix))
                : -1;
            const startIdx = matchedIdx >= 0 ? matchedIdx : new Date().getHours();

            for (let i = startIdx; i < startIdx + 24; i++) {
                const timeStr = data.hourly.time[i];
                if (!timeStr) continue;
                const hDate = new Date(timeStr);
                const hourIsDay = data.hourly.is_day ? data.hourly.is_day[i] !== 0 : true;
                const info = getConditionInfo(data.hourly.weather_code[i] ?? 0, hourIsDay);
                const temp = Math.round(data.hourly.temperature_2m[i] ?? 0);

                const chip = document.createElement('div');
                chip.className = 'hour-chip';
                chip.title = info.name;
                chip.innerHTML = `
                    <span style="font-size:max(0.65rem, var(--fs-min, 0px)); color:var(--text-muted);">${String(hDate.getHours()).padStart(2, '0')}:00</span>
                    <div>${info.svg}</div>
                    <span style="font-size:max(0.72rem, var(--fs-min, 0px)); font-weight:700;">${temp}°</span>
                `;
                hourlyStrip.appendChild(chip);
            }
        }
    }

    /** Shows the last visit's forecast at once when it is for the same place and at most an hour old. */
    function showSavedForecast(): void {
        const saved = readRecord(FORECAST_KEY);
        const at = Number(saved['at']);
        const age = Date.now() - at;
        if (!(age >= 0 && age < 60 * 60000) || saved['lat'] !== lat || saved['lon'] !== lon) return;
        try {
            showForecast(saved['data'] as WxResponse);
            lastLoadedAt = at;
        } catch {
            // Damaged: the fetch that follows replaces it
        }
    }

    // A dashboard left open would otherwise keep showing the forecast from page load
    const refreshIfStale = (): void => {
        if (Date.now() - lastLoadedAt > FORECAST_MS) void fetchForecast();
    };
    showSavedForecast();
    refreshIfStale();
    window.setInterval(() => {
        if (isDashboardVisible()) refreshIfStale();
    }, 60000);
    onDashboardReturn(refreshIfStale);
}

function getConditionInfo(code: number, isDay = true): { name: string; svg: string } {
    switch (code) {
        case 0:
            return { name: 'Clear Sky', svg: isDay ? SVG_WX.sun : SVG_WX.moon };
        case 1:
            return { name: 'Mainly Clear', svg: isDay ? SVG_WX.cloudSun : SVG_WX.cloudMoon };
        case 2:
            return { name: 'Partly Cloudy', svg: isDay ? SVG_WX.cloudSun : SVG_WX.cloudMoon };
        case 3:
            return { name: 'Overcast', svg: SVG_WX.overcast };
        case 45:
            return { name: 'Fog', svg: SVG_WX.fog };
        case 48:
            return { name: 'Freezing Fog', svg: SVG_WX.fog };
        case 51:
            return { name: 'Light Drizzle', svg: SVG_WX.drizzle };
        case 53:
            return { name: 'Drizzle', svg: SVG_WX.drizzle };
        case 55:
            return { name: 'Dense Drizzle', svg: SVG_WX.drizzle };
        case 56:
        case 57:
            return { name: 'Freezing Drizzle', svg: SVG_WX.sleet };
        case 61:
            return { name: 'Light Rain', svg: SVG_WX.rain };
        case 63:
            return { name: 'Rain', svg: SVG_WX.rain };
        case 65:
            return { name: 'Heavy Rain', svg: SVG_WX.heavyRain };
        case 66:
        case 67:
            return { name: 'Freezing Rain', svg: SVG_WX.sleet };
        case 71:
            return { name: 'Light Snow', svg: SVG_WX.snow };
        case 73:
            return { name: 'Snowfall', svg: SVG_WX.snow };
        case 75:
            return { name: 'Heavy Snow', svg: SVG_WX.snow };
        case 77:
            return { name: 'Snow Grains', svg: SVG_WX.snow };
        case 80:
            return { name: 'Light Showers', svg: SVG_WX.rain };
        case 81:
            return { name: 'Rain Showers', svg: SVG_WX.rain };
        case 82:
            return { name: 'Heavy Showers', svg: SVG_WX.heavyRain };
        case 85:
            return { name: 'Light Snow Showers', svg: SVG_WX.snow };
        case 86:
            return { name: 'Snow Showers', svg: SVG_WX.snow };
        case 95:
            return { name: 'Thunderstorm', svg: SVG_WX.thunder };
        case 96:
        case 99:
            return { name: 'Thunderstorm & Hail', svg: SVG_WX.thunderHail };
        default:
            return { name: 'Cloudy', svg: SVG_WX.overcast };
    }
}
