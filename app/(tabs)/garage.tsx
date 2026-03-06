/**
 * Garage Screen — req 3.5, 3.6
 *
 * User's vehicle collection with badge counts per vehicle.
 * Supports adding, editing, and deleting vehicles.
 */
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Alert,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useGarageStore } from '../../src/stores/garageStore';
import { VehicleCard } from '../../src/components/garage/VehicleCard';
import { Button } from '../../src/components/ui/Button';
import { Input } from '../../src/components/ui/Input';
import { Vehicle, VehicleType } from '../../src/types';

const VEHICLE_TYPES: VehicleType[] = ['atv', 'utv', 'motorbike', 'any'];

interface AddVehicleFormState {
  name: string;
  make: string;
  model: string;
  year: string;
  type: VehicleType;
  imageUri?: string;
  imageMime?: string;
}

function AddVehicleModal({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const addVehicle = useGarageStore((s) => s.addVehicle);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<AddVehicleFormState>({
    name: '',
    make: '',
    model: '',
    year: '',
    type: 'atv',
  });

  const handlePickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [16, 9],
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      setForm((f) => ({
        ...f,
        imageUri: asset.uri,
        imageMime: asset.mimeType ?? 'image/jpeg',
      }));
    }
  };

  const handleSave = async () => {
    if (!form.name.trim()) {
      Alert.alert('Name required', 'Give your vehicle a nickname.');
      return;
    }
    setSaving(true);
    try {
      await addVehicle({
        name: form.name.trim(),
        make: form.make.trim(),
        model: form.model.trim(),
        year: form.year ? parseInt(form.year, 10) : null,
        type: form.type,
        imageUri: form.imageUri,
        imageMime: form.imageMime,
      });
      onClose();
      setForm({ name: '', make: '', model: '', year: '', type: 'atv' });
    } catch (err) {
      Alert.alert('Error', String(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>Add Vehicle</Text>
          <Button label="Cancel" onPress={onClose} variant="ghost" size="sm" />
        </View>
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={styles.modalContent}
          keyboardShouldPersistTaps="handled"
        >
          <Input
            label="Nickname"
            value={form.name}
            onChangeText={(v) => setForm((f) => ({ ...f, name: v }))}
            placeholder="e.g. Desert Destroyer"
          />
          <Input
            label="Make"
            value={form.make}
            onChangeText={(v) => setForm((f) => ({ ...f, make: v }))}
            placeholder="e.g. Polaris"
          />
          <Input
            label="Model"
            value={form.model}
            onChangeText={(v) => setForm((f) => ({ ...f, model: v }))}
            placeholder="e.g. RZR XP 1000"
          />
          <Input
            label="Year"
            value={form.year}
            onChangeText={(v) => setForm((f) => ({ ...f, year: v }))}
            placeholder="e.g. 2023"
            keyboardType="numeric"
          />

          <Text style={styles.fieldLabel}>Vehicle Type</Text>
          <View style={styles.chipRow}>
            {VEHICLE_TYPES.map((t) => (
              <Button
                key={t}
                label={t.toUpperCase()}
                onPress={() => setForm((f) => ({ ...f, type: t }))}
                variant={form.type === t ? 'primary' : 'secondary'}
                size="sm"
              />
            ))}
          </View>

          <Button
            label={form.imageUri ? 'Change Photo' : 'Add Photo'}
            onPress={handlePickImage}
            variant="secondary"
            style={styles.imageButton}
          />
          {form.imageUri && (
            <Text style={styles.imageName}>Photo selected ✓</Text>
          )}

          <Button
            label="Save Vehicle"
            onPress={handleSave}
            loading={saving}
            size="lg"
            style={{ marginTop: 16 }}
          />
        </ScrollView>
      </View>
    </Modal>
  );
}

export default function GarageScreen() {
  const vehicles = useGarageStore((s) => s.vehicles);
  const badges = useGarageStore((s) => s.badges);
  const isLoading = useGarageStore((s) => s.isLoading);
  const fetchVehicles = useGarageStore((s) => s.fetchVehicles);
  const fetchBadges = useGarageStore((s) => s.fetchBadges);
  const deleteVehicle = useGarageStore((s) => s.deleteVehicle);
  const [addModalVisible, setAddModalVisible] = useState(false);

  useEffect(() => {
    fetchVehicles();
    fetchBadges();
  }, [fetchVehicles, fetchBadges]);

  const badgeCountForVehicle = (vehicleId: string) =>
    badges.filter((b) => b.vehicle_id === vehicleId).length;

  const handleLongPress = (vehicle: Vehicle) => {
    Alert.alert(vehicle.name, 'What would you like to do?', [
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () =>
          Alert.alert('Delete vehicle?', 'This will remove it from your garage.', [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Delete',
              style: 'destructive',
              onPress: () =>
                deleteVehicle(vehicle.id).catch((e) =>
                  Alert.alert('Error', String(e))
                ),
            },
          ]),
      },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  if (isLoading && vehicles.length === 0) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color="#f97316" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Garage</Text>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => setAddModalVisible(true)}
        >
          <Ionicons name="add" size={24} color="#f97316" />
        </TouchableOpacity>
      </View>

      {vehicles.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="car-sport-outline" size={64} color="#1e293b" />
          <Text style={styles.emptyTitle}>Your garage is empty</Text>
          <Text style={styles.emptySubtitle}>
            Add your ATV, UTV, or bike to start tracking per-vehicle badges.
          </Text>
          <Button
            label="Add Vehicle"
            onPress={() => setAddModalVisible(true)}
            style={{ marginTop: 16 }}
          />
        </View>
      ) : (
        <FlatList
          data={vehicles}
          keyExtractor={(v) => v.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <VehicleCard
              vehicle={item}
              badgeCount={badgeCountForVehicle(item.id)}
              onPress={() => {}}
              onLongPress={() => handleLongPress(item)}
            />
          )}
          refreshing={isLoading}
          onRefresh={() => {
            fetchVehicles();
            fetchBadges();
          }}
        />
      )}

      <AddVehicleModal
        visible={addModalVisible}
        onClose={() => setAddModalVisible(false)}
      />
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
  addButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1e293b',
    borderRadius: 20,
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
  modalContainer: {
    flex: 1,
    backgroundColor: '#0f172a',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  modalTitle: {
    color: '#f1f5f9',
    fontSize: 20,
    fontWeight: '700',
  },
  modalContent: {
    padding: 20,
  },
  fieldLabel: {
    color: '#e2e8f0',
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 8,
    marginTop: 4,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  imageButton: {
    marginTop: 8,
  },
  imageName: {
    color: '#22c55e',
    fontSize: 13,
    marginTop: 6,
    textAlign: 'center',
  },
});
