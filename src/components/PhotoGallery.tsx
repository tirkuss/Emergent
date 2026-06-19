import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Dimensions,
  Modal,
  Pressable,
  ImageStyle,
  ScrollView as RNScrollView,
} from 'react-native';
import { Image, ImageProps } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { Gesture, GestureDetector, ScrollView } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { getThumbUri } from '../photos';

const C = {
  surface: '#FFFFFF',
  surface2: '#F2F2EF',
  border: '#E2E2DE',
  text: '#1C1C1A',
  textMuted: '#8A8A85',
  accent: '#6F8E7C',
};

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');

/** Tries the thumbnail URI first; on error falls back to the full-res URI. */
const SmartThumb: React.FC<{ uri: string; style: ImageStyle | ImageStyle[] } & Omit<ImageProps, 'source' | 'style'>> = ({ uri, style, ...rest }) => {
  const [src, setSrc] = useState<string>(getThumbUri(uri));
  return (
    <Image
      source={{ uri: src }}
      style={style as any}
      onError={() => {
        if (src !== uri) setSrc(uri);
      }}
      recyclingKey={uri}
      {...rest}
    />
  );
};

interface Props {
  photos: string[];
  /** 'grid' (multi-row) or 'horizontal' (single-row swipe). Default 'grid'. */
  initialLayout?: 'grid' | 'horizontal';
  toggle?: boolean;
  emptyText?: string;
  /** number of grid columns. Default 3. */
  columns?: number;
}

export const PhotoGallery: React.FC<Props> = ({
  photos,
  initialLayout = 'grid',
  toggle = true,
  emptyText = 'No photos',
  columns = 3,
}) => {
  const [layout, setLayout] = useState<'grid' | 'horizontal'>(initialLayout);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);

  if (!photos || photos.length === 0) {
    return <Text style={styles.empty}>{emptyText}</Text>;
  }

  const gap = 8;
  const gridSize = Math.floor((SCREEN_W - 32 - gap * (columns - 1)) / columns);
  // horizontal thumbs: ~40% of screen width, capped at 160 for tablets
  const hSize = Math.min(160, Math.floor(SCREEN_W * 0.42));

  return (
    <View>
      {toggle && (
        <View style={styles.toggleRow}>
          <Text style={styles.count}>
            {photos.length} photo{photos.length === 1 ? '' : 's'}
          </Text>
          <View style={styles.segCtl}>
            <TouchableOpacity
              style={[styles.segBtn, layout === 'grid' && styles.segBtnActive]}
              onPress={() => setLayout('grid')}
              testID="gallery-toggle-grid"
            >
              <Ionicons name="grid-outline" size={14} color={layout === 'grid' ? C.text : C.textMuted} />
              <Text style={[styles.segTxt, layout === 'grid' && styles.segTxtActive]}>Grid</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.segBtn, layout === 'horizontal' && styles.segBtnActive]}
              onPress={() => setLayout('horizontal')}
              testID="gallery-toggle-horizontal"
            >
              <Ionicons name="swap-horizontal-outline" size={14} color={layout === 'horizontal' ? C.text : C.textMuted} />
              <Text style={[styles.segTxt, layout === 'horizontal' && styles.segTxtActive]}>Scroll</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {layout === 'grid' ? (
        <FlatList
          key={`grid-${columns}`}
          data={photos}
          keyExtractor={(uri, i) => `${uri}-${i}`}
          numColumns={columns}
          scrollEnabled={false}
          columnWrapperStyle={columns > 1 ? { gap } : undefined}
          contentContainerStyle={{ gap }}
          renderItem={({ item, index }) => (
            <TouchableOpacity onPress={() => setViewerIndex(index)} activeOpacity={0.85} style={[styles.gridCellWrap, { width: gridSize, height: gridSize }]}>
              <SmartThumb
                uri={item}
                contentFit="contain"
                transition={150}
                style={styles.gridCellImg}
              />
            </TouchableOpacity>
          )}
        />
      ) : (
        <RNScrollView
          key="horiz"
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap, paddingRight: 4 }}
          testID="gallery-horizontal-scroll"
        >
          {photos.map((uri, index) => (
            <TouchableOpacity
              key={`${uri}-${index}`}
              onPress={() => setViewerIndex(index)}
              activeOpacity={0.85}
              style={[styles.hCellWrap, { width: hSize, height: hSize }]}
            >
              <SmartThumb uri={uri} contentFit="contain" transition={150} style={styles.gridCellImg} />
            </TouchableOpacity>
          ))}
        </RNScrollView>
      )}

      <ImageViewerModal
        photos={photos}
        startIndex={viewerIndex ?? 0}
        visible={viewerIndex !== null}
        onClose={() => setViewerIndex(null)}
      />
    </View>
  );
};

const ImageViewerModal: React.FC<{
  photos: string[];
  startIndex: number;
  visible: boolean;
  onClose: () => void;
}> = ({ photos, startIndex, visible, onClose }) => {
  const [page, setPage] = useState(startIndex);
  const scrollRef = React.useRef<any>(null);

  React.useEffect(() => {
    if (visible) {
      setPage(startIndex);
      setTimeout(() => {
        scrollRef.current?.scrollTo?.({ x: startIndex * SCREEN_W, animated: false });
      }, 50);
    }
  }, [visible, startIndex]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.viewerRoot}>
        <Pressable style={styles.viewerCloseBtn} onPress={onClose} testID="viewer-close">
          <Ionicons name="close" size={28} color="#fff" />
        </Pressable>
        <ScrollView
          ref={scrollRef}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={(e) => {
            const p = Math.round(e.nativeEvent.contentOffset.x / SCREEN_W);
            setPage(p);
          }}
        >
          {photos.map((uri, i) => (
            <ZoomableImage key={`${uri}-${i}`} uri={uri} />
          ))}
        </ScrollView>
        <View style={styles.viewerFooter} pointerEvents="none">
          <Text style={styles.viewerFooterTxt}>
            {page + 1} / {photos.length}
          </Text>
        </View>
      </View>
    </Modal>
  );
};

const ZoomableImage: React.FC<{ uri: string }> = ({ uri }) => {
  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const savedTx = useSharedValue(0);
  const savedTy = useSharedValue(0);

  const pinch = Gesture.Pinch()
    .onUpdate((e) => {
      const next = Math.max(1, Math.min(savedScale.value * e.scale, 5));
      scale.value = next;
    })
    .onEnd(() => {
      savedScale.value = scale.value;
      if (scale.value <= 1.02) {
        scale.value = withTiming(1);
        tx.value = withTiming(0);
        ty.value = withTiming(0);
        savedScale.value = 1;
        savedTx.value = 0;
        savedTy.value = 0;
      }
    });

  const pan = Gesture.Pan()
    .averageTouches(true)
    .onUpdate((e) => {
      if (scale.value <= 1) return;
      tx.value = savedTx.value + e.translationX;
      ty.value = savedTy.value + e.translationY;
    })
    .onEnd(() => {
      savedTx.value = tx.value;
      savedTy.value = ty.value;
    });

  const doubleTap = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd(() => {
      if (scale.value > 1) {
        scale.value = withTiming(1);
        tx.value = withTiming(0);
        ty.value = withTiming(0);
        savedScale.value = 1;
        savedTx.value = 0;
        savedTy.value = 0;
      } else {
        scale.value = withTiming(2.5);
        savedScale.value = 2.5;
      }
    });

  const composed = Gesture.Simultaneous(pinch, pan, doubleTap);
  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: tx.value }, { translateY: ty.value }, { scale: scale.value }],
  }));

  return (
    <View style={styles.zoomPage}>
      <GestureDetector gesture={composed}>
        <Animated.View style={[styles.zoomBox, animStyle]}>
          <Image source={{ uri }} contentFit="contain" style={styles.zoomImg} transition={120} />
        </Animated.View>
      </GestureDetector>
    </View>
  );
};

const styles = StyleSheet.create({
  empty: { color: C.textMuted, fontSize: 13, lineHeight: 18 },
  toggleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  count: { color: C.textMuted, fontSize: 12, fontWeight: '600' },
  segCtl: { flexDirection: 'row', backgroundColor: C.surface2, borderRadius: 10, padding: 3, gap: 2 },
  segBtn: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, flexDirection: 'row', alignItems: 'center', gap: 4 },
  segBtnActive: { backgroundColor: C.surface },
  segTxt: { fontSize: 12, color: C.textMuted, fontWeight: '600' },
  segTxtActive: { color: C.text },
  // Grid: square cell with letterbox background; image fits inside without crop
  gridCellWrap: { borderRadius: 12, backgroundColor: C.surface2, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  gridCellImg: { width: '100%', height: '100%' },
  // Horizontal: same square letterbox pattern, sized for swipe row
  hCellWrap: { borderRadius: 12, backgroundColor: C.surface2, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  viewerRoot: { flex: 1, backgroundColor: '#000' },
  viewerCloseBtn: { position: 'absolute', top: 40, right: 20, padding: 10, zIndex: 10 },
  viewerFooter: { position: 'absolute', bottom: 30, left: 0, right: 0, alignItems: 'center' },
  viewerFooterTxt: { color: '#fff', fontSize: 13, opacity: 0.85, fontWeight: '600' },
  zoomPage: { width: SCREEN_W, height: SCREEN_H, alignItems: 'center', justifyContent: 'center' },
  zoomBox: { width: SCREEN_W, height: SCREEN_H * 0.85 },
  zoomImg: { width: '100%', height: '100%' },
});
