/**
 * Supabase client — single source of truth for all DB and auth interactions.
 *
 * MIGRATION NOTE: All database and auth calls go through this client.
 * Moving from Supabase Cloud to a self-hosted instance only requires updating
 * EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY in .env.
 */

import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Missing Supabase environment variables. Copy .env.example to .env and fill in your values.'
  );
}

// SecureStore adapter for token persistence (native only).
// Falls back to in-memory storage on web.
const secureStoreAdapter =
  Platform.OS !== 'web'
    ? {
        getItem: (key: string) => SecureStore.getItemAsync(key),
        setItem: (key: string, value: string) =>
          SecureStore.setItemAsync(key, value),
        removeItem: (key: string) => SecureStore.deleteItemAsync(key),
      }
    : undefined;

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: secureStoreAdapter,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// ─── Storage bucket helpers ───────────────────────────────────────────────────

export const VEHICLE_IMAGES_BUCKET = 'vehicle-images';

export async function uploadVehicleImage(
  userId: string,
  vehicleId: string,
  fileUri: string,
  mimeType: string
): Promise<string> {
  const ext = mimeType.split('/')[1] ?? 'jpg';
  const path = `${userId}/${vehicleId}.${ext}`;

  const response = await fetch(fileUri);
  const blob = await response.blob();

  const { error } = await supabase.storage
    .from(VEHICLE_IMAGES_BUCKET)
    .upload(path, blob, { contentType: mimeType, upsert: true });

  if (error) throw error;

  const { data } = supabase.storage
    .from(VEHICLE_IMAGES_BUCKET)
    .getPublicUrl(path);

  return data.publicUrl;
}
