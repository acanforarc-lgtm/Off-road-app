-- ============================================================
-- Off-Road Trail Tracker — Row Level Security Policies
-- ============================================================
-- RLS enforces private vs. public trail access at the DB level
-- as required by the tech spec. All access goes through the
-- Supabase JS client so auth.uid() is always populated.
-- ============================================================

-- ─────────────────────────────────────────────────────────────
-- Enable RLS on all tables
-- ─────────────────────────────────────────────────────────────
ALTER TABLE profiles          ENABLE ROW LEVEL SECURITY;
ALTER TABLE vehicles          ENABLE ROW LEVEL SECURITY;
ALTER TABLE trails            ENABLE ROW LEVEL SECURITY;
ALTER TABLE trail_completions ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_badges       ENABLE ROW LEVEL SECURITY;
ALTER TABLE badges            ENABLE ROW LEVEL SECURITY;

-- ─────────────────────────────────────────────────────────────
-- PROFILES
-- ─────────────────────────────────────────────────────────────
CREATE POLICY "Users can view their own profile"
  ON profiles FOR SELECT
  USING (id = auth.uid());

CREATE POLICY "Users can update their own profile"
  ON profiles FOR UPDATE
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- profiles.INSERT is handled by the trigger — no client insert needed

-- ─────────────────────────────────────────────────────────────
-- VEHICLES
-- ─────────────────────────────────────────────────────────────
CREATE POLICY "Users can view their own vehicles"
  ON vehicles FOR SELECT
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert their own vehicles"
  ON vehicles FOR INSERT
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update their own vehicles"
  ON vehicles FOR UPDATE
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can delete their own vehicles"
  ON vehicles FOR DELETE
  USING (user_id = auth.uid());

-- ─────────────────────────────────────────────────────────────
-- TRAILS
-- Public/recognised trails are readable by all authenticated users.
-- Private trails are only readable by their owner.
-- Only the owner can write.
-- ─────────────────────────────────────────────────────────────
CREATE POLICY "Public and recognised trails are visible to all"
  ON trails FOR SELECT
  USING (
    (visibility = 'public' OR source = 'recognized')
    OR user_id = auth.uid()
  );

CREATE POLICY "Users can insert their own trails"
  ON trails FOR INSERT
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update their own trails"
  ON trails FOR UPDATE
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can delete their own trails"
  ON trails FOR DELETE
  USING (user_id = auth.uid());

-- ─────────────────────────────────────────────────────────────
-- TRAIL_COMPLETIONS
-- ─────────────────────────────────────────────────────────────
CREATE POLICY "Users can view their own completions"
  ON trail_completions FOR SELECT
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert their own completions"
  ON trail_completions FOR INSERT
  WITH CHECK (user_id = auth.uid());

-- No update/delete — completions are immutable records

-- ─────────────────────────────────────────────────────────────
-- BADGES (definitions are public; earning is private)
-- ─────────────────────────────────────────────────────────────
CREATE POLICY "Badges are readable by all authenticated users"
  ON badges FOR SELECT
  USING (auth.role() = 'authenticated');

-- badges INSERT/UPDATE/DELETE is service-role only (no client policy needed)

CREATE POLICY "Users can view their own earned badges"
  ON user_badges FOR SELECT
  USING (user_id = auth.uid());

-- user_badges are inserted by a server-side function / edge function after
-- a completion event — client has no direct insert access.

-- ─────────────────────────────────────────────────────────────
-- Storage bucket policy for vehicle images (req 3.5)
-- Run this via the Supabase dashboard or management API:
--
-- INSERT INTO storage.buckets (id, name, public)
-- VALUES ('vehicle-images', 'vehicle-images', false);
--
-- Then add these storage policies in the dashboard:
--   SELECT: auth.uid()::text = (storage.foldername(name))[1]
--   INSERT: auth.uid()::text = (storage.foldername(name))[1]
--   UPDATE: auth.uid()::text = (storage.foldername(name))[1]
--   DELETE: auth.uid()::text = (storage.foldername(name))[1]
-- ─────────────────────────────────────────────────────────────
