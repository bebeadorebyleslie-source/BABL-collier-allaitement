import { useEffect, useMemo, useState } from "react";
import {
  View,
  StyleSheet,
  Text,
  TextInput,
  Image,
  ImageSourcePropType,
  Pressable,
  Keyboard,
  ScrollView,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";

import Header from "../src/components/Header";
import Workspace, {
  CompositionBead,
  TEMPLATE_INNER_HEIGHT_PX,
} from "../src/components/Workspace";
import Sidebar from "../src/components/Sidebar";
import PerlesSiliconePanel from "../src/components/panels/PerlesSiliconePanel";
import PerlesBoisPanel from "../src/components/panels/PerlesBoisPanel";
import CrochetPanel from "../src/components/panels/CrochetPanel";
import FormesPanel from "../src/components/panels/FormesPanel";
import GrossesFormesPanel from "../src/components/panels/GrossesFormesPanel";
import LettresPanel from "../src/components/panels/LettresPanel";
import BeadActionMenu from "../src/components/BeadActionMenu";

import {
  getColorById,
  SILICONE_VARIANTS,
  getVariantById,
  getSiliconeLentilleImageByColorId,
  getSiliconeHexImageByColorId,
  getSiliconeHexDimensionsByColorId,
} from "../src/data/silicone-colors";
import { WOOD_COLORS, getWoodVariantById } from "../src/data/wood-beads";
import { CROCHET_COLORS, CROCHET_SIZE_MM, CROCHET_VARIANT_ID } from "../src/data/crochet-beads";
import { getFormeDimensionsByVariantId, getFormeVariantById } from "../src/data/formes-beads";
import { getGrosseFormeVariantById } from "../src/data/grosses-formes";
import { getLettreVariantById } from "../src/data/lettres-beads";
import { MM } from "../src/constants/sizes";
import { DEFAULT_CLIP_MODEL } from "../src/data/clip-models";

type PanelState = { family: string; mode: "add" | "replace"; beadId?: string } | null;
type PersonalizationMode = "engraving" | "letters" | "none";

const INITIAL_COMPOSITION: CompositionBead[] = [];

const PERLES_SILICONE_ID = "perles-silicone";
const PERLES_BOIS_ID = "perles-bois";
const CROCHET_ID = "crochet";
const FORMES_ID = "formes";
const GROSSES_FORMES_ID = "grosses-formes";
const LETTRES_ID = "lettres";
const MAX_CROCHET_BEADS = 4;

const PERSONALIZATION_OPTIONS: {
  id: PersonalizationMode;
  icon: ImageSourcePropType;
  title: string;
  description: string;
}[] = [
  {
    id: "engraving",
    icon: require("../assets/images/icon1.png"),
    title: "Prénom gravé",
    description: "Le prénom est gravé sur la forme bois sélectionnée.",
  },
  {
    id: "letters",
    icon: require("../assets/images/icon2.png"),
    title: "Prénom en lettres",
    description: "Le prénom est composé avec des perles lettres en bois sur l'attache-tétine.",
  },
  {
    id: "none",
    icon: require("../assets/images/icon3.png"),
    title: "Sans prénom",
    description: "Une création épurée, sans personnalisation du prénom.",
  },
];

const WELCOME_STEPS: { id: string; number: string; title: string; description: string }[] = [
  {
    id: "support",
    number: "1",
    title: "Choisissez votre support",
    description: "Anneau, étoile, lapin… choisissez la forme qui vous plaît pour commencer.",
  },
  {
    id: "compose",
    number: "2",
    title: "Composez votre anneau",
    description: "Ajoutez vos perles une à une autour de votre support et créez la combinaison qui vous ressemble.",
  },
  {
    id: "personalize",
    number: "3",
    title: "Personnalisez-le",
    description: "Ajoutez un prénom en lettres, ou une gravure lorsque le support le permet.",
  },
];

const normalizeNameToLetters = (value: string): string[] =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[^A-Z]/g, "")
    .split("")
    .slice(0, 12);

type ConfigurationLineItem = {
  id: string;
  text: string;
  note?: string;
};

const REFERENCE_COLUMNS = 3;
const REFERENCE_ROWS = 8;
const REFERENCE_CAPACITY = REFERENCE_COLUMNS * REFERENCE_ROWS;

export default function Index() {
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const isMobileLayout = screenWidth < 768;
  const engravingReferenceHeight = isMobileLayout
    ? Math.max(180, Math.min(430, screenHeight - 430))
    : undefined;
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [panel, setPanel] = useState<PanelState>(null);
  const [cardSize, setCardSize] = useState<{ width: number; height: number } | null>(null);
  const [composition, setComposition] = useState<CompositionBead[]>(INITIAL_COMPOSITION);
  const [selectedBeadId, setSelectedBeadId] = useState<string | null>(null);
  const [selectedGrosseFormeId, setSelectedGrosseFormeId] = useState<string | null>(null);
  const [personalizationMode, setPersonalizationMode] = useState<PersonalizationMode | null>(null);
  const [modeCardsExpanded, setModeCardsExpanded] = useState(false);
  const [engravingName, setEngravingName] = useState("");
  const [engravingPoliceId, setEngravingPoliceId] = useState("1");
  const [lettersName, setLettersName] = useState("");
  const [lettersAppliedName, setLettersAppliedName] = useState("");
  const [lettersValidationError, setLettersValidationError] = useState<string | null>(null);
  const [mobileNameEditorOpen, setMobileNameEditorOpen] = useState(false);
  const [engravingConfirmed, setEngravingConfirmed] = useState(false);
  const [showWelcome, setShowWelcome] = useState(true);

  const clipModel = DEFAULT_CLIP_MODEL;
  const selectedGrosseForme = selectedGrosseFormeId
    ? getGrosseFormeVariantById(selectedGrosseFormeId)
    : null;
  const hasSelectedSupport = selectedGrosseForme !== null;
  const availablePersonalizationOptions = PERSONALIZATION_OPTIONS.filter(
    (option) => option.id !== "engraving" || selectedGrosseForme?.supportsEngraving === true,
  );
  const showEngravingControls =
    hasSelectedSupport &&
    selectedGrosseForme.supportsEngraving &&
    personalizationMode === "engraving" &&
    (!isMobileLayout || mobileNameEditorOpen);
  const showLettersControls = personalizationMode === "letters" && (!isMobileLayout || mobileNameEditorOpen);
  const hideWorkspaceWhileEngravingEditor = isMobileLayout && showEngravingControls;
  const hasChosenPersonalization = personalizationMode !== null;
  const workspaceVerticalOffsetPx =
    isMobileLayout && cardSize ? Math.round(cardSize.height * 0.1) : 0;

  const getBeadConsumedLengthPx = (bead: CompositionBead) => {
    const siliconeLentilleHeightMm =
      bead.family === PERLES_SILICONE_ID && bead.shape === "lentille"
        ? (bead.heightMm ?? 7)
        : bead.size;
    const anchorReductionMm = (bead.topAnchorOffsetMm ?? 0) + (bead.bottomAnchorOffsetMm ?? 0);
    const effectiveSizeMm = Math.max(0, siliconeLentilleHeightMm - anchorReductionMm);
    return effectiveSizeMm * MM;
  };

  const canReplaceWithinLengthLimit = (
    beads: CompositionBead[],
    beadId: string,
    nextSizeMm: number,
    nextTopAnchorOffsetMm?: number,
    nextBottomAnchorOffsetMm?: number,
  ) => {
    const currentBead = beads.find((b) => b.id === beadId);
    if (!currentBead) return false;

    const currentTotalPx = beads.reduce((sum, b) => sum + getBeadConsumedLengthPx(b), 0);
    const currentBeadPx = getBeadConsumedLengthPx(currentBead);
    const nextBeadPx = getBeadConsumedLengthPx({
      ...currentBead,
      size: nextSizeMm,
      topAnchorOffsetMm: nextTopAnchorOffsetMm,
      bottomAnchorOffsetMm: nextBottomAnchorOffsetMm,
    });

    const nextTotalPx = currentTotalPx - currentBeadPx + nextBeadPx;
    return nextTotalPx <= TEMPLATE_INNER_HEIGHT_PX;
  };

  const totalLengthPx = useMemo(
    () => composition.reduce((sum, b) => sum + getBeadConsumedLengthPx(b), 0),
    [composition],
  );
  const selectedBead = useMemo(
    () => composition.find((b) => b.id === selectedBeadId) ?? null,
    [composition, selectedBeadId],
  );
  const selectedBeadSizePx = selectedBead ? getBeadConsumedLengthPx(selectedBead) : 0;
  const hasFormeInComposition = useMemo(
    () => composition.some((bead) => bead.family === FORMES_ID),
    [composition],
  );
  const existingFormeSizePx = useMemo(() => {
    const existingForme = composition.find((bead) => bead.family === FORMES_ID);
    return existingForme ? getBeadConsumedLengthPx(existingForme) : 0;
  }, [composition]);
  const crochetCount = useMemo(
    () => composition.filter((bead) => bead.family === CROCHET_ID).length,
    [composition],
  );
  const remainingLengthPx = useMemo(
    () => Math.max(0, TEMPLATE_INNER_HEIGHT_PX - totalLengthPx),
    [totalLengthPx],
  );

  const isCreationComplete = composition.length > 0;

  const newBeadId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  const buildGeneratedLetterBeads = (nameValue: string): CompositionBead[] => {
    const letters = normalizeNameToLetters(nameValue);
    const generatedLetters: CompositionBead[] = letters
      .map((letter) => getLettreVariantById(`lettre-${letter.toLowerCase()}`))
      .filter((variant): variant is NonNullable<typeof variant> => !!variant)
      .map((variant, index) => ({
        id: `generated-letter-slot-${index}`,
        family: LETTRES_ID,
        shape: variant.shape,
        material: "bois" as const,
        variantId: variant.id,
        colorId: variant.id,
        size: variant.size,
        imageAspectRatio: variant.imageAspectRatio,
        hex: "#d1b48f",
        image: variant.image,
        label: variant.letter,
        generatedByName: true,
      }));

    const lentilleVariant = getWoodVariantById("wd-lentille-7");
    const woodColor = WOOD_COLORS[0];
    if (!lentilleVariant || generatedLetters.length <= 1) {
      return generatedLetters;
    }

    const withSeparators: CompositionBead[] = [];
    generatedLetters.forEach((letterBead, index) => {
      withSeparators.push(letterBead);
      if (index < generatedLetters.length - 1) {
        withSeparators.push({
          id: `generated-letter-separator-${index}`,
          family: PERLES_BOIS_ID,
          shape: lentilleVariant.shape,
          material: "bois",
          variantId: lentilleVariant.id,
          colorId: woodColor.id,
          size: lentilleVariant.size,
          hex: woodColor.hex,
          image: lentilleVariant.image,
          generatedByName: true,
          isLetterSeparator: true,
        });
      }
    });

    return withSeparators;
  };

  const canApplyLettersName = (baseComposition: CompositionBead[], nameValue: string) => {
    const generatedLetters = buildGeneratedLetterBeads(nameValue);
    const baseLengthPx = baseComposition.reduce((sum, bead) => sum + getBeadConsumedLengthPx(bead), 0);
    const lettersLengthPx = generatedLetters.reduce((sum, bead) => sum + getBeadConsumedLengthPx(bead), 0);
    return baseLengthPx + lettersLengthPx <= TEMPLATE_INNER_HEIGHT_PX;
  };

  const syncGeneratedLetters = (currentComposition: CompositionBead[], nameValue: string) => {
    const generatedLetters = buildGeneratedLetterBeads(nameValue);
    const firstGeneratedIndex = currentComposition.findIndex((bead) => bead.generatedByName);
    const insertionIndex = firstGeneratedIndex >= 0 ? firstGeneratedIndex : currentComposition.length;
    const withoutGenerated = currentComposition.filter((bead) => !bead.generatedByName);
    const safeIndex = Math.min(insertionIndex, withoutGenerated.length);
    return [
      ...withoutGenerated.slice(0, safeIndex),
      ...generatedLetters,
      ...withoutGenerated.slice(safeIndex),
    ];
  };

  useEffect(() => {
    if (personalizationMode !== "letters") {
      setComposition((prev) => prev.filter((bead) => !bead.generatedByName));
      return;
    }

    setComposition((prev) => {
      return syncGeneratedLetters(prev, lettersAppliedName);
    });
  }, [lettersAppliedName, personalizationMode]);

  useEffect(() => {
    if (!hasChosenPersonalization) return;
    setSelectedBeadId(null);
    setPanel(null);
    setSidebarOpen(false);
  }, [hasChosenPersonalization, personalizationMode]);

  useEffect(() => {
    if (personalizationMode !== "engraving") {
      setEngravingConfirmed(false);
    }
  }, [personalizationMode]);

  useEffect(() => {
    if (selectedGrosseForme?.supportsEngraving !== false || personalizationMode !== "engraving") {
      return;
    }

    setPersonalizationMode(null);
    setEngravingName("");
    setEngravingConfirmed(false);
    setMobileNameEditorOpen(false);
  }, [personalizationMode, selectedGrosseForme?.supportsEngraving]);

  useEffect(() => {
    if (personalizationMode) {
      setModeCardsExpanded(false);
    }
  }, [personalizationMode]);

  useEffect(() => {
    if (!isMobileLayout) {
      setMobileNameEditorOpen(false);
    }
  }, [isMobileLayout]);

  useEffect(() => {
    setComposition((prev) => {
      let changed = false;
      const next = prev.map((bead) => {
        if (
          bead.family === PERLES_SILICONE_ID &&
          bead.shape === "lentille" &&
          (bead.size !== 7 || bead.widthMm !== 15.4 || bead.heightMm !== 7)
        ) {
          changed = true;
          return {
            ...bead,
            size: 7,
            widthMm: 15.4,
            heightMm: 7,
          };
        }
        return bead;
      });
      return changed ? next : prev;
    });
  }, [composition]);

  const handleFamilyOpen = (familyId: string) => {
    if (!hasSelectedSupport) {
      setSidebarOpen(false);
      setPanel({ family: GROSSES_FORMES_ID, mode: "add" });
      return;
    }
    if (familyId === LETTRES_ID) return;
    if (familyId === GROSSES_FORMES_ID) {
      setSidebarOpen(false);
      setPanel({ family: familyId, mode: "add" });
      return;
    }

    if ([PERLES_SILICONE_ID, PERLES_BOIS_ID, CROCHET_ID, FORMES_ID, LETTRES_ID].includes(familyId)) {
      setSidebarOpen(false);

      if (selectedBeadId) {
        setPanel({ family: familyId, mode: "replace", beadId: selectedBeadId });
        return;
      }

      setPanel({ family: familyId, mode: "add" });
    }
  };

  // === Silicone ===
  const handleAddPerleSilicone = (colorId: string, variantId: string) => {
    const color = getColorById(colorId);
    const variant = getVariantById(variantId);
    if (!color || !variant) return;
    const image =
      variant.shape === "lentille"
        ? getSiliconeLentilleImageByColorId(color.id)
        : variant.shape === "hexagone"
          ? getSiliconeHexImageByColorId(color.id) ?? color.image
          : color.image;
    const hexDimensions = variant.shape === "hexagone" ? getSiliconeHexDimensionsByColorId(color.id, 14) : null;
    const lentilleDimensions = variant.shape === "lentille" ? { width: 15.4, height: 7 } : null;
    setComposition((prev) => [
      ...prev,
      {
        id: newBeadId(),
        family: PERLES_SILICONE_ID,
        shape: variant.shape,
        material: "silicone",
        variantId: variant.id,
        colorId: color.id,
        size: variant.size,
        widthMm: hexDimensions?.width ?? lentilleDimensions?.width,
        heightMm: hexDimensions?.height ?? lentilleDimensions?.height,
        hex: color.hex,
        image,
      },
    ]);
  };

  const handleReplacePerleSilicone = (colorId: string, variantId: string) => {
    if (!selectedBeadId) return;
    const color = getColorById(colorId);
    const variant = getVariantById(variantId);
    if (!color || !variant) return;
    const image =
      variant.shape === "lentille"
        ? getSiliconeLentilleImageByColorId(color.id)
        : variant.shape === "hexagone"
          ? getSiliconeHexImageByColorId(color.id) ?? color.image
          : color.image;
    const hexDimensions = variant.shape === "hexagone" ? getSiliconeHexDimensionsByColorId(color.id, 14) : null;
    const lentilleDimensions = variant.shape === "lentille" ? { width: 15.4, height: 7 } : null;
    setComposition((prev) =>
      canReplaceWithinLengthLimit(prev, selectedBeadId, variant.size)
        ? prev.map((b) =>
            b.id === selectedBeadId
              ? {
                  ...b,
                  family: PERLES_SILICONE_ID,
                  shape: variant.shape,
                  material: "silicone",
                  variantId: variant.id,
                  colorId: color.id,
                  size: variant.size,
                  topAnchorOffsetMm: undefined,
                  bottomAnchorOffsetMm: undefined,
                  imageAspectRatio: undefined,
                  widthMm: hexDimensions?.width ?? lentilleDimensions?.width,
                  heightMm: hexDimensions?.height ?? lentilleDimensions?.height,
                  hex: color.hex,
                  image,
                }
              : b,
          )
        : prev,
    );
    setSelectedBeadId(null);
    setPanel(null);
  };

  // === Bois ===
  const handleAddPerleBois = (variantId: string) => {
    const variant = getWoodVariantById(variantId);
    if (!variant) return;
    const wood = WOOD_COLORS[0];
    setComposition((prev) => [
      ...prev,
      {
        id: newBeadId(),
        family: PERLES_BOIS_ID,
        shape: variant.shape,
        material: "bois",
        variantId: variant.id,
        colorId: wood.id,
        size: variant.size,
        hex: wood.hex,
        image: variant.image,
      },
    ]);
  };

  const handleReplacePerleBois = (variantId: string) => {
    if (!selectedBeadId) return;
    const variant = getWoodVariantById(variantId);
    if (!variant) return;
    const wood = WOOD_COLORS[0];
    setComposition((prev) =>
      canReplaceWithinLengthLimit(prev, selectedBeadId, variant.size)
        ? prev.map((b) =>
            b.id === selectedBeadId
              ? {
                  ...b,
                  family: PERLES_BOIS_ID,
                  shape: variant.shape,
                  material: "bois",
                  variantId: variant.id,
                  colorId: wood.id,
                  size: variant.size,
                  topAnchorOffsetMm: undefined,
                  bottomAnchorOffsetMm: undefined,
                  imageAspectRatio: undefined,
                  hex: wood.hex,
                  image: variant.image,
                }
              : b,
          )
        : prev,
    );
    setSelectedBeadId(null);
    setPanel(null);
  };

  // === Formes ===
  const handleAddForme = (variantId: string) => {
    const variant = getFormeVariantById(variantId);
    if (!variant) return;
    const dims = getFormeDimensionsByVariantId(variant.id);
    setComposition((prev) => {
      const formeIndex = prev.findIndex((b) => b.family === FORMES_ID);
      const nextForme = {
        id: formeIndex >= 0 ? prev[formeIndex].id : newBeadId(),
        family: FORMES_ID,
        shape: variant.shape,
        material: "silicone" as const,
        variantId: variant.id,
        colorId: variant.id,
        size: variant.size,
        topAnchorOffsetMm: variant.topAnchorOffsetMm,
        bottomAnchorOffsetMm: variant.bottomAnchorOffsetMm,
        widthMm: dims?.width,
        heightMm: dims?.height,
        hex: "#d4a574",
        image: variant.image,
      };

      if (formeIndex >= 0) {
        return prev.map((bead, index) => (index === formeIndex ? nextForme : bead));
      }

      return [...prev, nextForme];
    });
  };

  const handleReplaceForme = (variantId: string) => {
    if (!selectedBeadId) return;
    const variant = getFormeVariantById(variantId);
    if (!variant) return;
    const dims = getFormeDimensionsByVariantId(variant.id);
    setComposition((prev) =>
      canReplaceWithinLengthLimit(
        prev,
        selectedBeadId,
        variant.size,
        variant.topAnchorOffsetMm,
        variant.bottomAnchorOffsetMm,
      )
        ? prev.map((b) =>
            b.id === selectedBeadId
              ? {
                  ...b,
                  family: FORMES_ID,
                  shape: variant.shape,
                  material: "silicone",
                  variantId: variant.id,
                  colorId: variant.id,
                  size: variant.size,
                  topAnchorOffsetMm: variant.topAnchorOffsetMm,
                  bottomAnchorOffsetMm: variant.bottomAnchorOffsetMm,
                  imageAspectRatio: undefined,
                  widthMm: dims?.width,
                  heightMm: dims?.height,
                  hex: "#d4a574",
                  image: variant.image,
                }
              : b,
          )
        : prev,
    );
    setSelectedBeadId(null);
    setPanel(null);
  };

  // === Lettres ===
  const handleAddLettre = (variantId: string) => {
    const variant = getLettreVariantById(variantId);
    if (!variant) return;
    setComposition((prev) => [
      ...prev,
      {
        id: newBeadId(),
        family: LETTRES_ID,
        shape: variant.shape,
        material: "silicone",
        variantId: variant.id,
        colorId: variant.id,
        size: variant.size,
        imageAspectRatio: variant.imageAspectRatio,
        hex: variant.hex,
        image: variant.image,
        label: variant.letter,
      },
    ]);
  };

  const handleReplaceLettre = (variantId: string) => {
    if (!selectedBeadId) return;
    const variant = getLettreVariantById(variantId);
    if (!variant) return;
    setComposition((prev) =>
      prev.map((b) =>
        b.id === selectedBeadId
          ? {
              ...b,
              family: LETTRES_ID,
              shape: variant.shape,
              material: "silicone",
              variantId: variant.id,
              colorId: variant.id,
              size: variant.size,
              topAnchorOffsetMm: undefined,
              bottomAnchorOffsetMm: undefined,
              imageAspectRatio: variant.imageAspectRatio,
              hex: variant.hex,
              image: variant.image,
              label: variant.letter,
            }
          : b,
      ),
    );
    setSelectedBeadId(null);
    setPanel(null);
  };

  // === Crochet ===
  const handleAddCrochet = (colorId: string) => {
    const color = CROCHET_COLORS.find((c) => c.id === colorId);
    if (!color) return;
    if (crochetCount >= MAX_CROCHET_BEADS) return;
    setComposition((prev) => [
      ...prev,
      {
        id: newBeadId(),
        family: CROCHET_ID,
        shape: "ronde",
        material: "crochet",
        variantId: CROCHET_VARIANT_ID,
        colorId: color.id,
        size: CROCHET_SIZE_MM,
        hex: color.hex,
        image: color.image,
      },
    ]);
  };

  const handleReplaceCrochet = (colorId: string) => {
    if (!selectedBeadId) return;
    const color = CROCHET_COLORS.find((c) => c.id === colorId);
    if (!color) return;
    setComposition((prev) =>
      (() => {
        const selected = prev.find((b) => b.id === selectedBeadId);
        const currentCrochetCount = prev.filter((b) => b.family === CROCHET_ID).length;
        const replacingCrochet = selected?.family === CROCHET_ID;
        const canUseCrochet = replacingCrochet || currentCrochetCount < MAX_CROCHET_BEADS;
        if (!canUseCrochet) return prev;
        return canReplaceWithinLengthLimit(prev, selectedBeadId, CROCHET_SIZE_MM)
        ? prev.map((b) =>
            b.id === selectedBeadId
              ? {
                  ...b,
                  family: CROCHET_ID,
                  shape: "ronde",
                  material: "crochet",
                  variantId: CROCHET_VARIANT_ID,
                  colorId: color.id,
                  size: CROCHET_SIZE_MM,
                  topAnchorOffsetMm: undefined,
                  bottomAnchorOffsetMm: undefined,
                  imageAspectRatio: undefined,
                  hex: color.hex,
                  image: color.image,
                }
              : b,
          )
        : prev;
      })(),
    );
    setSelectedBeadId(null);
    setPanel(null);
  };

  const handleBeadTap = (beadId: string) => {
    setSelectedBeadId(beadId);
  };

  const handleDeleteSelectedBead = () => {
    if (!selectedBeadId) return;
    if (selectedBead?.isLetterSeparator && selectedBead.generatedByName) return;
    setComposition((prev) => prev.filter((b) => b.id !== selectedBeadId));
    setSelectedBeadId(null);
  };

  const handleDuplicateSelectedBead = () => {
    if (!selectedBead) return;
    if (selectedBead.isLetterSeparator && selectedBead.generatedByName) return;
    if (selectedBead.family === FORMES_ID) return;
    if (selectedBead.family === CROCHET_ID && crochetCount >= MAX_CROCHET_BEADS) return;
    if (totalLengthPx + selectedBeadSizePx > TEMPLATE_INNER_HEIGHT_PX) return;

    const duplicatedBead: CompositionBead = {
      ...selectedBead,
      id: newBeadId(),
      generatedByName: false,
    };

    setComposition((prev) => {
      const index = prev.findIndex((bead) => bead.id === selectedBead.id);
      if (index < 0) return prev;
      const next = [...prev];
      next.splice(index + 1, 0, duplicatedBead);
      return next;
    });
    setSelectedBeadId(null);
    setPanel(null);
  };

  const moveSelectedBead = (direction: -1 | 1) => {
    if (!selectedBeadId) return;
    if (selectedBead?.isLetterSeparator && selectedBead.generatedByName) return;
    setComposition((prev) => {
      const index = prev.findIndex((b) => b.id === selectedBeadId);
      if (index < 0) return prev;
      const targetIndex = index + direction;
      if (targetIndex < 0 || targetIndex >= prev.length) return prev;
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(targetIndex, 0, item);
      return next;
    });
  };

  const handleReplaceRequest = () => {
    if (!selectedBead) return;
    if (selectedBead.generatedByName) return;
    if ([PERLES_SILICONE_ID, PERLES_BOIS_ID, CROCHET_ID, FORMES_ID, LETTRES_ID].includes(selectedBead.family)) {
      setPanel({ family: selectedBead.family, mode: "replace", beadId: selectedBead.id });
    }
  };

  const isReplaceMode = panel?.mode === "replace";
  const isLockedLetterSeparator = !!selectedBead?.isLetterSeparator && !!selectedBead?.generatedByName;
  const menuVisible = !!selectedBead && !panel;
  const canDuplicateSelectedBead =
    !!selectedBead &&
    !isLockedLetterSeparator &&
    selectedBead.family !== FORMES_ID &&
    (selectedBead.family !== CROCHET_ID || crochetCount < MAX_CROCHET_BEADS) &&
    totalLengthPx + selectedBeadSizePx <= TEMPLATE_INNER_HEIGHT_PX;
  const showMobileActionBar =
    isMobileLayout &&
    !panel &&
    !showEngravingControls &&
    !showLettersControls;
  const showCreationCaptureBanner =
    isMobileLayout &&
    isCreationComplete &&
    !sidebarOpen &&
    !panel &&
    !selectedBeadId &&
    !showEngravingControls &&
    !showLettersControls;
  const canUseCrochetInCurrentContext = !isReplaceMode
    ? crochetCount < MAX_CROCHET_BEADS
    : (selectedBead?.family === CROCHET_ID) || crochetCount < MAX_CROCHET_BEADS;

  // Bead menu preview info
  const previewName = (() => {
    if (!selectedBead) return undefined;
    if (selectedBead.family === PERLES_BOIS_ID) return WOOD_COLORS[0].name;
    if (selectedBead.family === FORMES_ID) {
      return getFormeVariantById(selectedBead.variantId ?? "")?.label;
    }
    if (selectedBead.family === LETTRES_ID) {
      return getLettreVariantById(selectedBead.variantId ?? "")?.label;
    }
    if (selectedBead.family === CROCHET_ID) {
      const cc = CROCHET_COLORS.find((c) => c.id === selectedBead.colorId);
      return cc?.name;
    }
    const c = getColorById(selectedBead.colorId ?? "");
    return c?.name;
  })();

  const configurationItems = useMemo<ConfigurationLineItem[]>(() => {
    const rawItems: ConfigurationLineItem[] = [];
    const oneDecimalSize = (size: number) => (Number.isInteger(size) ? `${size}` : `${size}`.replace(".", ","));

    if (personalizationMode === "engraving" && engravingName.trim()) {
      rawItems.push({
        id: "engraving",
        text: `${engravingName.trim()} / n°${engravingPoliceId}`,
        note: "Le prénom est gravé sur la forme choisie et positionné de manière harmonieuse et lisible.",
      });
    }

    if (personalizationMode === "letters" && lettersAppliedName.trim()) {
      rawItems.push({
        id: "letters",
        text: normalizeNameToLetters(lettersAppliedName).join("") || lettersAppliedName.trim(),
      });
    }

    composition.forEach((bead) => {
      const siliconeColor = getColorById(bead.colorId ?? "");
      const formeVariant = getFormeVariantById(bead.variantId ?? "");
      const crochetColor = CROCHET_COLORS.find((color) => color.id === bead.colorId);

      const text =
        bead.family === FORMES_ID
          ? formeVariant?.label ?? bead.label ?? "Forme"
          : bead.family === PERLES_SILICONE_ID
            ? `SIL / ${oneDecimalSize(bead.size)} mm / ${siliconeColor?.name ?? "Couleur"}`
            : bead.family === PERLES_BOIS_ID
              ? `BOIS / ${oneDecimalSize(bead.size)} mm`
              : bead.family === CROCHET_ID
                ? `CRO / ${oneDecimalSize(bead.size)} mm / ${crochetColor?.name ?? "Couleur"}`
                : bead.family === LETTRES_ID
                  ? `BOIS / ${oneDecimalSize(bead.size)} mm`
                  : `${oneDecimalSize(bead.size)} mm`;

      rawItems.push({
        id: bead.id,
        text,
      });
    });

    return rawItems;
  }, [composition, engravingName, engravingPoliceId, lettersAppliedName, personalizationMode]);

  const configurationGrid = useMemo(() => {
    const visibleItems = configurationItems.slice(0, REFERENCE_CAPACITY);
    const hiddenCount = Math.max(0, configurationItems.length - visibleItems.length);
    const columns: ConfigurationLineItem[][] = Array.from({ length: REFERENCE_COLUMNS }, () => []);

    visibleItems.forEach((item, index) => {
      const columnIndex = Math.floor(index / REFERENCE_ROWS);
      if (columnIndex < REFERENCE_COLUMNS) {
        columns[columnIndex].push(item);
      }
    });

    return { columns, hiddenCount };
  }, [configurationItems]);

  const handleSelectPersonalizationMode = (mode: PersonalizationMode) => {
    if (!hasSelectedSupport || (mode === "engraving" && !selectedGrosseForme.supportsEngraving)) {
      return;
    }
    setPersonalizationMode(mode);

    if (isMobileLayout) {
      setModeCardsExpanded(false);
      setMobileNameEditorOpen(mode === "engraving" || mode === "letters");
    }
  };

  const handleFinalizeMobileNameInput = (value: string) => {
    if (!isMobileLayout) return;
    if (!value.trim()) return;
    setMobileNameEditorOpen(false);
    setModeCardsExpanded(false);
  };

  const handleValidateEngravingSelection = () => {
    if (!engravingName.trim()) return;
    Keyboard.dismiss();
    setEngravingConfirmed(true);
    setMobileNameEditorOpen(false);
    setModeCardsExpanded(false);
  };

  const handleValidateLettersSelection = () => {
    if (!lettersName.trim()) return;

    const baseComposition = composition.filter((bead) => !bead.generatedByName);
    if (!canApplyLettersName(baseComposition, lettersName)) {
      setLettersValidationError(
        "Cette configuration dépasse la longueur maximale autorisée. Le prénom est trop long pour cette composition. Veuillez retirer quelques perles ou choisir un prénom plus court.",
      );
      return;
    }

    setLettersValidationError(null);
    setLettersAppliedName(lettersName);
    Keyboard.dismiss();
    setMobileNameEditorOpen(false);
    setModeCardsExpanded(false);
  };

  const handleBackToPersonalizationChoices = () => {
    Keyboard.dismiss();
    setMobileNameEditorOpen(false);
    setModeCardsExpanded(true);
    setPersonalizationMode(null);
  };

  // Écran affiché en premier : léger, sans dépendre des ressources du configurateur.
  if (showWelcome) {
    return (
      <View style={styles.root}>
        <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
          <StatusBar style="dark" />
          <Header />
          <ScrollView
            style={styles.welcomeScroll}
            contentContainerStyle={styles.welcomeScrollContent}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.welcomeCard}>
              <Text style={styles.welcomeEyebrow}>✨ Bienvenue dans BABL Studio</Text>
              <Text style={styles.welcomeHeadline}>C’est vous qui créez votre anneau de dentition !</Text>
              <Text style={styles.welcomeParagraph}>
                Commencez par choisir le <Text style={styles.welcomeBold}>support</Text> qui servira de
                base à votre création. Ensuite, composez l’anneau de perles qui viendra tout autour :
                couleurs, matières, formes et personnalisation… c’est vous qui imaginez votre création.
              </Text>

              <Text style={styles.welcomeSectionTitle}>Comment ça marche ?</Text>
              {WELCOME_STEPS.map((step) => (
                <View key={step.id} style={styles.welcomeStepRow}>
                  <View style={styles.welcomeStepBadge}>
                    <Text style={styles.welcomeStepBadgeText}>{step.number}</Text>
                  </View>
                  <View style={styles.welcomeStepTextWrap}>
                    <Text style={styles.welcomeStepTitle}>{step.title}</Text>
                    <Text style={styles.welcomeStepDescription}>{step.description}</Text>
                  </View>
                </View>
              ))}

              <View style={styles.welcomeNoteBox}>
                <Text style={styles.welcomeNoteTitle}>💡 À savoir</Text>
                <Text style={styles.welcomeNoteText}>
                  Vous pourrez toujours revenir sur votre choix et{" "}
                  <Text style={styles.welcomeBold}>changer de support</Text> pendant votre création.
                </Text>
              </View>
            </View>

            <Pressable
              testID="welcome-start-button"
              style={styles.welcomeCta}
              onPress={() => setShowWelcome(false)}
              hitSlop={8}
              pressRetentionOffset={12}
            >
              <Text style={styles.welcomeCtaText}>COMMENCER MA CRÉATION</Text>
            </Pressable>
          </ScrollView>
        </SafeAreaView>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
        <StatusBar style="dark" />

        {hasSelectedSupport ? <Header /> : null}

        {hasSelectedSupport && (!isMobileLayout || modeCardsExpanded) && (
          <View style={[styles.modePanel, isMobileLayout && styles.modePanelMobile]}>
            <Text style={styles.modeTitle}>Souhaitez-vous personnaliser votre attache-tétine avec un prénom ?</Text>
            {modeCardsExpanded ? (
              <View style={styles.modeCardsWrap}>
                {availablePersonalizationOptions.map((option) => {
                  const selected = personalizationMode === option.id;
                  return (
                    <Pressable
                      key={option.id}
                      testID={`personalization-mode-${option.id}`}
                      style={[styles.modeCard, selected && styles.modeCardSelected]}
                      onPress={() => handleSelectPersonalizationMode(option.id)}
                      hitSlop={8}
                      pressRetentionOffset={12}
                    >
                      <Image source={option.icon} style={styles.modeEmoji} resizeMode="contain" />
                      <Text style={[styles.modeCardTitle, selected && styles.modeCardTitleSelected]}>{option.title}</Text>
                      <Text style={styles.modeCardDescription}>{option.description}</Text>
                    </Pressable>
                  );
                })}
              </View>
            ) : (
              !isMobileLayout && (
                <View style={styles.modeCollapsedBar}>
                  <View style={styles.modeCollapsedTextWrap}>
                    <Text style={styles.modeCollapsedLabel}>Mode sélectionné</Text>
                    <Text style={styles.modeCollapsedValue}>
                      {availablePersonalizationOptions.find((option) => option.id === personalizationMode)?.title ?? ""}
                    </Text>
                  </View>
                  <Pressable
                    testID="personalization-mode-change"
                    style={styles.modeCollapsedButton}
                    onPress={() => setModeCardsExpanded(true)}
                    hitSlop={8}
                    pressRetentionOffset={12}
                  >
                    <Text style={styles.modeCollapsedButtonText}>Changer</Text>
                  </Pressable>
                </View>
              )
            )}
          </View>
        )}

        {showEngravingControls && (
          <View style={styles.engravingPanel}>
            <View style={styles.engravingActionsRow}>
              <Pressable
                testID="engraving-back-button"
                style={styles.backToModeButton}
                onPress={handleBackToPersonalizationChoices}
                hitSlop={8}
                pressRetentionOffset={12}
              >
                <Ionicons name="arrow-back" size={16} color="#5a4b3c" />
                <Text style={styles.backToModeButtonText}>Retour</Text>
              </Pressable>

              <Pressable
                testID="engraving-validate-button"
                style={[
                  styles.topValidateButton,
                  !engravingName.trim() && styles.topValidateButtonDisabled,
                ]}
                onPress={handleValidateEngravingSelection}
                disabled={!engravingName.trim()}
                hitSlop={8}
                pressRetentionOffset={12}
              >
                <Text
                  style={[
                    styles.topValidateButtonText,
                    !engravingName.trim() && styles.topValidateButtonTextDisabled,
                  ]}
                >
                  Valider
                </Text>
                <Ionicons
                  name="arrow-forward"
                  size={16}
                  color={!engravingName.trim() ? "#aa9b88" : "#5a4b3c"}
                />
              </Pressable>
            </View>

            <Text style={styles.engravingTitle}>Étape 1 : Choisissez une police d’écriture</Text>
            <View style={[styles.policeSelectorGrid, isMobileLayout && styles.policeSelectorGridMobile]} testID="engraving-police-grid">
              {Array.from({ length: 13 }, (_, index) => {
                const policeId = String(index + 1);
                const selected = engravingPoliceId === policeId;
                return (
                  <Pressable
                    key={policeId}
                    testID={`engraving-police-${policeId}`}
                    style={[styles.policeChip, isMobileLayout && styles.policeChipMobile, selected && styles.policeChipActive]}
                    onPress={() => {
                      setEngravingPoliceId(policeId);
                      if (engravingConfirmed) {
                        setEngravingConfirmed(false);
                      }
                    }}
                    hitSlop={8}
                    pressRetentionOffset={12}
                  >
                    <Text style={[styles.policeChipText, isMobileLayout && styles.policeChipTextMobile, selected && styles.policeChipTextActive]}>
                      {policeId}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={[styles.policeReferenceWrap, isMobileLayout && styles.policeReferenceWrapMobile]}>
              <Image
                source={require("../assets/images/police ecriture.png")}
                style={[
                  styles.policeReferenceImage,
                  isMobileLayout && styles.policeReferenceImageMobile,
                  isMobileLayout && engravingReferenceHeight ? { height: engravingReferenceHeight } : null,
                ]}
                resizeMode="contain"
              />
            </View>

            <Text style={[styles.engravingTitle, { marginTop: 12 }]}>Étape 2 : Saisissez le prénom</Text>
            <TextInput
              testID="engraving-name-input"
              style={styles.engravingInput}
              value={engravingName}
              onChangeText={(value) => {
                setEngravingName(value);
                if (engravingConfirmed) {
                  setEngravingConfirmed(false);
                }
              }}
              onSubmitEditing={(event) => handleFinalizeMobileNameInput(event.nativeEvent.text)}
              onEndEditing={(event) => handleFinalizeMobileNameInput(event.nativeEvent.text)}
              placeholder="Ex: Emma"
              placeholderTextColor="#b6a896"
              autoCorrect={false}
              autoCapitalize="words"
              maxLength={20}
            />
          </View>
        )}

        {hasSelectedSupport && showLettersControls && (
          <View style={styles.engravingPanel}>
            <View style={styles.engravingActionsRow}>
              <Pressable
                testID="letters-back-button"
                style={styles.backToModeButton}
                onPress={handleBackToPersonalizationChoices}
                hitSlop={8}
                pressRetentionOffset={12}
              >
                <Ionicons name="arrow-back" size={16} color="#5a4b3c" />
                <Text style={styles.backToModeButtonText}>Retour</Text>
              </Pressable>

              <Pressable
                testID="letters-validate-button"
                style={[
                  styles.topValidateButton,
                  !lettersName.trim() && styles.topValidateButtonDisabled,
                ]}
                onPress={handleValidateLettersSelection}
                disabled={!lettersName.trim()}
                hitSlop={8}
                pressRetentionOffset={12}
              >
                <Text
                  style={[
                    styles.topValidateButtonText,
                    !lettersName.trim() && styles.topValidateButtonTextDisabled,
                  ]}
                >
                  Valider
                </Text>
                <Ionicons
                  name="arrow-forward"
                  size={16}
                  color={!lettersName.trim() ? "#aa9b88" : "#5a4b3c"}
                />
              </Pressable>
            </View>

            <Text style={styles.engravingTitle}>Prénom en lettres en bois</Text>
            <TextInput
              testID="letters-name-input"
              style={styles.engravingInput}
              value={lettersName}
              onChangeText={(value) => {
                setLettersName(value);
                if (lettersValidationError) {
                  setLettersValidationError(null);
                }
              }}
              onSubmitEditing={(event) => handleFinalizeMobileNameInput(event.nativeEvent.text)}
              onEndEditing={(event) => handleFinalizeMobileNameInput(event.nativeEvent.text)}
              placeholder="Ex: Charlotte"
              placeholderTextColor="#b6a896"
              autoCorrect={false}
              autoCapitalize="words"
              maxLength={20}
            />
            <Text style={styles.lettersHint}>
              Les lettres sont ajoutées après validation, dans la limite de longueur autorisée.
            </Text>
            <Text style={styles.lettersHint}>
              Les lentilles bois entre les lettres sont obligatoires pour garantir l’arrondi de l’anneau.
            </Text>
            {lettersValidationError ? (
              <View style={styles.lettersErrorBox}>
                <Text style={styles.lettersErrorText}>{lettersValidationError}</Text>
              </View>
            ) : null}
          </View>
        )}

        {hasSelectedSupport && !hideWorkspaceWhileEngravingEditor && (
          <View style={[styles.cardWrap, isMobileLayout && styles.cardWrapMobile]}>
            <View
              style={[styles.card, isMobileLayout && styles.cardMobile]}
              testID="workspace-card"
              onLayout={(e) => {
                const { width, height } = e.nativeEvent.layout;
                setCardSize({ width, height });
              }}
            >
              {cardSize && (
                <View style={styles.workspaceScene}>
                  <View style={[styles.workspaceVisualWrap, isMobileLayout && { transform: [{ translateY: workspaceVerticalOffsetPx }] }]}>
                    <Workspace
                      composition={composition}
                      availableWidth={Math.max(160, cardSize.width * 0.56)}
                      availableHeight={cardSize.height - (isMobileLayout ? 24 : 40)}
                      onBeadPress={handleBeadTap}
                      selectedBeadId={selectedBeadId}
                      showWoodRing={!!selectedGrosseForme}
                      woodRingImage={selectedGrosseForme?.image}
                      woodRingWidthMm={selectedGrosseForme?.widthMm}
                      woodRingHeightMm={selectedGrosseForme?.heightMm}
                      woodRingRotationDeg={selectedGrosseForme?.rotationDeg}
                      woodRingVariantId={selectedGrosseForme?.id}
                      clipModel={clipModel}
                      showEngravingPreview={personalizationMode === "engraving"}
                      engravingPreviewText={engravingName.trim() || "Votre prénom"}
                    />
                  </View>

                  <View style={styles.workspaceLegendLayer} pointerEvents="none" testID="live-configuration-panel">
                    {configurationItems.length === 0 ? (
                      <Text style={styles.configurationEmpty}>Ajoutez des éléments pour voir le détail ici.</Text>
                    ) : (
                      <>
                        <View style={styles.configurationGrid}>
                          {configurationGrid.columns.map((column, columnIndex) => (
                            <View key={`configuration-column-${columnIndex}`} style={styles.configurationColumn}>
                              {column.map((item) => (
                                <View key={item.id} style={styles.configurationBlock}>
                                  <Text style={styles.configurationLine} numberOfLines={1} ellipsizeMode="tail">
                                    {item.text}
                                  </Text>
                                  {item.note ? <Text style={styles.configurationNote}>{item.note}</Text> : null}
                                </View>
                              ))}
                            </View>
                          ))}
                        </View>
                        {configurationGrid.hiddenCount > 0 ? (
                          <Text style={styles.configurationOverflow}>
                            +{configurationGrid.hiddenCount} référence(s) non affichée(s)
                          </Text>
                        ) : null}
                      </>
                    )}
                  </View>

                </View>
              )}
            </View>
          </View>
        )}
      </SafeAreaView>

      {hasSelectedSupport && showCreationCaptureBanner ? (
        <View style={styles.creationCaptureBanner} pointerEvents="none" testID="creation-capture-banner">
          <Text style={styles.creationCaptureBannerTitle}>✨ Création terminée ?</Text>
          <Text style={styles.creationCaptureBannerBody}>
            📸 Faites une capture d’écran de votre création, puis envoyez-la-moi afin que je puisse réaliser votre attache-tétine.
          </Text>
        </View>
      ) : null}

      {hasSelectedSupport && showMobileActionBar && (
        <View style={styles.mobileActionBar} pointerEvents="box-none">
          {composition.length === 0 ? (
            <View style={styles.mobileStartHintWrap} pointerEvents="none" testID="mobile-start-hint">
              <View style={styles.mobileStartHintCard}>
                <Text style={styles.mobileStartHintText}>
                  ✨ Pour commencer, choisissez un support, puis ajoutez des perles et un prénom grâce aux onglets ci-dessous.
                </Text>
              </View>
              <Ionicons name="arrow-down-circle-outline" size={20} color="#a3ba9e" />
            </View>
          ) : null}
          <View style={styles.mobileActionBarInner}>
            <Pressable
              style={styles.mobileActionBtn}
              onPress={() => {
                setSidebarOpen(true);
              }}
              testID="mobile-action-perles"
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              pressRetentionOffset={12}
            >
              <Ionicons name="ellipse-outline" size={18} color="#5a4b3c" />
              <Text style={styles.mobileActionText}>Perles</Text>
            </Pressable>
            <Pressable
              style={styles.mobileActionBtn}
              onPress={() => {
                handleFamilyOpen(GROSSES_FORMES_ID);
              }}
              testID="mobile-action-forme"
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              pressRetentionOffset={12}
            >
              <Ionicons name="diamond-outline" size={18} color="#5a4b3c" />
              <Text style={styles.mobileActionText}>Support</Text>
            </Pressable>
            <Pressable
              style={styles.mobileActionBtn}
              onPress={() => {
                setModeCardsExpanded(true);
                if (personalizationMode === "engraving" || personalizationMode === "letters") {
                  setMobileNameEditorOpen(true);
                }
              }}
              testID="mobile-action-prenom"
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              pressRetentionOffset={12}
            >
              <Ionicons name="text" size={18} color="#5a4b3c" />
              <Text style={styles.mobileActionText}>Prénom</Text>
            </Pressable>
          </View>
        </View>
      )}

      <Sidebar
        visible={hasSelectedSupport && sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onFamilyOpen={handleFamilyOpen}
        hiddenFamilyIds={[LETTRES_ID, GROSSES_FORMES_ID]}
        mobileMode={isMobileLayout}
      />

      <GrossesFormesPanel
        visible={!hasSelectedSupport || panel?.family === GROSSES_FORMES_ID}
        initialSelection={!hasSelectedSupport}
        selectedVariantId={selectedGrosseFormeId}
        onClose={() => setPanel(null)}
        onSelectVariant={setSelectedGrosseFormeId}
      />

      <PerlesSiliconePanel
        visible={hasSelectedSupport && panel?.family === PERLES_SILICONE_ID}
        mode={panel?.mode ?? "add"}
        currentLengthPx={totalLengthPx}
        excludeBeadSizePx={isReplaceMode ? selectedBeadSizePx : 0}
        onClose={() => {
          setPanel(null);
          if (isReplaceMode) setSelectedBeadId(null);
        }}
        onAddBead={handleAddPerleSilicone}
        onReplaceBead={handleReplacePerleSilicone}
      />

      <PerlesBoisPanel
        visible={hasSelectedSupport && panel?.family === PERLES_BOIS_ID}
        mode={panel?.mode ?? "add"}
        currentLengthPx={totalLengthPx}
        excludeBeadSizePx={isReplaceMode ? selectedBeadSizePx : 0}
        onClose={() => {
          setPanel(null);
          if (isReplaceMode) setSelectedBeadId(null);
        }}
        onAddBead={handleAddPerleBois}
        onReplaceBead={handleReplacePerleBois}
      />

      <FormesPanel
        visible={hasSelectedSupport && panel?.family === FORMES_ID}
        mode={panel?.mode ?? "add"}
        currentLengthPx={totalLengthPx}
        excludeBeadSizePx={isReplaceMode ? selectedBeadSizePx : 0}
        existingFormeSizePx={existingFormeSizePx}
        hasExistingForme={hasFormeInComposition}
        onClose={() => {
          setPanel(null);
          if (isReplaceMode) setSelectedBeadId(null);
        }}
        onAddBead={handleAddForme}
        onReplaceBead={handleReplaceForme}
      />

      <LettresPanel
        visible={false}
        mode={panel?.mode ?? "add"}
        currentLengthPx={totalLengthPx}
        excludeBeadSizePx={isReplaceMode ? selectedBeadSizePx : 0}
        onClose={() => {
          setPanel(null);
          if (isReplaceMode) setSelectedBeadId(null);
        }}
        onAddBead={handleAddLettre}
        onReplaceBead={handleReplaceLettre}
      />

      <CrochetPanel
        visible={hasSelectedSupport && panel?.family === CROCHET_ID}
        mode={panel?.mode ?? "add"}
        currentLengthPx={totalLengthPx}
        excludeBeadSizePx={isReplaceMode ? selectedBeadSizePx : 0}
        canUseCrochet={canUseCrochetInCurrentContext}
        maxCrochetCount={MAX_CROCHET_BEADS}
        onClose={() => {
          setPanel(null);
          if (isReplaceMode) setSelectedBeadId(null);
        }}
        onAddBead={handleAddCrochet}
        onReplaceBead={handleReplaceCrochet}
      />

      <BeadActionMenu
        visible={hasSelectedSupport && menuVisible}
        bead={
          selectedBead
            ? {
                name: previewName,
                size: selectedBead.size,
                shape: selectedBead.shape,
                material: selectedBead.material,
                image: selectedBead.image,
                hex: selectedBead.hex,
              }
            : null
        }
        onReplace={selectedBead?.family === LETTRES_ID ? undefined : handleReplaceRequest}
        onDuplicate={handleDuplicateSelectedBead}
        canDuplicate={canDuplicateSelectedBead}
        onDelete={handleDeleteSelectedBead}
        canDelete={!isLockedLetterSeparator}
        onMoveUp={selectedBead && !isLockedLetterSeparator ? () => moveSelectedBead(-1) : undefined}
        onMoveDown={selectedBead && !isLockedLetterSeparator ? () => moveSelectedBead(1) : undefined}
        helperText={
          isLockedLetterSeparator
            ? "Cette lentille bois est obligatoire pour garantir l'arrondi de l'anneau."
            : undefined
        }
        onClose={() => setSelectedBeadId(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#fff8f2" },
  safeArea: { flex: 1, backgroundColor: "#fff8f2" },
  welcomeScroll: {
    flex: 1,
  },
  welcomeScrollContent: {
    flexGrow: 1,
    paddingBottom: 24,
  },
  welcomeCard: {
    marginHorizontal: 16,
    marginTop: 8,
    backgroundColor: "#ffffff",
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "#f1e8dc",
    paddingHorizontal: 20,
    paddingVertical: 22,
  },
  welcomeEyebrow: {
    fontSize: 13,
    fontWeight: "700",
    color: "#b48a5c",
    marginBottom: 6,
  },
  welcomeHeadline: {
    fontSize: 19,
    fontWeight: "700",
    color: "#5a4b3c",
    lineHeight: 24,
    marginBottom: 10,
  },
  welcomeParagraph: {
    fontSize: 14,
    lineHeight: 20,
    color: "#7d6a55",
    marginBottom: 18,
  },
  welcomeBold: {
    fontWeight: "700",
    color: "#5a4b3c",
  },
  welcomeSectionTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#5a4b3c",
    marginBottom: 12,
  },
  welcomeStepRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    marginBottom: 14,
  },
  welcomeStepBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: "#f5efe4",
    alignItems: "center",
    justifyContent: "center",
  },
  welcomeStepBadgeText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#5a4b3c",
  },
  welcomeStepTextWrap: {
    flex: 1,
  },
  welcomeStepTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#5a4b3c",
    marginBottom: 2,
  },
  welcomeStepDescription: {
    fontSize: 12,
    lineHeight: 17,
    color: "#8b7a68",
  },
  welcomeNoteBox: {
    marginTop: 4,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#eadfce",
    backgroundColor: "#fff8f2",
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  welcomeNoteTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#5a4b3c",
    marginBottom: 4,
  },
  welcomeNoteText: {
    fontSize: 12,
    lineHeight: 18,
    color: "#7d6a55",
  },
  welcomeCta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#5a4b3c",
    borderRadius: 999,
    paddingVertical: 16,
    marginHorizontal: 16,
    marginTop: 20,
  },
  welcomeCtaText: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "700",
    letterSpacing: 0.4,
  },
  modePanel: {
    marginHorizontal: 16,
    marginTop: 4,
    marginBottom: 4,
  },
  modePanelMobile: {
    marginBottom: 4,
  },
  modeTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#5a4b3c",
    marginBottom: 8,
  },
  modeCardsWrap: {
    flexDirection: "row",
    gap: 6,
  },
  modeCollapsedBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#eadfce",
    backgroundColor: "#fffdf9",
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  modeCollapsedTextWrap: {
    flex: 1,
    paddingRight: 12,
  },
  modeCollapsedLabel: {
    fontSize: 11,
    color: "#8b7a68",
    marginBottom: 2,
  },
  modeCollapsedValue: {
    fontSize: 14,
    fontWeight: "700",
    color: "#5a4b3c",
  },
  modeCollapsedButton: {
    borderRadius: 999,
    backgroundColor: "#f5efe4",
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  modeCollapsedButtonText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#5a4b3c",
  },
  modeCard: {
    flex: 1,
    minHeight: 96,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#eadfce",
    backgroundColor: "#fffdf9",
    paddingVertical: 8,
    paddingHorizontal: 8,
  },
  modeCardSelected: {
    borderColor: "#b48a5c",
    backgroundColor: "#f9ecdc",
    shadowColor: "#8e6a3f",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 2,
  },
  modeEmoji: {
    width: 16,
    height: 16,
    marginBottom: 4,
  },
  modeCardTitle: {
    fontSize: 12,
    fontWeight: "700",
    color: "#6c5946",
    marginBottom: 3,
  },
  modeCardTitleSelected: {
    color: "#4d3926",
  },
  modeCardDescription: {
    fontSize: 10,
    lineHeight: 12,
    color: "#8b7a68",
  },
  engravingPanel: {
    marginHorizontal: 16,
    marginTop: 4,
    marginBottom: 8,
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#f1e8dc",
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  engravingActionsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  backToModeButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: "#f5efe4",
    marginBottom: 8,
  },
  backToModeButtonText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#5a4b3c",
  },
  topValidateButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: "#f5efe4",
  },
  topValidateButtonDisabled: {
    backgroundColor: "#e3d8c8",
  },
  topValidateButtonText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#5a4b3c",
  },
  topValidateButtonTextDisabled: {
    color: "#aa9b88",
  },
  engravingTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#5a4b3c",
    marginBottom: 8,
  },
  engravingInput: {
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#ebdecd",
    backgroundColor: "#fff8f2",
    paddingHorizontal: 12,
    color: "#5a4b3c",
    fontSize: 16,
    fontWeight: "500",
  },
  policeReferenceWrap: {
    marginTop: 12,
    borderRadius: 16,
    backgroundColor: "#fffaf4",
    borderWidth: 1,
    borderColor: "#efe1cf",
    padding: 6,
  },
  policeReferenceWrapMobile: {
    marginTop: 8,
    padding: 4,
    borderRadius: 14,
  },
  policeReferenceImage: {
    width: "100%",
    height: 300,
  },
  policeReferenceImageMobile: {
    height: 430,
  },
  policeSelectorGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginTop: 10,
  },
  policeSelectorGridMobile: {
    flexWrap: "nowrap",
    marginTop: 6,
  },
  policeChip: {
    width: "13.8%",
    aspectRatio: 1,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#eadfce",
    backgroundColor: "#fffaf4",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 6,
  },
  policeChipMobile: {
    width: "7%",
    minWidth: 22,
    maxWidth: 28,
    marginBottom: 0,
    borderRadius: 8,
  },
  policeChipActive: {
    borderColor: "#b48a5c",
    backgroundColor: "#f9ecdc",
  },
  policeChipText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#7d6a55",
  },
  policeChipTextMobile: {
    fontSize: 10,
  },
  policeChipTextActive: {
    color: "#5a4b3c",
  },
  lettersHint: {
    marginTop: 8,
    fontSize: 12,
    color: "#8a7a67",
  },
  lettersErrorBox: {
    marginTop: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#e8c6c6",
    backgroundColor: "#fff4f4",
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  lettersErrorText: {
    fontSize: 12,
    lineHeight: 16,
    color: "#9b3f3f",
    fontWeight: "600",
  },
  cardWrap: { flex: 1, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 16 },
  cardWrapMobile: {
    paddingBottom: 170,
  },
  card: {
    flex: 1,
    backgroundColor: "#ffffff",
    borderRadius: 32,
    paddingVertical: 20,
    paddingHorizontal: 16,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.06,
    shadowRadius: 24,
    elevation: 3,
    position: "relative",
  },
  cardMobile: {
    paddingVertical: 14,
    paddingHorizontal: 12,
  },
  workspaceScene: {
    flex: 1,
    width: "100%",
    position: "relative",
    justifyContent: "center",
    alignItems: "center",
  },
  workspaceVisualWrap: {
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
    zIndex: 1,
  },
  workspaceLegendLayer: {
    position: "absolute",
    left: 8,
    right: 8,
    top: 4,
    minHeight: 88,
    zIndex: 2,
    borderRadius: 10,
    backgroundColor: "rgba(255, 255, 255, 0.86)",
    borderWidth: 1,
    borderColor: "#efe1cf",
    paddingHorizontal: 7,
    paddingVertical: 5,
  },
  configurationEmpty: {
    fontSize: 8,
    color: "#8a7a67",
    lineHeight: 10,
  },
  configurationGrid: {
    width: "100%",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  configurationColumn: {
    width: "32.5%",
  },
  configurationBlock: {
    marginBottom: 1,
    minHeight: 10,
  },
  configurationLine: {
    fontSize: 8,
    lineHeight: 10,
    fontWeight: "600",
    color: "#6f5d4c",
  },
  configurationNote: {
    marginTop: 0,
    fontSize: 7,
    lineHeight: 9,
    fontWeight: "400",
    color: "#9b9184",
  },
  configurationOverflow: {
    marginTop: 0,
    fontSize: 7,
    color: "#9b9184",
    textAlign: "right",
  },
  mobileActionBar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 40,
    paddingHorizontal: 12,
  },
  mobileActionBarInner: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "rgba(255, 255, 255, 0.92)",
    borderWidth: 1,
    borderColor: "#efe1cf",
    borderRadius: 18,
    paddingHorizontal: 10,
    paddingVertical: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
    elevation: 6,
  },
  mobileStartHintWrap: {
    alignItems: "center",
    marginBottom: 8,
  },
  mobileStartHintCard: {
    maxWidth: 300,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#d5e3d1",
    backgroundColor: "rgba(255, 255, 255, 0.96)",
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginBottom: 3,
  },
  mobileStartHintText: {
    fontSize: 11,
    lineHeight: 15,
    textAlign: "center",
    color: "#6f7f6a",
    fontWeight: "500",
  },
  mobileActionBtn: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    paddingVertical: 4,
  },
  mobileActionText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#5a4b3c",
  },
  creationCaptureBanner: {
    position: "absolute",
    left: 12,
    right: 12,
    bottom: 116,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(213, 227, 209, 0.9)",
    backgroundColor: "rgba(255, 255, 255, 0.76)",
    paddingHorizontal: 12,
    paddingVertical: 9,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 4,
    zIndex: 40,
  },
  creationCaptureBannerTitle: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "700",
    color: "#5a4b3c",
    marginBottom: 2,
  },
  creationCaptureBannerBody: {
    fontSize: 11,
    lineHeight: 15,
    color: "#7d6d5d",
    fontWeight: "500",
  },
});
