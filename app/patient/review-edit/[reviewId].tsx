import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
  Image as RNImage,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import DateTimePicker from '@react-native-community/datetimepicker';
import { usePatientStore } from '../../../src/store';
import { EditLogEntry, MAX_PHOTOS_PER_REVIEW } from '../../../src/types';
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
  destructive: '#D95D5D',
};

export default function EditReviewScreen() {
  const { patientId, reviewId } = useLocalSearchParams<{ patientId: string; reviewId: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const patient = usePatientStore((s) => s.patients.find((p) => p.id === patientId));
  const original = patient?.reviews.find((r) => r.id === reviewId);
  const updateReview = usePatientStore((s) => s.updateReview);
  const deleteReview = usePatientStore((s) => s.deleteReview);

  const [date, setDate] = useState('');
  const [workDone, setWorkDone] = useState('');
  const [notes, setNotes] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [showDate, setShowDate] = useState(false);
  const [saving, setSaving] = useState(false);
  const [picking, setPicking] = useState(false);

  useEffect(() => {
    if (original && !loaded) {
      setDate(original.date);
      setWorkDone(original.workDone);
      setNotes(original.notes);
      setPhotos([...original.photos]);
      setLoaded(true);
    }
  }, [original, loaded]);

  const isDirty = useMemo(() => {
    if (!original) return false;
    return (
      date !== original.date ||
      workDone !== original.workDone ||
      notes !== original.notes ||
      JSON.stringify(photos) !== JSON.stringify(original.photos)
    );
  }, [original, date, workDone, notes, photos]);

  const handleClose = () => {
    if (!isDirty) {
      router.back();
      return;
    }
    Alert.alert('Discard changes?', 'You have unsaved review edits.', [
      { text: 'Keep editing', style: 'cancel' },
      { text: 'Discard', style: 'destructive', onPress: () => router.back() },
    ]);
  };

  const addFromGallery = async () => {
    if (!patient) return;
    if (photos.length >= MAX_PHOTOS_PER_REVIEW) {
      Alert.alert('Photo limit reached', `Up to ${MAX_PHOTOS_PER_REVIEW} photos per visit.`);
      return;
    }
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') return Alert.alert('Permission needed', 'Allow photo library access.');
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
        saved.push(await saveCompressedPhoto(a.uri, patient.id));
      }
      setPhotos((prev) => [...prev, ...saved]);
    } catch (e) {
      console.warn(e);
      Alert.alert('Could not add photos', 'Please try again.');
    } finally {
      setPicking(false);
    }
  };

  const removePhoto = async (idx: number) => {
    setPhotos((prev) => prev.filter((_, i) => i !== idx));
  };

  const onSave = async () => {
    if (!patient || !original) return;
    if (!workDone.trim() && !notes.trim() && photos.length === 0) {
      Alert.alert('Nothing to save', 'Please add work done, notes, or a photo.');
      return;
    }
    setSaving(true);
    try {
      const now = new Date().toISOString();
      const edits: EditLogEntry[] = [];
      const visitLabel = `Visit ${original.date}`;
      if (date !== original.date) edits.push({ id: newId(), timestamp: now, field: `${visitLabel} · Date`, oldValue: original.date, newValue: date });
      if (workDone.trim() !== original.workDone) edits.push({ id: newId(), timestamp: now, field: `${visitLabel} · Work done`, oldValue: original.workDone, newValue: workDone.trim() });
      if (notes.trim() !== original.notes) edits.push({ id: newId(), timestamp: now, field: `${visitLabel} · Notes`, oldValue: original.notes, newValue: notes.trim() });
      if (photos.length !== original.photos.length) edits.push({ id: newId(), timestamp: now, field: `${visitLabel} · Photos`, oldValue: `${original.photos.length}`, newValue: `${photos.length}` });

      // Sweep photos the user removed during the edit.
      const removed = original.photos.filter((u) => !photos.includes(u));
      await Promise.all(removed.map((u) => deletePhoto(u)));

      await updateReview(
        patient.id,
        original.id,
        { date, workDone: workDone.trim(), notes: notes.trim(), photos },
        edits
      );
      if (router.canGoBack()) router.back();
      else router.replace(`/patient/${patient.id}`);
    } catch (e) {
      console.warn(e);
      Alert.alert('Could not save', 'Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const onDeleteReview = () => {
    if (!patient || !original) return;
    Alert.alert('Delete this visit?', `Visit on ${original.date} will be permanently removed.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteReview(patient.id, original.id);
          if (router.canGoBack()) router.back();
          else router.replace(`/patient/${patient.id}`);
        },
      },
    ]);
  };

  if (!patient || !original || !loaded) {
    return (
      <SafeAreaView style={styles.safe}>
        <ActivityIndicator color={C.accent} style={{ marginTop: 60 }} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={handleClose} testID="rev-edit-back">
          <Ionicons name="chevron-back" size={22} color={C.text} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerOverline}>{patient.name.toUpperCase()}</Text>
          <Text style={styles.headerTitle}>Edit Review</Text>
        </View>
        <TouchableOpacity style={[styles.iconBtn]} onPress={onDeleteReview} testID="rev-edit-delete">
          <Ionicons name="trash-outline" size={20} color={C.destructive} />
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 140 }} showsVerticalScrollIndicator={false}>
          <View style={styles.fieldWrap}>
            <Text style={styles.label}>Appointment date</Text>
            <TouchableOpacity style={[styles.input, styles.dateRow]} onPress={() => setShowDate(true)}>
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
            <TextInput value={workDone} onChangeText={setWorkDone} style={[styles.input, styles.inputMulti]} multiline placeholderTextColor={C.textMuted} />
          </View>

          <View style={styles.fieldWrap}>
            <Text style={styles.label}>Additional notes</Text>
            <TextInput value={notes} onChangeText={setNotes} style={[styles.input, styles.inputMulti]} multiline placeholderTextColor={C.textMuted} />
          </View>

          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 14 }}>
            <Text style={styles.sectionOverline}>PHOTOS</Text>
            <Text style={styles.photoCount}>{photos.length}/{MAX_PHOTOS_PER_REVIEW}</Text>
          </View>
          <View style={styles.photoRow}>
            {photos.map((uri, idx) => (
              <View key={`${uri}-${idx}`} style={styles.photoWrap}>
                <RNImage source={{ uri: getThumbUri(uri) }} style={styles.photo} resizeMode="contain" />
                <TouchableOpacity style={styles.photoRemove} onPress={() => removePhoto(idx)}>
                  <Ionicons name="close" size={14} color="#fff" />
                </TouchableOpacity>
              </View>
            ))}
            {photos.length < MAX_PHOTOS_PER_REVIEW && (
              <TouchableOpacity style={styles.addPhotoBox} onPress={addFromGallery} disabled={picking}>
                {picking ? <ActivityIndicator color={C.textSecondary} /> : <><Ionicons name="add" size={22} color={C.textSecondary} /><Text style={styles.addPhotoText}>Add</Text></>}
              </TouchableOpacity>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <View style={[styles.saveBar, { paddingBottom: 16 + insets.bottom }]}>
        <TouchableOpacity style={[styles.saveBtn, saving && { opacity: 0.6 }]} onPress={onSave} disabled={saving} testID="rev-edit-save">
          {saving ? <ActivityIndicator color="#fff" /> : <><Ionicons name="checkmark" size={20} color="#fff" /><Text style={styles.saveTxt}>Save Changes</Text></>}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  header: { paddingHorizontal: 16, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 8 },
  backBtn: { width: 40, height: 40, borderRadius: 12, backgroundColor: C.surface2, alignItems: 'center', justifyContent: 'center' },
  iconBtn: { width: 40, height: 40, borderRadius: 12, backgroundColor: C.surface2, alignItems: 'center', justifyContent: 'center' },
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
