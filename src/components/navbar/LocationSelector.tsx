
'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  MapPin,
  ChevronDown,
  Check,
  Search,
  Crosshair,
  Navigation,
  Loader2,
  X,
  MapPinned,
} from 'lucide-react';

interface LocationSelectorProps {
  currentLocation?: string;
  onLocationChange?: (location: string) => void;
  onCoordinatesChange?: (coordinates: {
    latitude: number;
    longitude: number;
  }) => void;
  onResolvedLocation?: (loc: {
    label: string;
    lat?: number | null;
    lng?: number | null;
    city?: string | null;
    pincode?: string | null;
  }) => void;
  className?: string;
}

const POPULAR_LOCATIONS = [
  { area: 'Andheri West', city: 'Mumbai', pincode: '400058', lat: 19.1136, lng: 72.8697 },
  { area: 'Bandra West', city: 'Mumbai', pincode: '400050', lat: 19.0596, lng: 72.8295 },
  { area: 'Powai', city: 'Mumbai', pincode: '400076', lat: 19.1176, lng: 72.906 },
  { area: 'Juhu', city: 'Mumbai', pincode: '400049', lat: 19.1075, lng: 72.8263 },
  { area: 'Colaba', city: 'Mumbai', pincode: '400005', lat: 18.9067, lng: 72.8147 },
  { area: 'Koramangala', city: 'Bengaluru', pincode: '560034', lat: 12.9352, lng: 77.6245 },
  { area: 'Indiranagar', city: 'Bengaluru', pincode: '560038', lat: 12.9719, lng: 77.6412 },
  { area: 'Connaught Place', city: 'New Delhi', pincode: '110001', lat: 28.6315, lng: 77.2167 },
];

export default function LocationSelector({
  currentLocation = 'Andheri West, Mumbai',
  onLocationChange,
  onCoordinatesChange,
  onResolvedLocation,
  className = '',
}: LocationSelectorProps) {
  const [selectedLocation, setSelectedLocation] = useState(currentLocation);
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isDetecting, setIsDetecting] = useState(false);
  const [locationError, setLocationError] = useState('');

  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  // Sync location with parent
  useEffect(() => {
    setSelectedLocation(currentLocation);
  }, [currentLocation]);

  // Close on outside click and Escape
  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  // Focus search when dropdown opens
  useEffect(() => {
    if (isOpen) {
      const timeout = window.setTimeout(() => {
        searchRef.current?.focus();
      }, 100);

      return () => window.clearTimeout(timeout);
    }
  }, [isOpen]);

  const handleSelect = (location: string) => {
    setSelectedLocation(location);
    onLocationChange?.(location);
    setSearchQuery('');
    setLocationError('');
    setIsOpen(false);
  };

  // Actual GPS detection
  const detectCurrentLocation = () => {
    setLocationError('');

    if (!navigator.geolocation) {
      setLocationError('Is browser me GPS support nahi hai. Neeche se apni city manual select karo.');
      return;
    }

    setIsDetecting(true);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;

        onCoordinatesChange?.({
          latitude,
          longitude,
        });

        // Coordinates are available even if reverse geocoding fails.
        // Do not guess the user's area from coordinates.
        try {
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`,
            {
              headers: {
                Accept: 'application/json',
              },
            }
          );

          if (!response.ok) {
            throw new Error('Unable to resolve address');
          }

          const data = await response.json();
          const address = data.address || {};

          const area =
            address.suburb ||
            address.neighbourhood ||
            address.residential ||
            address.city_district ||
            address.village ||
            address.town ||
            address.city;

          const city =
            address.city ||
            address.town ||
            address.village ||
            address.county;

          const location = [area, city]
            .filter(Boolean)
            .filter((value, index, array) => array.indexOf(value) === index)
            .join(', ');

          if (location) {
            handleSelect(location);
            onResolvedLocation?.({
              label: location,
              lat: latitude,
              lng: longitude,
              city: city || null,
              pincode: address.postcode ? String(address.postcode) : null,
            });
          } else {
            setLocationError('Location mil gayi, par area ka naam nahi mila. Apna area manual select karo.');
          }
        } catch {
          onResolvedLocation?.({ label: selectedLocation, lat: latitude, lng: longitude });
          setLocationError('Location mil gayi, par address lookup fail ho gaya. Apna area manual select karo.');
        } finally {
          setIsDetecting(false);
        }
      },
      (error) => {
        setIsDetecting(false);

        switch (error.code) {
          case error.PERMISSION_DENIED:
            setLocationError(
              'Location permission nahi mili. Upar lock icon par click karke "Site settings" kholo, wahan Location ko "Allow" kar do — ya neeche se city manual select karo.'
            );
            break;
          case error.POSITION_UNAVAILABLE:
            setLocationError('Abhi location mil nahi rahi hai. Thodi der baad dobara try karo, ya city manual select karo.');
            break;
          case error.TIMEOUT:
            setLocationError('Location dhundhne me zyada time lag gaya. Dobara try karo, ya city manual select karo.');
            break;
          default:
            setLocationError('Location detect nahi ho payi. Apni city manual select karo.');
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 60000,
      }
    );
  };

  const filteredLocations = POPULAR_LOCATIONS.filter((loc) => {
    const query = searchQuery.trim().toLowerCase();

    if (!query) return true;

    return (
      loc.area.toLowerCase().includes(query) ||
      loc.city.toLowerCase().includes(query) ||
      loc.pincode.includes(query)
    );
  });

  return (
    <div
      className={`relative z-50 ${className}`}
      ref={dropdownRef}
    >
      {/* Location Trigger */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        className={`group flex items-center gap-2 rounded-xl px-2.5 py-2 text-left transition-all duration-200 hover:bg-gray-50 ${
          isOpen ? 'bg-emerald-50' : ''
        }`}
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 transition group-hover:bg-emerald-100">
          <MapPin className="h-5 w-5" />
        </span>

        <span className="flex min-w-0 flex-col">
          <span className="text-[10px] font-medium text-gray-400">
            Deliver to
          </span>

          <span className="flex max-w-[165px] items-center gap-1">
            <span className="truncate text-xs font-bold text-gray-900 sm:text-sm">
              {selectedLocation}
            </span>

            <ChevronDown
              className={`h-3.5 w-3.5 shrink-0 text-gray-400 transition-transform ${
                isOpen ? 'rotate-180 text-emerald-600' : ''
              }`}
            />
          </span>
        </span>
      </button>

      {/* Location Dropdown */}
      {isOpen && (
        <div
          role="dialog"
          aria-label="Choose delivery location"
          className="absolute left-0 top-full z-[100] mt-3 w-[min(92vw,360px)] overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-2xl shadow-gray-900/10 animate-in fade-in slide-in-from-top-2 duration-200"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-gray-100 px-4 py-4">
            <div>
              <h3 className="text-sm font-bold text-gray-950">
                Choose your location
              </h3>
              <p className="mt-1 text-[11px] text-gray-500">
                Find stores and delivery near you
              </p>
            </div>

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close location selector"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="p-4">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />

              <input
                ref={searchRef}
                type="text"
                placeholder="Search area, city or pincode..."
                value={searchQuery}
                onChange={(event) =>
                  setSearchQuery(event.target.value)
                }
                className="h-11 w-full rounded-xl border border-gray-200 bg-gray-50 pl-9 pr-9 text-xs text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
              />

              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* GPS */}
            <button
              type="button"
              onClick={detectCurrentLocation}
              disabled={isDetecting}
              className="mt-3 flex w-full items-center gap-3 rounded-xl border border-emerald-100 bg-emerald-50/70 p-3 text-left transition hover:border-emerald-200 hover:bg-emerald-50 disabled:cursor-wait disabled:opacity-70"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                {isDetecting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Crosshair className="h-4 w-4" />
                )}
              </span>

              <span className="min-w-0 flex-1">
                <span className="block text-xs font-bold text-emerald-800">
                  {isDetecting
                    ? 'Detecting your location...'
                    : 'Use my current location'}
                </span>
                <span className="mt-0.5 block text-[10px] text-emerald-700/70">
                  {isDetecting
                    ? 'Please allow location access'
                    : 'Detect automatically using GPS'}
                </span>
              </span>

              {!isDetecting && (
                <Navigation className="h-4 w-4 text-emerald-600" />
              )}
            </button>

            {/* Error */}
            {locationError && (
              <p
                role="alert"
                className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-[11px] leading-5 text-red-600"
              >
                {locationError}
              </p>
            )}

            {/* Location List */}
            <div className="mt-5">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">
                  Popular locations
                </p>

                <span className="text-[10px] text-gray-400">
                  {filteredLocations.length} areas
                </span>
              </div>

              <div className="max-h-56 space-y-1 overflow-y-auto pr-1">
                {filteredLocations.map((loc) => {
                  const fullLoc = `${loc.area}, ${loc.city}`;
                  const isSelected = selectedLocation === fullLoc;

                  return (
                    <button
                      key={loc.pincode}
                      type="button"
                      onClick={() => {
                        handleSelect(fullLoc);
                        onResolvedLocation?.({
                          label: fullLoc,
                          lat: loc.lat,
                          lng: loc.lng,
                          city: loc.city,
                          pincode: loc.pincode,
                        });
                      }}
                      className={`flex w-full items-center justify-between gap-3 rounded-xl p-3 text-left transition ${
                        isSelected
                          ? 'bg-emerald-50 ring-1 ring-emerald-100'
                          : 'hover:bg-gray-50'
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-3">
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                            isSelected
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-gray-100 text-gray-500'
                          }`}
                        >
                          <MapPinned className="h-4 w-4" />
                        </span>

                        <span className="flex min-w-0 flex-col">
                          <span className="truncate text-xs font-semibold text-gray-900">
                            {loc.area}
                          </span>
                          <span className="mt-0.5 text-[10px] text-gray-400">
                            {loc.city} · {loc.pincode}
                          </span>
                        </span>
                      </span>

                      {isSelected && (
                        <Check className="h-4 w-4 shrink-0 text-emerald-600" />
                      )}
                    </button>
                  );
                })}

                {filteredLocations.length === 0 && (
                  <div className="py-8 text-center">
                    <MapPin className="mx-auto h-7 w-7 text-gray-300" />
                    <p className="mt-2 text-xs font-semibold text-gray-600">
                      No locations found
                    </p>
                    <p className="mt-1 text-[10px] text-gray-400">
                      Try another area, city or pincode
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center gap-2 border-t border-gray-100 bg-gray-50/70 px-4 py-3">
            <MapPin className="h-3.5 w-3.5 text-emerald-600" />
            <p className="text-[10px] text-gray-500">
              Delivery availability depends on your selected location.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
