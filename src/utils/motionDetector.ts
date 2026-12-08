export type MotionStabilityState = 'steady' | 'sway' | 'moving';

export interface LiveMotionMetrics {
  motionScore: number; // 0..100 (0 = still, 100 = intense motion)
  stabilityScore: number; // 0..100 (100 = rock steady)
  state: MotionStabilityState;
  directionLabel:
    | 'Locked Steady'
    | 'Panning Left'
    | 'Panning Right'
    | 'Tilting Up'
    | 'Tilting Down'
    | 'Active Motion';
  vector: { dx: number; dy: number }; // normalized -1..1
  hotspot: { col: number; row: number } | null; // 0..2 in 3x3 viewfinder grid
  recommendedShutter: string;
  guidanceText: string;
}

/**
 * Lightweight optical frame-differencing analyzer for live HTMLVideoElement streams.
 * Samples frames onto a 96x54 grayscale buffer (~5,184 pixels) so detection runs
 * smoothly at ~10 Hz with negligible CPU/GPU overhead.
 */
export class CameraMotionDetector {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D | null;
  private prevLuma: Float32Array | null = null;
  private readonly sampleW = 96;
  private readonly sampleH = 54;
  private smoothedMotion = 0;

  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = this.sampleW;
    this.canvas.height = this.sampleH;
    this.ctx = this.canvas.getContext('2d', { willReadFrequently: true });
  }

  public reset(): void {
    this.prevLuma = null;
    this.smoothedMotion = 0;
  }

  public analyzeFrame(
    video: HTMLVideoElement,
    sensitivity: number = 1.0
  ): LiveMotionMetrics | null {
    if (!this.ctx || video.readyState < 2 || video.videoWidth === 0) {
      return null;
    }

    this.ctx.drawImage(video, 0, 0, this.sampleW, this.sampleH);
    const { data } = this.ctx.getImageData(0, 0, this.sampleW, this.sampleH);
    const total = this.sampleW * this.sampleH;
    const currLuma = new Float32Array(total);

    for (let i = 0; i < total; i++) {
      const p = i * 4;
      currLuma[i] = 0.2126 * data[p] + 0.7152 * data[p + 1] + 0.0722 * data[p + 2];
    }

    if (!this.prevLuma) {
      this.prevLuma = currLuma;
      return {
        motionScore: 0,
        stabilityScore: 100,
        state: 'steady',
        directionLabel: 'Locked Steady',
        vector: { dx: 0, dy: 0 },
        hotspot: null,
        recommendedShutter: '1/125s',
        guidanceText: 'Camera stabilized — ready for crisp shutter release.',
      };
    }

    let diffSum = 0;
    let activePixels = 0;
    let weightedX = 0;
    let weightedY = 0;
    const zoneEnergy = new Float32Array(9);
    const pixelThreshold = Math.max(8, Math.round(18 / sensitivity));

    for (let y = 0; y < this.sampleH; y++) {
      const row = Math.min(2, Math.floor((y / this.sampleH) * 3));
      for (let x = 0; x < this.sampleW; x++) {
        const idx = y * this.sampleW + x;
        const delta = Math.abs(currLuma[idx] - this.prevLuma[idx]);
        diffSum += delta;

        if (delta > pixelThreshold) {
          activePixels++;
          weightedX += (x / this.sampleW - 0.5) * 2 * delta;
          weightedY += (y / this.sampleH - 0.5) * 2 * delta;
          const col = Math.min(2, Math.floor((x / this.sampleW) * 3));
          zoneEnergy[row * 3 + col] += delta;
        }
      }
    }

    // Estimate global shift direction via 1D horizontal/vertical profile correlation
    let dxEst = 0;
    let dyEst = 0;
    if (activePixels > total * 0.04) {
      dxEst = Math.max(-1, Math.min(1, weightedX / Math.max(1, diffSum)));
      dyEst = Math.max(-1, Math.min(1, weightedY / Math.max(1, diffSum)));
    }

    this.prevLuma = currLuma;

    const meanDelta = diffSum / total;
    const rawMotion = Math.min(100, meanDelta * 4.2 * sensitivity);
    this.smoothedMotion = this.smoothedMotion * 0.55 + rawMotion * 0.45;
    const motionScore = Math.round(this.smoothedMotion);
    const stabilityScore = Math.max(0, 100 - motionScore);

    let state: MotionStabilityState = 'steady';
    if (motionScore >= 34) {
      state = 'moving';
    } else if (motionScore >= 13) {
      state = 'sway';
    }

    let maxZone = 0;
    let maxZoneIdx = -1;
    for (let z = 0; z < 9; z++) {
      if (zoneEnergy[z] > maxZone) {
        maxZone = zoneEnergy[z];
        maxZoneIdx = z;
      }
    }

    const hotspot =
      state !== 'steady' && maxZoneIdx >= 0
        ? { col: maxZoneIdx % 3, row: Math.floor(maxZoneIdx / 3) }
        : null;

    let directionLabel: LiveMotionMetrics['directionLabel'] = 'Locked Steady';
    if (state !== 'steady') {
      if (Math.abs(dxEst) > 0.22 && Math.abs(dxEst) >= Math.abs(dyEst)) {
        directionLabel = dxEst < 0 ? 'Panning Left' : 'Panning Right';
      } else if (Math.abs(dyEst) > 0.22) {
        directionLabel = dyEst < 0 ? 'Tilting Up' : 'Tilting Down';
      } else {
        directionLabel = 'Active Motion';
      }
    }

    const recommendedShutter =
      state === 'moving' ? '1/400s+' : state === 'sway' ? '1/200s' : '1/100s';

    const guidanceText =
      state === 'moving'
        ? 'High frame movement detected — brace elbows or switch to 1/400s+ action shutter.'
        : state === 'sway'
          ? 'Slight camera sway — pause breathing for 0.5s before pressing capture.'
          : 'Optics locked steady — ideal moment for razor-sharp capture.';

    return {
      motionScore,
      stabilityScore,
      state,
      directionLabel,
      vector: {
        dx: Number(dxEst.toFixed(2)),
        dy: Number(dyEst.toFixed(2)),
      },
      hotspot,
      recommendedShutter,
      guidanceText,
    };
  }
}

