import { useEffect, useRef } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { useTrailStore } from '../stores/trailStore';
import { useLocation, startBackgroundLocationTask, stopBackgroundLocationTask } from './useLocation';
import { Coordinate } from '../types';

/**
 * Orchestrates GPS + store updates for the trail recording workflow.
 *
 * When the app goes to background while recording, the background location
 * task keeps pushing coordinates. When the app returns to foreground the
 * live useLocation hook takes over again.
 */
export function useTrailRecorder() {
  const { current: currentLocation, hasBackgroundPermission } = useLocation();
  const recording = useTrailStore((s) => s.recording);
  const addCoordinate = useTrailStore((s) => s.addCoordinate);
  const startRecording = useTrailStore((s) => s.startRecording);
  const pauseRecording = useTrailStore((s) => s.pauseRecording);
  const resumeRecording = useTrailStore((s) => s.resumeRecording);
  const stopRecording = useTrailStore((s) => s.stopRecording);
  const saveTrail = useTrailStore((s) => s.saveTrail);
  const trimCoordinates = useTrailStore((s) => s.trimCoordinates);
  const restoreRecording = useTrailStore((s) => s.restoreRecording);

  const lastCoordRef = useRef<Coordinate | null>(null);
  const appStateRef = useRef<AppStateStatus>(AppState.currentState);

  // Restore any in-progress recording on mount (crash recovery)
  useEffect(() => {
    restoreRecording();
  }, [restoreRecording]);

  // Feed foreground GPS into the store
  useEffect(() => {
    if (recording.state !== 'recording' || !currentLocation) return;

    const prev = lastCoordRef.current;
    if (
      prev &&
      prev.latitude === currentLocation.latitude &&
      prev.longitude === currentLocation.longitude
    ) {
      return; // Skip duplicates
    }

    lastCoordRef.current = currentLocation;
    addCoordinate(currentLocation);
  }, [currentLocation, recording.state, addCoordinate]);

  // Handle background → foreground transitions
  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      const prev = appStateRef.current;
      appStateRef.current = nextState;

      if (
        recording.state === 'recording' &&
        prev === 'active' &&
        nextState === 'background'
      ) {
        // App going to background — start background task
        if (hasBackgroundPermission) {
          startBackgroundLocationTask((coord) => {
            addCoordinate(coord);
          });
        }
      }

      if (
        recording.state === 'recording' &&
        prev === 'background' &&
        nextState === 'active'
      ) {
        // App returning to foreground — stop background task
        stopBackgroundLocationTask();
      }
    });

    return () => sub.remove();
  }, [recording.state, hasBackgroundPermission, addCoordinate]);

  // Stop background task when recording is stopped/paused
  useEffect(() => {
    if (recording.state === 'paused' || recording.state === 'idle') {
      stopBackgroundLocationTask();
    }
  }, [recording.state]);

  return {
    recording,
    currentLocation,
    startRecording,
    pauseRecording,
    resumeRecording,
    stopRecording,
    saveTrail,
    trimCoordinates,
  };
}
