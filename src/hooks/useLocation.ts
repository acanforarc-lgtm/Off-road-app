import { useState, useEffect, useCallback } from 'react';
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { Coordinate } from '../types';

export const BACKGROUND_LOCATION_TASK = 'background-location-task';

export interface LocationState {
  current: Coordinate | null;
  hasPermission: boolean;
  hasBackgroundPermission: boolean;
  isRequesting: boolean;
  error: string | null;
}

/**
 * Requests foreground and background location permissions.
 * Background permission is needed to continue recording while the screen is off.
 */
export function useLocation() {
  const [state, setState] = useState<LocationState>({
    current: null,
    hasPermission: false,
    hasBackgroundPermission: false,
    isRequesting: false,
    error: null,
  });

  const requestPermissions = useCallback(async () => {
    setState((s) => ({ ...s, isRequesting: true, error: null }));
    try {
      const { status: fgStatus } =
        await Location.requestForegroundPermissionsAsync();

      if (fgStatus !== 'granted') {
        setState((s) => ({
          ...s,
          hasPermission: false,
          isRequesting: false,
          error: 'Foreground location permission denied.',
        }));
        return false;
      }

      const { status: bgStatus } =
        await Location.requestBackgroundPermissionsAsync();

      setState((s) => ({
        ...s,
        hasPermission: true,
        hasBackgroundPermission: bgStatus === 'granted',
        isRequesting: false,
      }));
      return true;
    } catch (err) {
      setState((s) => ({
        ...s,
        isRequesting: false,
        error: String(err),
      }));
      return false;
    }
  }, []);

  // Check existing permissions on mount
  useEffect(() => {
    (async () => {
      const fg = await Location.getForegroundPermissionsAsync();
      const bg = await Location.getBackgroundPermissionsAsync();
      setState((s) => ({
        ...s,
        hasPermission: fg.status === 'granted',
        hasBackgroundPermission: bg.status === 'granted',
      }));
    })();
  }, []);

  // Watch position when we have permission
  useEffect(() => {
    if (!state.hasPermission) return;

    let subscription: Location.LocationSubscription | null = null;

    Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.BestForNavigation,
        timeInterval: 2000,
        distanceInterval: 5,
      },
      (loc) => {
        setState((s) => ({
          ...s,
          current: {
            latitude: loc.coords.latitude,
            longitude: loc.coords.longitude,
            altitude: loc.coords.altitude,
            timestamp: loc.timestamp,
          },
        }));
      }
    ).then((sub) => {
      subscription = sub;
    });

    return () => {
      subscription?.remove();
    };
  }, [state.hasPermission]);

  return { ...state, requestPermissions };
}

/**
 * Starts the background location task for trail recording.
 * The task is defined once at module level using TaskManager.
 */
export async function startBackgroundLocationTask(
  onLocation: (coord: Coordinate) => void
) {
  const isRegistered = await TaskManager.isTaskRegisteredAsync(
    BACKGROUND_LOCATION_TASK
  );

  if (!isRegistered) {
    TaskManager.defineTask(
      BACKGROUND_LOCATION_TASK,
      ({ data, error }: TaskManager.TaskManagerTaskBody<{ locations: Location.LocationObject[] }>) => {
        if (error) return;
        const locations = data?.locations ?? [];
        for (const loc of locations) {
          onLocation({
            latitude: loc.coords.latitude,
            longitude: loc.coords.longitude,
            altitude: loc.coords.altitude,
            timestamp: loc.timestamp,
          });
        }
      }
    );
  }

  await Location.startLocationUpdatesAsync(BACKGROUND_LOCATION_TASK, {
    accuracy: Location.Accuracy.BestForNavigation,
    timeInterval: 3000,
    distanceInterval: 10,
    foregroundService: {
      notificationTitle: 'Trail Tracker',
      notificationBody: 'Recording your trail…',
      notificationColor: '#f97316',
    },
    showsBackgroundLocationIndicator: true,
  });
}

export async function stopBackgroundLocationTask() {
  const isRegistered = await TaskManager.isTaskRegisteredAsync(
    BACKGROUND_LOCATION_TASK
  );
  if (isRegistered) {
    await Location.stopLocationUpdatesAsync(BACKGROUND_LOCATION_TASK);
  }
}
