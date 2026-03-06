/**
 * Profile / Account Screen — req 3.x
 *
 * - Displays user profile (name, email, DOB, sex)
 * - Lists earned badges (sortable by vehicle) — req 3.6
 * - Account deletion with optional data purge — req 3.7
 * - Sign out
 */
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  TouchableOpacity,
  Switch,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/hooks/useAuth';
import { useGarageStore } from '../../src/stores/garageStore';
import { Button } from '../../src/components/ui/Button';
import { UserBadge, Vehicle } from '../../src/types';

function BadgeBoardSection() {
  const badges = useGarageStore((s) => s.badges);
  const vehicles = useGarageStore((s) => s.vehicles);
  const fetchBadges = useGarageStore((s) => s.fetchBadges);

  const [filterVehicleId, setFilterVehicleId] = useState<string | null>(null);

  useEffect(() => {
    fetchBadges();
  }, [fetchBadges]);

  const filtered: UserBadge[] = filterVehicleId
    ? badges.filter((b) => b.vehicle_id === filterVehicleId)
    : badges;

  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Badge Board</Text>

      {/* Vehicle filter chips — req 3.6 */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.chipScroll}
        contentContainerStyle={styles.chipContent}
      >
        <TouchableOpacity
          style={[styles.chip, !filterVehicleId && styles.chipActive]}
          onPress={() => setFilterVehicleId(null)}
        >
          <Text style={[styles.chipText, !filterVehicleId && styles.chipTextActive]}>
            All
          </Text>
        </TouchableOpacity>
        {vehicles.map((v) => (
          <TouchableOpacity
            key={v.id}
            style={[styles.chip, filterVehicleId === v.id && styles.chipActive]}
            onPress={() => setFilterVehicleId(v.id)}
          >
            <Text
              style={[
                styles.chipText,
                filterVehicleId === v.id && styles.chipTextActive,
              ]}
            >
              {v.name}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {filtered.length === 0 ? (
        <Text style={styles.noBadges}>No badges earned yet. Get riding!</Text>
      ) : (
        <View style={styles.badgeGrid}>
          {filtered.map((ub) => (
            <View key={ub.id} style={styles.badgeItem}>
              <View style={styles.badgeIconCircle}>
                <Ionicons name="ribbon" size={28} color="#f59e0b" />
              </View>
              <Text style={styles.badgeName} numberOfLines={2}>
                {ub.badge?.name ?? 'Badge'}
              </Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

export default function ProfileScreen() {
  const { profile, signOut, deleteAccount, isLoading } = useAuth();
  const [signingOut, setSigningOut] = useState(false);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut();
    } finally {
      setSigningOut(false);
    }
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      'Delete Account',
      'Are you sure you want to delete your account?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete (keep data)',
          onPress: () => confirmDelete(false),
        },
        {
          text: 'Delete & purge all data',
          style: 'destructive',
          onPress: () => confirmDelete(true),
        },
      ]
    );
  };

  const confirmDelete = (purge: boolean) => {
    Alert.alert(
      purge ? 'Purge all data?' : 'Delete account?',
      purge
        ? 'This will permanently delete your account and all associated data (trails, vehicles, badges). This cannot be undone.'
        : 'Your account will be deleted. Your trail data will be anonymised.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          style: 'destructive',
          onPress: () =>
            deleteAccount(purge).catch((e) =>
              Alert.alert('Error', String(e))
            ),
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.container}>
        {/* Avatar placeholder */}
        <View style={styles.avatarSection}>
          <View style={styles.avatar}>
            <Ionicons name="person" size={40} color="#334155" />
          </View>
          <Text style={styles.displayName}>
            {profile?.full_name ?? 'Rider'}
          </Text>
          <Text style={styles.email}>{profile?.email}</Text>
        </View>

        {/* Profile details */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Account Details</Text>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Name</Text>
            <Text style={styles.detailValue}>{profile?.full_name ?? '—'}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Email</Text>
            <Text style={styles.detailValue}>{profile?.email ?? '—'}</Text>
          </View>
          {profile?.date_of_birth && (
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Date of Birth</Text>
              <Text style={styles.detailValue}>{profile.date_of_birth}</Text>
            </View>
          )}
          {profile?.sex && (
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Sex</Text>
              <Text style={styles.detailValue} style={styles.detailValue}>
                {profile.sex.replace(/_/g, ' ')}
              </Text>
            </View>
          )}
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>2FA</Text>
            <Text style={styles.detailValue}>
              {profile?.totp_enabled ? '✓ Enabled' : 'Disabled'}
            </Text>
          </View>
        </View>

        {/* Badge board */}
        <BadgeBoardSection />

        {/* Account actions */}
        <View style={styles.section}>
          <Button
            label="Sign Out"
            onPress={handleSignOut}
            loading={signingOut}
            variant="secondary"
            size="lg"
          />
          <Button
            label="Delete Account"
            onPress={handleDeleteAccount}
            variant="danger"
            size="lg"
            style={{ marginTop: 12 }}
          />
          <Text style={styles.gdprNote}>
            You can request full data purge at any time — GDPR / regional
            privacy law compliant.
          </Text>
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
  container: {
    padding: 20,
    paddingBottom: 40,
  },
  avatarSection: {
    alignItems: 'center',
    marginBottom: 32,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#1e293b',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  displayName: {
    color: '#f1f5f9',
    fontSize: 22,
    fontWeight: '700',
  },
  email: {
    color: '#64748b',
    fontSize: 14,
    marginTop: 4,
  },
  section: {
    marginBottom: 28,
  },
  sectionTitle: {
    color: '#94a3b8',
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  detailLabel: {
    color: '#64748b',
    fontSize: 14,
  },
  detailValue: {
    color: '#e2e8f0',
    fontSize: 14,
    fontWeight: '500',
    textTransform: 'capitalize',
  },
  chipScroll: {
    marginBottom: 12,
  },
  chipContent: {
    gap: 8,
    paddingVertical: 4,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#1e293b',
  },
  chipActive: {
    backgroundColor: '#f97316',
  },
  chipText: {
    color: '#94a3b8',
    fontSize: 13,
  },
  chipTextActive: {
    color: '#fff',
    fontWeight: '600',
  },
  noBadges: {
    color: '#475569',
    fontSize: 14,
    textAlign: 'center',
    paddingVertical: 20,
  },
  badgeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  badgeItem: {
    width: 80,
    alignItems: 'center',
    gap: 6,
  },
  badgeIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#1e293b',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#f59e0b33',
  },
  badgeName: {
    color: '#94a3b8',
    fontSize: 11,
    textAlign: 'center',
    lineHeight: 14,
  },
  gdprNote: {
    color: '#475569',
    fontSize: 12,
    marginTop: 12,
    textAlign: 'center',
    lineHeight: 18,
  },
});
