/**
 * Local device storage utilities.
 * Uses AsyncStorage for non-sensitive persisted data.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { OfflineRegion, RecordingSession } from '../types';

const KEYS = {
  OFFLINE_REGIONS: 'offline_regions',
  RECORDING_SESSION: 'active_recording_session',
  MAP_FILTERS: 'map_filters',
  CACHED_TRAILS: 'cached_trails',
} as const;

// ─── Offline regions ──────────────────────────────────────────────────────────

export async function getOfflineRegions(): Promise<OfflineRegion[]> {
  const raw = await AsyncStorage.getItem(KEYS.OFFLINE_REGIONS);
  return raw ? JSON.parse(raw) : [];
}

export async function saveOfflineRegion(region: OfflineRegion): Promise<void> {
  const existing = await getOfflineRegions();
  const updated = [...existing.filter((r) => r.id !== region.id), region];
  await AsyncStorage.setItem(KEYS.OFFLINE_REGIONS, JSON.stringify(updated));
}

export async function deleteOfflineRegion(regionId: string): Promise<void> {
  const existing = await getOfflineRegions();
  const updated = existing.filter((r) => r.id !== regionId);
  await AsyncStorage.setItem(KEYS.OFFLINE_REGIONS, JSON.stringify(updated));
}

// ─── Recording session persistence ───────────────────────────────────────────
// Persists in-progress recordings so a crash or backgrounding doesn't lose data.

export async function saveRecordingSession(
  session: RecordingSession
): Promise<void> {
  await AsyncStorage.setItem(
    KEYS.RECORDING_SESSION,
    JSON.stringify(session)
  );
}

export async function loadRecordingSession(): Promise<RecordingSession | null> {
  const raw = await AsyncStorage.getItem(KEYS.RECORDING_SESSION);
  return raw ? JSON.parse(raw) : null;
}

export async function clearRecordingSession(): Promise<void> {
  await AsyncStorage.removeItem(KEYS.RECORDING_SESSION);
}

// ─── Map filter persistence ───────────────────────────────────────────────────

export async function getMapFilters() {
  const raw = await AsyncStorage.getItem(KEYS.MAP_FILTERS);
  return raw
    ? JSON.parse(raw)
    : { showPOI: false, trailVisibility: 'all' };
}

export async function saveMapFilters(filters: object): Promise<void> {
  await AsyncStorage.setItem(KEYS.MAP_FILTERS, JSON.stringify(filters));
}
