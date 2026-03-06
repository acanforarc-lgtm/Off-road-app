import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { MapFilters as MapFiltersType } from '../../types';

interface MapFiltersProps {
  filters: MapFiltersType;
  onChange: (filters: MapFiltersType) => void;
}

const VISIBILITY_OPTIONS: {
  value: MapFiltersType['trailVisibility'];
  label: string;
}[] = [
  { value: 'all', label: 'All' },
  { value: 'local', label: 'Local' },
  { value: 'private', label: 'Private' },
];

export function MapFiltersBar({ filters, onChange }: MapFiltersProps) {
  return (
    <View style={styles.container}>
      {/* Trail visibility filter — req 2.1.6 */}
      <View style={styles.pillRow}>
        {VISIBILITY_OPTIONS.map((opt) => (
          <TouchableOpacity
            key={opt.value}
            style={[
              styles.pill,
              filters.trailVisibility === opt.value && styles.pillActive,
            ]}
            onPress={() =>
              onChange({ ...filters, trailVisibility: opt.value })
            }
          >
            <Text
              style={[
                styles.pillText,
                filters.trailVisibility === opt.value && styles.pillTextActive,
              ]}
            >
              {opt.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* POI clutter toggle — req 2.1.6 */}
      <TouchableOpacity
        style={[styles.pill, !filters.showPOI && styles.pillActive]}
        onPress={() => onChange({ ...filters, showPOI: !filters.showPOI })}
      >
        <Text
          style={[
            styles.pillText,
            !filters.showPOI && styles.pillTextActive,
          ]}
        >
          {filters.showPOI ? 'POI On' : 'POI Off'}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  pillRow: {
    flexDirection: 'row',
    backgroundColor: '#1e293b',
    borderRadius: 20,
    padding: 2,
  },
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 18,
  },
  pillActive: {
    backgroundColor: '#f97316',
  },
  pillText: {
    color: '#94a3b8',
    fontSize: 13,
    fontWeight: '500',
  },
  pillTextActive: {
    color: '#fff',
  },
});
