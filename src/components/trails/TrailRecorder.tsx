import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  ScrollView,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTrailRecorder } from '../../hooks/useTrailRecorder';
import { useGarageStore } from '../../stores/garageStore';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import {
  TrailDifficulty,
  TrailVisibility,
  VehicleType,
} from '../../types';

const DIFFICULTIES: TrailDifficulty[] = ['easy', 'moderate', 'hard', 'expert'];
const VEHICLE_TYPES: VehicleType[] = ['atv', 'utv', 'motorbike', 'any'];
const VISIBILITY_OPTIONS: TrailVisibility[] = ['private', 'public'];

function formatDuration(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function formatDistance(meters: number): string {
  return meters >= 1000
    ? `${(meters / 1000).toFixed(2)} km`
    : `${Math.round(meters)} m`;
}

interface RecorderHUDProps {
  onRequestSave: () => void;
}

/**
 * The recording HUD shown during an active session.
 * Displays live stats and pause/stop controls.
 */
export function RecorderHUD({ onRequestSave }: RecorderHUDProps) {
  const {
    recording,
    startRecording,
    pauseRecording,
    resumeRecording,
    stopRecording,
  } = useTrailRecorder();

  const [elapsed, setElapsed] = React.useState(0);

  React.useEffect(() => {
    if (recording.state !== 'recording') return;
    const id = setInterval(() => {
      if (recording.startedAt) {
        setElapsed(Date.now() - recording.startedAt - recording.totalPausedMs);
      }
    }, 1000);
    return () => clearInterval(id);
  }, [recording.state, recording.startedAt, recording.totalPausedMs]);

  if (recording.state === 'idle') {
    return (
      <View style={styles.hudContainer}>
        <Button label="Start Recording" onPress={startRecording} size="lg" />
      </View>
    );
  }

  return (
    <View style={styles.hudContainer}>
      {/* Live stats */}
      <View style={styles.statsRow}>
        <View style={styles.stat}>
          <Text style={styles.statValue}>
            {formatDuration(elapsed)}
          </Text>
          <Text style={styles.statLabel}>Duration</Text>
        </View>
        <View style={styles.stat}>
          <Text style={styles.statValue}>
            {formatDistance(recording.distanceMeters)}
          </Text>
          <Text style={styles.statLabel}>Distance</Text>
        </View>
        <View style={styles.stat}>
          <Text style={styles.statValue}>
            +{Math.round(recording.elevationGainMeters)} m
          </Text>
          <Text style={styles.statLabel}>Elevation</Text>
        </View>
      </View>

      {/* Controls */}
      <View style={styles.controlRow}>
        {recording.state === 'recording' ? (
          <Button
            label="Pause"
            onPress={pauseRecording}
            variant="secondary"
            size="md"
          />
        ) : (
          <Button
            label="Resume"
            onPress={resumeRecording}
            variant="secondary"
            size="md"
          />
        )}
        <Button
          label="Stop & Save"
          onPress={() => {
            stopRecording();
            onRequestSave();
          }}
          variant="primary"
          size="md"
        />
      </View>
    </View>
  );
}

interface SaveTrailModalProps {
  visible: boolean;
  onClose: () => void;
}

/**
 * Modal for naming and tagging a completed recording before saving.
 * Req 2.3.3, 2.3.4a, 2.3.4b
 */
export function SaveTrailModal({ visible, onClose }: SaveTrailModalProps) {
  const { recording, saveTrail, trimCoordinates } = useTrailRecorder();
  const vehicles = useGarageStore((s) => s.vehicles);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [difficulty, setDifficulty] = useState<TrailDifficulty>('moderate');
  const [vehicleType, setVehicleType] = useState<VehicleType>('any');
  // Default privacy is private — req 2.3.4a
  const [visibility, setVisibility] = useState<TrailVisibility>('private');
  const [saving, setSaving] = useState(false);

  // Trim state (req 2.3.4b)
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(0);

  React.useEffect(() => {
    if (recording.coordinates.length > 0) {
      setTrimEnd(recording.coordinates.length - 1);
    }
  }, [recording.coordinates.length]);

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Name required', 'Please give your trail a name.');
      return;
    }

    // Apply trim if user adjusted endpoints
    if (
      trimStart !== 0 ||
      trimEnd !== recording.coordinates.length - 1
    ) {
      trimCoordinates(trimStart, trimEnd);
    }

    setSaving(true);
    try {
      await saveTrail(name.trim(), difficulty, vehicleType, visibility, description || undefined);
      onClose();
    } catch (err) {
      Alert.alert('Save failed', String(err));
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
          <Text style={styles.modalTitle}>Save Trail</Text>
          <Button label="Cancel" onPress={onClose} variant="ghost" size="sm" />
        </View>

        <ScrollView
          style={styles.modalScroll}
          contentContainerStyle={styles.modalContent}
          keyboardShouldPersistTaps="handled"
        >
          <Input
            label="Trail Name"
            value={name}
            onChangeText={setName}
            placeholder="e.g. Forest Loop Trail"
          />
          <Input
            label="Description (optional)"
            value={description}
            onChangeText={setDescription}
            placeholder="Notes about the trail…"
            multiline
            numberOfLines={3}
          />

          {/* Difficulty selector */}
          <Text style={styles.fieldLabel}>Difficulty</Text>
          <View style={styles.chipRow}>
            {DIFFICULTIES.map((d) => (
              <Button
                key={d}
                label={d}
                onPress={() => setDifficulty(d)}
                variant={difficulty === d ? 'primary' : 'secondary'}
                size="sm"
              />
            ))}
          </View>

          {/* Vehicle type */}
          <Text style={styles.fieldLabel}>Vehicle Type</Text>
          <View style={styles.chipRow}>
            {VEHICLE_TYPES.map((v) => (
              <Button
                key={v}
                label={v.toUpperCase()}
                onPress={() => setVehicleType(v)}
                variant={vehicleType === v ? 'primary' : 'secondary'}
                size="sm"
              />
            ))}
          </View>

          {/* Visibility — req 2.3.4a */}
          <Text style={styles.fieldLabel}>Visibility</Text>
          <View style={styles.chipRow}>
            {VISIBILITY_OPTIONS.map((v) => (
              <Button
                key={v}
                label={v === 'private' ? '🔒 Private' : '🌍 Public'}
                onPress={() => setVisibility(v)}
                variant={visibility === v ? 'primary' : 'secondary'}
                size="sm"
              />
            ))}
          </View>

          {/* Recording summary */}
          <View style={styles.summaryBox}>
            <View style={styles.summaryRow}>
              <Ionicons name="navigate" size={16} color="#94a3b8" />
              <Text style={styles.summaryText}>
                {formatDistance(recording.distanceMeters)}
              </Text>
            </View>
            <View style={styles.summaryRow}>
              <Ionicons name="trending-up" size={16} color="#94a3b8" />
              <Text style={styles.summaryText}>
                +{Math.round(recording.elevationGainMeters)} m elevation gain
              </Text>
            </View>
            <View style={styles.summaryRow}>
              <Ionicons name="location" size={16} color="#94a3b8" />
              <Text style={styles.summaryText}>
                {recording.coordinates.length} GPS points recorded
              </Text>
            </View>
          </View>

          <Button
            label="Save Trail"
            onPress={handleSave}
            loading={saving}
            size="lg"
            style={styles.saveButton}
          />
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  hudContainer: {
    backgroundColor: '#0f172a',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 16,
    shadowColor: '#000',
    shadowOpacity: 0.4,
    shadowOffset: { width: 0, height: -4 },
    shadowRadius: 8,
    elevation: 10,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 16,
  },
  stat: {
    alignItems: 'center',
  },
  statValue: {
    color: '#f1f5f9',
    fontSize: 22,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  statLabel: {
    color: '#64748b',
    fontSize: 12,
    marginTop: 2,
  },
  controlRow: {
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'center',
  },
  // Modal styles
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
  modalScroll: {
    flex: 1,
  },
  modalContent: {
    padding: 20,
    gap: 4,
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
  summaryBox: {
    backgroundColor: '#1e293b',
    borderRadius: 12,
    padding: 16,
    gap: 8,
    marginVertical: 16,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  summaryText: {
    color: '#94a3b8',
    fontSize: 14,
  },
  saveButton: {
    marginTop: 8,
  },
});
