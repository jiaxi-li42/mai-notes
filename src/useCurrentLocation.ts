import {useCallback, useEffect, useRef, useState} from 'react';

export interface UserPosition {lat: number; lng: number}
export const locationMessages = {
  denied: 'Location access was denied. Enable location in your browser settings to show your position.',
  timeout: 'Finding your location took too long. Please try again.',
  unavailable: "Your location couldn't be found. Check your device's location settings and try again.",
  unsupported: "This browser doesn't support location. You can still browse all places.",
  insecure: 'Location requires a secure connection. Open this guide using HTTPS.'
};
type LocationError = keyof typeof locationMessages;
interface LocationResult {position?: UserPosition; error?: LocationError}

export function requestCurrentLocation(): Promise<LocationResult> {
  return new Promise(resolve => {
    if (!globalThis.isSecureContext) { resolve({error: 'insecure'}); return; }
    if (typeof navigator === 'undefined' || !navigator.geolocation) { resolve({error: 'unsupported'}); return; }
    try {
      navigator.geolocation.getCurrentPosition(({coords}) => {
        const {latitude: lat, longitude: lng} = coords;
        if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
          resolve({error: 'unavailable'}); return;
        }
        resolve({position: {lat, lng}});
      }, error => resolve({error: error.code === 1 ? 'denied' : error.code === 3 ? 'timeout' : 'unavailable'}),
      {timeout: 10_000, maximumAge: 60_000, enableHighAccuracy: false});
    } catch {
      resolve({error: 'unavailable'});
    }
  });
}

export function useCurrentLocation() {
  const [result, setResult] = useState<LocationResult>({});
  const [locating, setLocating] = useState(false);
  const [requestId, setRequestId] = useState(0);
  const activeRequest = useRef(0);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  const locate = useCallback(() => {
    const id = ++activeRequest.current;
    setLocating(true);
    setResult(prev => ({position: prev.position}));
    requestCurrentLocation().then(next => {
      if (!mounted.current || activeRequest.current !== id) return;
      setLocating(false);
      setResult(prev => next.position ? {position: next.position} : {position: prev.position, error: next.error});
      if (next.position) setRequestId(id);
    });
  }, []);
  const dismissError = useCallback(() => setResult(prev => ({...prev, error: undefined})), []);
  return {...result, locating, requestId, locate, dismissError};
}
