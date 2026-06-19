import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { usePatientStore } from '../../src/store';
import { exportPatientPdf } from '../../src/pdf';
import { PhotoGallery } from '../../src/components/PhotoGallery';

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

export default function PatientProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const patient = usePatientStore((s) => s.patients.find((p) => p.id === id));
  const hydrated = usePatientStore((s) => s.hydrated);
  const deletePatientById = usePatientStore((s) => s.deletePatientById);
  const [exporting, setExporting] = useState(false);

  const handleDelete = () => {
    if (!patient) return;
    Alert.alert('Delete patient?', `This will permanently remove ${patient.name} and all their records.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deletePatientById(patient.id);
          router.back();
        },
      },
    ]);
  };

  const handleExportPdf = async () => {
    if (!patient) return;
    try {
      setExporting(true);
      await exportPatientPdf(patient);
    } catch (e) {
      console.warn(e);
      Alert.alert('Export failed', 'Could not generate PDF. Please try again.');
    } finally {
      setExporting(false);
    }
  };

  if (!hydrated) {
    return (
      <SafeAreaView style={styles.safe}>
        <ActivityIndicator color={C.accent} style={{ marginTop: 60 }} />
      </SafeAreaView>
    );
  }

  if (!patient) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.centerEmpty}>
          <Text style={styles.emptyTxt}>Patient not found.</Text>
          <TouchableOpacity style={styles.goBack} onPress={() => router.back()}>
            <Text style={{ color: C.text, fontWeight: '600' }}>Go back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const sortedReviews = [...patient.reviews].sort((a, b) => (a.date < b.date ? 1 : -1));

  const Info = ({ label, value }: { label: string; value: string }) => (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value || '—'}</Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} testID="profile-back-btn">
          <Ionicons name="chevron-back" size={22} color={C.text} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerOverline}>PATIENT</Text>
          <Text style={styles.headerTitle} numberOfLines={1}>{patient.name}</Text>
        </View>
        <TouchableOpacity style={styles.iconBtn} onPress={() => router.push(`/patient/edit/${patient.id}`)} testID="profile-edit-btn">
          <Ionicons name="create-outline" size={20} color={C.text} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.iconBtn} onPress={handleDelete} testID="profile-delete-btn">
          <Ionicons name="trash-outline" size={20} color={C.destructive} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 140 }} showsVerticalScrollIndicator={false}>
        <View style={styles.card}>
          <Text style={styles.cardOverline}>PERSONAL</Text>
          <Info label="Phone" value={patient.phone} />
          <Info label="Address" value={patient.address} />
          <Info label="Clinic" value={patient.clinic} />
          <Info label="Start date" value={patient.startDate} />
        </View>

        <View style={styles.card}>
          <Text style={styles.cardOverline}>CLINICAL</Text>
          <Info label="Chief complaint" value={patient.complaint} />
          <Info label="Treatment plan" value={patient.treatmentPlan} />
          <Info label="Notes" value={patient.notes} />
        </View>

        <View style={styles.card}>
          <Text style={styles.cardOverline}>INITIAL PHOTOS</Text>
          <PhotoGallery photos={patient.photos} emptyText="No initial photos added." />
        </View>

        <TouchableOpacity style={styles.pdfBtn} onPress={handleExportPdf} disabled={exporting} testID="profile-export-pdf-btn">
          {exporting ? <ActivityIndicator color={C.text} /> : (
            <>
              <Ionicons name="document-text-outline" size={18} color={C.text} />
              <Text style={styles.pdfTxt}>Export Full Profile as PDF</Text>
            </>
          )}
        </TouchableOpacity>

        <View style={[styles.card, { paddingBottom: 8 }]}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <Text style={styles.cardOverline}>REVIEW HISTORY</Text>
            <Text style={{ color: C.textMuted, fontSize: 12 }}>{sortedReviews.length} visits</Text>
          </View>

          {sortedReviews.length === 0 ? (
            <Text style={styles.mutedLine}>No review appointments yet. Tap the button below to add one.</Text>
          ) : (
            sortedReviews.map((r, idx) => (
              <TouchableOpacity
                key={r.id}
                style={styles.timelineItem}
                activeOpacity={0.7}
                onPress={() => router.push({ pathname: '/patient/review-edit/[reviewId]', params: { reviewId: r.id, patientId: patient.id } })}
                testID={`review-item-${r.id}`}
              >
                <View style={styles.timelineDot} />
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text style={styles.timelineDate}>Visit {sortedReviews.length - idx} · {r.date}</Text>
                    <Ionicons name="chevron-forward" size={16} color={C.textMuted} />
                  </View>
                  {!!r.workDone && <Text style={styles.timelineBody} numberOfLines={2}><Text style={styles.timelineLabel}>Work done: </Text>{r.workDone}</Text>}
                  {!!r.notes && <Text style={styles.timelineBody} numberOfLines={2}><Text style={styles.timelineLabel}>Notes: </Text>{r.notes}</Text>}
                  {r.photos?.length > 0 && (
                    <View style={{ marginTop: 10 }}>
                      <PhotoGallery photos={r.photos} toggle={false} initialLayout="horizontal" />
                    </View>
                  )}
                </View>
              </TouchableOpacity>
            ))
          )}
        </View>

        {patient.editHistory.length > 0 && (
          <View style={styles.card}>
            <Text style={styles.cardOverline}>EDIT HISTORY · {patient.editHistory.length}</Text>
            {patient.editHistory.slice().reverse().map((e) => (
              <View key={e.id} style={styles.editRow}>
                <Text style={styles.editField}>{e.field}</Text>
                <Text style={styles.editWhen}>{new Date(e.timestamp).toLocaleString()}</Text>
                <Text style={styles.editDiff} numberOfLines={3}>
                  <Text style={{ color: C.destructive }}>{e.oldValue || '—'}</Text>
                  {'  →  '}
                  <Text style={{ color: C.accent }}>{e.newValue || '—'}</Text>
                </Text>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      <TouchableOpacity testID="add-review-fab" style={[styles.fab, { bottom: 24 + insets.bottom }]} onPress={() => router.push(`/patient/review/${patient.id}`)}>
        <Ionicons name="add" size={22} color="#fff" />
        <Text style={styles.fabTxt}>Add Review</Text>
      </TouchableOpacity>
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
  card: { backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, borderRadius: 18, padding: 18, marginBottom: 14 },
  cardOverline: { fontSize: 11, letterSpacing: 2.5, color: C.accent, fontWeight: '700', marginBottom: 12 },
  infoRow: { marginBottom: 10 },
  infoLabel: { fontSize: 12, color: C.textMuted, marginBottom: 2 },
  infoValue: { fontSize: 15, color: C.text, lineHeight: 20 },
  mutedLine: { color: C.textMuted, fontSize: 13, lineHeight: 18 },
  pdfBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: C.surface2, borderWidth: 1, borderColor: C.border, paddingVertical: 14, borderRadius: 14, gap: 8, marginBottom: 14 },
  pdfTxt: { color: C.text, fontWeight: '600', fontSize: 14 },
  timelineItem: { flexDirection: 'row', gap: 12, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: C.border },
  timelineDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: C.accent, marginTop: 6 },
  timelineDate: { color: C.text, fontSize: 13, fontWeight: '700', letterSpacing: 0.3, marginBottom: 4 },
  timelineBody: { color: C.textSecondary, fontSize: 14, lineHeight: 20, marginTop: 2 },
  timelineLabel: { color: C.textMuted, fontSize: 12, fontWeight: '600' },
  editRow: { paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: C.border },
  editField: { fontSize: 13, fontWeight: '700', color: C.text },
  editWhen: { fontSize: 11, color: C.textMuted, marginTop: 2 },
  editDiff: { fontSize: 13, color: C.textSecondary, marginTop: 4 },
  fab: { position: 'absolute', right: 20, paddingHorizontal: 18, height: 54, borderRadius: 27, backgroundColor: C.dark, flexDirection: 'row', alignItems: 'center', gap: 6, shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.15, shadowRadius: 16, elevation: 8 },
  fabTxt: { color: '#fff', fontWeight: '700', fontSize: 14 },
  centerEmpty: { alignItems: 'center', justifyContent: 'center', flex: 1, padding: 40 },
  emptyTxt: { color: C.textMuted, marginBottom: 20 },
  goBack: { backgroundColor: C.surface2, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 12 },
});
