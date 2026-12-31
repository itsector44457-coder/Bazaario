'use client';

import { useLocationStore } from '@/lib/store/locationStore';

export interface GeoParams {
  lat?: number;
  lng?: number;
  city?: string;
  state?: string;
  radius_km?: number;
}

/**
 * Listing params implied by the current location + scope:
 * - scope 'all'     -> {} (everything mixed, default ordering)
 * - scope 'nearby'  -> coords (+city fallback) so the API sorts nearest first;
 *                      city-only when GPS coords are not available yet
 * - scope <state>   -> that state only (+coords sort-distance inside it)
 */
export function useGeoParams(): GeoParams {
  const scope = useLocationStore((s) => s.scope);
  const coords = useLocationStore((s) => s.coords);
  const city = useLocationStore((s) => s.city);

  if (scope === 'all') return {};
  if (scope === 'nearby') {
    if (coords) return { lat: coords.lat, lng: coords.lng, ...(city ? { city } : {}) };
    if (city) return { city };
    return {};
  }
  return { state: scope, ...(coords ? { lat: coords.lat, lng: coords.lng } : {}) };
}

/** "850 m" / "1.8 km" from a computed distance_km; undefined when unknown. */
export function formatDistanceKm(km?: number | null): string | undefined {
  if (km == null) return undefined;
  const n = Number(km);
  if (!Number.isFinite(n) || n < 0) return undefined;
  if (n < 1) return `${Math.max(1, Math.round(n * 1000))} m`;
  return `${n.toFixed(1)} km`;
}

export interface DetectedShopLocation {
  lat: number;
  lng: number;
  city: string;
  pincode: string;
}

/**
 * Browser GPS + OpenStreetMap reverse geocode. Used by seller forms to fill
 * shop city/pincode and store coordinates. Resolves with coords even when
 * the address lookup fails (city/pincode then empty).
 */
export function detectShopLocationByGPS(): Promise<DetectedShopLocation> {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) {
      reject(new Error('Is browser me GPS support nahi hai. City aur pincode manually bhar do.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`,
            { headers: { Accept: 'application/json' } }
          );
          if (!res.ok) throw new Error('reverse geocode failed');
          const data = (await res.json()) as { address?: Record<string, string | undefined> };
          const a = data.address ?? {};
          resolve({
            lat,
            lng,
            city: a.city || a.town || a.village || a.county || '',
            pincode: (a.postcode || '').replace(/\D/g, '').slice(0, 6),
          });
        } catch {
          resolve({ lat, lng, city: '', pincode: '' });
        }
      },
      (err) => {
        reject(
          new Error(
            err.code === err.PERMISSION_DENIED
              ? 'Location permission nahi mili. Upar lock icon par click karke "Site settings" kholo, wahan Location ko "Allow" kar do — ya city/pincode manually bhar do.'
              : 'Location nahi mil payi. Dobara try karo ya manually bhar do.'
          )
        );
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 }
    );
  });
}
