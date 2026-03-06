// ─── Coordinate types ────────────────────────────────────────────────────────

export interface Coordinate {
  latitude: number;
  longitude: number;
  altitude?: number | null;
  timestamp?: number;
}

export interface BoundingBox {
  minLat: number;
  maxLat: number;
  minLng: number;
  maxLng: number;
}

// ─── Trail types ──────────────────────────────────────────────────────────────

export type TrailDifficulty = 'easy' | 'moderate' | 'hard' | 'expert';
export type VehicleType = 'atv' | 'utv' | 'motorbike' | 'any';
export type TrailType = 'loop' | 'out-and-back' | 'point-to-point';
export type TrailVisibility = 'public' | 'private';
export type TrailSource = 'user' | 'recognized';

export interface Trail {
  id: string;
  user_id: string | null;
  name: string;
  description: string | null;
  source: TrailSource;
  visibility: TrailVisibility;
  difficulty: TrailDifficulty;
  vehicle_type: VehicleType;
  trail_type: TrailType | null;
  length_meters: number;
  elevation_gain_meters: number;
  coordinates: Coordinate[];       // JSONB in DB
  bounding_box: BoundingBox | null;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
}

export interface TrailCompletion {
  id: string;
  user_id: string;
  trail_id: string;
  vehicle_id: string | null;
  completed_at: string;
  duration_seconds: number | null;
  notes: string | null;
}

// ─── Recording session (local, not yet saved) ────────────────────────────────

export type RecordingState = 'idle' | 'recording' | 'paused' | 'stopped';

export interface RecordingSession {
  state: RecordingState;
  startedAt: number | null;
  pausedAt: number | null;
  totalPausedMs: number;
  coordinates: Coordinate[];
  distanceMeters: number;
  elevationGainMeters: number;
}

// ─── Vehicle / Garage types ───────────────────────────────────────────────────

export type VehicleMake = string;

export interface Vehicle {
  id: string;
  user_id: string;
  name: string;
  make: VehicleMake;
  model: string;
  year: number | null;
  type: VehicleType;
  image_url: string | null;
  created_at: string;
}

// ─── Badge types ──────────────────────────────────────────────────────────────

export interface Badge {
  id: string;
  name: string;
  description: string;
  icon_url: string | null;
  trigger_type: BadgeTrigger;
  trigger_value: number | null;
}

export type BadgeTrigger =
  | 'trail_count'
  | 'distance_total'
  | 'difficulty_completed'
  | 'first_trail'
  | 'vehicle_trail_count';

export interface UserBadge {
  id: string;
  user_id: string;
  badge_id: string;
  vehicle_id: string | null;
  earned_at: string;
  badge?: Badge;
  vehicle?: Vehicle;
}

// ─── User profile types ───────────────────────────────────────────────────────

export type Sex = 'male' | 'female' | 'other' | 'prefer_not_to_say';

export interface UserProfile {
  id: string;
  email: string;
  full_name: string | null;
  date_of_birth: string | null;
  sex: Sex | null;
  avatar_url: string | null;
  totp_enabled: boolean;
  created_at: string;
  updated_at: string;
}

// ─── Offline map region ───────────────────────────────────────────────────────

export interface OfflineRegion {
  id: string;
  name: string;
  bounds: BoundingBox;
  zoom_min: number;
  zoom_max: number;
  size_bytes: number;
  downloaded_at: string;
}

// ─── Map filter state ─────────────────────────────────────────────────────────

export interface MapFilters {
  showPOI: boolean;
  trailVisibility: 'all' | 'local' | 'private';
}

// ─── API response helpers ─────────────────────────────────────────────────────

export interface PaginatedResponse<T> {
  data: T[];
  count: number;
  page: number;
  pageSize: number;
}
