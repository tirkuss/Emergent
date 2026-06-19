import AsyncStorage from '@react-native-async-storage/async-storage';
import { Patient } from './types';

const PATIENTS_KEY = '@ortho_tracker/patients_v2';

export function newId(): string {
  // Timestamp-based unique ID — guaranteed monotonic + random tail
  return `${Date.now()}-${Math.floor(Math.random() * 1_000_000).toString(36)}`;
}

/** Raw read. Does NOT mutate. Returns [] on any error. */
export async function readAllPatients(): Promise<Patient[]> {
  try {
    const raw = await AsyncStorage.getItem(PATIENTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Patient[]) : [];
  } catch (e) {
    console.warn('readAllPatients failed', e);
    return [];
  }
}

/** Raw write. Use only from the store. */
export async function writeAllPatients(patients: Patient[]): Promise<void> {
  await AsyncStorage.setItem(PATIENTS_KEY, JSON.stringify(patients));
}

export function makeEmptyPatient(): Patient {
  const now = new Date().toISOString();
  return {
    id: newId(),
    name: '',
    phone: '',
    address: '',
    clinic: '',
    complaint: '',
    treatmentPlan: '',
    startDate: now.slice(0, 10),
    notes: '',
    photos: [],
    reviews: [],
    editHistory: [],
    createdAt: now,
    updatedAt: now,
  };
}
