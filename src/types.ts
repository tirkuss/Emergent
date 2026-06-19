export interface EditLogEntry {
  id: string;
  timestamp: string; // ISO
  field: string;
  oldValue: string;
  newValue: string;
}

export interface ReviewAppointment {
  id: string;
  date: string; // ISO yyyy-mm-dd
  workDone: string;
  notes: string;
  /** Local file URIs under FileSystem.documentDirectory — NOT base64 */
  photos: string[];
  createdAt: string;
}

export interface Patient {
  id: string; // timestamp-based unique
  name: string;
  phone: string;
  address: string;
  clinic: string;
  complaint: string;
  treatmentPlan: string;
  startDate: string; // ISO yyyy-mm-dd
  notes: string;
  /** Local file URIs under FileSystem.documentDirectory — NOT base64 */
  photos: string[];
  reviews: ReviewAppointment[];
  editHistory: EditLogEntry[];
  createdAt: string;
  updatedAt: string;
}

export const MAX_PHOTOS_PER_PATIENT = 20;
export const MAX_PHOTOS_PER_REVIEW = 15;
