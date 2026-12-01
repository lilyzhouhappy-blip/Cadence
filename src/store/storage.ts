import AsyncStorage from '@react-native-async-storage/async-storage';
import type { PersistedState } from '../types';

const KEY = 'cadence/state';
export const SCHEMA_VERSION = 1;

export async function loadState(): Promise<PersistedState | null> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PersistedState;
    if (!parsed || typeof parsed !== 'object') return null;
    return migrate(parsed);
  } catch (err) {
    console.warn('[storage] failed to load state', err);
    return null;
  }
}

export async function saveState(state: PersistedState): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(state));
  } catch (err) {
    console.warn('[storage] failed to save state', err);
  }
}

export async function clearState(): Promise<void> {
  try {
    await AsyncStorage.removeItem(KEY);
  } catch (err) {
    console.warn('[storage] failed to clear state', err);
  }
}

// Future schema changes go here, keyed on `version`.
function migrate(state: PersistedState): PersistedState {
  return { ...state, version: SCHEMA_VERSION };
}
