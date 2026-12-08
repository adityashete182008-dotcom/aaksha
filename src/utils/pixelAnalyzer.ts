import type { PixelTelemetry } from '../types/photography';

/**
 * Computes real pixel-level telemetry (luminance histogram, contrast, edge sharpness,
 * key-light quadrant, rule-of-thirds energy, dominant colors, and estimated tilt)
 * from any loaded image URL or data URL using an offscreen canvas.
 */
export async function analyzeImagePixels(imageSrc: string): Promise<PixelTelemetry> {
  const img = await loadImage(imageSrc);
  const targetWidth = 192;
  const aspect = img.naturalHeight > 0 ? img.naturalHeight / img.naturalWidth : 0.75;
  const targetHeight = Math.max(64, Math.round(targetWidth * aspect));

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });

  if (!ctx) {
    throw new Error('2D canvas context unavailable for pixel telemetry');
  }

  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
  const { data } = ctx.getImageData(0, 0, targetWidth, targetHeight);
  const totalPixels = targetWidth * targetHeight;

  const bins = new Array<number>(32).fill(0);
  const luma = new Float32Array(totalPixels);

  let sumLuma = 0;
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  let shadowClip = 0;
  let highlightClip = 0;

  // Quadrant luminance sums for key-light estimation
  const midX = Math.floor(targetWidth / 2);
  const midY = Math.floor(targetHeight / 2);
  let qTL = 0, qTR = 0, qBL = 0, qBR = 0;
  let cTL = 0, cTR = 0, cBL = 0, cBR = 0;

  // Color bucket sampling (quantized 4-bit per channel for dominant palette)
  const colorMap = new Map<string, { count: number; r: number; g: number; b: number }>();

  for (let y = 0; y < targetHeight; y++) {
    for (let x = 0; x < targetWidth; x++) {
      const idx = y * targetWidth + x;
      const p = idx * 4;
      const r = data[p];
      const g = data[p + 1];
      const b = data[p + 2];

      const yVal = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      luma[idx] = yVal;
      sumLuma += yVal;
      sumR += r;
      sumG += g;
      sumB += b;

      if (yVal < 12) shadowClip++;
      if (yVal > 243) highlightClip++;

      const bin = Math.min(31, Math.floor((yVal / 256) * 32));
      bins[bin]++;

      if (y < midY && x < midX) {
        qTL += yVal;
        cTL++;
      } else if (y < midY && x >= midX) {
        qTR += yVal;
        cTR++;
      } else if (y >= midY && x < midX) {
        qBL += yVal;
        cBL++;
      } else {
        qBR += yVal;
        cBR++;
      }

      if ((x + y) % 3 === 0) {
        const qr = r >> 5;
        const qg = g >> 5;
        const qb = b >> 5;
        const key = `${qr}-${qg}-${qb}`;
        const existing = colorMap.get(key);
        if (existing) {
          existing.count++;
          existing.r += r;
          existing.g += g;
          existing.b += b;
        } else {
          colorMap.set(key, { count: 1, r, g, b });
        }
      }
    }
  }

  const maxBin = Math.max(1, ...bins);
  const histogram = bins.map((v) => Number((v / maxBin).toFixed(3)));

  const meanVal = sumLuma / totalPixels;
  let variance = 0;
  for (let i = 0; i < totalPixels; i++) {
    const diff = luma[i] - meanVal;
    variance += diff * diff;
  }
  const stdDev = Math.sqrt(variance / totalPixels);

  // Sobel edge gradient for sharpness, focal saliency center, and tilt estimation
  let edgeSum = 0;
  let weightedX = 0;
  let weightedY = 0;
  let weightTotal = 0;

  let tlEnergy = 0, trEnergy = 0, blEnergy = 0, brEnergy = 0;
  const thirdX1 = targetWidth / 3;
  const thirdX2 = (targetWidth * 2) / 3;
  const thirdY1 = targetHeight / 3;
  const thirdY2 = (targetHeight * 2) / 3;

  let angleSin = 0;
  let angleCos = 0;

  for (let y = 1; y < targetHeight - 1; y++) {
    for (let x = 1; x < targetWidth - 1; x++) {
      const idx = y * targetWidth + x;
      const gx =
        -luma[idx - targetWidth - 1] +
        luma[idx - targetWidth + 1] -
        2 * luma[idx - 1] +
        2 * luma[idx + 1] -
        luma[idx + targetWidth - 1] +
        luma[idx + targetWidth + 1];
      const gy =
        -luma[idx - targetWidth - 1] -
        2 * luma[idx - targetWidth] -
        luma[idx - targetWidth + 1] +
        luma[idx + targetWidth - 1] +
        2 * luma[idx + targetWidth] +
        luma[idx + targetWidth + 1];

      const mag = Math.sqrt(gx * gx + gy * gy);
      edgeSum += mag;

      // Saliency biased toward clear edges away from outer 6% frame border
      if (
        x > targetWidth * 0.06 &&
        x < targetWidth * 0.94 &&
        y > targetHeight * 0.06 &&
        y < targetHeight * 0.94 &&
        mag > 28
      ) {
        weightedX += x * mag;
        weightedY += y * mag;
        weightTotal += mag;
      }

      // Accumulate energy near Rule-of-Thirds intersections
      const dTL = Math.hypot(x - thirdX1, y - thirdY1);
      const dTR = Math.hypot(x - thirdX2, y - thirdY1);
      const dBL = Math.hypot(x - thirdX1, y - thirdY2);
      const dBR = Math.hypot(x - thirdX2, y - thirdY2);
      const radius = targetWidth * 0.16;

      if (dTL < radius) tlEnergy += mag;
      if (dTR < radius) trEnergy += mag;
      if (dBL < radius) blEnergy += mag;
      if (dBR < radius) brEnergy += mag;

      if (mag > 45) {
        // Horizontal line tangent angle = atan2(gy, gx) + pi/2
        const theta = Math.atan2(gx, gy);
        if (Math.abs(theta) < 0.28) {
          angleSin += Math.sin(2 * theta) * mag;
          angleCos += Math.cos(2 * theta) * mag;
        }
      }
    }
  }

  const maxPower = Math.max(1, tlEnergy, trEnergy, blEnergy, brEnergy);
  const focalX = weightTotal > 0 ? weightedX / weightTotal / targetWidth : 0.5;
  const focalY = weightTotal > 0 ? weightedY / weightTotal / targetHeight : 0.45;

  const avgR = sumR / totalPixels;
  const avgB = sumB / totalPixels;
  const warmthRatio = (avgR - avgB) / 255;
  const colorTempKelvin = Math.round(
    Math.min(9200, Math.max(2900, 5600 - warmthRatio * 2400))
  );

  const avgTL = qTL / Math.max(1, cTL);
  const avgTR = qTR / Math.max(1, cTR);
  const avgBL = qBL / Math.max(1, cBL);
  const avgBR = qBR / Math.max(1, cBR);
  const quadrants: Array<{
    name: PixelTelemetry['keyLightDirection'];
    val: number;
  }> = [
    { name: 'Top-Left', val: avgTL },
    { name: 'Top-Right', val: avgTR },
    { name: 'Bottom-Left', val: avgBL },
    { name: 'Bottom-Right', val: avgBR },
  ];
  quadrants.sort((a, b) => b.val - a.val);
  const keyLightDirection =
    quadrants[0].val - quadrants[3].val < 11 ? 'Balanced' : quadrants[0].name;

  const rawTilt = (0.5 * Math.atan2(angleSin, angleCos) * 180) / Math.PI;
  const horizonTiltDeg = Number(
    Math.max(-12, Math.min(12, Number.isFinite(rawTilt) ? rawTilt : 0)).toFixed(1)
  );

  const sortedColors = Array.from(colorMap.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 4)
    .map((c) => {
      const r = Math.round(c.r / c.count);
      const g = Math.round(c.g / c.count);
      const b = Math.round(c.b / c.count);
      return `#${[r, g, b].map((n) => n.toString(16).padStart(2, '0')).join('')}`;
    });

  const avgEdge = edgeSum / Math.max(1, (targetWidth - 2) * (targetHeight - 2));

  return {
    histogram,
    meanLuminance: Math.round((meanVal / 255) * 100),
    contrastScore: Math.min(100, Math.round((stdDev / 72) * 100)),
    sharpnessScore: Math.min(100, Math.round((avgEdge / 48) * 100)),
    shadowClipPercent: Number(((shadowClip / totalPixels) * 100).toFixed(1)),
    highlightClipPercent: Number(((highlightClip / totalPixels) * 100).toFixed(1)),
    colorTempKelvin,
    keyLightDirection,
    horizonTiltDeg,
    focalPoint: {
      x: Number(Math.max(0.12, Math.min(0.88, focalX)).toFixed(2)),
      y: Number(Math.max(0.12, Math.min(0.88, focalY)).toFixed(2)),
    },
    powerPoints: {
      topLeft: Math.round((tlEnergy / maxPower) * 100),
      topRight: Math.round((trEnergy / maxPower) * 100),
      bottomLeft: Math.round((blEnergy / maxPower) * 100),
      bottomRight: Math.round((brEnergy / maxPower) * 100),
    },
    dominantColors: sortedColors.length > 0 ? sortedColors : ['#15131c', '#ff72a8', '#a855f7'],
  };
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (!src.startsWith('data:') && !src.startsWith('blob:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Unable to load image for analysis: ${src.slice(0, 60)}`));
    img.src = src;
  });
}

