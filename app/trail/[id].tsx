/**
 * Trail Detail Screen — req 2.2.5, 2.3.2, 2.3.3, 2.3.4, 2.3.6
 *
 * Shows full metadata for a trail, allows editing visibility,
 * marking complete (with vehicle picker), and delete/archive.
 */
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTrailStore } from '../../src/stores/trailStore';
import { useGarageStore } from '../../src/stores/garageStore';
import { Button } from '../../src/components/ui/Button';
import { TrailVisibility } from '../../src/types';

const DIFFICULTY_COLORS: Record<string, string> = {
  easy: '#22c55e',
  moderate: '#f59e0b',
  hard: '#f97316',
  expert: '#dc2626',
};

function MetaRow({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <View style={styles.metaRow}>
      <Ionicons name={icon as any} size={18} color="#64748b" />
      <Text style={styles.metaLabel}>{label}</Text>
      <Text style={styles.metaValue}>{value}</Text>
    </View>
  );
}

export default function TrailDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const trails = useTrailStore((s) => s.trails);
  const updateTrail = useTrailStore((s) => s.updateTrail);
  const deleteTrail = useTrailStore((s) => s.deleteTrail);
  const archiveTrail = useTrailStore((s) => s.archiveTrail);
  const completeTrail = useTrailStore((s) => s.completeTrail);
  const fetchUserTrails = useTrailStore((s) => s.fetchUserTrails);

  const vehicles = useGarageStore((s) => s.vehicles);

  const trail = trails.find((t) => t.id === id);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!trail) fetchUserTrails();
  }, [trail, fetchUserTrails]);

  if (!trail) {
    return (
      <View style={styles.centered}>
        <Text style={styles.notFound}>Trail not found.</Text>
      </View>
    );
  }

  const diffColor = DIFFICULTY_COLORS[trail.difficulty] ?? '#f97316';

  const toggleVisibility = async () => {
    const next: TrailVisibility =
      trail.visibility === 'private' ? 'public' : 'private';
    try {
      await updateTrail(trail.id, { visibility: next } as any);
    } catch (e) {
      Alert.alert('Error', String(e));
    }
  };

  const handleComplete = () => {
    if (vehicles.length === 0) {
      Alert.alert(
        'No vehicles',
        'Add a vehicle to your garage to log a completion against it.',
        [
          {
            text: 'Log without vehicle',
            onPress: () => doComplete(null),
          },
          { text: 'Cancel', style: 'cancel' },
        ]
      );
      return;
    }

    Alert.alert(
      'Log Completion',
      'Which vehicle did you ride this trail on?',
      [
        ...vehicles.map((v) => ({
          text: v.name,
          onPress: () => doComplete(v.id),
        })),
        {
          text: 'No vehicle',
          onPress: () => doComplete(null),
        },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  const doComplete = async (vehicleId: string | null) => {
    setLoading(true);
    try {
      await completeTrail(trail.id, vehicleId);
      Alert.alert('Logged!', 'Trail completion recorded.');
    } catch (e) {
      Alert.alert('Error', String(e));
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = () => {
    Alert.alert('Delete Trail', 'This action cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteTrail(trail.id);
            router.back();
          } catch (e) {
            Alert.alert('Error', String(e));
          }
        },
      },
    ]);
  };

  const handleArchive = async () => {
    try {
      await archiveTrail(trail.id);
      router.back();
    } catch (e) {
      Alert.alert('Error', String(e));
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.name}>{trail.name}</Text>
          <View style={[styles.diffBadge, { backgroundColor: diffColor + '22' }]}>
            <Text style={[styles.diffText, { color: diffColor }]}>
              {trail.difficulty}
            </Text>
          </View>
        </View>

        {trail.description ? (
          <Text style={styles.description}>{trail.description}</Text>
        ) : null}

        {/* Metadata grid */}
        <View style={styles.metaGrid}>
          <MetaRow
            icon="navigate"
            label="Distance"
            value={
              trail.length_meters >= 1000
                ? `${(trail.length_meters / 1000).toFixed(2)} km`
                : `${Math.round(trail.length_meters)} m`
            }
          />
          <MetaRow
            icon="trending-up"
            label="Elevation Gain"
            value={`+${Math.round(trail.elevation_gain_meters)} m`}
          />
          <MetaRow
            icon="car-sport"
            label="Vehicle Type"
            value={trail.vehicle_type.toUpperCase()}
          />
          <MetaRow
            icon={trail.visibility === 'private' ? 'lock-closed' : 'globe'}
            label="Visibility"
            value={trail.visibility}
          />
          {trail.trail_type && (
            <MetaRow icon="repeat" label="Type" value={trail.trail_type} />
          )}
          <MetaRow
            icon="calendar"
            label="Recorded"
            value={new Date(trail.created_at).toLocaleDateString()}
          />
        </View>

        {/* Actions */}
        <View style={styles.actions}>
          <Button
            label="Log Completion"
            onPress={handleComplete}
            loading={loading}
            size="lg"
          />

          <Button
            label={
              trail.visibility === 'private'
                ? 'Make Public'
                : 'Make Private'
            }
            onPress={toggleVisibility}
            variant="secondary"
            size="lg"
          />

          <Button
            label="Archive Trail"
            onPress={handleArchive}
            variant="secondary"
            size="lg"
          />

          <Button
            label="Delete Trail"
            onPress={handleDelete}
            variant="danger"
            size="lg"
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#0f172a',
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0f172a',
  },
  notFound: {
    color: '#64748b',
    fontSize: 16,
  },
  container: {
    padding: 20,
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 12,
  },
  name: {
    color: '#f1f5f9',
    fontSize: 24,
    fontWeight: '800',
    flex: 1,
    lineHeight: 30,
  },
  diffBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 10,
    marginTop: 4,
  },
  diffText: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
  description: {
    color: '#94a3b8',
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 20,
  },
  metaGrid: {
    backgroundColor: '#1e293b',
    borderRadius: 14,
    marginBottom: 24,
    overflow: 'hidden',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#0f172a',
  },
  metaLabel: {
    color: '#64748b',
    fontSize: 14,
    flex: 1,
  },
  metaValue: {
    color: '#e2e8f0',
    fontSize: 14,
    fontWeight: '500',
    textTransform: 'capitalize',
  },
  actions: {
    gap: 12,
  },
});
