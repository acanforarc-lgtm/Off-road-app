import React, { useRef, useCallback } from 'react';
import { StyleSheet, View, Platform } from 'react-native';
import MapView, {
  Polyline,
  Marker,
  PROVIDER_GOOGLE,
  Region,
  MapPressEvent,
} from 'react-native-maps';
import { Trail, Coordinate, MapFilters } from '../../types';

interface TrailMapProps {
  trails: Trail[];
  userLocation: Coordinate | null;
  activeRecording: Coordinate[];
  filters: MapFilters;
  selectedTrailId: string | null;
  onTrailPress: (trail: Trail) => void;
  onRegionChange: (region: Region) => void;
  onMapPress?: (coord: Coordinate) => void;
}

const DIFFICULTY_COLORS: Record<string, string> = {
  easy: '#22c55e',
  moderate: '#f59e0b',
  hard: '#f97316',
  expert: '#dc2626',
};

export function TrailMap({
  trails,
  userLocation,
  activeRecording,
  filters,
  selectedTrailId,
  onTrailPress,
  onRegionChange,
  onMapPress,
}: TrailMapProps) {
  const mapRef = useRef<MapView>(null);

  const handleMapPress = useCallback(
    (event: MapPressEvent) => {
      const { latitude, longitude } = event.nativeEvent.coordinate;
      onMapPress?.({ latitude, longitude });
    },
    [onMapPress]
  );

  const visibleTrails = trails.filter((trail) => {
    if (filters.trailVisibility === 'private') return trail.visibility === 'private';
    if (filters.trailVisibility === 'local') return trail.source === 'user';
    return true;
  });

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={styles.map}
        // Google Maps base layer — req 2.2.1
        provider={Platform.OS !== 'web' ? PROVIDER_GOOGLE : undefined}
        showsUserLocation
        showsMyLocationButton
        showsCompass
        showsScale
        // Suppress POI clutter — req 2.1.6
        showsPointsOfInterest={filters.showPOI}
        showsBuildings={filters.showPOI}
        initialRegion={{
          latitude: userLocation?.latitude ?? 39.8283,
          longitude: userLocation?.longitude ?? -98.5795,
          latitudeDelta: 0.5,
          longitudeDelta: 0.5,
        }}
        onRegionChangeComplete={onRegionChange}
        onPress={handleMapPress}
      >
        {/* Render each trail as a polyline — req 2.2.4 / 2.3.7 */}
        {visibleTrails.map((trail) => (
          <Polyline
            key={trail.id}
            coordinates={trail.coordinates.map((c) => ({
              latitude: c.latitude,
              longitude: c.longitude,
            }))}
            strokeColor={
              trail.id === selectedTrailId
                ? '#fff'
                : DIFFICULTY_COLORS[trail.difficulty] ?? '#f97316'
            }
            strokeWidth={trail.id === selectedTrailId ? 5 : 3}
            tappable
            onPress={() => onTrailPress(trail)}
          />
        ))}

        {/* Active recording path */}
        {activeRecording.length >= 2 && (
          <Polyline
            coordinates={activeRecording.map((c) => ({
              latitude: c.latitude,
              longitude: c.longitude,
            }))}
            strokeColor="#3b82f6"
            strokeWidth={4}
            lineDashPattern={[8, 4]}
          />
        )}

        {/* Trail start/end markers for selected trail */}
        {selectedTrailId &&
          (() => {
            const t = visibleTrails.find((t) => t.id === selectedTrailId);
            if (!t || t.coordinates.length === 0) return null;
            const start = t.coordinates[0];
            const end = t.coordinates[t.coordinates.length - 1];
            return (
              <>
                <Marker
                  coordinate={{
                    latitude: start.latitude,
                    longitude: start.longitude,
                  }}
                  pinColor="#22c55e"
                  title="Start"
                />
                <Marker
                  coordinate={{
                    latitude: end.latitude,
                    longitude: end.longitude,
                  }}
                  pinColor="#dc2626"
                  title="End"
                />
              </>
            );
          })()}
      </MapView>
    </View>
  );
}

export function centerOnCoordinate(
  mapRef: React.RefObject<MapView>,
  coord: Coordinate,
  delta = 0.01
) {
  mapRef.current?.animateToRegion({
    latitude: coord.latitude,
    longitude: coord.longitude,
    latitudeDelta: delta,
    longitudeDelta: delta,
  });
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  map: {
    flex: 1,
  },
});
