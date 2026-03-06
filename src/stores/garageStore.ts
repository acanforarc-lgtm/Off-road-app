import { create } from 'zustand';
import { supabase, uploadVehicleImage } from '../lib/supabase';
import { Vehicle, VehicleType, UserBadge } from '../types';

interface GarageState {
  vehicles: Vehicle[];
  badges: UserBadge[];
  isLoading: boolean;

  fetchVehicles: () => Promise<void>;
  fetchBadges: (vehicleId?: string) => Promise<void>;
  addVehicle: (params: {
    name: string;
    make: string;
    model: string;
    year: number | null;
    type: VehicleType;
    imageUri?: string;
    imageMime?: string;
  }) => Promise<Vehicle>;
  updateVehicle: (id: string, updates: Partial<Vehicle>) => Promise<void>;
  deleteVehicle: (id: string) => Promise<void>;
}

export const useGarageStore = create<GarageState>((set, get) => ({
  vehicles: [],
  badges: [],
  isLoading: false,

  fetchVehicles: async () => {
    set({ isLoading: true });
    try {
      const { data, error } = await supabase
        .from('vehicles')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      set({ vehicles: data as Vehicle[] });
    } finally {
      set({ isLoading: false });
    }
  },

  fetchBadges: async (vehicleId) => {
    let query = supabase
      .from('user_badges')
      .select('*, badge:badges(*), vehicle:vehicles(*)')
      .order('earned_at', { ascending: false });

    if (vehicleId) {
      query = query.eq('vehicle_id', vehicleId);
    }

    const { data, error } = await query;
    if (error) throw error;
    set({ badges: data as UserBadge[] });
  },

  addVehicle: async ({ name, make, model, year, type, imageUri, imageMime }) => {
    // Insert vehicle row first to get the ID
    const { data, error } = await supabase
      .from('vehicles')
      .insert({ name, make, model, year, type })
      .select()
      .single();

    if (error) throw error;
    const vehicle = data as Vehicle;

    // Upload image if provided, then update the row with the public URL
    if (imageUri && imageMime) {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          const imageUrl = await uploadVehicleImage(
            user.id,
            vehicle.id,
            imageUri,
            imageMime
          );
          const { data: updated, error: updateErr } = await supabase
            .from('vehicles')
            .update({ image_url: imageUrl })
            .eq('id', vehicle.id)
            .select()
            .single();

          if (!updateErr && updated) {
            const updatedVehicle = updated as Vehicle;
            set({ vehicles: [updatedVehicle, ...get().vehicles] });
            return updatedVehicle;
          }
        }
      } catch {
        // Image upload failed — vehicle still saved, just without image
      }
    }

    set({ vehicles: [vehicle, ...get().vehicles] });
    return vehicle;
  },

  updateVehicle: async (id, updates) => {
    const { data, error } = await supabase
      .from('vehicles')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    set({
      vehicles: get().vehicles.map((v) =>
        v.id === id ? (data as Vehicle) : v
      ),
    });
  },

  deleteVehicle: async (id) => {
    const { error } = await supabase.from('vehicles').delete().eq('id', id);
    if (error) throw error;
    set({ vehicles: get().vehicles.filter((v) => v.id !== id) });
  },
}));
