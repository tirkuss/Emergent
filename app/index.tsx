import React, { useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  SectionList,
  TouchableOpacity,
  Image,
  StatusBar,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { usePatientStore } from '../src/store';
import { Patient } from '../src/types';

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
  dark: '#1C1C1A',
};

const ALPHABET = '#ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

function bucketOf(name: string): string {
  const c = (name?.trim()?.[0] || '#').toUpperCase();
  return /[A-Z]/.test(c) ? c : '#';
}

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const patients = usePatientStore((s) => s.patients);
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const sectionListRef = useRef<SectionList<Patient>>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return patients;
    return patients.filter((p) => p.name.toLowerCase().includes(q));
  }, [patients, query]);

  const sections = useMemo(() => {
    const map = new Map<string, Patient[]>();
    for (const p of filtered) {
      const k = bucketOf(p.name);
      if (!map.has(k)) map.set(k, []);
      map.get(k)!.push(p);
    }
    // sort each bucket by name
    map.forEach((arr) => arr.sort((a, b) => a.name.localeCompare(b.name)));
    // ordered keys
    const ordered: { title: string; data: Patient[] }[] = [];
    for (const letter of ALPHABET) {
      if (map.has(letter)) ordered.push({ title: letter, data: map.get(letter)! });
    }
    return ordered;
  }, [filtered]);

  const presentLetters = useMemo(() => new Set(sections.map((s) => s.title)), [sections]);

  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return patients.filter((p) => p.name.toLowerCase().includes(q)).slice(0, 5);
  }, [patients, query]);

  const initials = (name: string) =>
    name.split(' ').filter(Boolean).slice(0, 2).map((n) => n[0]?.toUpperCase() ?? '').join('') || '?';

  const lastVisitText = (p: Patient) => {
    if (p.reviews?.length) {
      const last = [...p.reviews].sort((a, b) => (a.date < b.date ? 1 : -1))[0];
      return `Last visit · ${last.date}`;
    }
    return `Started · ${p.startDate}`;
  };

  const jumpTo = (letter: string) => {
    const idx = sections.findIndex((s) => s.title === letter);
    if (idx < 0) return;
    sectionListRef.current?.scrollToLocation({
      sectionIndex: idx,
      itemIndex: 0,
      animated: true,
      viewOffset: 0,
    });
  };

  const renderListHeader = () => (
    <View>
      <View style={styles.topbar}>
        <View>
          <Text style={styles.overline}>ORTHODONTIC</Text>
          <Text style={styles.title}>Patient Tracker</Text>
        </View>
        <TouchableOpacity testID="home-about-icon-btn" style={styles.iconBtn} onPress={() => router.push('/about')}>
          <Ionicons name="information-circle-outline" size={22} color={C.text} />
        </TouchableOpacity>
      </View>

      <View style={styles.searchWrap}>
        <Ionicons name="search" size={18} color={C.textMuted} style={{ marginRight: 8 }} />
        <TextInput
          testID="search-patient-input"
          value={query}
          onChangeText={setQuery}
          placeholder="Search patients by name..."
          placeholderTextColor={C.textMuted}
          style={styles.searchInput}
          onFocus={() => setFocused(true)}
          onBlur={() => setTimeout(() => setFocused(false), 150)}
          returnKeyType="search"
          autoCorrect={false}
          autoCapitalize="words"
        />
        {query.length > 0 && (
          <TouchableOpacity onPress={() => setQuery('')} testID="search-clear-btn">
            <Ionicons name="close-circle" size={18} color={C.textMuted} />
          </TouchableOpacity>
        )}
      </View>

      {focused && suggestions.length > 0 && (
        <View style={styles.suggestBox} testID="search-suggestions">
          {suggestions.map((s) => (
            <TouchableOpacity
              key={s.id}
              style={styles.suggestRow}
              onPress={() => {
                setQuery('');
                setFocused(false);
                router.push(`/patient/${s.id}`);
              }}
              testID={`suggest-${s.id}`}
            >
              <Ionicons name="person-circle-outline" size={18} color={C.accent} />
              <Text style={styles.suggestText}>{s.name}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      <View style={styles.quickRow}>
        <TouchableOpacity style={styles.quickCard} onPress={() => router.push('/import-export')} testID="home-import-export-card">
          <View style={[styles.quickIcon, { backgroundColor: C.accentLight }]}>
            <Ionicons name="swap-vertical" size={18} color={C.accent} />
          </View>
          <Text style={styles.quickTitle}>Import / Export</Text>
          <Text style={styles.quickSub}>Backup all patient data</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.quickCard} onPress={() => router.push('/about')} testID="home-about-card">
          <View style={[styles.quickIcon, { backgroundColor: '#F2F2EF' }]}>
            <Ionicons name="sparkles-outline" size={18} color={C.text} />
          </View>
          <Text style={styles.quickTitle}>About</Text>
          <Text style={styles.quickSub}>Creator & credits</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.statPill}>
        <Text style={styles.statTxt}>
          {query.trim()
            ? `Showing ${filtered.length} of ${patients.length}`
            : `${patients.length} patient${patients.length === 1 ? '' : 's'}`}
        </Text>
        {!query.trim() && patients.length > 0 && (
          <Text style={styles.statRail}>· A–Z rail →</Text>
        )}
      </View>
    </View>
  );

  const renderEmpty = () => (
    <View style={styles.emptyWrap} testID="home-empty-state">
      <Image
        source={{
          uri: 'https://images.unsplash.com/photo-1759818291335-bbc89ee510e6?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA4Mzl8MHwxfHNlYXJjaHwxfHxtaW5pbWFsJTIwYWJzdHJhY3QlMjBjYWxtJTIwd2hpdGV8ZW58MHx8fHwxNzc2OTY3NzQ4fDA&ixlib=rb-4.1.0&q=85',
        }}
        style={styles.emptyImg}
      />
      <Text style={styles.emptyTitle}>{query.trim() ? `No matches for "${query}"` : 'No patients yet'}</Text>
      <Text style={styles.emptySub}>
        {query.trim()
          ? 'Try a shorter query or clear the search.'
          : 'Tap the + button to add your first orthodontic patient. All data stays on this device.'}
      </Text>
    </View>
  );

  const showAlphabet = !query.trim() && sections.length > 0;

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="dark-content" backgroundColor={C.bg} />

      <SectionList
        ref={sectionListRef}
        testID="patient-list"
        sections={sections}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        stickySectionHeadersEnabled
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 120, paddingRight: showAlphabet ? 36 : 20 }}
        ListHeaderComponent={renderListHeader}
        ListEmptyComponent={sections.length === 0 ? renderEmpty : null}
        initialNumToRender={20}
        maxToRenderPerBatch={20}
        windowSize={11}
        renderSectionHeader={({ section }) => (
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionHeaderTxt}>{section.title}</Text>
            <Text style={styles.sectionHeaderCount}>{section.data.length}</Text>
          </View>
        )}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.card}
            onPress={() => router.push(`/patient/${item.id}`)}
            testID={`patient-card-${item.id}`}
          >
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initials(item.name)}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardName} numberOfLines={1}>
                {item.name || 'Unnamed'}
              </Text>
              <Text style={styles.cardMeta} numberOfLines={1}>
                {lastVisitText(item)}
              </Text>
            </View>
            <View style={styles.statusDot} />
            <Ionicons name="chevron-forward" size={18} color={C.textMuted} />
          </TouchableOpacity>
        )}
        onScrollToIndexFailed={() => {
          /* swallow — happens for off-screen sections; user can retry */
        }}
      />

      {showAlphabet && (
        <View
          style={[styles.alphaRail, { top: 100 + insets.top, bottom: 100 + insets.bottom }]}
          pointerEvents="box-none"
          testID="alphabet-rail"
        >
          {ALPHABET.map((l) => {
            const present = presentLetters.has(l);
            return (
              <TouchableOpacity
                key={l}
                onPress={() => present && jumpTo(l)}
                disabled={!present}
                style={styles.alphaBtn}
                hitSlop={{ top: 4, bottom: 4, left: 8, right: 4 }}
                testID={`alpha-${l}`}
              >
                <Text style={[styles.alphaTxt, !present && styles.alphaTxtDim, present && styles.alphaTxtActive]}>
                  {l}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      <TouchableOpacity
        testID="home-add-patient-fab"
        style={[styles.fab, { bottom: 24 + insets.bottom }]}
        onPress={() => router.push('/add-patient')}
        accessibilityLabel="Add patient"
      >
        <Ionicons name="add" size={28} color="#fff" />
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  topbar: { paddingTop: 8, paddingBottom: 16, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  overline: { fontSize: 11, letterSpacing: 3, color: C.textMuted, fontWeight: '700', marginBottom: 2 },
  title: { fontSize: 32, fontWeight: '700', color: C.text, letterSpacing: -0.5 },
  iconBtn: { width: 40, height: 40, borderRadius: 12, backgroundColor: C.surface2, alignItems: 'center', justifyContent: 'center' },
  searchWrap: { backgroundColor: C.surface2, borderRadius: 14, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 12, marginTop: 8 },
  searchInput: { flex: 1, fontSize: 15, color: C.text, padding: 0 },
  suggestBox: { backgroundColor: C.surface, borderRadius: 14, borderWidth: 1, borderColor: C.border, marginTop: 8, paddingVertical: 4 },
  suggestRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 12 },
  suggestText: { fontSize: 15, color: C.text, marginLeft: 10 },
  quickRow: { flexDirection: 'row', gap: 12, marginTop: 20 },
  quickCard: { flex: 1, backgroundColor: C.surface, borderRadius: 18, borderWidth: 1, borderColor: C.border, padding: 16 },
  quickIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  quickTitle: { fontSize: 15, fontWeight: '700', color: C.text },
  quickSub: { fontSize: 12, color: C.textSecondary, marginTop: 2 },
  statPill: { marginTop: 24, marginBottom: 8, flexDirection: 'row', alignItems: 'center', gap: 8 },
  statTxt: { fontSize: 12, color: C.textSecondary, fontWeight: '700', letterSpacing: 0.4 },
  statRail: { fontSize: 12, color: C.textMuted },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: C.bg,
    paddingVertical: 8,
    paddingHorizontal: 4,
    marginTop: 6,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
    marginBottom: 8,
  },
  sectionHeaderTxt: { fontSize: 13, fontWeight: '800', color: C.text, letterSpacing: 1.5 },
  sectionHeaderCount: { fontSize: 11, color: C.textMuted, fontWeight: '700' },
  card: { backgroundColor: C.surface, borderRadius: 16, borderWidth: 1, borderColor: C.border, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 },
  avatar: { width: 44, height: 44, borderRadius: 12, backgroundColor: C.accentLight, alignItems: 'center', justifyContent: 'center', marginRight: 4 },
  avatarText: { color: C.accent, fontWeight: '700', fontSize: 15 },
  cardName: { color: C.text, fontSize: 16, fontWeight: '600' },
  cardMeta: { color: C.textMuted, fontSize: 12, marginTop: 2 },
  statusDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: C.accent, marginRight: 8 },
  fab: { position: 'absolute', right: 20, width: 60, height: 60, borderRadius: 30, backgroundColor: C.dark, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.15, shadowRadius: 16, elevation: 8 },
  emptyWrap: { alignItems: 'center', paddingVertical: 40 },
  emptyImg: { width: 180, height: 180, borderRadius: 20, marginBottom: 20 },
  emptyTitle: { fontSize: 22, fontWeight: '700', color: C.text, marginBottom: 8, letterSpacing: -0.3, textAlign: 'center' },
  emptySub: { fontSize: 14, color: C.textSecondary, textAlign: 'center', paddingHorizontal: 40, lineHeight: 20 },
  alphaRail: {
    position: 'absolute',
    right: 4,
    width: 22,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  alphaBtn: { paddingVertical: 1 },
  alphaTxt: { fontSize: 10, color: C.textMuted, fontWeight: '700' },
  alphaTxtActive: { color: C.accent },
  alphaTxtDim: { color: '#D2D2CC' },
});
