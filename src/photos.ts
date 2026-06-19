import * as FileSystem from 'expo-file-system/legacy';
import * as ImageManipulator from 'expo-image-manipulator';

const PHOTO_DIR = FileSystem.documentDirectory + 'patient-photos/';

async function ensureDir() {
  const info = await FileSystem.getInfoAsync(PHOTO_DIR);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(PHOTO_DIR, { intermediates: true });
  }
}

/** From "patient-photos/abc.jpg" derive "patient-photos/abc_thumb.jpg" */
export function getThumbUri(fullUri: string): string {
  if (!fullUri) return fullUri;
  if (fullUri.startsWith('data:')) return fullUri; // imported backups
  return fullUri.replace(/(\.jpg|\.jpeg|\.png)$/i, '_thumb.jpg');
}

/**
 * Compresses a source image, writes BOTH a full-res copy and a thumbnail to
 * app document storage. Returns the persistent file URI of the FULL image
 * (the thumbnail URI is derivable via getThumbUri()).
 *  - Full:  max 1280 px wide, JPEG q=0.6  (~80–150 KB)
 *  - Thumb: max 240  px wide, JPEG q=0.5  (~10–20 KB)
 */
export async function saveCompressedPhoto(srcUri: string, patientId: string): Promise<string> {
  await ensureDir();
  const ts = Date.now();
  const rand = Math.floor(Math.random() * 1e6);
  const baseName = `${patientId}_${ts}_${rand}`;
  const fullDest = `${PHOTO_DIR}${baseName}.jpg`;
  const thumbDest = `${PHOTO_DIR}${baseName}_thumb.jpg`;

  // Full-res
  const full = await ImageManipulator.manipulateAsync(
    srcUri,
    [{ resize: { width: 1280 } }],
    { compress: 0.6, format: ImageManipulator.SaveFormat.JPEG }
  );
  await FileSystem.moveAsync({ from: full.uri, to: fullDest });

  // Thumbnail (separate manipulation pass — independent quality + size)
  try {
    const thumb = await ImageManipulator.manipulateAsync(
      fullDest,
      [{ resize: { width: 240 } }],
      { compress: 0.5, format: ImageManipulator.SaveFormat.JPEG }
    );
    await FileSystem.moveAsync({ from: thumb.uri, to: thumbDest });
  } catch (e) {
    console.warn('thumbnail generation failed (non-fatal)', e);
  }

  return fullDest;
}

export async function deletePhoto(uri: string): Promise<void> {
  try {
    if (!uri || !uri.startsWith('file://')) return;
    const thumb = getThumbUri(uri);
    await Promise.all(
      [uri, thumb].map(async (u) => {
        const info = await FileSystem.getInfoAsync(u);
        if (info.exists) await FileSystem.deleteAsync(u, { idempotent: true });
      })
    );
  } catch {
    /* ignore */
  }
}

/** Reads a file URI and returns a data:image/jpeg;base64 data URI (for PDFs / portable backups). */
export async function photoToDataUri(uri: string): Promise<string | null> {
  try {
    if (!uri) return null;
    if (uri.startsWith('data:')) return uri;
    const b64 = await FileSystem.readAsStringAsync(uri, {
      encoding: FileSystem.EncodingType.Base64,
    });
    return `data:image/jpeg;base64,${b64}`;
  } catch {
    return null;
  }
}
