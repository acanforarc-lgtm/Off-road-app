/**
 * Record Screen — req 2.3.3, 2.3.4, 2.3.5
 *
 * Shows the map while recording with a live HUD and handles the save flow.
 */
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { TrailMap } from '../../src/components/map/TrailMap';
import { RecorderHUD, SaveTrailModal } from '../../src/components/trails/TrailRecorder';
import { useTrailRecorder } from '../../src/hooks/useTrailRecorder';
import { useLocation } from '../../src/hooks/useLocation';
import { MapFilters } from '../../src/types';

const RECORD_FILTERS: MapFilters = { showPOI: false, trailVisibility: 'all' };

export default function RecordScreen() {
  const {
    recording,
    currentLocation,
  } = useTrailRecorder();

  const { hasPermission, requestPermissions } = useLocation();
  const [saveModalVisible, setSaveModalVisible] = useState(false);

  useEffect(() => {
    if (!hasPermission) {
      requestPermissions().then((granted) => {
        if (!granted) {
          Alert.alert(
            'Location Required',
            'Trail Tracker needs location access to record trails. Please enable it in Settings.'
          );
        }
      });
    }
  }, [hasPermission, requestPermissions]);

  return (
    <View style={styles.container}>
      {/* Live map showing the recording path */}
      <TrailMap
        trails={[]}
        userLocation={currentLocation}
        activeRecording={recording.coordinates}
        filters={RECORD_FILTERS}
        selectedTrailId={null}
        onTrailPress={() => {}}
        onRegionChange={() => {}}
      />

      {/* Recording HUD at the bottom */}
      <View style={styles.hudWrapper}>
        <RecorderHUD onRequestSave={() => setSaveModalVisible(true)} />
      </View>

      {/* Save trail modal — shown after stopping */}
      <SaveTrailModal
        visible={saveModalVisible}
        onClose={() => setSaveModalVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a',
  },
  hudWrapper: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
});
