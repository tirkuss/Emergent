import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Image,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import DateTimePicker from '@react-native-community/datetimepicker';
import { usePatientStore } from '../../../src/store';
import { MAX_PHOTOS_PER_REVIEW } from '../../../src/types';
import { saveCompressedPhoto, deletePhoto, getThumbUri } from '../../../src/photos';
import { newId } from '../../../src/storage';

const C = {
  bg: '#FBFBF9',
  surface: '#FFFFFF',
  surface2: '#F2F2EF',
  border: '#E2E2DE',
  text: '#1C1C1A',
  textSecondary: '#5C5C58',
  textMuted: '#8A8A85',
  accent: '#6F8E7C',
};

export default function AddReviewScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const patient = usePatientStore((s) => s.patients.find((p) => p.id === id));
  const addReview = usePatientStore((s) => s.addReview);

  const [date, setDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [workDone, setWorkDone] = useState('');
  const [notes, setNotes] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [showDate, setShowDate] = useState(false);
  const [saving, setSaving] = useState(false);
  const [picking, setPicking] = useState(false);

  const isDirty = useMemo(
    () => workDone.trim() !== '' || notes.trim() !== '' || photos.length > 0,
    [workDone, notes, photos]
  );

  const handleClose = () => {
    if (!isDirty) {
      router.back();
      return;
    }
    Alert.alert('Discard review?', 'You have unsaved review details. Going back will discard them.', [
      { text: 'Keep editing', style: 'cancel' },
      {
        text: 'Discard',
        style: 'destructive',
        onPress: async () => {
          await Promise.all(photos.map((u) => deletePhoto(u)));
          router.back();
        },
      },
    ]);
  };

  const addFromGallery = async () => {
    if (!patient) return;
    if (photos.length >= MAX_PHOTOS_PER_REVIEW) {
      Alert.alert('Photo limit reached', `You can attach up to ${MAX_PHOTOS_PER_REVIEW} photos per visit.`);
      return;
    }
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Please allow photo library access.');
      return;
    }
    const remaining = MAX_PHOTOS_PER_REVIEW - photos.length;
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: remaining,
      quality: 1,
    });
    if (res.canceled) return;
    setPicking(true);
    try {
      const saved: string[] = [];
      for (const a of res.assets.slice(0, remaining)) {
        const uri = await saveCompressedPhoto(a.uri, patient.id);
        saved.push(uri);
      }
      setPhotos((prev) => [...prev, ...saved]);
    } catch (e) {
      console.warn(e);
      Alert.alert('Could not add photos', 'Please try again.');
    } finally {
      setPicking(false);
    }
  };

  const addFromCamera = async () => {
    if (!patient) return;
    if (photos.length >= MAX_PHOTOS_PER_REVIEW) {
      Alert.alert('Photo limit reached', `You can attach up to ${MAX_PHOTOS_PER_REVIEW} photos per visit.`);
      return;
    }
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Please allow camera access.');
      return;
    }
    const res = await ImagePicker.launchCameraAsync({ quality: 1 });
    if (res.canceled) return;
    setPicking(true);
    try {
      const a = res.assets[0];
      if (a?.uri) {
        const uri = await saveCompressedPhoto(a.uri, patient.id);
        setPhotos((prev) => [...prev, uri]);
      }
    } catch (e) {
      console.warn(e);
      Alert.alert('Could not add photo', 'Please try again.');
    } finally {
      setPicking(false);
    }
  };

  const removePhoto = async (idx: number) => {
    const uri = photos[idx];
    setPhotos((prev) => prev.filter((_, i) => i !== idx));
    await deletePhoto(uri);
  };

  const onSave = async () => {
    if (!patient) return;
    if (!workDone.trim() && !notes.trim() && photos.length === 0) {
      Alert.alert('Nothing to save', 'Please add work done, notes, or a photo.');
      return;
    }
    setSaving(true);
    try {
      await addReview(patient.id, {
        id: newId(),
        date,
        workDone: workDone.trim(),
        notes: notes.trim(),
        photos,
        createdAt: new Date().toISOString(),
      });
      router.back();
    } catch (e) {
      console.warn(e);
      Alert.alert('Could not save', 'Please try again.');
    } finally {
      setSaving(false);
    }
  };

  if (!patient) {
    return (
      <SafeAreaView style={styles.safe}>
        <ActivityIndicator color={C.accent} style={{ marginTop: 60 }} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={handleClose} testID="review-back-btn">
          <Ionicons name="chevron-back" size={22} color={C.text} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerOverline}>{patient.name.toUpperCase()}</Text>
          <Text style={styles.headerTitle}>Add Review</Text>
        </View>
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 140 }} showsVerticalScrollIndicator={false}>
          <View style={styles.fieldWrap}>
            <Text style={styles.label}>Appointment date</Text>
            <TouchableOpacity style={[styles.input, styles.dateRow]} onPress={() => setShowDate(true)} testID="review-date">
              <Text style={{ color: C.text, fontSize: 15 }}>{date}</Text>
              <Ionicons name="calendar-outline" size={18} color={C.textSecondary} />
            </TouchableOpacity>
            {showDate && (
              <DateTimePicker
                value={new Date(date)}
                mode="date"
                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                onChange={(_, d) => {
                  setShowDate(Platform.OS === 'ios');
                  if (d) setDate(d.toISOString().slice(0, 10));
                }}
              />
            )}
          </View>

          <View style={styles.fieldWrap}>
            <Text style={styles.label}>Work done this visit</Text>
            <TextInput
              testID="review-work-done"
              value={workDone}
              onChangeText={setWorkDone}
              placeholder="e.g. Wire change, bracket re-bond on 16..."
              placeholderTextColor={C.textMuted}
              style={[styles.input, styles.inputMulti]}
              multiline
            />
          </View>

          <View style={styles.fieldWrap}>
            <Text style={styles.label}>Additional notes</Text>
            <TextInput
              testID="review-notes"
              value={notes}
              onChangeText={setNotes}
              placeholder="Oral hygiene, compliance, next steps..."
              placeholderTextColor={C.textMuted}
              style={[styles.input, styles.inputMulti]}
              multiline
            />
          </View>

          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 14 }}>
            <Text style={styles.sectionOverline}>ADD PHOTOS</Text>
            <Text style={styles.photoCount}>{photos.length}/{MAX_PHOTOS_PER_REVIEW}</Text>
          </View>
          <View style={styles.photoRow}>
            {photos.map((uri, idx) => (
              <View key={`${uri}-${idx}`} style={styles.photoWrap}>
                <Image source={{ uri: getThumbUri(uri) }} style={styles.photo} resizeMode="contain" />
                <TouchableOpacity style={styles.photoRemove} onPress={() => removePhoto(idx)}>
                  <Ionicons name="close" size={14} color="#fff" />
                </TouchableOpacity>
              </View>
            ))}
            {photos.length < MAX_PHOTOS_PER_REVIEW && (
              <>
                <TouchableOpacity style={styles.addPhotoBox} onPress={addFromGallery} disabled={picking} testID="review-add-gallery">
                  {picking ? <ActivityIndicator color={C.textSecondary} /> : <><Ionicons name="images-outline" size={22} color={C.textSecondary} /><Text style={styles.addPhotoText}>Gallery</Text></>}
                </TouchableOpacity>
                <TouchableOpacity style={styles.addPhotoBox} onPress={addFromCamera} disabled={picking} testID="review-add-camera">
                  <Ionicons name="camera-outline" size={22} color={C.textSecondary} />
                  <Text style={styles.addPhotoText}>Camera</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <View style={[styles.saveBar, { paddingBottom: 16 + insets.bottom }]}>
        <TouchableOpacity style={[styles.saveBtn, saving && { opacity: 0.6 }]} onPress={onSave} disabled={saving} testID="review-save-btn">
          {saving ? <ActivityIndicator color="#fff" /> : <><Ionicons name="checkmark" size={20} color="#fff" /><Text style={styles.saveTxt}>Save Review</Text></>}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  header: { paddingHorizontal: 16, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 8 },
  backBtn: { width: 40, height: 40, borderRadius: 12, backgroundColor: C.surface2, alignItems: 'center', justifyContent: 'center' },
  headerOverline: { fontSize: 11, letterSpacing: 2.5, color: C.textMuted, fontWeight: '700' },
  headerTitle: { fontSize: 22, fontWeight: '700', color: C.text, letterSpacing: -0.3 },
  sectionOverline: { fontSize: 11, letterSpacing: 2.5, color: C.accent, fontWeight: '700' },
  photoCount: { fontSize: 12, color: C.textMuted, fontWeight: '600' },
  fieldWrap: { marginBottom: 16 },
  label: { fontSize: 13, color: C.textSecondary, fontWeight: '500', marginBottom: 8 },
  input: { backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: C.text },
  inputMulti: { minHeight: 90, textAlignVertical: 'top' },
  dateRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  photoRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  photoWrap: { width: 96, height: 96, position: 'relative' },
  photo: { width: 96, height: 96, borderRadius: 14, backgroundColor: C.surface2 },
  photoRemove: { position: 'absolute', top: 6, right: 6, width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(28,28,26,0.85)', alignItems: 'center', justifyContent: 'center' },
  addPhotoBox: { width: 96, height: 96, borderRadius: 14, borderWidth: 1.5, borderColor: C.border, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', backgroundColor: C.surface2 },
  addPhotoText: { fontSize: 12, color: C.textSecondary, marginTop: 4 },
  saveBar: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: C.bg, paddingHorizontal: 20, paddingTop: 12, borderTopWidth: 1, borderTopColor: C.border },
  saveBtn: { backgroundColor: C.accent, paddingVertical: 16, borderRadius: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  saveTxt: { color: '#fff', fontSize: 16, fontWeight: '700', letterSpacing: 0.2 },
});
