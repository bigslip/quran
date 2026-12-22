import { useCallback, useEffect, useRef, useState } from 'react';

import { useDispatch } from 'react-redux';

import { setPrayerCustomLocation } from '@/redux/slices/prayerTimes';
import { buildGpsCustomLocation, getBrowserTimeZone } from '@/utils/prayer/locationResolver';

export type PrayerLocationError = 'unsupported' | 'denied' | 'unavailable' | 'timeout';

export interface PrayerLocationDetectionResult {
  detectLocation: () => Promise<void>;
  isDetectingLocation: boolean;
  locationError: PrayerLocationError | null;
  clearLocationError: () => void;
}

const GEOLOCATION_OPTIONS: PositionOptions = {
  enableHighAccuracy: false,
  timeout: 10_000,
  maximumAge: 300_000,
};

const mapGeolocationError = (code: number): PrayerLocationError => {
  if (code === 1) {
    return 'denied';
  }
  if (code === 3) {
    return 'timeout';
  }
  return 'unavailable';
};

const requestBrowserPosition = (): Promise<GeolocationPosition> =>
  new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, GEOLOCATION_OPTIONS);
  });

const extractErrorCode = (error: unknown): number =>
  typeof error === 'object' && error !== null && 'code' in error ? Number(error.code) : 2;

/**
 * Manages one-click browser geolocation detection and persists resolved coordinates to Redux.
 *
 * @param {string} lang - Active UI locale code for localized nearest-city labeling.
 * @returns {PrayerLocationDetectionResult} Detection trigger, loading flag, and error state.
 */
const usePrayerLocationDetection = (lang: string): PrayerLocationDetectionResult => {
  const dispatch = useDispatch();
  const [isDetectingLocation, setIsDetectingLocation] = useState(false);
  const [locationError, setLocationError] = useState<PrayerLocationError | null>(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const clearLocationError = useCallback((): void => {
    setLocationError(null);
  }, []);

  const detectLocation = useCallback(async (): Promise<void> => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setLocationError('unsupported');
      return;
    }
    setIsDetectingLocation(true);
    setLocationError(null);
    try {
      const position = await requestBrowserPosition();
      if (!isMountedRef.current) {
        return;
      }
      const { latitude, longitude } = position.coords;
      const customLocation = buildGpsCustomLocation(
        latitude,
        longitude,
        lang,
        getBrowserTimeZone(),
      );
      dispatch(setPrayerCustomLocation(customLocation));
    } catch (error) {
      if (isMountedRef.current) {
        setLocationError(mapGeolocationError(extractErrorCode(error)));
      }
    } finally {
      if (isMountedRef.current) {
        setIsDetectingLocation(false);
      }
    }
  }, [dispatch, lang]);

  return { detectLocation, isDetectingLocation, locationError, clearLocationError };
};

export default usePrayerLocationDetection;
