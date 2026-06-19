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
import { useRouter } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import DateTimePicker from '@react-native-community/datetimepicker';
import { makeEmptyPatient } from '../src/storage';
import { usePatientStore } from '../src/store';
import { MAX_PHOTOS_PER_PATIENT } from '../src/types';
import { saveCompressedPhoto, deletePhoto, getThumbUri } from '../src/photos';

const C = {
  bg: '#FBFBF9',
  surface: '#FFFFFF',
  surface2: '#F2F2EF',
  border: '#E2E2DE',
  text: '#1C1C1A',
  textSecondary: '#5C5C58',
  textMuted: '#8A8A85',
  accent: '#6F8E7C',
  accentLight: '#E9F0EC',
  destructive: '#D95D5D',
  dark: '#1C1C1A',
};

export default function AddPatientScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const addPatient = usePatientStore((s) => s.addPatient);

  // Single patient draft held in one state object (timestamp-based ID)
  const [p] = useState(() => makeEmptyPatient());

  // Individual field states — these are independent so typing is stable
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [clinic, setClinic] = useState('');
  const [complaint, setComplaint] = useState('');
  const [treatmentPlan, setTreatmentPlan] = useState('');
  const [startDate, setStartDate] = useState(p.startDate);
  const [notes, setNotes] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [picking, setPicking] = useState(false);
  const [showDate, setShowDate] = useState(false);

  const isDirty = useMemo(
    () =>
      !!name.trim() ||
      !!phone.trim() ||
      !!address.trim() ||
      !!clinic.trim() ||
      !!complaint.trim() ||
      !!treatmentPlan.trim() ||
      !!notes.trim() ||
      photos.length > 0,
    [name, phone, address, clinic, complaint, treatmentPlan, notes, photos]
  );

  const handleClose = () => {
    if (!isDirty) {
      router.back();
      return;
    }
    Alert.alert('Discard new patient?', 'You have unsaved information. Going back will discard it.', [
      { text: 'Keep editing', style: 'cancel' },
      {
        text: 'Discard',
        style: 'destructive',
        onPress: async () => {
          // clean up any compressed files we already saved
          await Promise.all(photos.map((u) => deletePhoto(u)));
          router.back();
        },
      },
    ]);
  };

  const addFromGallery = async () => {
    if (photos.length >= MAX_PHOTOS_PER_PATIENT) {
      Alert.alert('Photo limit reached', `You can attach up to ${MAX_PHOTOS_PER_PATIENT} photos per patient.`);
      return;
    }
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Please allow photo library access to attach photos.');
      return;
    }
    const remaining = MAX_PHOTOS_PER_PATIENT - photos.length;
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
        const uri = await saveCompressedPhoto(a.uri, p.id);
        saved.push(uri);
      }
      setPhotos((prev) => [...prev, ...saved]);
    } catch (e) {
      console.warn('gallery pick failed', e);
      Alert.alert('Could not add photos', 'Please try again.');
    } finally {
      setPicking(false);
    }
  };

  const addFromCamera = async () => {
    if (photos.length >= MAX_PHOTOS_PER_PATIENT) {
      Alert.alert('Photo limit reached', `You can attach up to ${MAX_PHOTOS_PER_PATIENT} photos per patient.`);
      return;
    }
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Please allow camera access to take photos.');
      return;
    }
    const res = await ImagePicker.launchCameraAsync({ quality: 1 });
    if (res.canceled) return;
    setPicking(true);
    try {
      const a = res.assets[0];
      if (a?.uri) {
        const uri = await saveCompressedPhoto(a.uri, p.id);
        setPhotos((prev) => [...prev, uri]);
      }
    } catch (e) {
      console.warn('camera failed', e);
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
    if (!name.trim()) {
      Alert.alert('Name required', 'Please enter the patient name before saving.');
      return;
    }
    setSaving(true);
    try {
      await addPatient({
        ...p,
        name: name.trim(),
        phone: phone.trim(),
        address: address.trim(),
        clinic: clinic.trim(),
        complaint: complaint.trim(),
        treatmentPlan: treatmentPlan.trim(),
        startDate,
        notes: notes.trim(),
        photos,
      });
      router.replace(`/patient/${p.id}`);
    } catch (e) {
      console.warn(e);
      Alert.alert('Could not save', 'Something went wrong. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={handleClose} testID="add-patient-back-btn">
          <Ionicons name="chevron-back" size={22} color={C.text} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerOverline}>NEW PATIENT</Text>
          <Text style={styles.headerTitle}>Add Patient</Text>
        </View>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
        keyboardVerticalOffset={10}
      >
        <ScrollView
          contentContainerStyle={{ padding: 20, paddingBottom: 140 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.sectionOverline}>PERSONAL INFO</Text>

          <View style={styles.fieldWrap}>
            <Text style={styles.label}>Full name *</Text>
            <TextInput
              testID="input-name"
              value={name}
              onChangeText={setName}
              placeholder="e.g. Priya Sharma"
              placeholderTextColor={C.textMuted}
              style={styles.input}
              autoCapitalize="words"
              autoCorrect={false}
            />
          </View>

          <View style={styles.fieldWrap}>
            <Text style={styles.label}>Phone</Text>
            <TextInput
              testID="input-phone"
              value={phone}
              onChangeText={setPhone}
              placeholder="+91 98000 00000"
              placeholderTextColor={C.textMuted}
              style={styles.input}
              keyboardType="phone-pad"
            />
          </View>

          <View style={styles.fieldWrap}>
            <Text style={styles.label}>Address</Text>
            <TextInput
              testID="input-address"
              value={address}
              onChangeText={setAddress}
              placeholder="Street, City"
              placeholderTextColor={C.textMuted}
              style={[styles.input, styles.inputMulti]}
              multiline
            />
          </View>

          <View style={styles.fieldWrap}>
            <Text style={styles.label}>Clinic</Text>
            <TextInput
              testID="input-clinic"
              value={clinic}
              onChangeText={setClinic}
              placeholder="Clinic name / branch"
              placeholderTextColor={C.textMuted}
              style={styles.input}
            />
          </View>

          <Text style={[styles.sectionOverline, { marginTop: 28 }]}>CLINICAL INFO</Text>

          <View style={styles.fieldWrap}>
            <Text style={styles.label}>Chief complaint</Text>
            <TextInput
              testID="input-complaint"
              value={complaint}
              onChangeText={setComplaint}
              placeholder="e.g. Crowded upper teeth"
              placeholderTextColor={C.textMuted}
              style={[styles.input, styles.inputMulti]}
              multiline
            />
          </View>

          <View style={styles.fieldWrap}>
            <Text style={styles.label}>Treatment plan</Text>
            <TextInput
              testID="input-treatment"
              value={treatmentPlan}
              onChangeText={setTreatmentPlan}
              placeholder="Braces 18mo, extractions 14/24..."
              placeholderTextColor={C.textMuted}
              style={[styles.input, styles.inputMulti]}
              multiline
            />
          </View>

          <View style={styles.fieldWrap}>
            <Text style={styles.label}>Start date</Text>
            <TouchableOpacity style={[styles.input, styles.dateRow]} onPress={() => setShowDate(true)} testID="input-start-date">
              <Text style={{ color: C.text, fontSize: 15 }}>{startDate}</Text>
              <Ionicons name="calendar-outline" size={18} color={C.textSecondary} />
            </TouchableOpacity>
            {showDate && (
              <DateTimePicker
                value={new Date(startDate)}
                mode="date"
                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                onChange={(_, d) => {
                  setShowDate(Platform.OS === 'ios');
                  if (d) setStartDate(d.toISOString().slice(0, 10));
                }}
              />
            )}
          </View>

          <View style={styles.fieldWrap}>
            <Text style={styles.label}>Notes</Text>
            <TextInput
              testID="input-notes"
              value={notes}
              onChangeText={setNotes}
              placeholder="Anything else worth remembering..."
              placeholderTextColor={C.textMuted}
              style={[styles.input, styles.inputMulti]}
              multiline
            />
          </View>

          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 28, marginBottom: 12 }}>
            <Text style={styles.sectionOverline}>PHOTOS</Text>
            <Text style={styles.photoCount}>
              {photos.length}/{MAX_PHOTOS_PER_PATIENT}
            </Text>
          </View>

          <View style={styles.photoRow}>
            {photos.map((uri, idx) => (
              <View key={`${uri}-${idx}`} style={styles.photoWrap}>
                <Image source={{ uri: getThumbUri(uri) }} style={styles.photo} resizeMode="contain" />
                <TouchableOpacity style={styles.photoRemove} onPress={() => removePhoto(idx)} testID={`remove-photo-${idx}`}>
                  <Ionicons name="close" size={14} color="#fff" />
                </TouchableOpacity>
              </View>
            ))}
            {photos.length < MAX_PHOTOS_PER_PATIENT && (
              <>
                <TouchableOpacity style={styles.addPhotoBox} onPress={addFromGallery} disabled={picking} testID="add-photo-gallery-btn">
                  {picking ? (
                    <ActivityIndicator color={C.textSecondary} />
                  ) : (
                    <>
                      <Ionicons name="images-outline" size={22} color={C.textSecondary} />
                      <Text style={styles.addPhotoText}>Gallery</Text>
                    </>
                  )}
                </TouchableOpacity>
                <TouchableOpacity style={styles.addPhotoBox} onPress={addFromCamera} disabled={picking} testID="add-photo-camera-btn">
                  <Ionicons name="camera-outline" size={22} color={C.textSecondary} />
                  <Text style={styles.addPhotoText}>Camera</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <View style={[styles.saveBar, { paddingBottom: 16 + insets.bottom }]}>
        <TouchableOpacity
          style={[styles.saveBtn, saving && { opacity: 0.6 }]}
          onPress={onSave}
          disabled={saving}
          testID="save-patient-button"
        >
          {saving ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Ionicons name="checkmark" size={20} color="#fff" />
              <Text style={styles.saveTxt}>Save Patient</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  header: { paddingHorizontal: 16, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 8 },
  backBtn: { width: 40, height: 40, borderRadius: 12, backgroundColor: C.surface2, alignItems: 'center', justifyContent: 'center', marginRight: 4 },
  headerOverline: { fontSize: 11, letterSpacing: 2.5, color: C.textMuted, fontWeight: '700' },
  headerTitle: { fontSize: 22, fontWeight: '700', color: C.text, letterSpacing: -0.3 },
  sectionOverline: { fontSize: 11, letterSpacing: 2.5, color: C.accent, fontWeight: '700', marginBottom: 14 },
  photoCount: { fontSize: 12, color: C.textMuted, fontWeight: '600' },
  fieldWrap: { marginBottom: 16 },
  label: { fontSize: 13, color: C.textSecondary, fontWeight: '500', marginBottom: 8 },
  input: { backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: C.text },
  inputMulti: { minHeight: 72, textAlignVertical: 'top' },
  dateRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  photoRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  photoWrap: { width: 96, height: 96, position: 'relative' },
  photo: { width: 96, height: 96, borderRadius: 14, backgroundColor: C.surface2 },
  photoRemove: { position: 'absolute', top: 6, right: 6, width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(28,28,26,0.85)', alignItems: 'center', justifyContent: 'center' },
  addPhotoBox: { width: 96, height: 96, borderRadius: 14, borderWidth: 1.5, borderColor: C.border, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', backgroundColor: C.surface2, gap: 4 },
  addPhotoText: { fontSize: 12, color: C.textSecondary, marginTop: 4 },
  saveBar: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: C.bg, paddingHorizontal: 20, paddingTop: 12, borderTopWidth: 1, borderTopColor: C.border },
  saveBtn: { backgroundColor: C.accent, paddingVertical: 16, borderRadius: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  saveTxt: { color: '#fff', fontSize: 16, fontWeight: '700', letterSpacing: 0.2 },
});
