import { ImageSourcePropType } from "react-native";

export type GrosseFormeVariant = {
  id: string;
  label: string;
  material: "wood" | "silicone";
  supportsEngraving: boolean;
  widthMm: number;
  heightMm: number;
  image: ImageSourcePropType;
  rotationDeg?: number;
};

export const GROSSES_FORMES_VARIANTS: GrosseFormeVariant[] = [
  {
    id: "grosse-forme-anneau-55",
    label: "Anneau bois 55 mm",
    material: "wood",
    supportsEngraving: true,
    widthMm: 55,
    heightMm: 55,
    image: require("../../assets/images/support bois/anneau.png"),
  },
  {
    id: "grosse-forme-etoile-55",
    label: "Étoile bois 55 mm",
    material: "wood",
    supportsEngraving: true,
    widthMm: 55,
    heightMm: 55,
    image: require("../../assets/images/support bois/etoile.png"),
  },
  {
    id: "grosse-forme-lune-60",
    label: "Lune bois 60 mm",
    material: "wood",
    supportsEngraving: true,
    widthMm: 60,
    heightMm: 60,
    image: require("../../assets/images/support bois/lune.png"),
    rotationDeg: 90,
  },
  {
    id: "grosse-forme-feuille-80x68",
    label: "Feuille bois 80 x 68 mm",
    material: "wood",
    supportsEngraving: true,
    widthMm: 80,
    heightMm: 68,
    image: require("../../assets/images/support bois/feuille.png"),
    rotationDeg: 70,
  },
  {
    id: "grosse-forme-lapin-70x68",
    label: "Lapin bois 70 x 68 mm",
    material: "wood",
    supportsEngraving: true,
    widthMm: 70,
    heightMm: 68,
    image: require("../../assets/images/support bois/lapin.png"),
  },
  {
    id: "grosse-forme-elephant-60x70",
    label: "Éléphant bois 60 x 70 mm",
    material: "wood",
    supportsEngraving: true,
    widthMm: 60,
    heightMm: 70,
    image: require("../../assets/images/support bois/elephant.png"),
    rotationDeg: -20,
  },
  {
    id: "support-silicone-anneau-argan-80",
    label: "Anneau silicone Argan 80 mm",
    material: "silicone",
    supportsEngraving: false,
    widthMm: 80,
    heightMm: 80,
    image: require("../../assets/images/Support silicone/Anneau silicone Argan 80mm.png"),
  },
  {
    id: "support-silicone-anneau-brique-80",
    label: "Anneau silicone Brique 80 mm",
    material: "silicone",
    supportsEngraving: false,
    widthMm: 80,
    heightMm: 80,
    image: require("../../assets/images/Support silicone/Anneau silicone Brique 80mm.png"),
  },
  {
    id: "support-silicone-anneau-marsala-80",
    label: "Anneau silicone Marsala 80 mm",
    material: "silicone",
    supportsEngraving: false,
    widthMm: 80,
    heightMm: 80,
    image: require("../../assets/images/Support silicone/Anneau silicone Marsala 80mm.png"),
  },
  {
    id: "support-silicone-hibou-argan-80x90",
    label: "Hibou silicone Argan 80 x 90 mm",
    material: "silicone",
    supportsEngraving: false,
    widthMm: 80,
    heightMm: 90,
    image: require("../../assets/images/Support silicone/Hibou Argan 80x90mm.png"),
  },
  {
    id: "support-silicone-hibou-brique-80x90",
    label: "Hibou silicone Brique 80 x 90 mm",
    material: "silicone",
    supportsEngraving: false,
    widthMm: 80,
    heightMm: 90,
    image: require("../../assets/images/Support silicone/Hibou Brique 80x90mm.png"),
  },
  {
    id: "support-silicone-hibou-marsala-80x90",
    label: "Hibou silicone Marsala 80 x 90 mm",
    material: "silicone",
    supportsEngraving: false,
    widthMm: 80,
    heightMm: 90,
    image: require("../../assets/images/Support silicone/Hibou Marsala 80x90mm.png"),
  },
  {
    id: "support-silicone-voiture-brume-bleu-90x75",
    label: "Voiture silicone Brume Bleu 90 x 75 mm",
    material: "silicone",
    supportsEngraving: false,
    widthMm: 90,
    heightMm: 75,
    image: require("../../assets/images/Support silicone/Voiture Brume Bleu 90x75mm.png"),
  },
  {
    id: "support-silicone-voiture-rouge-brique-90x75",
    label: "Voiture silicone Rouge Brique 90 x 75 mm",
    material: "silicone",
    supportsEngraving: false,
    widthMm: 90,
    heightMm: 75,
    image: require("../../assets/images/Support silicone/Voiture Rouge Brique 90x75mm.png"),
  },
];

export const DEFAULT_GROSSE_FORME_VARIANT = GROSSES_FORMES_VARIANTS[0];

export const getGrosseFormeVariantById = (id: string) =>
  GROSSES_FORMES_VARIANTS.find((variant) => variant.id === id) ?? null;
