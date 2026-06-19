import { create } from 'zustand';
import { Patient, ReviewAppointment, EditLogEntry } from './types';
import { readAllPatients, writeAllPatients, newId } from './storage';
import { deletePhoto } from './photos';

interface PatientStore {
  patients: Patient[];
  hydrated: boolean;
  hydrate: () => Promise<void>;

  /** Adds a new patient. Safe-merges with the latest disk state. */
  addPatient: (p: Patient) => Promise<Patient>;
  /** Replaces an existing patient. Safe-merges with the latest disk state. */
  updatePatient: (p: Patient, edits?: EditLogEntry[]) => Promise<Patient>;
  /** Appends a review to an existing patient. Safe-merges with disk. */
  addReview: (patientId: string, review: ReviewAppointment) => Promise<void>;
  /** Updates an existing review and logs edit history entries on the patient. */
  updateReview: (patientId: string, reviewId: string, updates: Partial<ReviewAppointment>, edits: EditLogEntry[]) => Promise<void>;
  /** Deletes a review (and its photo files). */
  deleteReview: (patientId: string, reviewId: string) => Promise<void>;
  /** Deletes a patient + all its photo files. */
  deletePatientById: (id: string) => Promise<void>;
  /** Full replace (for import flow). */
  replaceAll: (patients: Patient[]) => Promise<void>;
  /** Selector helper. */
  getById: (id: string) => Patient | undefined;
}

/** Safe merge: always re-read disk, mutate, write back. */
async function mergeWrite(
  mutator: (list: Patient[]) => Patient[]
): Promise<Patient[]> {
  const diskList = await readAllPatients();
  const next = mutator(diskList);
  await writeAllPatients(next);
  return next;
}

export const usePatientStore = create<PatientStore>((set, get) => ({
  patients: [],
  hydrated: false,

  hydrate: async () => {
    const list = await readAllPatients();
    set({ patients: list, hydrated: true });
  },

  addPatient: async (p) => {
    const now = new Date().toISOString();
    const toSave: Patient = { ...p, id: p.id || newId(), createdAt: now, updatedAt: now };
    const next = await mergeWrite((disk) => {
      const exists = disk.some((x) => x.id === toSave.id);
      return exists ? disk.map((x) => (x.id === toSave.id ? toSave : x)) : [toSave, ...disk];
    });
    set({ patients: next });
    return toSave;
  },

  updatePatient: async (p, edits) => {
    const now = new Date().toISOString();
    const next = await mergeWrite((disk) => {
      const idx = disk.findIndex((x) => x.id === p.id);
      const merged: Patient = {
        ...(idx >= 0 ? disk[idx] : p),
        ...p,
        editHistory: edits && edits.length > 0 ? [...(disk[idx]?.editHistory ?? p.editHistory ?? []), ...edits] : p.editHistory,
        updatedAt: now,
      };
      if (idx >= 0) {
        const copy = disk.slice();
        copy[idx] = merged;
        return copy;
      }
      return [merged, ...disk];
    });
    set({ patients: next });
    return p;
  },

  addReview: async (patientId, review) => {
    const now = new Date().toISOString();
    const next = await mergeWrite((disk) => {
      const idx = disk.findIndex((x) => x.id === patientId);
      if (idx < 0) return disk;
      const copy = disk.slice();
      copy[idx] = {
        ...copy[idx],
        reviews: [...copy[idx].reviews, review],
        updatedAt: now,
      };
      return copy;
    });
    set({ patients: next });
  },

  updateReview: async (patientId, reviewId, updates, edits) => {
    const now = new Date().toISOString();
    const next = await mergeWrite((disk) => {
      const idx = disk.findIndex((x) => x.id === patientId);
      if (idx < 0) return disk;
      const p = disk[idx];
      const reviews = p.reviews.map((r) => (r.id === reviewId ? { ...r, ...updates } : r));
      const copy = disk.slice();
      copy[idx] = {
        ...p,
        reviews,
        editHistory: edits.length ? [...p.editHistory, ...edits] : p.editHistory,
        updatedAt: now,
      };
      return copy;
    });
    set({ patients: next });
  },

  deleteReview: async (patientId, reviewId) => {
    const target = get().patients.find((x) => x.id === patientId);
    const review = target?.reviews.find((r) => r.id === reviewId);
    if (review) {
      await Promise.all(review.photos.map((u) => deletePhoto(u)));
    }
    const now = new Date().toISOString();
    const next = await mergeWrite((disk) => {
      const idx = disk.findIndex((x) => x.id === patientId);
      if (idx < 0) return disk;
      const copy = disk.slice();
      copy[idx] = {
        ...copy[idx],
        reviews: copy[idx].reviews.filter((r) => r.id !== reviewId),
        updatedAt: now,
      };
      return copy;
    });
    set({ patients: next });
  },

  deletePatientById: async (id) => {
    // delete photos on disk first
    const target = get().patients.find((x) => x.id === id);
    if (target) {
      await Promise.all(target.photos.map((u) => deletePhoto(u)));
      for (const r of target.reviews) {
        await Promise.all(r.photos.map((u) => deletePhoto(u)));
      }
    }
    const next = await mergeWrite((disk) => disk.filter((x) => x.id !== id));
    set({ patients: next });
  },

  replaceAll: async (list) => {
    await writeAllPatients(list);
    set({ patients: list });
  },

  getById: (id) => get().patients.find((x) => x.id === id),
}));
