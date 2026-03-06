import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import {
  Trail,
  TrailDifficulty,
  TrailVisibility,
  VehicleType,
  Coordinate,
  BoundingBox,
  RecordingSession,
  TrailCompletion,
} from '../types';
import {
  saveRecordingSession,
  clearRecordingSession,
  loadRecordingSession,
} from '../lib/storage';

interface TrailState {
  trails: Trail[];
  selectedTrail: Trail | null;
  recording: RecordingSession;
  isLoading: boolean;

  // Fetch
  fetchTrailsInBounds: (bounds: BoundingBox) => Promise<void>;
  fetchUserTrails: () => Promise<void>;
  selectTrail: (trail: Trail | null) => void;

  // Recording
  startRecording: () => void;
  pauseRecording: () => void;
  resumeRecording: () => void;
  stopRecording: () => void;
  addCoordinate: (coord: Coordinate) => void;
  trimCoordinates: (startIndex: number, endIndex: number) => void;
  restoreRecording: () => Promise<void>;

  // Save / manage
  saveTrail: (
    name: string,
    difficulty: TrailDifficulty,
    vehicleType: VehicleType,
    visibility: TrailVisibility,
    description?: string
  ) => Promise<Trail>;
  updateTrail: (id: string, updates: Partial<Trail>) => Promise<void>;
  deleteTrail: (id: string) => Promise<void>;
  archiveTrail: (id: string) => Promise<void>;
  completeTrail: (
    trailId: string,
    vehicleId: string | null
  ) => Promise<TrailCompletion>;
}

const defaultRecording: RecordingSession = {
  state: 'idle',
  startedAt: null,
  pausedAt: null,
  totalPausedMs: 0,
  coordinates: [],
  distanceMeters: 0,
  elevationGainMeters: 0,
};

function haversineDistance(a: Coordinate, b: Coordinate): number {
  const R = 6371000; // metres
  const φ1 = (a.latitude * Math.PI) / 180;
  const φ2 = (b.latitude * Math.PI) / 180;
  const Δφ = ((b.latitude - a.latitude) * Math.PI) / 180;
  const Δλ = ((b.longitude - a.longitude) * Math.PI) / 180;
  const x =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  return R * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}

function computeBoundingBox(coords: Coordinate[]): BoundingBox {
  return coords.reduce(
    (box, c) => ({
      minLat: Math.min(box.minLat, c.latitude),
      maxLat: Math.max(box.maxLat, c.latitude),
      minLng: Math.min(box.minLng, c.longitude),
      maxLng: Math.max(box.maxLng, c.longitude),
    }),
    {
      minLat: coords[0].latitude,
      maxLat: coords[0].latitude,
      minLng: coords[0].longitude,
      maxLng: coords[0].longitude,
    }
  );
}

export const useTrailStore = create<TrailState>((set, get) => ({
  trails: [],
  selectedTrail: null,
  recording: defaultRecording,
  isLoading: false,

  fetchTrailsInBounds: async (bounds) => {
    set({ isLoading: true });
    try {
      const { data, error } = await supabase.rpc('trails_in_bounds', {
        min_lat: bounds.minLat,
        max_lat: bounds.maxLat,
        min_lng: bounds.minLng,
        max_lng: bounds.maxLng,
      });
      if (error) throw error;
      set({ trails: data as Trail[] });
    } finally {
      set({ isLoading: false });
    }
  },

  fetchUserTrails: async () => {
    set({ isLoading: true });
    try {
      const { data, error } = await supabase
        .from('trails')
        .select('*')
        .eq('source', 'user')
        .eq('is_archived', false)
        .order('created_at', { ascending: false });
      if (error) throw error;
      set({ trails: data as Trail[] });
    } finally {
      set({ isLoading: false });
    }
  },

  selectTrail: (trail) => set({ selectedTrail: trail }),

  startRecording: () => {
    const session: RecordingSession = {
      ...defaultRecording,
      state: 'recording',
      startedAt: Date.now(),
    };
    set({ recording: session });
    saveRecordingSession(session);
  },

  pauseRecording: () => {
    const r = get().recording;
    if (r.state !== 'recording') return;
    const updated: RecordingSession = {
      ...r,
      state: 'paused',
      pausedAt: Date.now(),
    };
    set({ recording: updated });
    saveRecordingSession(updated);
  },

  resumeRecording: () => {
    const r = get().recording;
    if (r.state !== 'paused' || !r.pausedAt) return;
    const additionalPause = Date.now() - r.pausedAt;
    const updated: RecordingSession = {
      ...r,
      state: 'recording',
      pausedAt: null,
      totalPausedMs: r.totalPausedMs + additionalPause,
    };
    set({ recording: updated });
    saveRecordingSession(updated);
  },

  stopRecording: () => {
    const r = get().recording;
    set({ recording: { ...r, state: 'stopped' } });
  },

  addCoordinate: (coord) => {
    const r = get().recording;
    if (r.state !== 'recording') return;

    const coords = [...r.coordinates, coord];
    let distanceMeters = r.distanceMeters;
    let elevationGainMeters = r.elevationGainMeters;

    if (coords.length >= 2) {
      const prev = coords[coords.length - 2];
      distanceMeters += haversineDistance(prev, coord);

      if (
        coord.altitude != null &&
        prev.altitude != null &&
        coord.altitude > prev.altitude
      ) {
        elevationGainMeters += coord.altitude - prev.altitude;
      }
    }

    const updated: RecordingSession = {
      ...r,
      coordinates: coords,
      distanceMeters,
      elevationGainMeters,
    };
    set({ recording: updated });
    // Persist every 5 points to limit write frequency
    if (coords.length % 5 === 0) {
      saveRecordingSession(updated);
    }
  },

  trimCoordinates: (startIndex, endIndex) => {
    const r = get().recording;
    const trimmed = r.coordinates.slice(startIndex, endIndex + 1);

    // Recompute stats on trimmed path
    let distanceMeters = 0;
    let elevationGainMeters = 0;
    for (let i = 1; i < trimmed.length; i++) {
      distanceMeters += haversineDistance(trimmed[i - 1], trimmed[i]);
      const prev = trimmed[i - 1];
      const curr = trimmed[i];
      if (
        curr.altitude != null &&
        prev.altitude != null &&
        curr.altitude > prev.altitude
      ) {
        elevationGainMeters += curr.altitude - prev.altitude;
      }
    }

    const updated: RecordingSession = {
      ...r,
      coordinates: trimmed,
      distanceMeters,
      elevationGainMeters,
    };
    set({ recording: updated });
  },

  restoreRecording: async () => {
    const session = await loadRecordingSession();
    if (session) {
      set({ recording: session });
    }
  },

  saveTrail: async (name, difficulty, vehicleType, visibility, description) => {
    const r = get().recording;
    if (r.coordinates.length < 2) {
      throw new Error('Not enough coordinates to save a trail.');
    }

    const boundingBox = computeBoundingBox(r.coordinates);
    const durationSec = r.startedAt
      ? Math.floor((Date.now() - r.startedAt - r.totalPausedMs) / 1000)
      : null;

    const payload = {
      name,
      description: description ?? null,
      source: 'user',
      visibility,
      difficulty,
      vehicle_type: vehicleType,
      trail_type: null,
      length_meters: Math.round(r.distanceMeters),
      elevation_gain_meters: Math.round(r.elevationGainMeters),
      coordinates: r.coordinates,
      bounding_box: boundingBox,
      is_archived: false,
    };

    const { data, error } = await supabase
      .from('trails')
      .insert(payload)
      .select()
      .single();

    if (error) throw error;

    const saved = data as Trail;

    // Clear the recording state
    set({
      recording: defaultRecording,
      trails: [saved, ...get().trails],
    });
    await clearRecordingSession();

    // Log a completion record for the saving user (no vehicle yet)
    await supabase.from('trail_completions').insert({
      trail_id: saved.id,
      vehicle_id: null,
      duration_seconds: durationSec,
    });

    return saved;
  },

  updateTrail: async (id, updates) => {
    const { data, error } = await supabase
      .from('trails')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    set({
      trails: get().trails.map((t) =>
        t.id === id ? (data as Trail) : t
      ),
    });
  },

  deleteTrail: async (id) => {
    const { error } = await supabase.from('trails').delete().eq('id', id);
    if (error) throw error;
    set({ trails: get().trails.filter((t) => t.id !== id) });
  },

  archiveTrail: async (id) => {
    await get().updateTrail(id, { is_archived: true } as Partial<Trail>);
  },

  completeTrail: async (trailId, vehicleId) => {
    const { data, error } = await supabase
      .from('trail_completions')
      .insert({ trail_id: trailId, vehicle_id: vehicleId })
      .select()
      .single();

    if (error) throw error;
    return data as TrailCompletion;
  },
}));
