import { Image, ImageSourcePropType } from "react-native";
import type { SiliconeShape } from "./silicone-colors";

export type FormeVariant = {
  id: string;
  label: string;
  shape: SiliconeShape;
  size: number;
  widthMm?: number;
  heightMm?: number;
  topAnchorOffsetMm?: number;
  bottomAnchorOffsetMm?: number;
  image: ImageSourcePropType;
};

export const FORMES_VARIANTS: FormeVariant[] = [
  {
    id: "forme-renard",
    label: "Renard",
    shape: "ronde",
    size: 26,
    topAnchorOffsetMm: 4,
    image: require("../../assets/images/formes/renard (1).png"),
  },
  {
    id: "forme-lapin",
    label: "Lapin",
    shape: "ronde",
    size: 21,
    image: require("../../assets/images/formes/lapin.png"),
  },
  {
    id: "forme-elephant",
    label: "Éléphant",
    shape: "ronde",
    size: 21,
    image: require("../../assets/images/formes/elephant.png"),
  },
  {
    id: "forme-arc-en-ciel",
    label: "Arc-en-ciel",
    shape: "ronde",
    size: 20,
    widthMm: 28.2,
    heightMm: 20,
    image: require("../../assets/images/formes/arc-en-ciel.png"),
  },
  {
    id: "forme-perlemontagne",
    label: "Perle montagne",
    shape: "ronde",
    size: 20,
    image: require("../../assets/images/formes/perlemontagne.png"),
  },
  {
    id: "forme-perleetoile",
    label: "Perle étoile",
    shape: "ronde",
    size: 20,
    image: require("../../assets/images/formes/perleetoile.png"),
  },
  {
    id: "forme-perlearcenciel",
    label: "Perle arc-en-ciel",
    shape: "ronde",
    size: 20,
    image: require("../../assets/images/formes/perlearcenciel.png"),
  },
  {
    id: "forme-oiseau",
    label: "Oiseau",
    shape: "ronde",
    size: 18,
    widthMm: 27.1,
    heightMm: 18,
    image: require("../../assets/images/formes/oiseau.png"),
  },
  {
    id: "forme-hibou",
    label: "Hibou",
    shape: "ronde",
    size: 23,
    widthMm: 21,
    heightMm: 23,
    image: require("../../assets/images/formes/hibou.png"),
  },
  {
    id: "forme-nuage",
    label: "Nuage",
    shape: "ronde",
    size: 20,
    widthMm: 34,
    heightMm: 20,
    image: require("../../assets/images/formes/nuage.png"),
  },
  {
    id: "forme-etoile",
    label: "Étoile",
    shape: "ronde",
    size: 22,
    image: require("../../assets/images/formes/etoile.png"),
  },
  {
    id: "forme-paquerette-blanc-30",
    label: "Pâquerette blanc",
    shape: "ronde",
    size: 30,
    widthMm: 30,
    heightMm: 30,
    image: require("../../assets/images/formes/paquerette blanc 30mm.png"),
  },
  {
    id: "forme-paquerette-rose-quartz-30",
    label: "Pâquerette rose quartz",
    shape: "ronde",
    size: 30,
    widthMm: 30,
    heightMm: 30,
    image: require("../../assets/images/formes/paquerette rose quartz 30mm.png"),
  },
];

export const getFormeVariantById = (id: string) =>
  FORMES_VARIANTS.find((variant) => variant.id === id);

export const getFormeDimensionsByVariantId = (id: string, targetHeightMm?: number) => {
  const variant = getFormeVariantById(id);
  if (!variant) return null;

  if (variant.widthMm && variant.heightMm) {
    if (!targetHeightMm) {
      return { width: variant.widthMm, height: variant.heightMm };
    }
    const ratio = variant.widthMm / Math.max(0.001, variant.heightMm);
    return { width: ratio * targetHeightMm, height: targetHeightMm };
  }

  const height = targetHeightMm ?? variant.heightMm ?? variant.size;
  const resolveAssetSource = (Image as unknown as {
    resolveAssetSource?: (asset: ImageSourcePropType) => { width?: number; height?: number } | null;
  }).resolveAssetSource;
  if (typeof resolveAssetSource !== "function") {
    return { width: height, height };
  }

  let resolved: { width?: number; height?: number } | null = null;
  try {
    resolved = resolveAssetSource(variant.image);
  } catch {
    return { width: height, height };
  }
  const sourceWidth = resolved?.width ?? 0;
  const sourceHeight = resolved?.height ?? 0;

  if (!sourceWidth || !sourceHeight) {
    return { width: height, height };
  }

  return {
    width: (sourceWidth / sourceHeight) * height,
    height,
  };
};
