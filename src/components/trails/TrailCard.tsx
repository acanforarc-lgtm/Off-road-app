import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Trail } from '../../types';

interface TrailCardProps {
  trail: Trail;
  onPress: () => void;
  onLongPress?: () => void;
}

const DIFFICULTY_COLORS: Record<string, string> = {
  easy: '#22c55e',
  moderate: '#f59e0b',
  hard: '#f97316',
  expert: '#dc2626',
};

const VEHICLE_ICONS: Record<string, string> = {
  atv: 'car-sport',
  utv: 'car',
  motorbike: 'bicycle',
  any: 'trail-sign',
};

function formatDistance(meters: number): string {
  if (meters >= 1000) {
    return `${(meters / 1000).toFixed(1)} km`;
  }
  return `${Math.round(meters)} m`;
}

function formatElevation(meters: number): string {
  return `+${Math.round(meters)} m`;
}

export function TrailCard({ trail, onPress, onLongPress }: TrailCardProps) {
  const difficultyColor = DIFFICULTY_COLORS[trail.difficulty] ?? '#f97316';

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={onPress}
      onLongPress={onLongPress}
      activeOpacity={0.8}
    >
      {/* Difficulty strip */}
      <View style={[styles.difficultyStrip, { backgroundColor: difficultyColor }]} />

      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.name} numberOfLines={1}>
            {trail.name}
          </Text>
          {trail.visibility === 'private' && (
            <Ionicons name="lock-closed" size={14} color="#64748b" />
          )}
        </View>

        {trail.description ? (
          <Text style={styles.description} numberOfLines={2}>
            {trail.description}
          </Text>
        ) : null}

        <View style={styles.meta}>
          <View style={styles.metaItem}>
            <Ionicons name="navigate" size={14} color="#94a3b8" />
            <Text style={styles.metaText}>
              {formatDistance(trail.length_meters)}
            </Text>
          </View>

          <View style={styles.metaItem}>
            <Ionicons name="trending-up" size={14} color="#94a3b8" />
            <Text style={styles.metaText}>
              {formatElevation(trail.elevation_gain_meters)}
            </Text>
          </View>

          <View style={styles.metaItem}>
            <Ionicons
              name={VEHICLE_ICONS[trail.vehicle_type] as any ?? 'trail-sign'}
              size={14}
              color="#94a3b8"
            />
            <Text style={styles.metaText}>{trail.vehicle_type.toUpperCase()}</Text>
          </View>

          <View style={[styles.badge, { backgroundColor: difficultyColor + '33' }]}>
            <Text style={[styles.badgeText, { color: difficultyColor }]}>
              {trail.difficulty}
            </Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#1e293b',
    borderRadius: 12,
    marginBottom: 10,
    flexDirection: 'row',
    overflow: 'hidden',
  },
  difficultyStrip: {
    width: 4,
  },
  content: {
    flex: 1,
    padding: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  name: {
    color: '#f1f5f9',
    fontSize: 16,
    fontWeight: '600',
    flex: 1,
  },
  description: {
    color: '#94a3b8',
    fontSize: 13,
    marginBottom: 8,
    lineHeight: 18,
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flexWrap: 'wrap',
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    color: '#94a3b8',
    fontSize: 12,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    marginLeft: 'auto',
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
});
