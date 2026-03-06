import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { Vehicle } from '../../types';

interface VehicleCardProps {
  vehicle: Vehicle;
  badgeCount?: number;
  onPress: () => void;
  onLongPress?: () => void;
}

const TYPE_ICONS: Record<string, string> = {
  atv: 'car-sport-outline',
  utv: 'car-outline',
  motorbike: 'bicycle-outline',
  any: 'trail-sign-outline',
};

export function VehicleCard({
  vehicle,
  badgeCount = 0,
  onPress,
  onLongPress,
}: VehicleCardProps) {
  return (
    <TouchableOpacity
      style={styles.card}
      onPress={onPress}
      onLongPress={onLongPress}
      activeOpacity={0.8}
    >
      {/* Vehicle image / placeholder */}
      <View style={styles.imageContainer}>
        {vehicle.image_url ? (
          <Image
            source={{ uri: vehicle.image_url }}
            style={styles.image}
            contentFit="cover"
          />
        ) : (
          <View style={styles.imagePlaceholder}>
            <Ionicons
              name={TYPE_ICONS[vehicle.type] as any ?? 'car-outline'}
              size={40}
              color="#334155"
            />
          </View>
        )}
      </View>

      {/* Info */}
      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={1}>
          {vehicle.name}
        </Text>
        <Text style={styles.details}>
          {[vehicle.year, vehicle.make, vehicle.model]
            .filter(Boolean)
            .join(' ')}
        </Text>
        <View style={styles.typeChip}>
          <Text style={styles.typeChipText}>
            {vehicle.type.toUpperCase()}
          </Text>
        </View>
      </View>

      {/* Badge count */}
      {badgeCount > 0 && (
        <View style={styles.badgeBubble}>
          <Ionicons name="ribbon" size={14} color="#f59e0b" />
          <Text style={styles.badgeCount}>{badgeCount}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#1e293b',
    borderRadius: 14,
    flexDirection: 'row',
    overflow: 'hidden',
    marginBottom: 12,
  },
  imageContainer: {
    width: 100,
    height: 100,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  imagePlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: '#0f172a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: {
    flex: 1,
    padding: 12,
    justifyContent: 'center',
    gap: 4,
  },
  name: {
    color: '#f1f5f9',
    fontSize: 16,
    fontWeight: '600',
  },
  details: {
    color: '#64748b',
    fontSize: 13,
  },
  typeChip: {
    alignSelf: 'flex-start',
    backgroundColor: '#0f172a',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    marginTop: 4,
  },
  typeChipText: {
    color: '#f97316',
    fontSize: 11,
    fontWeight: '600',
  },
  badgeBubble: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: '#1e293b',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: '#f59e0b33',
  },
  badgeCount: {
    color: '#f59e0b',
    fontSize: 12,
    fontWeight: '600',
  },
});
