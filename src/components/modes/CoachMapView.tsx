import { useCallback, useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  BellRing,
  CheckCircle2,
  Compass,
  Flag,
  Loader2,
  LocateFixed,
  Navigation,
  Pause,
  Play,
  RotateCcw,
  Search,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import type { RunSessionRecord, SavedPlaceItem } from '../../types/plaus';

interface CoachMapViewProps {
  onSaveRun: (run: RunSessionRecord) => void;
  runs: RunSessionRecord[];
  onSavePlace: (place: SavedPlaceItem) => void;
  onNotify: (msg: string) => void;
  onSpeakCue?: (text: string) => void;
  onShareToCircle?: (circleId: string, text: string, kind?: 'text' | 'pulse' | 'voice-spark') => void;
}

interface FoundPlace {
  id: string;
  name: string;
  address: string;
  rating?: number;
  lat: number;
  lng: number;
  openNow?: boolean;
}

const DEFAULT_CENTER = { lat: 6.5244, lng: 3.3792 }; // Lagos fallback before GPS lock

const PLACE_PRESETS = [
  { label: 'Running trails', query: 'park trail' },
  { label: 'Parks', query: 'park' },
  { label: 'Gyms', query: 'gym' },
  { label: 'Healthy cafe', query: 'cafe' },
  { label: 'Pharmacy', query: 'pharmacy' },
  { label: 'Quiet spot', query: 'library' },
];

function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const s1 = Math.sin(dLat / 2);
  const s2 = Math.sin(dLng / 2);
  const aa =
    s1 * s1 +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * s2 * s2;
  return R * 2 * Math.atan2(Math.sqrt(aa), Math.sqrt(1 - aa));
}

function formatPace(distanceKm: number, durationSec: number): string {
  if (distanceKm < 0.05 || durationSec <= 0) return '--:-- /km';
  const secPerKm = durationSec / distanceKm;
  const m = Math.floor(secPerKm / 60);
  const s = Math.floor(secPerKm % 60);
  return `${m}:${String(s).padStart(2, '0')} /km`;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function CoachMapView({
  onSaveRun,
  runs,
  onSavePlace,
  onNotify,
  onSpeakCue,
  onShareToCircle,
}: CoachMapViewProps) {
  const [subTab, setSubTab] = useState<'run' | 'places'>('run');
  const [userPos, setUserPos] = useState<{ lat: number; lng: number } | null>(null);
  const [gpsAccuracy, setGpsAccuracy] = useState<number | null>(null);
  const [locPermission, setLocPermission] = useState<
    'checking' | 'prompt' | 'granted' | 'denied' | 'unsupported'
  >('checking');
  const [locating, setLocating] = useState(false);

  // Live Run Tracker & Shared Run state
  const [tracking, setTracking] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [distanceKm, setDistanceKm] = useState(0);
  const [trackPoints, setTrackPoints] = useState<Array<{ lat: number; lng: number }>>([]);
  const [shareRunCheers, setShareRunCheers] = useState(false);
  const [circleTarget, setCircleTarget] = useState<'family-hearth' | 'friends-circle'>(
    'family-hearth'
  );
  const watchIdRef = useRef<number | null>(null);
  const lastKmCueRef = useRef(0);

  // Safe Walk Beacon state
  const [safeWalkOpen, setSafeWalkOpen] = useState(false);
  const [safeDest, setSafeDest] = useState('');
  const [safeEtaMin, setSafeEtaMin] = useState(30);
  const [safeWalkActive, setSafeWalkActive] = useState(false);
  const [safeSecondsLeft, setSafeSecondsLeft] = useState(0);
  const [safeOverdue, setSafeOverdue] = useState(false);

  // Find Place & Route state
  const [query, setQuery] = useState('');
  const [places, setPlaces] = useState<FoundPlace[]>([]);
  const [selectedPlace, setSelectedPlace] = useState<FoundPlace | null>(null);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [routeRequest, setRouteRequest] = useState<{
    dest: { lat: number; lng: number };
    name: string;
  } | null>(null);
  const [routeInfo, setRouteInfo] = useState<{
    distanceKm: number;
    durationMin: number;
    name: string;
  } | null>(null);

  // Leaflet map instance & layer refs
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const userMarkerRef = useRef<L.Marker | null>(null);
  const placeMarkersRef = useRef<L.Marker[]>([]);
  const trackLineRef = useRef<L.Polyline | null>(null);
  const routeLineRef = useRef<L.Polyline | null>(null);

  // Initialize Leaflet + OpenStreetMap (dark-styled with CSS filters, zero API keys needed)
  useEffect(() => {
    const el = mapContainerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      center: [DEFAULT_CENTER.lat, DEFAULT_CENTER.lng],
      zoom: 13,
      zoomControl: false,
      attributionControl: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      className: 'invert hue-rotate-180 brightness-95 contrast-90',
      maxZoom: 19,
    }).addTo(map);

    mapRef.current = map;

    const resizeTimer = window.setTimeout(() => map.invalidateSize(), 150);

    return () => {
      window.clearTimeout(resizeTimer);
      placeMarkersRef.current = [];
      userMarkerRef.current = null;
      trackLineRef.current = null;
      routeLineRef.current = null;
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Update user GPS marker and pan smoothly on lock
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !userPos) return;

    if (!userMarkerRef.current) {
      const icon = L.divIcon({
        className: 'plaus-user-marker',
        html: '<div style="width:16px;height:16px;border-radius:9999px;background:#79B89B;border:2px solid #ffffff;box-shadow:0 0 0 5px rgba(121,184,155,0.35);"></div>',
        iconSize: [16, 16],
        iconAnchor: [8, 8],
      });
      userMarkerRef.current = L.marker([userPos.lat, userPos.lng], { icon }).addTo(map);
      map.setView([userPos.lat, userPos.lng], Math.max(map.getZoom(), 14), { animate: true });
    } else {
      userMarkerRef.current.setLatLng([userPos.lat, userPos.lng]);
      map.panTo([userPos.lat, userPos.lng], { animate: true });
    }
  }, [userPos?.lat, userPos?.lng]); // eslint-disable-line react-hooks/exhaustive-deps

  // Draw live GPS run track polyline
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const latLngs = trackPoints.map((pt) => [pt.lat, pt.lng] as L.LatLngExpression);
    if (!trackLineRef.current) {
      trackLineRef.current = L.polyline(latLngs, {
        color: '#79B89B',
        opacity: 0.95,
        weight: 4,
      }).addTo(map);
    } else {
      trackLineRef.current.setLatLngs(latLngs);
    }
  }, [trackPoints]);

  // Render found place markers cleanly using HTML divIcons (no external PNGs needed)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    placeMarkersRef.current.forEach((m) => m.remove());
    placeMarkersRef.current = [];

    places.forEach((p) => {
      const icon = L.divIcon({
        className: 'plaus-place-marker',
        html: `<div style="transform:translate(-50%,-100%);display:inline-flex;align-items:center;gap:4px;padding:3px 8px;border-radius:9999px;background:#141418;border:1px solid #79B89B;color:#F5F2EC;font-size:10px;font-weight:500;white-space:nowrap;box-shadow:0 4px 12px rgba(0,0,0,0.45);max-width:128px;overflow:hidden;text-overflow:ellipsis;">● ${escapeHtml(p.name)}</div>`,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      });
      const marker = L.marker([p.lat, p.lng], { icon })
        .addTo(map)
        .on('click', () => {
          setSelectedPlace(p);
          map.panTo([p.lat, p.lng], { animate: true });
        });
      placeMarkersRef.current.push(marker);
    });
  }, [places]);

  // Center on selected place gently when chosen from list
  useEffect(() => {
    if (!selectedPlace || !mapRef.current) return;
    mapRef.current.panTo([selectedPlace.lat, selectedPlace.lng], { animate: true });
  }, [selectedPlace]);

  // Compute street-by-street walking/running route via OSRM
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (routeLineRef.current) {
      routeLineRef.current.remove();
      routeLineRef.current = null;
    }

    if (!routeRequest) return;

    let cancelled = false;
    const origin = userPos || {
      lat: map.getCenter().lat,
      lng: map.getCenter().lng,
    };

    (async () => {
      try {
        const url = `https://router.project-osrm.org/route/v1/foot/${origin.lng},${origin.lat};${routeRequest.dest.lng},${routeRequest.dest.lat}?overview=full&geometries=geojson`;
        const res = await fetch(url);
        if (!res.ok) throw new Error('route-error');
        const data = (await res.json()) as {
          code?: string;
          routes?: Array<{
            distance?: number;
            duration?: number;
            geometry?: { coordinates?: Array<[number, number]> };
          }>;
        };
        if (cancelled) return;
        const route = data.routes?.[0];
        const coords = route?.geometry?.coordinates || [];
        if (!route || coords.length === 0) {
          setRouteInfo(null);
          onNotify('No walking route returned for that destination.');
          return;
        }
        const latLngs = coords.map(([lng, lat]) => [lat, lng] as L.LatLngExpression);
        const line = L.polyline(latLngs, {
          color: '#E8A054',
          opacity: 0.92,
          weight: 5,
        }).addTo(map);
        routeLineRef.current = line;
        map.fitBounds(line.getBounds(), { padding: [26, 26] });
        setRouteInfo({
          distanceKm: (route.distance || 0) / 1000,
          durationMin: Math.max(1, Math.round((route.duration || 0) / 60)),
          name: routeRequest.name,
        });
      } catch {
        if (cancelled) return;
        setRouteInfo(null);
        onNotify('Unable to calculate walking route right now.');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [routeRequest?.dest.lat, routeRequest?.dest.lng]); // eslint-disable-line react-hooks/exhaustive-deps

  const locateMe = useCallback(
    (silent = false) => {
      if (!navigator.geolocation) {
        setLocPermission('unsupported');
        if (!silent) onNotify('Location isn’t available on this device.');
        return;
      }
      setLocating(true);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setUserPos({ lat: pos.coords.latitude, lng: pos.coords.longitude });
          setGpsAccuracy(Math.round(pos.coords.accuracy || 0));
          setLocPermission('granted');
          setLocating(false);
          if (!silent) onNotify('Current location locked.');
        },
        (err) => {
          setLocating(false);
          if (err.code === err.PERMISSION_DENIED) {
            setLocPermission('denied');
            if (!silent) {
              onNotify(
                'Location access was blocked. Allow it in browser settings to use live routes.'
              );
            }
          } else if (!silent) {
            onNotify('Could not lock GPS signal yet — try stepping near a window or outdoors.');
          }
        },
        { enableHighAccuracy: true, timeout: 10000 }
      );
    },
    [onNotify]
  );

  // Check geolocation permission immediately when Map & Run / Find Place opens
  useEffect(() => {
    if (!navigator.geolocation) {
      setLocPermission('unsupported');
      return;
    }
    if (navigator.permissions?.query) {
      navigator.permissions
        .query({ name: 'geolocation' as PermissionName })
        .then((status) => {
          setLocPermission(status.state);
          if (status.state === 'granted' || status.state === 'prompt') {
            locateMe(true);
          }
          status.onchange = () => {
            setLocPermission(status.state);
            if (status.state === 'granted') locateMe(true);
          };
        })
        .catch(() => {
          setLocPermission('prompt');
          locateMe(true);
        });
    } else {
      setLocPermission('prompt');
      locateMe(true);
    }
  }, [locateMe]);

  // Run elapsed clock
  useEffect(() => {
    if (!tracking) return;
    const id = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [tracking]);

  // Safe Walk auto-expiring countdown
  useEffect(() => {
    if (!safeWalkActive) return;
    const id = window.setInterval(() => {
      setSafeSecondsLeft((s) => {
        if (s <= 1) {
          setSafeOverdue(true);
          onSpeakCue?.(
            'Your safe walk timer has reached zero. Tap I arrived safely or send a check-in pulse.'
          );
          onNotify('Safe Walk timer ended — please confirm you arrived safely.');
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [safeWalkActive, onNotify, onSpeakCue]);

  // Clean up geolocation watch on unmount
  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  function startSafeWalk() {
    if (!userPos && locPermission !== 'granted') {
      locateMe(false);
    }
    const label = safeDest.trim() || 'my destination';
    setSafeSecondsLeft(safeEtaMin * 60);
    setSafeWalkActive(true);
    setSafeOverdue(false);
    setSafeWalkOpen(false);
    onShareToCircle?.(
      circleTarget,
      `Safe Walk started: heading to ${label} (ETA ~${safeEtaMin} min). Will tap when I arrive safely.`,
      'pulse'
    );
    onSpeakCue?.(`Safe walk started. I’ll keep an eye on your ${safeEtaMin} minute window.`);
    onNotify(`Safe Walk active (${safeEtaMin} min) — circle notified.`);
  }

  function confirmArrivedSafe() {
    const label = safeDest.trim() || 'my destination';
    setSafeWalkActive(false);
    setSafeOverdue(false);
    setSafeSecondsLeft(0);
    onShareToCircle?.(circleTarget, `Arrived safely at ${label}.`, 'pulse');
    onSpeakCue?.('Glad you made it safely. Safe walk closed.');
    onNotify('Marked safe — arrival sent to your circle.');
  }

  function triggerCheckOnMe() {
    const label = safeDest.trim() ? `near ${safeDest.trim()}` : 'on my walk';
    onShareToCircle?.(
      circleTarget,
      `Quick check-in please — I’m ${label} and wanted you to keep me company.`,
      'pulse'
    );
    onNotify('Check-in pulse sent to your circle.');
  }

  function startRun() {
    if (!navigator.geolocation) {
      onNotify('GPS tracking is unavailable on this browser.');
      return;
    }
    setTracking(true);
    if (shareRunCheers) {
      onShareToCircle?.(
        circleTarget,
        `Just pressed Start on a run${routeInfo?.name ? ` toward ${routeInfo.name}` : ''}. Cheer me on!`,
        'voice-spark'
      );
    }
    onSpeakCue?.('Run started. Keep your shoulders relaxed and find your steady rhythm.');
    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const pt = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUserPos(pt);
        setGpsAccuracy(Math.round(pos.coords.accuracy || 0));
        setLocPermission('granted');
        setTrackPoints((prev) => {
          if (prev.length === 0) return [pt];
          const last = prev[prev.length - 1];
          const delta = haversineKm(last, pt);
          if (delta < 0.005 || delta > 0.5) return prev; // filter GPS jitter
          setDistanceKm((d) => {
            const next = d + delta;
            if (Math.floor(next) > lastKmCueRef.current) {
              lastKmCueRef.current = Math.floor(next);
              onSpeakCue?.(`Kilometer ${lastKmCueRef.current} complete. Great pace.`);
              if (shareRunCheers) {
                onShareToCircle?.(
                  circleTarget,
                  `Passed km ${lastKmCueRef.current} (${formatPace(next, elapsedSec || 1)}). Keep going!`,
                  'pulse'
                );
              }
            }
            return next;
          });
          return [...prev, pt];
        });
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          setLocPermission('denied');
          onNotify('Allow location permission for live GPS route tracking.');
        } else {
          onNotify('GPS signal weak — timer is still running.');
        }
      },
      { enableHighAccuracy: true, maximumAge: 3000 }
    );
  }

  function pauseRun() {
    setTracking(false);
    if (watchIdRef.current !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
  }

  function finishRun() {
    pauseRun();
    if (elapsedSec > 5) {
      onSaveRun({
        id: `run_${Date.now()}`,
        distanceKm: Number(distanceKm.toFixed(2)),
        durationSec: elapsedSec,
        paceLabel: formatPace(distanceKm, elapsedSec),
        dateLabel: new Intl.DateTimeFormat([], {
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }).format(new Date()),
        routeName: routeInfo?.name,
      });
      if (shareRunCheers) {
        onShareToCircle?.(
          circleTarget,
          `Finished a ${distanceKm.toFixed(2)} km run (${formatPace(distanceKm, elapsedSec)}).`,
          'voice-spark'
        );
      }
      onNotify(`Saved run (${distanceKm.toFixed(2)} km).`);
    }
    setElapsedSec(0);
    setDistanceKm(0);
    setTrackPoints([]);
    lastKmCueRef.current = 0;
  }

  async function triggerSearch(q: string) {
    const clean = q.trim();
    if (!clean) return;
    if (!userPos && locPermission === 'prompt') {
      locateMe(true);
    }
    setSubTab('places');
    setSearching(true);
    setSearchError('');
    setSelectedPlace(null);

    try {
      const biasCenter =
        userPos ||
        (mapRef.current
          ? { lat: mapRef.current.getCenter().lat, lng: mapRef.current.getCenter().lng }
          : DEFAULT_CENTER);
      const pad = 0.08;
      const viewbox = `${biasCenter.lng - pad},${biasCenter.lat + pad},${biasCenter.lng + pad},${biasCenter.lat - pad}`;
      const params = new URLSearchParams({
        format: 'json',
        limit: '8',
        addressdetails: '1',
        q: clean,
        viewbox,
      });
      const res = await fetch(`https://nominatim.openstreetmap.org/search?${params.toString()}`, {
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) throw new Error('search-failed');
      const items = (await res.json()) as Array<{
        place_id?: number;
        display_name?: string;
        name?: string;
        lat?: string;
        lon?: string;
      }>;
      const found: FoundPlace[] = items
        .map((item) => {
          const lat = Number(item.lat);
          const lng = Number(item.lon);
          if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
          const parts = (item.display_name || '').split(',').map((s) => s.trim());
          return {
            id: String(item.place_id || `${lat}_${lng}`),
            name: item.name?.trim() || parts[0] || 'Place',
            address: parts.slice(1, 4).join(', ') || item.display_name || '',
            lat,
            lng,
          } as FoundPlace;
        })
        .filter((x): x is FoundPlace => Boolean(x));

      setPlaces(found);
      if (found.length > 0 && mapRef.current) {
        mapRef.current.setView([found[0].lat, found[0].lng], 14, { animate: true });
      }
      setSearchError(found.length === 0 ? 'No matching places found nearby.' : '');
    } catch {
      setSearchError('Could not load places right now. Check connection or try another search.');
    } finally {
      setSearching(false);
    }
  }

  const mm = String(Math.floor(elapsedSec / 60)).padStart(2, '0');
  const ss = String(elapsedSec % 60).padStart(2, '0');
  const swMin = String(Math.floor(safeSecondsLeft / 60)).padStart(2, '0');
  const swSec = String(safeSecondsLeft % 60).padStart(2, '0');

  return (
    <div className="space-y-3.5">
      {/* Sub-mode switcher: Run vs Find Place */}
      <div className="flex items-center gap-1 p-1 rounded-xl bg-white/[0.04] border border-white/[0.06]">
        <button
          type="button"
          onClick={() => setSubTab('run')}
          className={`flex-1 py-1.5 min-h-[34px] rounded-lg text-xs font-medium cursor-pointer flex items-center justify-center gap-1.5 transition-colors ${
            subTab === 'run' ? 'bg-[#79B89B] text-[#0C0C0E]' : 'text-[#9E978B] hover:text-[#F5F2EC]'
          }`}
        >
          <Navigation className="w-3.5 h-3.5" /> Run Mode
        </button>
        <button
          type="button"
          onClick={() => setSubTab('places')}
          className={`flex-1 py-1.5 min-h-[34px] rounded-lg text-xs font-medium cursor-pointer flex items-center justify-center gap-1.5 transition-colors ${
            subTab === 'places'
              ? 'bg-[#79B89B] text-[#0C0C0E]'
              : 'text-[#9E978B] hover:text-[#F5F2EC]'
          }`}
        >
          <Compass className="w-3.5 h-3.5" /> Find Place
        </button>
      </div>

      {/* Explicit Location Permission Card whenever not yet granted */}
      {locPermission !== 'granted' && locPermission !== 'checking' && (
        <div className="p-3 rounded-xl bg-[#79B89B]/10 border border-[#79B89B]/30 flex items-center justify-between gap-2.5 text-xs">
          <div className="min-w-0">
            <p className="text-[#F5F2EC] font-medium">
              {locPermission === 'denied'
                ? 'Location blocked in browser'
                : 'Enable your current location'}
            </p>
            <p className="text-[11px] text-[#B4ADA1] leading-snug mt-0.5">
              {locPermission === 'denied'
                ? 'Turn on Location for this site in your browser settings for live routes and run tracking.'
                : 'For accurate nearby places, live GPS run tracking, and Safe Walk routing.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => locateMe(false)}
            disabled={locating}
            className="px-3 py-1.5 min-h-[34px] rounded-full bg-[#79B89B] text-[#0C0C0E] font-medium text-[11px] shrink-0 cursor-pointer flex items-center gap-1"
          >
            {locating ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : (
              <LocateFixed className="w-3 h-3" />
            )}
            {locPermission === 'denied' ? 'Retry' : 'Allow'}
          </button>
        </div>
      )}

      {/* Live Interactive OpenStreetMap / Leaflet Container */}
      <div className="relative h-[220px] w-full rounded-2xl overflow-hidden border border-white/12 bg-[#141418]">
        <div ref={mapContainerRef} className="w-full h-full z-0" />
        {userPos && (
          <span className="absolute top-2.5 left-2.5 z-[400] px-2.5 py-1 rounded-full bg-[#121216]/88 border border-white/12 text-[10px] font-mono text-[#79B89B]">
            Live GPS{gpsAccuracy ? ` ±${gpsAccuracy}m` : ''}
          </span>
        )}
        <span className="absolute top-2.5 right-2.5 z-[400] px-1.5 py-0.5 rounded bg-[#0C0C0E]/70 text-[9px] text-[#9E978B] pointer-events-none">
          © OpenStreetMap
        </span>
        <button
          type="button"
          onClick={() => locateMe(false)}
          aria-label="Center on my location"
          className="absolute bottom-3 right-3 z-[400] min-w-[38px] min-h-[38px] rounded-full bg-[#121216]/92 border border-white/15 text-[#F5F2EC] flex items-center justify-center shadow-lg cursor-pointer hover:bg-[#1c1c22]"
        >
          {locating ? (
            <Loader2 className="w-4 h-4 animate-spin text-[#79B89B]" />
          ) : (
            <LocateFixed className="w-4 h-4 text-[#79B89B]" />
          )}
        </button>

        {selectedPlace && (
          <div className="absolute bottom-3 left-3 right-14 z-[450] p-2.5 rounded-xl bg-[#121216]/95 border border-white/15 shadow-xl space-y-1.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#F5F2EC] truncate">{selectedPlace.name}</p>
                {selectedPlace.address && (
                  <p className="text-[10px] text-[#9E978B] truncate">{selectedPlace.address}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSelectedPlace(null)}
                aria-label="Close place details"
                className="text-[#9E978B] hover:text-[#F5F2EC] shrink-0 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setRouteRequest({
                    dest: { lat: selectedPlace.lat, lng: selectedPlace.lng },
                    name: selectedPlace.name,
                  });
                  setSelectedPlace(null);
                  setSubTab('run');
                  onNotify(`Plotting run/walk route to ${selectedPlace.name}…`);
                }}
                className="px-2.5 py-1 rounded-md bg-[#79B89B] text-[#0C0C0E] text-[10px] font-medium cursor-pointer"
              >
                Route here
              </button>
              <button
                type="button"
                onClick={() =>
                  onSavePlace({
                    id: selectedPlace.id,
                    name: selectedPlace.name,
                    address: selectedPlace.address,
                    rating: selectedPlace.rating,
                    lat: selectedPlace.lat,
                    lng: selectedPlace.lng,
                    category: 'Saved',
                  })
                }
                className="px-2.5 py-1 rounded-md bg-white/10 text-[#F5F2EC] text-[10px] font-medium cursor-pointer"
              >
                Save
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Active Safe Walk Banner */}
      {safeWalkActive && (
        <div
          className={`p-3 rounded-xl border space-y-2 animate-plaus-in ${
            safeOverdue
              ? 'bg-[#D96B52]/18 border-[#D96B52]/50'
              : 'bg-[#79B89B]/12 border-[#79B89B]/35'
          }`}
        >
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="flex items-center gap-1.5 font-medium text-[#F5F2EC]">
              <ShieldCheck className="w-4 h-4 text-[#79B89B]" />
              {safeOverdue ? 'Check in now' : 'Safe Walk active'}
            </span>
            <span className="font-mono tabular-nums text-sm text-[#F5F2EC]">
              {swMin}:{swSec}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={confirmArrivedSafe}
              className="flex-1 py-1.5 min-h-[34px] rounded-lg bg-[#79B89B] text-[#0C0C0E] text-[11px] font-medium flex items-center justify-center gap-1 cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" /> I arrived safely
            </button>
            <button
              type="button"
              onClick={triggerCheckOnMe}
              className="px-3 py-1.5 min-h-[34px] rounded-lg bg-white/10 text-[#F5F2EC] text-[11px] font-medium flex items-center gap-1 cursor-pointer"
            >
              <BellRing className="w-3.5 h-3.5 text-[#E8A054]" /> Ping
            </button>
          </div>
        </div>
      )}

      {routeInfo && (
        <div className="px-3.5 py-2.5 rounded-xl bg-[#E8A054]/12 border border-[#E8A054]/30 flex items-center justify-between gap-2 text-xs">
          <div className="min-w-0">
            <p className="text-[#F5F2EC] font-medium truncate">Route to {routeInfo.name}</p>
            <p className="text-[11px] text-[#E8A054] font-mono tabular-nums">
              {routeInfo.distanceKm.toFixed(2)} km · ~{routeInfo.durationMin} min walk/jog
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setRouteInfo(null);
              setRouteRequest(null);
            }}
            className="text-[11px] text-[#9E978B] hover:text-[#F5F2EC] cursor-pointer shrink-0"
          >
            Clear
          </button>
        </div>
      )}

      {subTab === 'run' && (
        <div className="space-y-3 animate-plaus-in">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="p-2.5 rounded-xl bg-white/[0.03] border border-white/[0.07]">
              <p className="text-[10px] text-[#9E978B]">Time</p>
              <p className="font-mono tabular-nums text-base text-[#F5F2EC] mt-0.5">
                {mm}:{ss}
              </p>
            </div>
            <div className="p-2.5 rounded-xl bg-white/[0.03] border border-white/[0.07]">
              <p className="text-[10px] text-[#9E978B]">Distance</p>
              <p className="font-mono tabular-nums text-base text-[#79B89B] mt-0.5">
                {distanceKm.toFixed(2)} km
              </p>
            </div>
            <div className="p-2.5 rounded-xl bg-white/[0.03] border border-white/[0.07]">
              <p className="text-[10px] text-[#9E978B]">Pace</p>
              <p className="font-mono tabular-nums text-xs text-[#F5F2EC] mt-1.5">
                {formatPace(distanceKm, elapsedSec)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={tracking ? pauseRun : startRun}
              className="flex-1 min-h-[42px] rounded-full text-xs font-medium bg-[#79B89B] text-[#0C0C0E] hover:opacity-90 active:scale-[0.97] transition-all flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {tracking ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              {tracking ? 'Pause Run' : elapsedSec > 0 ? 'Resume Run' : 'Start Run'}
            </button>
            {elapsedSec > 0 && (
              <>
                <button
                  type="button"
                  onClick={finishRun}
                  className="px-4 min-h-[42px] rounded-full text-xs font-medium bg-white/10 text-[#F5F2EC] hover:bg-white/15 flex items-center gap-1.5 cursor-pointer"
                >
                  <Flag className="w-3.5 h-3.5 text-[#E8A054]" /> Save
                </button>
                <button
                  type="button"
                  onClick={() => {
                    pauseRun();
                    setElapsedSec(0);
                    setDistanceKm(0);
                    setTrackPoints([]);
                  }}
                  aria-label="Reset run"
                  className="min-w-[42px] min-h-[42px] rounded-full bg-white/[0.05] text-[#9E978B] flex items-center justify-center cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </>
            )}
          </div>

          {/* Safe Walk Beacon & Shared Run Cheers */}
          <div className="flex items-center gap-2 pt-0.5">
            <button
              type="button"
              onClick={() => setSafeWalkOpen((o) => !o)}
              className={`flex-1 py-2 min-h-[36px] rounded-xl text-[11px] font-medium border flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                safeWalkActive || safeWalkOpen
                  ? 'bg-[#79B89B]/18 border-[#79B89B]/45 text-[#79B89B]'
                  : 'bg-white/[0.03] border-white/[0.08] text-[#B4ADA1] hover:text-[#F5F2EC]'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" /> Safe Walk Beacon
            </button>
            <button
              type="button"
              onClick={() => {
                setShareRunCheers((v) => !v);
                onNotify(
                  !shareRunCheers ? 'Run cheers will post to your circle.' : 'Run kept private.'
                );
              }}
              className={`flex-1 py-2 min-h-[36px] rounded-xl text-[11px] font-medium border flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                shareRunCheers
                  ? 'bg-[#E8A054]/18 border-[#E8A054]/45 text-[#E8A054]'
                  : 'bg-white/[0.03] border-white/[0.08] text-[#B4ADA1] hover:text-[#F5F2EC]'
              }`}
            >
              <Users className="w-3.5 h-3.5" /> {shareRunCheers ? 'Sharing Run' : 'Share Run'}
            </button>
          </div>

          {safeWalkOpen && !safeWalkActive && (
            <div className="p-3 rounded-xl bg-white/[0.03] border border-[#79B89B]/25 space-y-2.5 animate-plaus-in">
              <p className="text-[11px] text-[#B4ADA1]">
                Notify your trusted circle with an arrival countdown. No exact street is broadcast —
                only your check-in status.
              </p>
              <input
                type="text"
                value={safeDest}
                onChange={(e) => setSafeDest(e.target.value)}
                placeholder="Heading to (e.g. Home, Metro station)"
                className="w-full min-h-[36px] px-3 rounded-lg bg-white/[0.04] border border-white/10 text-xs text-[#F5F2EC]"
              />
              <div className="flex items-center gap-1.5">
                {[15, 30, 45, 60].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setSafeEtaMin(m)}
                    className={`flex-1 py-1.5 rounded-lg text-[11px] cursor-pointer border ${
                      safeEtaMin === m
                        ? 'bg-[#79B89B] border-[#79B89B] text-[#0C0C0E] font-medium'
                        : 'bg-white/[0.04] border-white/[0.08] text-[#B4ADA1]'
                    }`}
                  >
                    {m}m
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={circleTarget}
                  onChange={(e) =>
                    setCircleTarget(e.target.value as 'family-hearth' | 'friends-circle')
                  }
                  className="flex-1 min-h-[36px] px-2.5 rounded-lg bg-white/[0.04] border border-white/10 text-xs text-[#F5F2EC]"
                >
                  <option value="family-hearth" className="bg-[#141418]">
                    Family Hearth
                  </option>
                  <option value="friends-circle" className="bg-[#141418]">
                    Friends Circle
                  </option>
                </select>
                <button
                  type="button"
                  onClick={startSafeWalk}
                  className="px-4 min-h-[36px] rounded-lg bg-[#79B89B] text-[#0C0C0E] text-xs font-medium cursor-pointer"
                >
                  Start Beacon
                </button>
              </div>
            </div>
          )}

          {runs.length > 0 && (
            <div className="pt-2 border-t border-white/[0.07] space-y-1.5">
              <p className="text-[11px] text-[#9E978B]">Recent runs</p>
              <div className="divide-y divide-white/[0.06]">
                {runs.slice(0, 3).map((r) => (
                  <div key={r.id} className="py-2 flex items-center justify-between text-xs">
                    <span className="text-[#F5F2EC] truncate">{r.routeName || r.dateLabel}</span>
                    <span className="font-mono tabular-nums text-[#79B89B] shrink-0">
                      {r.distanceKm} km · {r.paceLabel}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {subTab === 'places' && (
        <div className="space-y-2.5 animate-plaus-in">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              triggerSearch(query);
            }}
            className="flex gap-2"
          >
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-[#7C766C] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search park, gym, trail, cafe…"
                className="w-full min-h-[40px] pl-9 pr-3 rounded-xl bg-white/[0.04] border border-white/[0.1] text-xs text-[#F5F2EC] placeholder:text-[#7C766C] focus:outline-none focus:border-[#79B89B]/60"
              />
            </div>
            <button
              type="submit"
              disabled={searching || !query.trim()}
              className="px-3.5 min-h-[40px] rounded-xl text-xs font-medium bg-[#79B89B] text-[#0C0C0E] disabled:opacity-40 cursor-pointer"
            >
              {searching ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Find'}
            </button>
          </form>

          <div className="flex gap-1.5 plaus-hscroll pb-0.5">
            {PLACE_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  setQuery(p.label);
                  triggerSearch(p.query);
                }}
                className="px-2.5 py-1.5 rounded-lg bg-white/[0.04] border border-white/[0.07] hover:bg-white/[0.09] text-[11px] text-[#B4ADA1] hover:text-[#F5F2EC] whitespace-nowrap shrink-0 cursor-pointer"
              >
                {p.label}
              </button>
            ))}
          </div>

          {searchError && <p className="text-xs text-[#D96B52]">{searchError}</p>}

          {places.length > 0 && (
            <div className="divide-y divide-white/[0.07] border-y border-white/[0.07] max-h-[190px] overflow-y-auto plaus-scroll">
              {places.map((p) => (
                <div key={p.id} className="py-2.5 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedPlace(p)}
                    className="text-left min-w-0 flex-1 cursor-pointer"
                  >
                    <p className="text-xs font-medium text-[#F5F2EC] truncate">{p.name}</p>
                    <p className="text-[11px] text-[#9E978B] truncate">{p.address}</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRouteRequest({ dest: { lat: p.lat, lng: p.lng }, name: p.name });
                      setSubTab('run');
                      onNotify(`Route plotted to ${p.name}`);
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-[#79B89B]/18 text-[#79B89B] text-[11px] font-medium shrink-0 cursor-pointer"
                  >
                    Route
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
