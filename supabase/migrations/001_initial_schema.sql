-- ============================================================
-- Off-Road Trail Tracker — Initial Schema
-- ============================================================
-- All DB and auth interactions go through the Supabase JS SDK
-- so migrating to self-hosted only requires updating env vars.
-- ============================================================

-- Enable PostGIS for geospatial queries (req 2.x)
CREATE EXTENSION IF NOT EXISTS postgis;

-- ─────────────────────────────────────────────────────────────
-- PROFILES
-- Extends auth.users with app-specific fields (req 3.4)
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS profiles (
  id              UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email           TEXT NOT NULL,
  full_name       TEXT,
  date_of_birth   DATE,
  sex             TEXT CHECK (sex IN ('male','female','other','prefer_not_to_say')),
  avatar_url      TEXT,
  totp_enabled    BOOLEAN NOT NULL DEFAULT FALSE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Auto-populate profile on signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  INSERT INTO profiles (id, email, full_name)
  VALUES (
    NEW.id,
    NEW.email,
    NEW.raw_user_meta_data ->> 'full_name'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ─────────────────────────────────────────────────────────────
-- VEHICLES (Garage — req 3.5)
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS vehicles (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  make        TEXT NOT NULL DEFAULT '',
  model       TEXT NOT NULL DEFAULT '',
  year        SMALLINT,
  type        TEXT NOT NULL CHECK (type IN ('atv','utv','motorbike','any')),
  image_url   TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─────────────────────────────────────────────────────────────
-- TRAILS (req 2.3.x)
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS trails (
  id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id                 UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  name                    TEXT NOT NULL,
  description             TEXT,
  source                  TEXT NOT NULL DEFAULT 'user'
                            CHECK (source IN ('user','recognized')),
  visibility              TEXT NOT NULL DEFAULT 'private'
                            CHECK (visibility IN ('public','private')),
  difficulty              TEXT NOT NULL
                            CHECK (difficulty IN ('easy','moderate','hard','expert')),
  vehicle_type            TEXT NOT NULL DEFAULT 'any'
                            CHECK (vehicle_type IN ('atv','utv','motorbike','any')),
  trail_type              TEXT CHECK (trail_type IN ('loop','out-and-back','point-to-point')),
  length_meters           INTEGER NOT NULL DEFAULT 0,
  elevation_gain_meters   INTEGER NOT NULL DEFAULT 0,

  -- GPS track stored as JSONB array of {latitude, longitude, altitude?, timestamp?}
  -- PostGIS LINESTRING could be used for advanced spatial queries;
  -- JSONB is used here for simpler cross-platform client compatibility.
  coordinates             JSONB NOT NULL DEFAULT '[]',

  -- Denormalised bounding box for fast viewport queries
  bounding_box            JSONB,

  is_archived             BOOLEAN NOT NULL DEFAULT FALSE,
  created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trails_updated_at
  BEFORE UPDATE ON trails
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Index for fast bounding-box queries (req 2.2.4)
CREATE INDEX IF NOT EXISTS idx_trails_bbox ON trails USING GIN (bounding_box);
CREATE INDEX IF NOT EXISTS idx_trails_user ON trails (user_id) WHERE NOT is_archived;
CREATE INDEX IF NOT EXISTS idx_trails_public ON trails (source, visibility)
  WHERE visibility = 'public' AND NOT is_archived;

-- ─────────────────────────────────────────────────────────────
-- TRAIL_COMPLETIONS (req 3.6 — badge trigger data)
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS trail_completions (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  trail_id          UUID NOT NULL REFERENCES trails(id) ON DELETE CASCADE,
  vehicle_id        UUID REFERENCES vehicles(id) ON DELETE SET NULL,
  completed_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  duration_seconds  INTEGER,
  notes             TEXT
);

CREATE INDEX IF NOT EXISTS idx_completions_user ON trail_completions (user_id);
CREATE INDEX IF NOT EXISTS idx_completions_vehicle ON trail_completions (vehicle_id);

-- ─────────────────────────────────────────────────────────────
-- BADGES (req 3.6)
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS badges (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name            TEXT NOT NULL,
  description     TEXT NOT NULL DEFAULT '',
  icon_url        TEXT,
  trigger_type    TEXT NOT NULL
                    CHECK (trigger_type IN (
                      'trail_count',
                      'distance_total',
                      'difficulty_completed',
                      'first_trail',
                      'vehicle_trail_count'
                    )),
  trigger_value   INTEGER
);

CREATE TABLE IF NOT EXISTS user_badges (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  badge_id    UUID NOT NULL REFERENCES badges(id) ON DELETE CASCADE,
  vehicle_id  UUID REFERENCES vehicles(id) ON DELETE SET NULL,
  earned_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, badge_id, vehicle_id)
);

CREATE INDEX IF NOT EXISTS idx_user_badges_user ON user_badges (user_id);
CREATE INDEX IF NOT EXISTS idx_user_badges_vehicle ON user_badges (vehicle_id);

-- ─────────────────────────────────────────────────────────────
-- SEED: Initial badge definitions
-- ─────────────────────────────────────────────────────────────
INSERT INTO badges (name, description, trigger_type, trigger_value)
VALUES
  ('First Trail',     'Complete your very first trail.',          'first_trail',          NULL),
  ('Trail Blazer',    'Complete 10 trails.',                      'trail_count',          10),
  ('Century Rider',   'Complete 100 trails.',                     'trail_count',          100),
  ('5K Explorer',     'Cover 5,000 m total trail distance.',      'distance_total',       5000),
  ('50K Adventurer',  'Cover 50,000 m total trail distance.',     'distance_total',       50000),
  ('Expert Conqueror','Complete an expert-rated trail.',          'difficulty_completed', NULL),
  ('Vehicle Legend',  'Complete 25 trails on a single vehicle.',  'vehicle_trail_count',  25)
ON CONFLICT DO NOTHING;

-- ─────────────────────────────────────────────────────────────
-- Viewport query function — returns trails whose bounding box
-- overlaps the requested lat/lng bounds (req 2.2.4)
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION trails_in_bounds(
  min_lat FLOAT,
  max_lat FLOAT,
  min_lng FLOAT,
  max_lng FLOAT
)
RETURNS SETOF trails
LANGUAGE sql STABLE SECURITY DEFINER AS $$
  SELECT *
  FROM trails
  WHERE
    NOT is_archived
    AND (
      -- Public / recognised trails visible to everyone
      visibility = 'public'
      OR source = 'recognized'
      -- Private trails visible only to their owner
      OR (user_id = auth.uid() AND visibility = 'private')
    )
    AND (bounding_box->>'maxLat')::FLOAT >= min_lat
    AND (bounding_box->>'minLat')::FLOAT <= max_lat
    AND (bounding_box->>'maxLng')::FLOAT >= min_lng
    AND (bounding_box->>'minLng')::FLOAT <= max_lng
  LIMIT 200;
$$;

-- ─────────────────────────────────────────────────────────────
-- Account deletion with optional data purge (req 3.7 / GDPR)
-- Called by the client via supabase.rpc('delete_user_account')
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION delete_user_account(purge_all_data BOOLEAN DEFAULT FALSE)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  calling_user UUID := auth.uid();
BEGIN
  IF purge_all_data THEN
    -- Hard-delete all user data; FK cascades handle children
    DELETE FROM trail_completions WHERE user_id = calling_user;
    DELETE FROM user_badges        WHERE user_id = calling_user;
    DELETE FROM trails             WHERE user_id = calling_user;
    DELETE FROM vehicles           WHERE user_id = calling_user;
    DELETE FROM profiles           WHERE id      = calling_user;
  ELSE
    -- Soft delete: anonymise profile, keep trail geometry for community value
    UPDATE profiles
    SET full_name = NULL, date_of_birth = NULL, sex = NULL, avatar_url = NULL
    WHERE id = calling_user;

    UPDATE trails
    SET user_id = NULL, visibility = 'private'
    WHERE user_id = calling_user;
  END IF;

  -- Delete the auth user — triggers Supabase to invalidate all sessions
  DELETE FROM auth.users WHERE id = calling_user;
END;
$$;
