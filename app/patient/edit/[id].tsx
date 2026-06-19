import React, { useEffect, useMemo, useState } from 'react';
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
import { EditLogEntry, MAX_PHOTOS_PER_PATIENT } from '../../../src/types';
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

export default function EditPatientScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const original = usePatientStore((s) => s.patients.find((p) => p.id === id));
  const updatePatient = usePatientStore((s) => s.updatePatient);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [clinic, setClinic] = useState('');
  const [complaint, setComplaint] = useState('');
  const [treatmentPlan, setTreatmentPlan] = useState('');
  const [startDate, setStartDate] = useState('');
  const [notes, setNotes] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [showDate, setShowDate] = useState(false);
  const [saving, setSaving] = useState(false);
  const [picking, setPicking] = useState(false);

  useEffect(() => {
    if (original && !loaded) {
      setName(original.name);
      setPhone(original.phone);
      setAddress(original.address);
      setClinic(original.clinic);
      setComplaint(original.complaint);
      setTreatmentPlan(original.treatmentPlan);
      setStartDate(original.startDate);
      setNotes(original.notes);
      setPhotos([...original.photos]);
      setLoaded(true);
    }
  }, [original, loaded]);

  const isDirty = useMemo(() => {
    if (!original) return false;
    return (
      name !== original.name ||
      phone !== original.phone ||
      address !== original.address ||
      clinic !== original.clinic ||
      complaint !== original.complaint ||
      treatmentPlan !== original.treatmentPlan ||
      startDate !== original.startDate ||
      notes !== original.notes ||
      JSON.stringify(photos) !== JSON.stringify(original.photos)
    );
  }, [original, name, phone, address, clinic, complaint, treatmentPlan, startDate, notes, photos]);

  const handleClose = () => {
    if (!isDirty) {
      router.back();
      return;
    }
    Alert.alert('Discard changes?', 'You have unsaved edits. Going back will lose them.', [
      { text: 'Keep editing', style: 'cancel' },
      { text: 'Discard', style: 'destructive', onPress: () => router.back() },
    ]);
  };

  const addFromGallery = async () => {
    if (!original) return;
    if (photos.length >= MAX_PHOTOS_PER_PATIENT) {
      Alert.alert('Photo limit reached', `You can attach up to ${MAX_PHOTOS_PER_PATIENT} photos per patient.`);
      return;
    }
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Please allow photo library access.');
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
        const uri = await saveCompressedPhoto(a.uri, original.id);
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

  const removePhoto = async (idx: number) => {
    const uri = photos[idx];
    setPhotos((prev) => prev.filter((_, i) => i !== idx));
    // don't delete file yet — user may cancel. We'll sweep orphans on next save.
    void uri;
  };

  const onSave = async () => {
    if (!original) return;
    if (!name.trim()) {
      Alert.alert('Name required', 'Please enter the patient name.');
      return;
    }
    setSaving(true);
    try {
      const now = new Date().toISOString();
      const edits: EditLogEntry[] = [];
      const pairs: { field: string; oldV: string; newV: string }[] = [
        { field: 'Full name', oldV: original.name, newV: name.trim() },
        { field: 'Phone', oldV: original.phone, newV: phone.trim() },
        { field: 'Address', oldV: original.address, newV: address.trim() },
        { field: 'Clinic', oldV: original.clinic, newV: clinic.trim() },
        { field: 'Chief complaint', oldV: original.complaint, newV: complaint.trim() },
        { field: 'Treatment plan', oldV: original.treatmentPlan, newV: treatmentPlan.trim() },
        { field: 'Start date', oldV: original.startDate, newV: startDate },
        { field: 'Notes', oldV: original.notes, newV: notes.trim() },
      ];
      for (const { field, oldV, newV } of pairs) {
        if (oldV !== newV) {
          edits.push({ id: newId(), timestamp: now, field, oldValue: oldV, newValue: newV });
        }
      }
      if (original.photos.length !== photos.length) {
        edits.push({
          id: newId(),
          timestamp: now,
          field: 'Initial photos',
          oldValue: `${original.photos.length} photo(s)`,
          newValue: `${photos.length} photo(s)`,
        });
      }

      // delete any photos the user removed during edit
      const removed = original.photos.filter((u) => !photos.includes(u));
      await Promise.all(removed.map((u) => deletePhoto(u)));

      await updatePatient(
        {
          ...original,
          name: name.trim(),
          phone: phone.trim(),
          address: address.trim(),
          clinic: clinic.trim(),
          complaint: complaint.trim(),
          treatmentPlan: treatmentPlan.trim(),
          startDate,
          notes: notes.trim(),
          photos,
          editHistory: original.editHistory,
          updatedAt: now,
        },
        edits
      );
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace(`/patient/${original.id}`);
      }
    } catch (e) {
      console.warn(e);
      Alert.alert('Could not save', 'Please try again.');
    } finally {
      setSaving(false);
    }
  };

  if (!original || !loaded) {
    return (
      <SafeAreaView style={styles.safe}>
        <ActivityIndicator color={C.accent} style={{ marginTop: 60 }} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={handleClose} testID="edit-back-btn">
          <Ionicons name="chevron-back" size={22} color={C.text} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerOverline}>EDIT PATIENT</Text>
          <Text style={styles.headerTitle} numberOfLines={1}>{original.name}</Text>
        </View>
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 140 }} showsVerticalScrollIndicator={false}>
          <View style={styles.fieldWrap}>
            <Text style={styles.label}>Full name</Text>
            <TextInput testID="edit-input-name" value={name} onChangeText={setName} style={styles.input} autoCapitalize="words" autoCorrect={false} />
          </View>
          <View style={styles.fieldWrap}>
            <Text style={styles.label}>Phone</Text>
            <TextInput testID="edit-input-phone" value={phone} onChangeText={setPhone} style={styles.input} keyboardType="phone-pad" />
          </View>
          <View style={styles.fieldWrap}>
            <Text style={styles.label}>Address</Text>
            <TextInput testID="edit-input-address" value={address} onChangeText={setAddress} style={[styles.input, styles.inputMulti]} multiline />
          </View>
          <View style={styles.fieldWrap}>
            <Text style={styles.label}>Clinic</Text>
            <TextInput testID="edit-input-clinic" value={clinic} onChangeText={setClinic} style={styles.input} />
          </View>
          <View style={styles.fieldWrap}>
            <Text style={styles.label}>Chief complaint</Text>
            <TextInput testID="edit-input-complaint" value={complaint} onChangeText={setComplaint} style={[styles.input, styles.inputMulti]} multiline />
          </View>
          <View style={styles.fieldWrap}>
            <Text style={styles.label}>Treatment plan</Text>
            <TextInput testID="edit-input-treatment" value={treatmentPlan} onChangeText={setTreatmentPlan} style={[styles.input, styles.inputMulti]} multiline />
          </View>
          <View style={styles.fieldWrap}>
            <Text style={styles.label}>Start date</Text>
            <TouchableOpacity style={[styles.input, styles.dateRow]} onPress={() => setShowDate(true)}>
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
            <TextInput testID="edit-input-notes" value={notes} onChangeText={setNotes} style={[styles.input, styles.inputMulti]} multiline />
          </View>

          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 16, marginBottom: 14 }}>
            <Text style={styles.sectionOverline}>INITIAL PHOTOS</Text>
            <Text style={styles.photoCount}>{photos.length}/{MAX_PHOTOS_PER_PATIENT}</Text>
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
            {photos.length < MAX_PHOTOS_PER_PATIENT && (
              <TouchableOpacity style={styles.addPhotoBox} onPress={addFromGallery} disabled={picking}>
                {picking ? <ActivityIndicator color={C.textSecondary} /> : <><Ionicons name="add" size={22} color={C.textSecondary} /><Text style={styles.addPhotoText}>Add</Text></>}
              </TouchableOpacity>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <View style={[styles.saveBar, { paddingBottom: 16 + insets.bottom }]}>
        <TouchableOpacity style={[styles.saveBtn, saving && { opacity: 0.6 }]} onPress={onSave} disabled={saving} testID="edit-save-btn">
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
  headerOverline: { fontSize: 11, letterSpacing: 2.5, color: C.textMuted, fontWeight: '700' },
  headerTitle: { fontSize: 22, fontWeight: '700', color: C.text, letterSpacing: -0.3 },
  sectionOverline: { fontSize: 11, letterSpacing: 2.5, color: C.accent, fontWeight: '700' },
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
  addPhotoBox: { width: 96, height: 96, borderRadius: 14, borderWidth: 1.5, borderColor: C.border, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', backgroundColor: C.surface2 },
  addPhotoText: { fontSize: 12, color: C.textSecondary, marginTop: 4 },
  saveBar: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: C.bg, paddingHorizontal: 20, paddingTop: 12, borderTopWidth: 1, borderTopColor: C.border },
  saveBtn: { backgroundColor: C.accent, paddingVertical: 16, borderRadius: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  saveTxt: { color: '#fff', fontSize: 16, fontWeight: '700', letterSpacing: 0.2 },
});
