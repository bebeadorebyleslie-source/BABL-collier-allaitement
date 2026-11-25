import { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Pressable,
  ScrollView,
  Image,
  useWindowDimensions,
} from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
} from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";

import {
  GROSSES_FORMES_VARIANTS,
  GrosseFormeVariant,
} from "../../data/grosses-formes";
import { MM } from "../../constants/sizes";

const PANEL_HEIGHT = 430;
const PANEL_PREVIEW_SCALE = 0.5;
const SILICONE_PREVIEW_MAX_WIDTH = 96;
const SILICONE_PREVIEW_MAX_HEIGHT = 88;
const JIJI_ASPECT_RATIO = 1.5;
const JIJI_MAX_WIDTH = 400;
const JIJI_PANEL_OVERLAP_PX = 30;
const JIJI_TOP_MARGIN_PX = 16;

type Props = {
  visible: boolean;
  initialSelection?: boolean;
  selectedVariantId: string | null;
  onClose: () => void;
  onSelectVariant: (variantId: string) => void;
};

function VariantTile({
  variant,
  selected,
  onPress,
}: {
  variant: GrosseFormeVariant;
  selected: boolean;
  onPress: () => void;
}) {
  const naturalWidth = variant.widthMm * MM * PANEL_PREVIEW_SCALE;
  const naturalHeight = variant.heightMm * MM * PANEL_PREVIEW_SCALE;
  const siliconePreviewScale =
    variant.material === "silicone"
      ? Math.min(1, SILICONE_PREVIEW_MAX_WIDTH / naturalWidth, SILICONE_PREVIEW_MAX_HEIGHT / naturalHeight)
      : 1;
  const visualWidth = naturalWidth * siliconePreviewScale;
  const visualHeight = naturalHeight * siliconePreviewScale;

  return (
    <Pressable
      testID={`grosses-formes-tile-${variant.id}`}
      onPress={onPress}
      hitSlop={8}
      pressRetentionOffset={12}
      style={[styles.tileWrap, selected && styles.tileWrapSelected]}
    >
      <View style={styles.tilePreviewWrap}>
        <Image
          source={variant.image}
          style={{ width: visualWidth, height: visualHeight }}
          resizeMode="contain"
        />
      </View>
      <Text style={[styles.tileLabel, selected && styles.tileLabelSelected]}>{variant.label}</Text>
    </Pressable>
  );
}

export default function GrossesFormesPanel({
  visible,
  initialSelection = false,
  selectedVariantId,
  onClose,
  onSelectVariant,
}: Props) {
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const [mounted, setMounted] = useState(visible);
  const maxJijiHeight = Math.max(
    0,
    screenHeight - PANEL_HEIGHT + JIJI_PANEL_OVERLAP_PX - JIJI_TOP_MARGIN_PX,
  );
  const jijiWidth = Math.min(
    screenWidth * 1.08,
    JIJI_MAX_WIDTH,
    maxJijiHeight * JIJI_ASPECT_RATIO,
  );
  const jijiHeight = jijiWidth / JIJI_ASPECT_RATIO;

  const translateY = useSharedValue(PANEL_HEIGHT);
  const backdropOpacity = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      setMounted(true);
      translateY.value = withTiming(0, { duration: 320, easing: Easing.out(Easing.cubic) });
      backdropOpacity.value = withTiming(1, { duration: 280 });
    } else if (mounted) {
      translateY.value = withTiming(PANEL_HEIGHT, { duration: 240, easing: Easing.in(Easing.cubic) });
      backdropOpacity.value = withTiming(0, { duration: 240 });
      const t = setTimeout(() => setMounted(false), 260);
      return () => clearTimeout(t);
    }
  }, [visible]);

  const panelStyle = useAnimatedStyle(() => ({ transform: [{ translateY: translateY.value }] }));
  const backdropStyle = useAnimatedStyle(() => ({ opacity: backdropOpacity.value * 0.18 }));

  if (!mounted) return null;

  return (
    <View style={[StyleSheet.absoluteFill, { pointerEvents: "box-none" }]} testID="grosses-formes-overlay">
      <Animated.View style={[StyleSheet.absoluteFill, styles.backdropBase, backdropStyle]}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          disabled={initialSelection}
          testID="grosses-formes-backdrop"
        />
      </Animated.View>

      <View style={styles.panelScene} pointerEvents="box-none">
        {initialSelection ? (
          <Image
            source={require("../../../assets/images/JIJI.png")}
            style={[styles.jijiIllustration, { width: jijiWidth, height: jijiHeight }]}
            resizeMode="contain"
            pointerEvents="none"
          />
        ) : null}

        <Animated.View style={[styles.panel, { height: PANEL_HEIGHT }, panelStyle]} testID="grosses-formes-panel">
          {!initialSelection ? <View style={styles.handleBar} /> : null}

          <View style={styles.header}>
            <View style={styles.headerText}>
              <Text style={styles.title}>{initialSelection ? "Choisissez votre support" : "Supports"}</Text>
              <Text style={styles.subtitle}>
                {initialSelection
                  ? "Étape 1 : sélectionnez le support de votre anneau de dentition"
                  : "Sélectionnez le support qui accueille votre composition"}
              </Text>
            </View>
            {!initialSelection ? (
              <TouchableOpacity testID="grosses-formes-close-button" style={styles.closeBtn} onPress={onClose} hitSlop={10} pressRetentionOffset={12}>
                <Ionicons name="close" size={20} color="#5a4b3c" />
              </TouchableOpacity>
            ) : null}
          </View>

          <ScrollView style={styles.scroll} contentContainerStyle={styles.tilesGrid} showsVerticalScrollIndicator={false}>
            {GROSSES_FORMES_VARIANTS.map((variant) => (
              <VariantTile
                key={variant.id}
                variant={variant}
                selected={selectedVariantId === variant.id}
                onPress={() => {
                  onSelectVariant(variant.id);
                  onClose();
                }}
              />
            ))}
          </ScrollView>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdropBase: { backgroundColor: "#5a4b3c" },
  panelScene: {
    flex: 1,
    position: "relative",
  },
  panel: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "#ffffff",
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingHorizontal: 22,
    paddingTop: 10,
    paddingBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.1,
    shadowRadius: 24,
    elevation: 12,
    zIndex: 2,
  },
  jijiIllustration: {
    position: "absolute",
    alignSelf: "center",
    bottom: PANEL_HEIGHT - JIJI_PANEL_OVERLAP_PX,
    zIndex: 3,
  },
  handleBar: {
    alignSelf: "center",
    width: 44,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#e5ddd0",
    marginBottom: 12,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  headerText: { flex: 1 },
  title: { fontSize: 20, fontWeight: "700", color: "#5a4b3c" },
  subtitle: { fontSize: 13, color: "#a99a86", marginTop: 2 },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#f5efe4",
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 8,
  },
  scroll: {
    flex: 1,
  },
  tilesGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    alignItems: "stretch",
    paddingBottom: 10,
  },
  tileWrap: {
    width: "48%",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#eadfce",
    backgroundColor: "#fffdf9",
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  tileWrapSelected: {
    borderColor: "#b48a5c",
    backgroundColor: "#f9ecdc",
  },
  tilePreviewWrap: {
    height: 120,
    alignItems: "center",
    justifyContent: "center",
  },
  tileLabel: {
    marginTop: 4,
    fontSize: 13,
    fontWeight: "600",
    color: "#6f5d4c",
    textAlign: "center",
  },
  tileLabelSelected: {
    color: "#4d3926",
  },
});
