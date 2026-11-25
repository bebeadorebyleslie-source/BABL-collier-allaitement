import { useMemo } from "react";
import {
  View,
  Image,
  Text,
  Pressable,
  StyleSheet,
  ImageSourcePropType,
} from "react-native";
import Svg, { Circle, Defs, Mask, Rect } from "react-native-svg";
import { MM } from "../constants/sizes";
import BeadShape, { beadShapeDimensions, BeadMaterial } from "./BeadShape";
import type { SiliconeShape } from "../data/silicone-colors";
import { ClipModel } from "../data/clip-models";
import { DEFAULT_GROSSE_FORME_VARIANT } from "../data/grosses-formes";

// Dimensions physiques de l'anneau de dentition (mm)
export const RING_OUTER_DIAMETER_MM = 90;
export const RING_INNER_DIAMETER_MM = 60;
export const RING_THICKNESS_MM = (RING_OUTER_DIAMETER_MM - RING_INNER_DIAMETER_MM) / 2;
export const RING_OUTER_RADIUS_MM = RING_OUTER_DIAMETER_MM / 2;
export const RING_INNER_RADIUS_MM = RING_INNER_DIAMETER_MM / 2;
export const RING_MEDIAN_RADIUS_MM = (RING_OUTER_RADIUS_MM + RING_INNER_RADIUS_MM) / 2;

// Conversion en px pour le rendu
const RING_OUTER_RADIUS_PX = RING_OUTER_RADIUS_MM * MM;
const RING_INNER_RADIUS_PX = RING_INNER_RADIUS_MM * MM;
const RING_MEDIAN_RADIUS_PX = RING_MEDIAN_RADIUS_MM * MM;
const RING_OUTER_DIAMETER_PX = RING_OUTER_DIAMETER_MM * MM;
const WOOD_RING_DIAMETER_MM = 55;
const WOOD_RING_DIAMETER_PX = WOOD_RING_DIAMETER_MM * MM;
const WOOD_RING_WORKSPACE_SCALE = 1.15;
const WORKSPACE_DISPLAY_SCALE = 1.43;
const WORKSPACE_PADDING_PX = 20;
const WOOD_RING_OVERLAP_RATIO = 0.74;
const WOOD_RING_OVERLAP_PX = WOOD_RING_DIAMETER_PX * WOOD_RING_OVERLAP_RATIO;

// Le support reste en diagonale, derrière le gabarit circulaire.
const WOOD_RING_LEFT_REL_PX = RING_OUTER_DIAMETER_PX - WOOD_RING_OVERLAP_PX;
const WOOD_RING_TOP_REL_PX = -(WOOD_RING_DIAMETER_PX - WOOD_RING_OVERLAP_PX);

const CONTENT_MIN_X_PX = Math.min(0, WOOD_RING_LEFT_REL_PX);
const CONTENT_MIN_Y_PX = Math.min(0, WOOD_RING_TOP_REL_PX);
const CONTENT_MAX_X_PX = Math.max(
  RING_OUTER_DIAMETER_PX,
  WOOD_RING_LEFT_REL_PX + WOOD_RING_DIAMETER_PX,
);
const CONTENT_MAX_Y_PX = Math.max(
  RING_OUTER_DIAMETER_PX,
  WOOD_RING_TOP_REL_PX + WOOD_RING_DIAMETER_PX,
);

const CONTENT_WIDTH_PX = CONTENT_MAX_X_PX - CONTENT_MIN_X_PX;
const CONTENT_HEIGHT_PX = CONTENT_MAX_Y_PX - CONTENT_MIN_Y_PX;

const MAIN_RING_LEFT_PX = WORKSPACE_PADDING_PX - CONTENT_MIN_X_PX;
const MAIN_RING_TOP_PX = WORKSPACE_PADDING_PX - CONTENT_MIN_Y_PX;

const MAIN_RING_CENTER_X = MAIN_RING_LEFT_PX + RING_OUTER_RADIUS_PX;
const MAIN_RING_CENTER_Y = MAIN_RING_TOP_PX + RING_OUTER_RADIUS_PX;
const WOOD_RING_LEFT_PX = MAIN_RING_LEFT_PX + WOOD_RING_LEFT_REL_PX;
const WOOD_RING_TOP_PX = MAIN_RING_TOP_PX + WOOD_RING_TOP_REL_PX;
const LETTER_BASE_ROTATION_DEG = 0;
const FORMES_BASE_ROTATION_DEG = 90;
const LENTILLE_ROTATION_CORRECTION_DEG = -90;

// Longueur maximale de fil disponible sur la trajectoire médiane du cercle.
export const TEMPLATE_INNER_HEIGHT_PX = 2 * Math.PI * RING_MEDIAN_RADIUS_PX;
export const TEMPLATE_INNER_HEIGHT_MM = TEMPLATE_INNER_HEIGHT_PX / MM;
export const BEAD_STACK_OVERLAP_PX = 0;

export const NATURAL_HEIGHT = CONTENT_HEIGHT_PX + WORKSPACE_PADDING_PX * 2;
export const NATURAL_WIDTH = CONTENT_WIDTH_PX + WORKSPACE_PADDING_PX * 2;

export type CompositionBead = {
  id: string;
  family: string;
  shape?: SiliconeShape;
  material?: BeadMaterial;
  variantId?: string;
  colorId?: string;
  size: number; // mm
  topAnchorOffsetMm?: number;
  bottomAnchorOffsetMm?: number;
  imageAspectRatio?: number;
  generatedByName?: boolean;
  hex?: string;
  color?: string;
  image?: ImageSourcePropType;
  label?: string;
  isLetterSeparator?: boolean;
  widthMm?: number;
  heightMm?: number;
};

type Props = {
  composition: CompositionBead[];
  availableWidth?: number;
  availableHeight?: number;
  onBeadPress?: (beadId: string) => void;
  selectedBeadId?: string | null;
  showWoodRing?: boolean;
  woodRingImage?: ImageSourcePropType;
  woodRingWidthMm?: number;
  woodRingHeightMm?: number;
  woodRingRotationDeg?: number;
  woodRingVariantId?: string;
  clipModel?: ClipModel;
  showEngravingPreview?: boolean;
  engravingPreviewText?: string;
};

type CircularPlacement = {
  beadId: string;
  x: number;
  y: number;
  angleRad: number;
  tangentDeg: number;
  spanRad: number;
};

export type CircularTrajectory = {
  centerX: number;
  centerY: number;
  radiusPx: number;
  startAngleRad: number;
  direction: "clockwise" | "counterclockwise";
  maxSweepRad?: number;
};

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

const getBeadConsumedLengthPx = (bead: CompositionBead) => {
  const siliconeLentilleHeightMm =
    bead.family === "perles-silicone" && bead.shape === "lentille"
      ? (bead.heightMm ?? 5)
      : bead.size;
  const anchorReductionMm = (bead.topAnchorOffsetMm ?? 0) + (bead.bottomAnchorOffsetMm ?? 0);
  return Math.max(0, siliconeLentilleHeightMm - anchorReductionMm) * MM;
};

// Deux perles se touchent quand la distance entre centres est égale à la somme des rayons.
const computeAngularStepForTouch = (
  previousDiameterPx: number,
  nextDiameterPx: number,
  radiusPx: number,
) => {
  const minCenterDistance = (previousDiameterPx + nextDiameterPx) / 2;
  const ratio = clamp(minCenterDistance / (2 * radiusPx), -1, 1);
  return 2 * Math.asin(ratio);
};

export const computeCircularPlacements = (composition: CompositionBead[]): CircularPlacement[] => {
  const defaultTrajectory: CircularTrajectory = {
    centerX: MAIN_RING_CENTER_X,
    centerY: MAIN_RING_CENTER_Y,
    radiusPx: RING_MEDIAN_RADIUS_PX,
    startAngleRad: -Math.PI / 2,
    direction: "clockwise",
  };
  return computeCircularPlacementsOnTrajectory(composition, defaultTrajectory).placements;
};

export const computeCircularPlacementsOnTrajectory = (
  composition: CompositionBead[],
  trajectory: CircularTrajectory,
): { placements: CircularPlacement[]; totalSweepRad: number; overflow: boolean } => {
  if (!composition.length) {
    return { placements: [], totalSweepRad: 0, overflow: false };
  }

  const placements: CircularPlacement[] = [];
  const diameters = composition.map(getBeadConsumedLengthPx);
  const directionSign = trajectory.direction === "clockwise" ? 1 : -1;
  let totalSweepRad = 0;
  let currentAngle = trajectory.startAngleRad;

  for (let index = 0; index < composition.length; index += 1) {
    const bead = composition[index];
    const beadDiameter = diameters[index];
    const tangentDeg = ((currentAngle + (directionSign * Math.PI) / 2) * 180) / Math.PI;
    const x = trajectory.centerX + trajectory.radiusPx * Math.cos(currentAngle);
    const y = trajectory.centerY + trajectory.radiusPx * Math.sin(currentAngle);

    placements.push({
      beadId: bead.id,
      x,
      y,
      angleRad: currentAngle,
      tangentDeg,
      spanRad: beadDiameter / trajectory.radiusPx,
    });

    const nextDiameter = diameters[index + 1];
    if (typeof nextDiameter === "number") {
      const delta = computeAngularStepForTouch(beadDiameter, nextDiameter, trajectory.radiusPx);
      totalSweepRad += delta;
      currentAngle += directionSign * delta;
    }
  }

  const overflow =
    typeof trajectory.maxSweepRad === "number" && totalSweepRad > trajectory.maxSweepRad;

  return { placements, totalSweepRad, overflow };
};

export default function Workspace({
  composition,
  availableWidth,
  availableHeight,
  onBeadPress,
  selectedBeadId,
  showWoodRing = true,
  woodRingImage = DEFAULT_GROSSE_FORME_VARIANT.image,
  woodRingWidthMm = DEFAULT_GROSSE_FORME_VARIANT.widthMm,
  woodRingHeightMm = DEFAULT_GROSSE_FORME_VARIANT.heightMm,
  woodRingRotationDeg = DEFAULT_GROSSE_FORME_VARIANT.rotationDeg ?? 0,
  woodRingVariantId = DEFAULT_GROSSE_FORME_VARIANT.id,
  showEngravingPreview = false,
  engravingPreviewText = "Votre prénom",
}: Props) {
  const woodRingWidthPx = woodRingWidthMm * MM * WOOD_RING_WORKSPACE_SCALE;
  const woodRingHeightPx = woodRingHeightMm * MM * WOOD_RING_WORKSPACE_SCALE;
  const woodRingOverlapPx = Math.min(woodRingWidthPx, woodRingHeightPx) * WOOD_RING_OVERLAP_RATIO;
  const woodRingLeftRelPx = RING_OUTER_DIAMETER_PX - woodRingOverlapPx;
  const woodRingTopRelPx = -(woodRingHeightPx - woodRingOverlapPx);
  const contentMinX = Math.min(0, woodRingLeftRelPx);
  const contentMinY = Math.min(0, woodRingTopRelPx);
  const contentMaxX = Math.max(RING_OUTER_DIAMETER_PX, woodRingLeftRelPx + woodRingWidthPx);
  const contentMaxY = Math.max(RING_OUTER_DIAMETER_PX, woodRingTopRelPx + woodRingHeightPx);
  const contentWidthPx = contentMaxX - contentMinX;
  const contentHeightPx = contentMaxY - contentMinY;
  const workspaceWidthPx = contentWidthPx + WORKSPACE_PADDING_PX * 2;
  const workspaceHeightPx = contentHeightPx + WORKSPACE_PADDING_PX * 2;
  const mainRingLeftPx = WORKSPACE_PADDING_PX - contentMinX;
  const mainRingTopPx = WORKSPACE_PADDING_PX - contentMinY;
  const mainRingCenterX = mainRingLeftPx + RING_OUTER_RADIUS_PX;
  const mainRingCenterY = mainRingTopPx + RING_OUTER_RADIUS_PX;
  const woodRingLeftPx = mainRingLeftPx + woodRingLeftRelPx;
  const woodRingTopPx = mainRingTopPx + woodRingTopRelPx;
  const woodRingVisualRotationDeg = -14 + woodRingRotationDeg + (woodRingVariantId === "grosse-forme-lune-60" ? 20 : 0);
  const woodRingVisualOffsetX =
    woodRingVariantId === "grosse-forme-feuille-80x68" ? woodRingWidthPx * 0.2 : 0;

  const scale = useMemo(() => {
    const sH = availableHeight && availableHeight > 0 ? availableHeight / workspaceHeightPx : 1;
    const sW = availableWidth && availableWidth > 0 ? availableWidth / workspaceWidthPx : 1;
    return Math.min(1, sH, sW);
  }, [availableHeight, availableWidth, workspaceHeightPx, workspaceWidthPx]);
  const displayScale = scale * WORKSPACE_DISPLAY_SCALE;

  const placements = useMemo(() => {
    const defaultTrajectory: CircularTrajectory = {
      centerX: mainRingCenterX,
      centerY: mainRingCenterY,
      radiusPx: RING_MEDIAN_RADIUS_PX,
      startAngleRad: -Math.PI / 2,
      direction: "clockwise",
    };
    return computeCircularPlacementsOnTrajectory(composition, defaultTrajectory).placements;
  }, [composition, mainRingCenterX, mainRingCenterY]);
  const placementByBeadId = useMemo(
    () => new Map(placements.map((placement) => [placement.beadId, placement])),
    [placements],
  );

  return (
    <View
      style={[
        styles.workspace,
        { width: workspaceWidthPx * displayScale, height: workspaceHeightPx * displayScale },
      ]}
      testID="workspace"
    >
      <View
        style={[
          styles.workspaceScene,
          { width: workspaceWidthPx, height: workspaceHeightPx, transform: [{ scale: displayScale }] },
        ]}
      >
        <Svg
          style={[
            styles.ringOuter,
            {
              left: mainRingLeftPx,
              top: mainRingTopPx,
            },
          ]}
          width={RING_OUTER_RADIUS_PX * 2}
          height={RING_OUTER_RADIUS_PX * 2}
          viewBox={`0 0 ${RING_OUTER_RADIUS_PX * 2} ${RING_OUTER_RADIUS_PX * 2}`}
        >
          <Defs>
            <Mask id="ring-hole-mask">
              <Rect width="100%" height="100%" fill="#ffffff" />
              <Circle
                cx={RING_OUTER_RADIUS_PX}
                cy={RING_OUTER_RADIUS_PX}
                r={RING_INNER_RADIUS_PX}
                fill="#000000"
              />
            </Mask>
          </Defs>
          <Circle
            cx={RING_OUTER_RADIUS_PX}
            cy={RING_OUTER_RADIUS_PX}
            r={RING_OUTER_RADIUS_PX - 1.5}
            fill="#f4ebe0"
            stroke="#d4a574"
            strokeWidth={3}
            mask="url(#ring-hole-mask)"
          />
        </Svg>

        {showWoodRing ? (
          <Image
            source={woodRingImage}
            style={[
              styles.woodRingVisual,
              {
                left: woodRingLeftPx + woodRingVisualOffsetX,
                top: woodRingTopPx,
                width: woodRingWidthPx,
                height: woodRingHeightPx,
                transform: [{ rotate: `${woodRingVisualRotationDeg}deg` }],
              },
            ]}
            resizeMode="contain"
          />
        ) : null}

        {showWoodRing && showEngravingPreview ? (
          <View
            pointerEvents="none"
            style={[
              styles.woodRingEngravingLayer,
              {
                left: woodRingLeftPx + woodRingVisualOffsetX,
                top: woodRingTopPx,
                width: woodRingWidthPx,
                height: woodRingHeightPx,
                transform: [{ rotate: `${woodRingVisualRotationDeg}deg` }],
              },
            ]}
          >
            <Text numberOfLines={2} style={styles.woodRingEngravingShadow}>
              {engravingPreviewText}
            </Text>
            <Text numberOfLines={2} style={styles.woodRingEngravingText}>
              {engravingPreviewText}
            </Text>
          </View>
        ) : null}

        {composition.map((item) => {
          const placement = placementByBeadId.get(item.id);
          if (!placement) return null;

          const px = item.size * MM;
          const isSelected = selectedBeadId === item.id;
          const shape: SiliconeShape = item.shape ?? "ronde";
          const isLetter = item.family === "lettres" && !!item.imageAspectRatio;
          const shouldFollowTangent = true;
          const baseRotationDeg =
            item.family === "lettres"
              ? LETTER_BASE_ROTATION_DEG
              : item.family === "formes"
                ? FORMES_BASE_ROTATION_DEG
                : 0;
          const lentilleRotationCorrectionDeg = shape === "lentille" ? LENTILLE_ROTATION_CORRECTION_DEG : 0;
          const visualRotationDeg =
            baseRotationDeg +
            lentilleRotationCorrectionDeg +
            (shouldFollowTangent ? placement.tangentDeg : 0);
          const letterWidthPx = px;
          const letterHeightPx = isLetter ? px * (item.imageAspectRatio ?? 1) : px;
          const shapeStackHeightPx = px;
          const isSiliconeLentille = item.family === "perles-silicone" && shape === "lentille";
          const explicitShapeWidthPx = item.widthMm ? item.widthMm * MM : undefined;
          const explicitShapeHeightPx = item.heightMm ? item.heightMm * MM : undefined;
          const lentilleForcedWidthPx = isSiliconeLentille ? 7 * 2.2 * MM : undefined;
          const lentilleForcedHeightPx = isSiliconeLentille ? 7 * MM : undefined;
          const dims = isLetter
            ? { width: letterHeightPx, height: letterWidthPx }
            : lentilleForcedWidthPx && lentilleForcedHeightPx
              ? { width: lentilleForcedWidthPx, height: lentilleForcedHeightPx }
              : explicitShapeWidthPx && explicitShapeHeightPx
                ? { width: explicitShapeWidthPx, height: explicitShapeHeightPx }
                : shape === "lentille"
                  ? { width: beadShapeDimensions(shape, px).width, height: shapeStackHeightPx }
                  : beadShapeDimensions(shape, px);

          return (
            <Pressable
              key={item.id}
              testID={`composition-bead-${item.id}`}
              onPress={() => onBeadPress?.(item.id)}
              hitSlop={8}
              pressRetentionOffset={12}
              style={[
                styles.beadAbsolute,
                {
                  width: dims.width,
                  height: dims.height,
                  left: placement.x - dims.width / 2,
                  top: placement.y - dims.height / 2,
                },
              ]}
            >
              <BeadShape
                shape={shape}
                material={item.material}
                size={px}
                hex={item.hex ?? item.color ?? "#ddd"}
                image={item.image}
                label={item.label}
                widthMm={item.widthMm}
                heightMm={item.heightMm}
                rotationDeg={visualRotationDeg}
                renderWidthPx={
                  isLetter
                    ? letterWidthPx
                    : (lentilleForcedWidthPx ?? explicitShapeWidthPx)
                }
                renderHeightPx={
                  isLetter
                    ? letterHeightPx
                    : (lentilleForcedHeightPx ?? explicitShapeHeightPx)
                }
              />
              {isSelected && <View style={styles.beadSelectedRing} pointerEvents="none" />}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  workspace: {
    justifyContent: "center",
    alignItems: "center",
  },
  workspaceScene: {
    position: "relative",
    justifyContent: "center",
    alignItems: "flex-start",
  },
  ringOuter: {
    position: "absolute",
    width: RING_OUTER_RADIUS_PX * 2,
    height: RING_OUTER_RADIUS_PX * 2,
    zIndex: 1,
  },
  woodRingVisual: {
    position: "absolute",
    zIndex: 0,
  },
  woodRingEngravingLayer: {
    position: "absolute",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 10,
    zIndex: 0,
  },
  woodRingEngravingShadow: {
    position: "absolute",
    color: "rgba(255, 255, 255, 0.38)",
    fontSize: 8,
    fontWeight: "600",
    letterSpacing: 0.35,
    textAlign: "center",
    transform: [{ translateY: 0.5 }],
  },
  woodRingEngravingText: {
    color: "rgba(94, 67, 47, 0.72)",
    fontSize: 8,
    fontWeight: "600",
    letterSpacing: 0.35,
    textAlign: "center",
  },
  beadAbsolute: {
    position: "absolute",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 2,
  },
  beadSelectedRing: {
    position: "absolute",
    top: -3,
    left: -3,
    right: -3,
    bottom: -3,
    borderRadius: 1000,
    borderWidth: 2.5,
    borderColor: "#d4a574",
  },
});
