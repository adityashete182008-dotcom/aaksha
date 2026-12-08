import type { PixelTelemetry } from '../types/photography';
import { AI_FILTER_STRINGS, type PresetId } from './photoFilters';

export type CropAspect = 'Original' | '4:3' | '1:1' | '16:9' | '9:16';

export interface ColorGradingSettings {
  presetId: string;
  aiFilterId?: PresetId | null;
  aspect: CropAspect;
  exposure: number; // -50..50
  contrast: number; // -50..50
  shadows: number; // -50..50
  highlights: number; // -50..50
  warmth: number; // -50..50
  tint: number; // -50..50
  saturation: number; // -100..100
  vibrance: number; // -50..50
  clarity: number; // 0..100
  fade: number; // 0..50
  vignette: number; // 0..100
  straighten: number; // -15..15 degrees
  sharpen: number; // 0..100 HD detail sharpening
  denoise: number; // 0..100 edge-preserving noise reduction
  hdrBoost: number; // 0..100 local dynamic range recovery
  upscale2x: boolean; // 2x high-resolution export
}

export const DEFAULT_GRADING: ColorGradingSettings = {
  presetId: 'natural',
  aiFilterId: null,
  aspect: 'Original',
  exposure: 0,
  contrast: 0,
  shadows: 0,
  highlights: 0,
  warmth: 0,
  tint: 0,
  saturation: 0,
  vibrance: 0,
  clarity: 0,
  fade: 0,
  vignette: 0,
  straighten: 0,
  sharpen: 0,
  denoise: 0,
  hdrBoost: 0,
  upscale2x: false,
};

export interface ColorPreset {
  id: string;
  name: string;
  values: Partial<ColorGradingSettings>;
}

export const COLOR_PRESETS: ColorPreset[] = [
  {
    id: 'natural',
    name: 'Natural',
    values: {
      exposure: 0,
      contrast: 0,
      shadows: 0,
      highlights: 0,
      warmth: 0,
      tint: 0,
      saturation: 0,
      vibrance: 0,
      clarity: 0,
      fade: 0,
      vignette: 0,
    },
  },
  {
    id: 'coral-violet',
    name: 'Coral & Violet 35mm',
    values: {
      exposure: 4,
      contrast: 14,
      shadows: 12,
      highlights: -10,
      warmth: 10,
      tint: 18,
      saturation: 12,
      vibrance: 20,
      clarity: 16,
      fade: 10,
      vignette: 24,
    },
  },
  {
    id: 'golden-hour',
    name: 'Golden Hour',
    values: {
      exposure: 6,
      contrast: 10,
      shadows: 14,
      highlights: -14,
      warmth: 28,
      tint: 6,
      saturation: 16,
      vibrance: 22,
      clarity: 12,
      fade: 6,
      vignette: 18,
    },
  },
  {
    id: 'leica-noir',
    name: 'Leica Noir B&W',
    values: {
      exposure: 2,
      contrast: 30,
      shadows: -12,
      highlights: 8,
      warmth: 0,
      tint: 0,
      saturation: -100,
      vibrance: 0,
      clarity: 32,
      fade: 8,
      vignette: 34,
    },
  },
  {
    id: 'crisp-editorial',
    name: 'Crisp Editorial',
    values: {
      exposure: 3,
      contrast: 18,
      shadows: 8,
      highlights: -12,
      warmth: -4,
      tint: 4,
      saturation: 6,
      vibrance: 16,
      clarity: 28,
      fade: 0,
      vignette: 14,
    },
  },
  {
    id: 'teal-amber',
    name: 'Cine Teal & Amber',
    values: {
      exposure: 2,
      contrast: 20,
      shadows: -8,
      highlights: -16,
      warmth: 16,
      tint: -10,
      saturation: 10,
      vibrance: 18,
      clarity: 20,
      fade: 12,
      vignette: 26,
    },
  },
  {
    id: 'midnight-neon',
    name: 'Midnight Neon',
    values: {
      exposure: -2,
      contrast: 24,
      shadows: 16,
      highlights: -18,
      warmth: -14,
      tint: 24,
      saturation: 22,
      vibrance: 26,
      clarity: 22,
      fade: 6,
      vignette: 32,
    },
  },
  {
    id: 'heritage-terracotta',
    name: 'Heritage Editorial',
    values: {
      exposure: 3,
      contrast: 8,
      shadows: 12,
      highlights: -8,
      warmth: 0,
      tint: 0,
      saturation: 4,
      vibrance: 10,
      clarity: 16,
      fade: 0,
      vignette: 0,
    },
  },
];

/**
 * Computes an intelligent AI Auto-Grade recipe directly from measured pixel telemetry
 * (luminance, contrast, clipping, Kelvin temperature, and horizon tilt).
 */
export function computeAiAutoGrade(
  telemetry: PixelTelemetry,
  currentAspect: CropAspect = 'Original'
): ColorGradingSettings {
  const exposure = Math.round(
    Math.max(-22, Math.min(24, (48 - telemetry.meanLuminance) * 0.65))
  );
  const shadows = telemetry.shadowClipPercent > 3 ? 18 : 10;
  const highlights = telemetry.highlightClipPercent > 2 ? -20 : -8;
  const contrast = telemetry.contrastScore < 65 ? 18 : 8;
  const warmth =
    telemetry.colorTempKelvin > 6800 ? 5 : telemetry.colorTempKelvin < 3800 ? -6 : 0;
  const straighten = Number((-telemetry.horizonTiltDeg).toFixed(1));

  return {
    presetId: 'custom',
    aspect: currentAspect,
    exposure,
    contrast,
    shadows,
    highlights,
    warmth,
    tint: 0,
    saturation: 8,
    vibrance: 18,
    clarity: 18,
    fade: 4,
    vignette: 18,
    straighten: Math.max(-15, Math.min(15, straighten)),
    sharpen: telemetry.sharpnessScore < 72 ? 28 : 14,
    denoise: telemetry.meanLuminance < 36 ? 24 : 0,
    hdrBoost: telemetry.shadowClipPercent > 3 || telemetry.highlightClipPercent > 3 ? 28 : 12,
    upscale2x: false,
  };
}

export type AiEnhanceMode = 'auto' | 'portrait' | 'heritage' | 'low-light' | 'hd-upscale';

export interface AiEnhancementResult {
  settings: ColorGradingSettings;
  modeLabel: string;
  summary: string;
  appliedActions: string[];
}

const MODE_TO_PRESET: Record<AiEnhanceMode, PresetId> = {
  auto: 'auto',
  heritage: 'heritage',
  portrait: 'portrait',
  'low-light': 'lowlight',
  'hd-upscale': 'hd2x',
};

/**
 * Computes an AI Photo Enhancement recipe using the curated browser-side filter presets
 * (`AI_FILTER_STRINGS` / `photoFilters.ts`) without rotating or shifting the frame.
 */
export function computeAiPhotoEnhancement(
  telemetry: PixelTelemetry,
  mode: AiEnhanceMode = 'auto',
  currentAspect: CropAspect = 'Original'
): AiEnhancementResult {
  const presetKey = MODE_TO_PRESET[mode];
  const settings: ColorGradingSettings = {
    ...DEFAULT_GRADING,
    presetId: 'ai-enhanced',
    aiFilterId: presetKey,
    aspect: currentAspect,
    straighten: 0,
    upscale2x: mode === 'hd-upscale',
  };

  if (mode === 'heritage') {
    return {
      settings,
      modeLabel: 'Heritage Editorial',
      summary: `Applied Heritage Editorial filter on ${telemetry.meanLuminance}% luminance frame with geometry locked in-place.`,
      appliedActions: [
        'Rich terracotta, crisp cream & balanced skin tones (contrast 1.10 · saturate 1.18 · sepia 0.16)',
        'Gentle brightness lift (1.025x) preserving highlight & shadow texture',
      ],
    };
  }

  if (mode === 'portrait') {
    return {
      settings,
      modeLabel: 'Portrait Clarity',
      summary: `Applied Portrait Clarity filter on ${telemetry.sharpnessScore}/100 sharpness frame with geometry locked in-place.`,
      appliedActions: [
        'Softened contrast & crisp detail (contrast 1.08 · saturate 1.04 · brightness 1.045)',
        'Subtle 5.5% overlay clarity pass without harsh halos',
      ],
    };
  }

  if (mode === 'low-light') {
    return {
      settings,
      modeLabel: 'Low-Light Rescue',
      summary: `Applied Low-Light Rescue filter to lift shadows on ${telemetry.meanLuminance}% luminance frame.`,
      appliedActions: [
        'Lift shadows & reduce dark look (brightness 1.24 · contrast 1.12 · saturate 1.08)',
        'Frame alignment and aspect ratio preserved in-place',
      ],
    };
  }

  if (mode === 'hd-upscale') {
    return {
      settings,
      modeLabel: 'HD Detail 2×',
      summary: 'Applied HD Detail 2× crisp contrast pass with high-quality 2× canvas enlargement.',
      appliedActions: [
        'High-quality 2× canvas resampling (contrast 1.04 · saturate 1.03)',
        'Export button upgraded to 2× HD resolution',
      ],
    };
  }

  return {
    settings,
    modeLabel: 'AI Auto Enhance',
    summary: `Applied AI Auto Enhance preset on ${telemetry.meanLuminance}% luminance & ${telemetry.contrastScore}/100 contrast frame.`,
    appliedActions: [
      'Balanced sharpness, HDR & tone (contrast 1.12 · saturate 1.10 · brightness 1.035)',
      'Subtle 5.5% overlay clarity pass with frame locked in-place',
    ],
  };
}

function getAspectRatio(aspect: CropAspect, naturalW: number, naturalH: number): number {
  switch (aspect) {
    case '4:3':
      return 4 / 3;
    case '1:1':
      return 1;
    case '16:9':
      return 16 / 9;
    case '9:16':
      return 9 / 16;
    default:
      return naturalW / Math.max(1, naturalH);
  }
}

/**
 * Renders the source image with full crop aspect, straighten rotation (auto-scaled to avoid
 * blank corners), tone curves (exposure, contrast, shadows, highlights, fade), color grading
 * (warmth, tint, saturation, vibrance), clarity micro-contrast, and optical vignette onto a canvas.
 */
export async function renderGradedImage(
  imageSrc: string,
  settings: ColorGradingSettings,
  maxDimension: number = 1200
): Promise<HTMLCanvasElement> {
  const img = await loadImage(imageSrc);
  const srcW = img.naturalWidth || 1280;
  const srcH = img.naturalHeight || 800;

  const targetRatio = getAspectRatio(settings.aspect, srcW, srcH);
  const srcRatio = srcW / srcH;

  let cropW = srcW;
  let cropH = srcH;
  if (srcRatio > targetRatio) {
    cropW = srcH * targetRatio;
  } else {
    cropH = srcW / targetRatio;
  }

  const scale = settings.upscale2x
    ? Math.min(2, (maxDimension * 1.8) / Math.max(cropW, cropH))
    : Math.min(1, maxDimension / Math.max(cropW, cropH));
  const outW = Math.max(2, Math.round(cropW * scale));
  const outH = Math.max(2, Math.round(cropH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Canvas 2D unavailable');

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // Auto-zoom when straightening so rotated edges never reveal black triangles
  const rad = (settings.straighten * Math.PI) / 180;
  const absCos = Math.abs(Math.cos(rad));
  const absSin = Math.abs(Math.sin(rad));
  const rotScale =
    settings.straighten === 0
      ? 1
      : Math.max(
          (outW * absCos + outH * absSin) / outW,
          (outW * absSin + outH * absCos) / outH
        );

  ctx.save();
  ctx.translate(outW / 2, outH / 2);
  ctx.rotate(rad);
  ctx.scale(rotScale, rotScale);
  const sx = (srcW - cropW) / 2;
  const sy = (srcH - cropH) / 2;
  if (settings.aiFilterId && AI_FILTER_STRINGS[settings.aiFilterId]) {
    ctx.filter = AI_FILTER_STRINGS[settings.aiFilterId];
  }
  ctx.drawImage(img, sx, sy, cropW, cropH, -outW / 2, -outH / 2, outW, outH);
  ctx.filter = 'none';
  ctx.restore();

  // Subtle unsharp-style overlay for auto & portrait presets (from photoFilters.ts)
  if (settings.aiFilterId === 'auto' || settings.aiFilterId === 'portrait') {
    ctx.globalAlpha = 0.055;
    ctx.globalCompositeOperation = 'overlay';
    ctx.drawImage(canvas, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  const hasManualAdjustments =
    settings.denoise !== 0 ||
    settings.exposure !== 0 ||
    settings.contrast !== 0 ||
    settings.shadows !== 0 ||
    settings.highlights !== 0 ||
    settings.warmth !== 0 ||
    settings.tint !== 0 ||
    settings.saturation !== 0 ||
    settings.vibrance !== 0 ||
    settings.clarity !== 0 ||
    settings.fade !== 0 ||
    settings.vignette !== 0 ||
    settings.hdrBoost !== 0 ||
    settings.sharpen !== 0;

  if (!hasManualAdjustments) {
    return canvas;
  }

  // Pixel-level color grading & tone mapping
  const imgData = ctx.getImageData(0, 0, outW, outH);
  const data = imgData.data;

  // Optional edge-preserving spatial noise reduction before sharpening/toning
  if (settings.denoise > 0) {
    const src = new Uint8ClampedArray(data);
    const blend = Math.min(0.75, (settings.denoise / 100) * 0.72);
    const edgeThreshold = 24 + (settings.denoise / 100) * 32;

    for (let y = 1; y < outH - 1; y++) {
      for (let x = 1; x < outW - 1; x++) {
        const centerIdx = (y * outW + x) * 4;
        const cLum =
          0.2126 * src[centerIdx] + 0.7152 * src[centerIdx + 1] + 0.0722 * src[centerIdx + 2];

        let sumR = 0;
        let sumG = 0;
        let sumB = 0;
        let weightSum = 0;

        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const nIdx = ((y + dy) * outW + (x + dx)) * 4;
            const nLum =
              0.2126 * src[nIdx] + 0.7152 * src[nIdx + 1] + 0.0722 * src[nIdx + 2];
            const diff = Math.abs(nLum - cLum);
            if (diff <= edgeThreshold) {
              const w = dx === 0 && dy === 0 ? 2 : 1;
              sumR += src[nIdx] * w;
              sumG += src[nIdx + 1] * w;
              sumB += src[nIdx + 2] * w;
              weightSum += w;
            }
          }
        }

        if (weightSum > 0) {
          data[centerIdx] = Math.round(src[centerIdx] * (1 - blend) + (sumR / weightSum) * blend);
          data[centerIdx + 1] = Math.round(
            src[centerIdx + 1] * (1 - blend) + (sumG / weightSum) * blend
          );
          data[centerIdx + 2] = Math.round(
            src[centerIdx + 2] * (1 - blend) + (sumB / weightSum) * blend
          );
        }
      }
    }
  }

  const expFactor = Math.pow(2, settings.exposure / 45);
  const contrastFactor = 1 + settings.contrast / 95;
  const hdrFactor = settings.hdrBoost / 100;
  const shadowLift = settings.shadows * 1.1 + hdrFactor * 18;
  const highlightRecover = settings.highlights * 1.05 - hdrFactor * 14;
  const warmthShift = settings.warmth * 0.9;
  const tintShift = settings.tint * 0.75;
  const satFactor = 1 + settings.saturation / 100;
  const vibranceAmt = settings.vibrance / 100 + hdrFactor * 0.08;
  const fadeFloor = (settings.fade / 100) * 44;
  const vignetteStrength = (settings.vignette / 100) * 0.72;
  const clarityAmt = (settings.clarity / 100) * 0.28 + hdrFactor * 0.08;

  const halfW = outW / 2;
  const halfH = outH / 2;

  for (let y = 0; y < outH; y++) {
    const ny = (y - halfH) / halfH;
    for (let x = 0; x < outW; x++) {
      const i = (y * outW + x) * 4;
      let r = data[i];
      let g = data[i + 1];
      let b = data[i + 2];

      // Exposure
      r *= expFactor;
      g *= expFactor;
      b *= expFactor;

      // Shadows & Highlights tonal curves
      const lumaNorm = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
      const clampedLuma = Math.max(0, Math.min(1, lumaNorm));
      const shadowWeight = Math.pow(1 - clampedLuma, 2.5);
      const highlightWeight = Math.pow(clampedLuma, 2.4);
      const toneDelta = shadowLift * shadowWeight + highlightRecover * highlightWeight;
      r += toneDelta;
      g += toneDelta;
      b += toneDelta;

      // Contrast + Clarity punch around mid-gray
      const effectiveContrast = contrastFactor + clarityAmt * (1 - Math.abs(clampedLuma - 0.5) * 2);
      r = (r - 128) * effectiveContrast + 128;
      g = (g - 128) * effectiveContrast + 128;
      b = (b - 128) * effectiveContrast + 128;

      // Warmth (Amber <-> Blue) & Tint (Magenta <-> Green)
      r += warmthShift + tintShift * 0.45;
      g -= tintShift * 0.55;
      b -= warmthShift - tintShift * 0.45;

      // Saturation & Vibrance (clamped saturation ratio prevents negative hue inversion)
      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      const maxCh = Math.max(0, Math.min(255, Math.max(r, g, b)));
      const minCh = Math.max(0, Math.min(255, Math.min(r, g, b)));
      const currentSat = maxCh > 0 ? Math.max(0, Math.min(1, (maxCh - minCh) / maxCh)) : 0;
      const localSatFactor = Math.max(0, satFactor + vibranceAmt * (1 - currentSat));

      r = lum + (r - lum) * localSatFactor;
      g = lum + (g - lum) * localSatFactor;
      b = lum + (b - lum) * localSatFactor;

      // Matte Fade Floor
      if (fadeFloor > 0) {
        r = fadeFloor + r * (1 - fadeFloor / 255);
        g = fadeFloor + g * (1 - fadeFloor / 255);
        b = fadeFloor + b * (1 - fadeFloor / 255);
      }

      // Optical Vignette
      if (vignetteStrength > 0) {
        const nx = (x - halfW) / halfW;
        const distSq = nx * nx + ny * ny;
        const falloff = Math.max(0.18, 1 - Math.max(0, distSq - 0.35) * vignetteStrength * 0.65);
        r *= falloff;
        g *= falloff;
        b *= falloff;
      }

      data[i] = Math.max(0, Math.min(255, r));
      data[i + 1] = Math.max(0, Math.min(255, g));
      data[i + 2] = Math.max(0, Math.min(255, b));
    }
  }

  // Optional HD luminance unsharp-mask detail sharpening pass (no color fringing)
  if (settings.sharpen > 0) {
    const toned = new Uint8ClampedArray(data);
    const amount = (settings.sharpen / 100) * 0.75;
    for (let y = 1; y < outH - 1; y++) {
      for (let x = 1; x < outW - 1; x++) {
        const idx = (y * outW + x) * 4;
        const up = ((y - 1) * outW + x) * 4;
        const down = ((y + 1) * outW + x) * 4;
        const left = (y * outW + (x - 1)) * 4;
        const right = (y * outW + (x + 1)) * 4;

        const cLum = 0.2126 * toned[idx] + 0.7152 * toned[idx + 1] + 0.0722 * toned[idx + 2];
        const uLum = 0.2126 * toned[up] + 0.7152 * toned[up + 1] + 0.0722 * toned[up + 2];
        const dLum = 0.2126 * toned[down] + 0.7152 * toned[down + 1] + 0.0722 * toned[down + 2];
        const lLum = 0.2126 * toned[left] + 0.7152 * toned[left + 1] + 0.0722 * toned[left + 2];
        const rLum = 0.2126 * toned[right] + 0.7152 * toned[right + 1] + 0.0722 * toned[right + 2];

        const detail = cLum - (uLum + dLum + lLum + rLum) * 0.25;
        if (Math.abs(detail) > 2.2) {
          const boost = detail * amount;
          data[idx] = Math.max(0, Math.min(255, Math.round(toned[idx] + boost)));
          data[idx + 1] = Math.max(0, Math.min(255, Math.round(toned[idx + 1] + boost)));
          data[idx + 2] = Math.max(0, Math.min(255, Math.round(toned[idx + 2] + boost)));
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return canvas;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (!src.startsWith('data:') && !src.startsWith('blob:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load image for color grading'));
    img.src = src;
  });
}

