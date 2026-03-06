/**
 * Trails Screen — req 2.3.x
 *
 * Lists the current user's saved trails with options to view, archive, delete.
 */
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  Alert,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTrailStore } from '../../src/stores/trailStore';
import { TrailCard } from '../../src/components/trails/TrailCard';
import { Trail } from '../../src/types';

export default function TrailsScreen() {
  const router = useRouter();
  const trails = useTrailStore((s) => s.trails);
  const isLoading = useTrailStore((s) => s.isLoading);
  const fetchUserTrails = useTrailStore((s) => s.fetchUserTrails);
  const deleteTrail = useTrailStore((s) => s.deleteTrail);
  const archiveTrail = useTrailStore((s) => s.archiveTrail);

  useEffect(() => {
    fetchUserTrails();
  }, [fetchUserTrails]);

  const handleLongPress = (trail: Trail) => {
    Alert.alert(trail.name, 'What would you like to do?', [
      {
        text: 'Archive',
        onPress: () =>
          archiveTrail(trail.id).catch((e) =>
            Alert.alert('Error', String(e))
          ),
      },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () =>
          Alert.alert(
            'Delete trail?',
            'This action cannot be undone.',
            [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Delete',
                style: 'destructive',
                onPress: () =>
                  deleteTrail(trail.id).catch((e) =>
                    Alert.alert('Error', String(e))
                  ),
              },
            ]
          ),
      },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  if (isLoading && trails.length === 0) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color="#f97316" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>My Trails</Text>
        <Text style={styles.count}>{trails.length}</Text>
      </View>

      {trails.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="trail-sign-outline" size={64} color="#1e293b" />
          <Text style={styles.emptyTitle}>No trails yet</Text>
          <Text style={styles.emptySubtitle}>
            Head to the Record tab to capture your first trail.
          </Text>
        </View>
      ) : (
        <FlatList
          data={trails}
          keyExtractor={(t) => t.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <TrailCard
              trail={item}
              onPress={() => router.push(`/trail/${item.id}`)}
              onLongPress={() => handleLongPress(item)}
            />
          )}
          refreshing={isLoading}
          onRefresh={fetchUserTrails}
        />
      )}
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  title: {
    color: '#f1f5f9',
    fontSize: 22,
    fontWeight: '700',
    flex: 1,
  },
  count: {
    color: '#64748b',
    fontSize: 16,
    fontWeight: '600',
  },
  list: {
    padding: 16,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
    gap: 12,
  },
  emptyTitle: {
    color: '#e2e8f0',
    fontSize: 20,
    fontWeight: '600',
  },
  emptySubtitle: {
    color: '#64748b',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
});
