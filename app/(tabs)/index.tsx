/**
 * Map Screen — req 2.2.x
 *
 * - Google Maps base layer (req 2.2.1)
 * - Pan, zoom, tap for coordinates (req 2.2.2, 2.2.3)
 * - Trails rendered in viewport (req 2.2.4, 2.2.5)
 * - Map filters: POI, trail visibility (req 2.1.6)
 */
import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Region } from 'react-native-maps';
import { Ionicons } from '@expo/vector-icons';
import { TrailMap } from '../../src/components/map/TrailMap';
import { MapFiltersBar } from '../../src/components/map/MapFilters';
import { useTrailStore } from '../../src/stores/trailStore';
import { useLocation } from '../../src/hooks/useLocation';
import { getMapFilters, saveMapFilters } from '../../src/lib/storage';
import { MapFilters, Coordinate, BoundingBox } from '../../src/types';

const DEFAULT_FILTERS: MapFilters = {
  showPOI: false,
  trailVisibility: 'all',
};

function regionToBounds(region: Region): BoundingBox {
  return {
    minLat: region.latitude - region.latitudeDelta / 2,
    maxLat: region.latitude + region.latitudeDelta / 2,
    minLng: region.longitude - region.longitudeDelta / 2,
    maxLng: region.longitude + region.longitudeDelta / 2,
  };
}

export default function MapScreen() {
  const router = useRouter();
  const { current: userLocation, hasPermission, requestPermissions } = useLocation();
  const trails = useTrailStore((s) => s.trails);
  const selectedTrail = useTrailStore((s) => s.selectedTrail);
  const recording = useTrailStore((s) => s.recording);
  const fetchTrailsInBounds = useTrailStore((s) => s.fetchTrailsInBounds);
  const selectTrail = useTrailStore((s) => s.selectTrail);

  const [filters, setFilters] = useState<MapFilters>(DEFAULT_FILTERS);
  const [tappedCoord, setTappedCoord] = useState<Coordinate | null>(null);

  // Load persisted filter preferences
  useEffect(() => {
    getMapFilters().then(setFilters);
  }, []);

  // Request location on mount
  useEffect(() => {
    if (!hasPermission) {
      requestPermissions();
    }
  }, [hasPermission, requestPermissions]);

  const handleFiltersChange = useCallback((f: MapFilters) => {
    setFilters(f);
    saveMapFilters(f);
  }, []);

  const handleRegionChange = useCallback(
    (region: Region) => {
      const bounds = regionToBounds(region);
      fetchTrailsInBounds(bounds);
    },
    [fetchTrailsInBounds]
  );

  // Tap on map — show coordinate info (req 2.2.3)
  const handleMapPress = useCallback((coord: Coordinate) => {
    setTappedCoord(coord);
    selectTrail(null);
  }, [selectTrail]);

  return (
    <View style={styles.container}>
      <TrailMap
        trails={trails}
        userLocation={userLocation}
        activeRecording={recording.coordinates}
        filters={filters}
        selectedTrailId={selectedTrail?.id ?? null}
        onTrailPress={(trail) => {
          selectTrail(trail);
          setTappedCoord(null);
        }}
        onRegionChange={handleRegionChange}
        onMapPress={handleMapPress}
      />

      {/* Filter bar — floats above map */}
      <SafeAreaView style={styles.filterOverlay} edges={['top']}>
        <MapFiltersBar filters={filters} onChange={handleFiltersChange} />
      </SafeAreaView>

      {/* Tapped coordinate callout — req 2.2.3 */}
      {tappedCoord && (
        <View style={styles.coordCallout}>
          <Text style={styles.coordText}>
            {tappedCoord.latitude.toFixed(6)},{' '}
            {tappedCoord.longitude.toFixed(6)}
          </Text>
          <TouchableOpacity onPress={() => setTappedCoord(null)}>
            <Ionicons name="close" size={16} color="#94a3b8" />
          </TouchableOpacity>
        </View>
      )}

      {/* Selected trail detail pill — req 2.2.5 */}
      {selectedTrail && (
        <TouchableOpacity
          style={styles.trailPill}
          onPress={() => router.push(`/trail/${selectedTrail.id}`)}
        >
          <View style={styles.trailPillContent}>
            <Text style={styles.trailPillName} numberOfLines={1}>
              {selectedTrail.name}
            </Text>
            <Text style={styles.trailPillMeta}>
              {(selectedTrail.length_meters / 1000).toFixed(1)} km ·{' '}
              {selectedTrail.difficulty}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#f97316" />
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  filterOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  coordCallout: {
    position: 'absolute',
    bottom: 120,
    alignSelf: 'center',
    backgroundColor: '#0f172aee',
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: '#334155',
  },
  coordText: {
    color: '#e2e8f0',
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  trailPill: {
    position: 'absolute',
    bottom: 100,
    left: 16,
    right: 16,
    backgroundColor: '#0f172a',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#f97316',
  },
  trailPillContent: {
    flex: 1,
  },
  trailPillName: {
    color: '#f1f5f9',
    fontSize: 16,
    fontWeight: '600',
  },
  trailPillMeta: {
    color: '#94a3b8',
    fontSize: 13,
    marginTop: 2,
    textTransform: 'capitalize',
  },
});
