export type CaptionStyleId =
  | 'standard'
  | 'basic'
  | 'blast'
  | 'blocks'
  | 'loud'
  | 'modern'
  | 'outline'
  | 'ribbon'
  | 'rapid'
  | 'slant'
  | 'stripe'
  | 'bright';

export type CaptionCasing = 'original' | 'uppercase' | 'lowercase' | 'title';
export type CaptionAlignment = 'left' | 'center' | 'right';
export type CaptionFontFamily =
  | 'Inter'
  | 'Montserrat'
  | 'Poppins'
  | 'Anton'
  | 'Oswald'
  | 'Roboto'
  | 'Playfair Display';

export type AnimationMode =
  | 'none'
  | 'word-highlight'
  | 'word-pop'
  | 'word-block'
  | 'rapid-word'
  | 'blast-bounce';

export interface CaptionWord {
  id: string;
  text: string;
  start: number;
  end: number;
}

export interface CaptionSegment {
  id: string;
  start: number;
  end: number;
  text: string;
  words: CaptionWord[];
}

export interface CaptionCustomization {
  styleId: CaptionStyleId;
  customizeColors: boolean;
  primaryColor: string;
  accentColor: string;
  backgroundColor: string;
  fontFamily: CaptionFontFamily;
  fontSize: number; // Relative scale (e.g. 28..76 based on 1080px reference height)
  positionY: number; // Percentage from top (10..92)
  alignment: CaptionAlignment;
  casing: CaptionCasing;
  wordsPerLine: number; // 1..7
  letterSpacing: number; // px (-2..6)
  cornerRadius: number; // px (0..28)
  outlineWidth: number; // px (0..8)
  shadowEnabled: boolean;
}

export interface StylePreset {
  id: CaptionStyleId;
  name: string;
  previewText: 'Ag' | 'AG';
  defaultPrimaryColor: string;
  defaultAccentColor: string;
  defaultBackgroundColor: string;
  defaultFontFamily: CaptionFontFamily;
  defaultCasing: CaptionCasing;
  defaultOutlineWidth: number;
  defaultCornerRadius: number;
  defaultShadowEnabled: boolean;
  animation: AnimationMode;
  skewDeg: number;
  rotateDeg: number;
  fullWidthStripe?: boolean;
  pillPaddingX: number;
  pillPaddingY: number;
}

export const STYLE_PRESETS: StylePreset[] = [
  {
    id: 'standard',
    name: 'Standard',
    previewText: 'Ag',
    defaultPrimaryColor: '#FFFFFF',
    defaultAccentColor: '#FACC15',
    defaultBackgroundColor: 'transparent',
    defaultFontFamily: 'Inter',
    defaultCasing: 'original',
    defaultOutlineWidth: 2,
    defaultCornerRadius: 8,
    defaultShadowEnabled: true,
    animation: 'word-highlight',
    skewDeg: 0,
    rotateDeg: 0,
    pillPaddingX: 12,
    pillPaddingY: 4,
  },
  {
    id: 'basic',
    name: 'Basic',
    previewText: 'Ag',
    defaultPrimaryColor: '#FFFFFF',
    defaultAccentColor: '#E5E7EB',
    defaultBackgroundColor: '#18181B',
    defaultFontFamily: 'Inter',
    defaultCasing: 'original',
    defaultOutlineWidth: 0,
    defaultCornerRadius: 10,
    defaultShadowEnabled: false,
    animation: 'none',
    skewDeg: 0,
    rotateDeg: 0,
    pillPaddingX: 18,
    pillPaddingY: 8,
  },
  {
    id: 'blast',
    name: 'Blast',
    previewText: 'AG',
    defaultPrimaryColor: '#FFFFFF',
    defaultAccentColor: '#93C5FD',
    defaultBackgroundColor: '#1E3A8A',
    defaultFontFamily: 'Montserrat',
    defaultCasing: 'uppercase',
    defaultOutlineWidth: 4,
    defaultCornerRadius: 10,
    defaultShadowEnabled: true,
    animation: 'blast-bounce',
    skewDeg: 0,
    rotateDeg: 0,
    pillPaddingX: 14,
    pillPaddingY: 6,
  },
  {
    id: 'blocks',
    name: 'Blocks',
    previewText: 'AG',
    defaultPrimaryColor: '#FFFFFF',
    defaultAccentColor: '#06B6D4',
    defaultBackgroundColor: '#0891B2',
    defaultFontFamily: 'Montserrat',
    defaultCasing: 'uppercase',
    defaultOutlineWidth: 0,
    defaultCornerRadius: 8,
    defaultShadowEnabled: true,
    animation: 'word-block',
    skewDeg: 0,
    rotateDeg: 0,
    pillPaddingX: 14,
    pillPaddingY: 6,
  },
  {
    id: 'loud',
    name: 'Loud',
    previewText: 'AG',
    defaultPrimaryColor: '#09090B',
    defaultAccentColor: '#16A34A',
    defaultBackgroundColor: '#86EFAC',
    defaultFontFamily: 'Anton',
    defaultCasing: 'uppercase',
    defaultOutlineWidth: 0,
    defaultCornerRadius: 12,
    defaultShadowEnabled: true,
    animation: 'word-pop',
    skewDeg: 0,
    rotateDeg: 0,
    pillPaddingX: 18,
    pillPaddingY: 8,
  },
  {
    id: 'modern',
    name: 'Modern',
    previewText: 'Ag',
    defaultPrimaryColor: '#FFFFFF',
    defaultAccentColor: '#FEF08A',
    defaultBackgroundColor: '#F97316',
    defaultFontFamily: 'Poppins',
    defaultCasing: 'original',
    defaultOutlineWidth: 0,
    defaultCornerRadius: 14,
    defaultShadowEnabled: true,
    animation: 'word-highlight',
    skewDeg: 0,
    rotateDeg: 0,
    pillPaddingX: 20,
    pillPaddingY: 8,
  },
  {
    id: 'outline',
    name: 'Outline',
    previewText: 'Ag',
    defaultPrimaryColor: '#FFFFFF',
    defaultAccentColor: '#FDE047',
    defaultBackgroundColor: '#000000',
    defaultFontFamily: 'Montserrat',
    defaultCasing: 'original',
    defaultOutlineWidth: 5,
    defaultCornerRadius: 8,
    defaultShadowEnabled: false,
    animation: 'word-highlight',
    skewDeg: 0,
    rotateDeg: 0,
    pillPaddingX: 10,
    pillPaddingY: 4,
  },
  {
    id: 'ribbon',
    name: 'Ribbon',
    previewText: 'Ag',
    defaultPrimaryColor: '#0F172A',
    defaultAccentColor: '#2563EB',
    defaultBackgroundColor: '#E0F2FE',
    defaultFontFamily: 'Poppins',
    defaultCasing: 'original',
    defaultOutlineWidth: 0,
    defaultCornerRadius: 6,
    defaultShadowEnabled: true,
    animation: 'word-highlight',
    skewDeg: 0,
    rotateDeg: 0,
    pillPaddingX: 22,
    pillPaddingY: 8,
  },
  {
    id: 'rapid',
    name: 'Rapid',
    previewText: 'Ag',
    defaultPrimaryColor: '#FACC15',
    defaultAccentColor: '#FFFFFF',
    defaultBackgroundColor: 'transparent',
    defaultFontFamily: 'Montserrat',
    defaultCasing: 'original',
    defaultOutlineWidth: 4,
    defaultCornerRadius: 8,
    defaultShadowEnabled: true,
    animation: 'rapid-word',
    skewDeg: 0,
    rotateDeg: 0,
    pillPaddingX: 12,
    pillPaddingY: 4,
  },
  {
    id: 'slant',
    name: 'Slant',
    previewText: 'Ag',
    defaultPrimaryColor: '#FFFFFF',
    defaultAccentColor: '#FDE047',
    defaultBackgroundColor: '#9333EA',
    defaultFontFamily: 'Oswald',
    defaultCasing: 'original',
    defaultOutlineWidth: 0,
    defaultCornerRadius: 10,
    defaultShadowEnabled: true,
    animation: 'word-pop',
    skewDeg: -10,
    rotateDeg: -2,
    pillPaddingX: 20,
    pillPaddingY: 8,
  },
  {
    id: 'stripe',
    name: 'Stripe',
    previewText: 'Ag',
    defaultPrimaryColor: '#FFFFFF',
    defaultAccentColor: '#BAE6FD',
    defaultBackgroundColor: '#2563EB',
    defaultFontFamily: 'Roboto',
    defaultCasing: 'original',
    defaultOutlineWidth: 0,
    defaultCornerRadius: 4,
    defaultShadowEnabled: false,
    animation: 'word-highlight',
    skewDeg: 0,
    rotateDeg: 0,
    fullWidthStripe: true,
    pillPaddingX: 24,
    pillPaddingY: 8,
  },
  {
    id: 'bright',
    name: 'Bright',
    previewText: 'Ag',
    defaultPrimaryColor: '#FDE047',
    defaultAccentColor: '#FFFFFF',
    defaultBackgroundColor: 'transparent',
    defaultFontFamily: 'Poppins',
    defaultCasing: 'original',
    defaultOutlineWidth: 2,
    defaultCornerRadius: 8,
    defaultShadowEnabled: true,
    animation: 'word-pop',
    skewDeg: 0,
    rotateDeg: 0,
    pillPaddingX: 12,
    pillPaddingY: 4,
  },
];

export const FONT_OPTIONS: { label: string; value: CaptionFontFamily }[] = [
  { label: 'Montserrat', value: 'Montserrat' },
  { label: 'Inter', value: 'Inter' },
  { label: 'Poppins', value: 'Poppins' },
  { label: 'Anton', value: 'Anton' },
  { label: 'Oswald', value: 'Oswald' },
  { label: 'Roboto', value: 'Roboto' },
  { label: 'Playfair Display', value: 'Playfair Display' },
];

export function getStylePreset(id: CaptionStyleId): StylePreset {
  return STYLE_PRESETS.find((p) => p.id === id) ?? STYLE_PRESETS[8]; // default rapid
}

export function createCustomizationForPreset(
  presetId: CaptionStyleId,
  prev?: Partial<CaptionCustomization>
): CaptionCustomization {
  const preset = getStylePreset(presetId);
  return {
    styleId: preset.id,
    customizeColors: prev?.customizeColors ?? false,
    primaryColor: prev?.customizeColors ? (prev.primaryColor ?? preset.defaultPrimaryColor) : preset.defaultPrimaryColor,
    accentColor: prev?.customizeColors ? (prev.accentColor ?? preset.defaultAccentColor) : preset.defaultAccentColor,
    backgroundColor: prev?.customizeColors
      ? (prev.backgroundColor ?? preset.defaultBackgroundColor)
      : preset.defaultBackgroundColor,
    fontFamily: preset.defaultFontFamily,
    fontSize: prev?.fontSize ?? 46,
    positionY: prev?.positionY ?? 78,
    alignment: prev?.alignment ?? 'center',
    casing: preset.defaultCasing,
    wordsPerLine: prev?.wordsPerLine ?? (preset.id === 'rapid' ? 1 : 4),
    letterSpacing: prev?.letterSpacing ?? 0,
    cornerRadius: preset.defaultCornerRadius,
    outlineWidth: preset.defaultOutlineWidth,
    shadowEnabled: preset.defaultShadowEnabled,
  };
}

export interface VideoJobResponse {
  jobId: string;
  status: 'queued' | 'extracting' | 'transcribing' | 'ready' | 'error';
  progress: number;
  message: string;
  videoUrl: string;
  duration: number;
  width: number;
  height: number;
  thumbnails: string[];
  segments: CaptionSegment[];
  language?: string;
  error?: string;
}

