export type PresetId = 'auto' | 'heritage' | 'portrait' | 'lowlight' | 'hd2x';

export const AI_FILTER_STRINGS: Record<PresetId, string> = {
  auto: 'contrast(1.12) saturate(1.10) brightness(1.035)',
  heritage: 'contrast(1.10) saturate(1.18) sepia(0.16) brightness(1.025)',
  portrait: 'contrast(1.08) saturate(1.04) brightness(1.045)',
  lowlight: 'brightness(1.24) contrast(1.12) saturate(1.08)',
  hd2x: 'contrast(1.04) saturate(1.03)',
};

export async function renderPreset(
  image: HTMLImageElement,
  canvas: HTMLCanvasElement,
  preset: PresetId
): Promise<void> {
  const scale = preset === 'hd2x' ? 2 : 1;
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));

  const ctx = canvas.getContext('2d', { willReadFrequently: false });
  if (!ctx) throw new Error('Canvas is not supported by this browser.');

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  ctx.filter = AI_FILTER_STRINGS[preset];
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  ctx.filter = 'none';

  // Subtle unsharp-style overlay for general clarity presets
  if (preset === 'auto' || preset === 'portrait') {
    ctx.globalAlpha = 0.055;
    ctx.globalCompositeOperation = 'overlay';
    ctx.drawImage(canvas, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }
}
