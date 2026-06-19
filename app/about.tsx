import React from 'react';
import { View, Text, StyleSheet, Image, ScrollView, TouchableOpacity, Linking } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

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

export default function AboutScreen() {
  const router = useRouter();
  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} testID="about-back-btn">
          <Ionicons name="chevron-back" size={22} color={C.text} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerOverline}>INFO</Text>
          <Text style={styles.headerTitle}>About</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 60 }} showsVerticalScrollIndicator={false}>
        <View style={styles.heroWrap}>
          <Image
            source={{
              uri: 'https://images.pexels.com/photos/4269361/pexels-photo-4269361.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940',
            }}
            style={styles.hero}
          />
          <View style={styles.heroOverlay} />
          <View style={styles.heroText}>
            <Text style={styles.heroOverline}>PATIENT TRACKER</Text>
            <Text style={styles.heroTitle}>For Orthodontists, by Orthodontist</Text>
          </View>
        </View>

        <View style={{ paddingHorizontal: 24, marginTop: 28 }}>
          <Text style={styles.paragraph}>
            A fully offline, privacy-first patient progress tracker for orthodontists who want a fast, frictionless way to
            record patient information, photograph progress, and generate shareable visit reports; either for records or for patients.
          </Text>

          <Text style={styles.sectionOverline}>CREDITS</Text>
          <View style={styles.creditCard}>
            <View style={styles.creditRow}>
              <View style={styles.creditIcon}>
                <Ionicons name="sparkles" size={18} color={C.accent} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.creditName}>Dr. Sukrit Thakur</Text>
                <Text style={styles.creditRole}>Consultant Orthodontist, Benaras/Lucknow</Text>
              </View>
            </View>
            <View style={[styles.creditRow, { marginTop: 14 }]}>
              <View style={styles.creditIcon}>
                <Ionicons name="medkit" size={18} color={C.accent} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.creditName}>For Support</Text>
                <Text style={styles.creditRole}>email - tirkuss@gmail.com, Mob - 7036018109, Insta @shivrit_dental, Github - tirkuss</Text>
              </View>
            </View>
          </View>

          <Text style={styles.sectionOverline}>PRIVACY</Text>
          <View style={styles.infoCard}>
            <Text style={styles.infoLine}>
              • All data is stored locally on this device.{'\n'}
              • No internet connection is required to use the app.{'\n'}
              • Export or import backups anytime from the home screen.
            </Text>
          </View>

          <Text style={styles.sectionOverline}>VERSION</Text>
          <View style={styles.infoCard}>
            <Text style={styles.infoLine}>v1.3</Text>
          </View>

          <TouchableOpacity
            style={styles.ctaBtn}
            onPress={() => Linking.openURL('https://www.instagram.com/shivrit_dental').catch(() => {})}
            testID="Instagram"
          >
            <Text style={styles.ctaTxt}>Insta @shivrit_dental</Text>
            <Ionicons name="arrow-forward" size={16} color={C.text} />
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  header: { paddingHorizontal: 16, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 8 },
  backBtn: { width: 40, height: 40, borderRadius: 12, backgroundColor: C.surface2, alignItems: 'center', justifyContent: 'center' },
  headerOverline: { fontSize: 11, letterSpacing: 2.5, color: C.textMuted, fontWeight: '700' },
  headerTitle: { fontSize: 22, fontWeight: '700', color: C.text, letterSpacing: -0.3 },
  heroWrap: { height: 260, marginHorizontal: 24, borderRadius: 22, overflow: 'hidden', position: 'relative' },
  hero: { width: '100%', height: '100%' },
  heroOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(28,28,26,0.35)' },
  heroText: { position: 'absolute', left: 20, right: 20, bottom: 20 },
  heroOverline: { color: 'rgba(255,255,255,0.85)', fontSize: 10, letterSpacing: 2.5, fontWeight: '700', marginBottom: 6 },
  heroTitle: { color: '#fff', fontSize: 26, fontWeight: '700', letterSpacing: -0.4, lineHeight: 32 },
  paragraph: { color: C.textSecondary, fontSize: 15, lineHeight: 24 },
  sectionOverline: { fontSize: 11, letterSpacing: 2.5, color: C.accent, fontWeight: '700', marginTop: 28, marginBottom: 12 },
  creditCard: { backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, borderRadius: 18, padding: 18 },
  creditRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  creditIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: '#E9F0EC', alignItems: 'center', justifyContent: 'center' },
  creditName: { fontSize: 16, fontWeight: '700', color: C.text },
  creditRole: { fontSize: 13, color: C.textMuted, marginTop: 2 },
  infoCard: { backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, borderRadius: 16, padding: 16 },
  infoLine: { color: C.textSecondary, fontSize: 14, lineHeight: 22 },
  ctaBtn: { marginTop: 28, backgroundColor: C.surface2, borderRadius: 14, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  ctaTxt: { fontSize: 14, fontWeight: '700', color: C.text },
});
