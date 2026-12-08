import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Activity,
  AlertCircle,
  Aperture,
  Camera,
  CameraOff,
  CheckCircle2,
  Grid3X3,
  ImagePlus,
  Moon,
  Move,
  Palette,
  RefreshCw,
  RotateCcw,
  Sliders,
  Sparkles,
  Sun,
  SwitchCamera,
  UserCheck,
  Zap,
} from 'lucide-react';
import { AnalysisVisuals } from '../components/analysis/AnalysisVisuals';
import { AIGuidancePlanner } from '../components/guidance/AIGuidancePlanner';
import { PhotoSuggestionsBrowser } from '../components/guidance/PhotoSuggestionsBrowser';
import { POSE_PRESETS } from '../data/coachingData';
import { PHOTO_SUGGESTIONS } from '../data/photoSuggestions';
import { CURATED_SAMPLES } from '../data/sampleSessions';
import { analyzePhotoWithGemini, fetchAiHealthStatus } from '../services/geminiService';
import type {
  GridOverlayMode,
  PhotoSession,
  PhotographerProfile,
  PhotographyGenre,
  PoseOverlayMode,
  ShotGuidancePlan,
} from '../types/photography';
import { CameraMotionDetector, type LiveMotionMetrics } from '../utils/motionDetector';
import { analyzeImagePixels } from '../utils/pixelAnalyzer';

interface StudioPageProps {
  sessions: PhotoSession[];
  profile: PhotographerProfile;
  activeSuggestionId: string;
  activeGuidance: ShotGuidancePlan | null;
  onSelectSuggestion: (id: string) => void;
  onApplyGuidance: (plan: ShotGuidancePlan | null) => void;
  onUpdateProfile: (profile: PhotographerProfile) => void;
  onSessionCreated: (session: PhotoSession) => void;
}

type CameraShootingMode = 'auto' | 'pro' | 'night';

const PRO_ISO_STEPS = [100, 200, 400, 800, 1600, 3200] as const;
const PRO_SHUTTER_STEPS = ['1/1000s', '1/500s', '1/250s', '1/125s', '1/60s', '1/15s'] as const;
const PRO_KELVIN_STEPS = [3200, 4200, 5600, 6500, 7500] as const;
const NIGHT_DURATION_OPTIONS = [
  { label: '1.2s Fast', seconds: 1.2, frames: 4 },
  { label: '2.0s Night', seconds: 2.0, frames: 6 },
  { label: '3.0s Deep', seconds: 3.0, frames: 9 },
] as const;

const STUDIO_GENRES: PhotographyGenre[] = [
  'Portrait',
  'Street',
  'Architecture',
  'Landscape',
  'Macro',
];

export function StudioPage({
  sessions,
  profile,
  activeSuggestionId,
  activeGuidance,
  onSelectSuggestion,
  onApplyGuidance,
  onUpdateProfile,
  onSessionCreated,
}: StudioPageProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('');

  const [gridMode, setGridMode] = useState<GridOverlayMode>('thirds');
  const [showGuidanceOverlay, setShowGuidanceOverlay] = useState<boolean>(true);
  const [poseOverlay, setPoseOverlay] = useState<PoseOverlayMode>('editorial-turn');
  const [exposureBias, setExposureBias] = useState<number>(100);
  const [contrastBias, setContrastBias] = useState<number>(104);
  const [digitalZoom, setDigitalZoom] = useState<number>(1);
  const [cameraMode, setCameraMode] = useState<CameraShootingMode>('auto');
  const [proIso, setProIso] = useState<number>(400);
  const [proShutter, setProShutter] = useState<string>('1/125s');
  const [proKelvin, setProKelvin] = useState<number>(5600);
  const [proSaturation, setProSaturation] = useState<number>(105);
  const [nightDurationSec, setNightDurationSec] = useState<number>(2.0);
  const [nightShadowBoost, setNightShadowBoost] = useState<number>(30);
  const [nightStackProgress, setNightStackProgress] = useState<{
    current: number;
    total: number;
  } | null>(null);
  const [hardwareBrightnessActive, setHardwareBrightnessActive] = useState<boolean>(false);
  const [isDraggingBrightness, setIsDraggingBrightness] = useState<boolean>(false);
  const [showMobileSlider, setShowMobileSlider] = useState<boolean>(true);
  const [focusPoint, setFocusPoint] = useState<{ x: number; y: number; key: number }>({
    x: 50,
    y: 48,
    key: 0,
  });

  const viewfinderDragRef = useRef<{
    active: boolean;
    startY: number;
    startBias: number;
    didDrag: boolean;
  }>({ active: false, startY: 0, startBias: 100, didDrag: false });
  const sliderDragActiveRef = useRef<boolean>(false);

  const MIN_BRIGHTNESS = 30;
  const MAX_BRIGHTNESS = 170;

  // Sync hardware camera brightness / exposureCompensation when supported by the active video track
  useEffect(() => {
    if (!cameraActive || !streamRef.current) {
      setHardwareBrightnessActive(false);
      return;
    }

    const track = streamRef.current.getVideoTracks()[0];
    if (!track || typeof track.getCapabilities !== 'function') {
      setHardwareBrightnessActive(false);
      return;
    }

    try {
      const caps = track.getCapabilities() as MediaTrackCapabilities & {
        brightness?: { min: number; max: number };
        exposureCompensation?: { min: number; max: number };
      };
      const normalized = (exposureBias - MIN_BRIGHTNESS) / (MAX_BRIGHTNESS - MIN_BRIGHTNESS);
      const advanced: Array<Record<string, number>> = [];

      if (caps.brightness && typeof caps.brightness.min === 'number' && typeof caps.brightness.max === 'number') {
        const val = caps.brightness.min + normalized * (caps.brightness.max - caps.brightness.min);
        advanced.push({ brightness: val });
      } else if (
        caps.exposureCompensation &&
        typeof caps.exposureCompensation.min === 'number' &&
        typeof caps.exposureCompensation.max === 'number'
      ) {
        const val =
          caps.exposureCompensation.min +
          normalized * (caps.exposureCompensation.max - caps.exposureCompensation.min);
        advanced.push({ exposureCompensation: val });
      }

      if (advanced.length > 0 && typeof track.applyConstraints === 'function') {
        void track
          .applyConstraints({ advanced: advanced as MediaTrackConstraintSet[] })
          .then(() => setHardwareBrightnessActive(true))
          .catch(() => setHardwareBrightnessActive(false));
      } else {
        setHardwareBrightnessActive(false);
      }
    } catch {
      setHardwareBrightnessActive(false);
    }
  }, [cameraActive, exposureBias]);

  const formatBrightnessEv = (pct: number) => {
    const ev = (pct - 100) / 50;
    const sign = ev > 0.04 ? '+' : '';
    return `${sign}${ev.toFixed(1)} EV`;
  };

  const updateBrightnessFromTrackY = useCallback((clientY: number, trackEl: HTMLDivElement) => {
    const rect = trackEl.getBoundingClientRect();
    if (rect.height <= 0) return;
    // Top of track = MAX_BRIGHTNESS (170%), Bottom = MIN_BRIGHTNESS (30%)
    const ratioFromTop = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    const nextBias = Math.round(
      MAX_BRIGHTNESS - ratioFromTop * (MAX_BRIGHTNESS - MIN_BRIGHTNESS)
    );
    setExposureBias(nextBias);
  }, []);

  const getComputedFilterString = useCallback(() => {
    let brightnessPct = exposureBias;
    let contrastPct = contrastBias;
    let saturatePct = 100;
    let sepiaPct = 0;
    let hueDeg = 0;

    if (cameraMode === 'pro') {
      const isoStops = Math.log2(proIso / 400); // -2..+3 stops
      const shutterMap: Record<string, number> = {
        '1/1000s': -14,
        '1/500s': -8,
        '1/250s': -4,
        '1/125s': 0,
        '1/60s': 8,
        '1/15s': 18,
      };
      brightnessPct = Math.max(
        35,
        Math.min(200, Math.round(exposureBias + isoStops * 10 + (shutterMap[proShutter] ?? 0)))
      );
      saturatePct = proSaturation;
      if (proKelvin > 5600) {
        sepiaPct = Math.round(((proKelvin - 5600) / 1900) * 22);
      } else if (proKelvin < 5600) {
        hueDeg = Math.round(((5600 - proKelvin) / 2400) * -14);
        saturatePct = Math.max(80, proSaturation - 6);
      }
    } else if (cameraMode === 'night') {
      brightnessPct = Math.min(210, exposureBias + nightShadowBoost);
      contrastPct = Math.max(85, contrastBias - 4);
      saturatePct = 108;
    }

    return `brightness(${brightnessPct}%) contrast(${contrastPct}%) saturate(${saturatePct}%) sepia(${sepiaPct}%) hue-rotate(${hueDeg}deg)`;
  }, [
    cameraMode,
    contrastBias,
    exposureBias,
    nightShadowBoost,
    proIso,
    proKelvin,
    proSaturation,
    proShutter,
  ]);

  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [capturedTitle, setCapturedTitle] = useState<string>('Studio Frame');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [resultSession, setResultSession] = useState<PhotoSession | null>(null);
  const [aiStatus, setAiStatus] = useState<{ aiConfigured: boolean; model: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    void fetchAiHealthStatus().then((status) => {
      if (!cancelled) setAiStatus(status);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Live Camera Movement Detection state
  const motionDetectorRef = useRef<CameraMotionDetector | null>(null);
  const steadyStreakRef = useRef<number>(0);
  const [motionEnabled, setMotionEnabled] = useState<boolean>(true);
  const [motionSensitivity, setMotionSensitivity] = useState<number>(1.0);
  const [autoCaptureSteady, setAutoCaptureSteady] = useState<boolean>(false);
  const [motionMetrics, setMotionMetrics] = useState<LiveMotionMetrics | null>(null);

  const activePosePreset = POSE_PRESETS.find((p) => p.id === poseOverlay) ?? null;
  const activeSuggestion =
    PHOTO_SUGGESTIONS.find((item) => item.id === activeSuggestionId) ?? null;

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
    setMotionMetrics(null);
    steadyStreakRef.current = 0;
    motionDetectorRef.current?.reset();
  }, []);

  const startCamera = useCallback(
    async (deviceId?: string) => {
      setCameraError(null);
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError(
          'Live camera capture requires a secure browser context (HTTPS or localhost) with MediaDevices support. You can still upload any photo or test with curated frames below.'
        );
        return;
      }

      stopCamera();

      try {
        const constraints: MediaStreamConstraints = {
          video: deviceId
            ? { deviceId: { exact: deviceId }, width: { ideal: 1920 }, height: { ideal: 1080 } }
            : { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } },
          audio: false,
        };
        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia(constraints);
        } catch (primaryErr) {
          // Retry with unconstrained video if facingMode/resolution constraints are rejected
          if (
            primaryErr instanceof DOMException &&
            (primaryErr.name === 'OverconstrainedError' || primaryErr.name === 'NotFoundError')
          ) {
            stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
          } else {
            throw primaryErr;
          }
        }
        streamRef.current = stream;

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }

        setCameraActive(true);
        setCapturedImage(null);

        const allDevices = await navigator.mediaDevices.enumerateDevices();
        const videoInputs = allDevices.filter((d) => d.kind === 'videoinput');
        setDevices(videoInputs);
        if (!deviceId && videoInputs[0]?.deviceId) {
          setSelectedDeviceId(videoInputs[0].deviceId);
        }
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Camera access was declined or no camera hardware is connected.';
        setCameraError(
          `Camera unavailable (${msg}). Upload a photo or choose a curated sample to run AI analysis.`
        );
      }
    },
    [stopCamera]
  );

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  const runAnalysisPipeline = useCallback(
    async (imageSrc: string, title: string, category: string) => {
      setIsAnalyzing(true);
      setAnalysisError(null);
      try {
        const telemetry = await analyzeImagePixels(imageSrc);
        const analysis = await analyzePhotoWithGemini(imageSrc, telemetry, profile, sessions);
        const newSession: PhotoSession = {
          id: `shot-${Date.now()}`,
          title,
          imageUrl: imageSrc,
          capturedAt: new Date().toISOString(),
          category,
          telemetry,
          analysis,
        };
        setResultSession(newSession);
        if (analysis.poseRecommendation?.suggestedOverlay) {
          setPoseOverlay(analysis.poseRecommendation.suggestedOverlay);
        }
        onSessionCreated(newSession);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to complete AI analysis.';
        setAnalysisError(msg);
      } finally {
        setIsAnalyzing(false);
      }
    },
    [onSessionCreated, profile, sessions]
  );

  const handleCapture = useCallback(async () => {
    if (!videoRef.current || !cameraActive || nightStackProgress) return;
    const video = videoRef.current;
    const width = video.videoWidth || 1280;
    const height = video.videoHeight || 720;

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const cropW = width / digitalZoom;
    const cropH = height / digitalZoom;
    const sx = (width - cropW) / 2;
    const sy = (height - cropH) / 2;
    const activeFilter = getComputedFilterString();

    let dataUrl = '';

    if (cameraMode === 'night') {
      const nightCfg =
        NIGHT_DURATION_OPTIONS.find((opt) => opt.seconds === nightDurationSec) ??
        NIGHT_DURATION_OPTIONS[1];
      const totalFrames = nightCfg.frames;
      const intervalMs = Math.max(120, Math.round((nightCfg.seconds * 1000) / totalFrames));
      const pixelCount = width * height * 4;
      const accum = new Uint32Array(pixelCount);

      try {
        for (let frameIdx = 0; frameIdx < totalFrames; frameIdx += 1) {
          if (!videoRef.current || !streamRef.current) break;
          setNightStackProgress({ current: frameIdx + 1, total: totalFrames });
          ctx.filter = activeFilter;
          ctx.drawImage(videoRef.current, sx, sy, cropW, cropH, 0, 0, width, height);
          const frameData = ctx.getImageData(0, 0, width, height).data;
          for (let i = 0; i < pixelCount; i += 1) {
            accum[i] += frameData[i];
          }
          if (frameIdx < totalFrames - 1) {
            await new Promise((resolve) => window.setTimeout(resolve, intervalMs));
          }
        }

        const outImg = ctx.createImageData(width, height);
        const out = outImg.data;
        const shadowGamma = 0.88;
        for (let i = 0; i < pixelCount; i += 4) {
          for (let c = 0; c < 3; c += 1) {
            const avg = accum[i + c] / totalFrames;
            const lifted = Math.pow(avg / 255, shadowGamma) * 255;
            out[i + c] = Math.min(255, Math.round(avg * 0.55 + lifted * 0.45));
          }
          out[i + 3] = 255;
        }
        ctx.filter = 'none';
        ctx.putImageData(outImg, 0, 0);
        dataUrl = canvas.toDataURL('image/jpeg', 0.92);
      } finally {
        setNightStackProgress(null);
      }
    } else {
      ctx.filter = activeFilter;
      ctx.drawImage(video, sx, sy, cropW, cropH, 0, 0, width, height);
      dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    }

    if (!dataUrl) return;

    const timeLabel = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
    const title =
      cameraMode === 'night'
        ? `Night Sight ${timeLabel}`
        : cameraMode === 'pro'
          ? `Pro Shot (ISO ${proIso}) ${timeLabel}`
          : `Studio Shot ${timeLabel}`;
    setCapturedImage(dataUrl);
    setCapturedTitle(title);
    await runAnalysisPipeline(dataUrl, title, profile.preferredGenre);
  }, [
    cameraActive,
    cameraMode,
    digitalZoom,
    getComputedFilterString,
    nightDurationSec,
    nightStackProgress,
    proIso,
    profile.preferredGenre,
    runAnalysisPipeline,
  ]);

  useEffect(() => {
    if (!cameraActive || !motionEnabled || capturedImage || isAnalyzing || nightStackProgress) {
      steadyStreakRef.current = 0;
      return;
    }

    if (!motionDetectorRef.current) {
      motionDetectorRef.current = new CameraMotionDetector();
    }

    const timer = window.setInterval(() => {
      const video = videoRef.current;
      const detector = motionDetectorRef.current;
      if (!video || !detector) return;

      const metrics = detector.analyzeFrame(video, motionSensitivity);
      if (!metrics) return;
      setMotionMetrics(metrics);

      if (autoCaptureSteady && metrics.stabilityScore >= 86) {
        steadyStreakRef.current += 1;
        if (steadyStreakRef.current >= 8) {
          steadyStreakRef.current = 0;
          setAutoCaptureSteady(false);
          void handleCapture();
        }
      } else {
        steadyStreakRef.current = 0;
      }
    }, 100);

    return () => {
      window.clearInterval(timer);
    };
  }, [
    autoCaptureSteady,
    cameraActive,
    capturedImage,
    handleCapture,
    isAnalyzing,
    motionEnabled,
    motionSensitivity,
    nightStackProgress,
  ]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAnalysisError(null);
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) {
        setAnalysisError('Could not read the selected image file.');
        return;
      }
      stopCamera();
      const title = file.name.replace(/\.[^.]+$/, '') || 'Uploaded Photo';
      setCapturedImage(dataUrl);
      setCapturedTitle(title);
      await runAnalysisPipeline(dataUrl, title, profile.preferredGenre);
    };
    reader.onerror = () => {
      setAnalysisError('Failed to read the uploaded photo. Please try a JPEG, PNG, or WebP file.');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleReanalyzeAdjusted = useCallback(async () => {
    if (!capturedImage || isAnalyzing) return;
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        if (!capturedImage.startsWith('data:') && !capturedImage.startsWith('blob:')) {
          el.crossOrigin = 'anonymous';
        }
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Unable to load image for re-analysis'));
        el.src = capturedImage;
      });
      const w = Math.max(1, img.naturalWidth || 1280);
      const h = Math.max(1, img.naturalHeight || 720);
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        await runAnalysisPipeline(capturedImage, capturedTitle, profile.preferredGenre);
        return;
      }
      ctx.filter = getComputedFilterString();
      ctx.drawImage(img, 0, 0, w, h);
      const adjustedUrl = canvas.toDataURL('image/jpeg', 0.9);
      await runAnalysisPipeline(adjustedUrl, capturedTitle, profile.preferredGenre);
    } catch {
      await runAnalysisPipeline(capturedImage, capturedTitle, profile.preferredGenre);
    }
  }, [
    capturedImage,
    capturedTitle,
    getComputedFilterString,
    isAnalyzing,
    profile.preferredGenre,
    runAnalysisPipeline,
  ]);

  const handleAnalyzeSample = async (sample: PhotoSession) => {
    stopCamera();
    setCapturedImage(sample.imageUrl);
    setCapturedTitle(sample.title);
    await runAnalysisPipeline(sample.imageUrl, sample.title, sample.category);
  };

  const handleViewfinderPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!cameraActive && !capturedImage) return;
    if ((e.target as HTMLElement).closest('button, input, [data-brightness-slider="true"]')) {
      return;
    }
    viewfinderDragRef.current = {
      active: true,
      startY: e.clientY,
      startBias: exposureBias,
      didDrag: false,
    };
  };

  const handleViewfinderPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const state = viewfinderDragRef.current;
    if (!state.active) return;
    const deltaY = state.startY - e.clientY;
    if (Math.abs(deltaY) > 6) {
      state.didDrag = true;
      setIsDraggingBrightness(true);
      setShowMobileSlider(true);
      const next = Math.max(
        MIN_BRIGHTNESS,
        Math.min(MAX_BRIGHTNESS, Math.round(state.startBias + deltaY * 0.65))
      );
      setExposureBias(next);
    }
  };

  const handleViewfinderPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const state = viewfinderDragRef.current;
    if (!state.active) return;
    state.active = false;
    setIsDraggingBrightness(false);

    if (!state.didDrag) {
      const rect = e.currentTarget.getBoundingClientRect();
      const x = Math.max(10, Math.min(90, ((e.clientX - rect.left) / rect.width) * 100));
      const y = Math.max(14, Math.min(86, ((e.clientY - rect.top) / rect.height) * 100));
      setFocusPoint((prev) => ({ x, y, key: prev.key + 1 }));
      setShowMobileSlider(true);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 pb-20 pt-8 sm:px-6 lg:px-8">
      {/* Top Studio Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#FF72A8]">
            <Camera className="h-3.5 w-3.5" />
            Pro Optical Viewfinder & Live Pose Coach
          </div>
          <h1 className="mt-1 font-display text-3xl font-bold text-white sm:text-4xl">
            AAKSHA Camera Studio
          </h1>
          {aiStatus && (
            <div className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-white/[0.04] px-2.5 py-0.5 text-[11px] text-white/70 ring-1 ring-white/10">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  aiStatus.aiConfigured ? 'bg-emerald-400' : 'bg-[#FFB36B]'
                }`}
              />
              {aiStatus.aiConfigured
                ? `Gemini Vision AI Active (${aiStatus.model})`
                : 'Optical Telemetry AI Active (Local · add GEMINI_API_KEY in .env for Cloud Vision)'}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="hidden items-center gap-1 rounded-full glass-pill p-1 sm:flex">
            {STUDIO_GENRES.map((genre) => (
              <button
                key={genre}
                type="button"
                onClick={() => onUpdateProfile({ ...profile, preferredGenre: genre })}
                className={`rounded-full px-3 py-1 text-[11px] font-medium transition ${
                  profile.preferredGenre === genre
                    ? 'bg-[#FF72A8]/25 text-white ring-1 ring-[#FF72A8]/50'
                    : 'text-white/60 hover:text-white'
                }`}
              >
                {genre}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-full glass-pill px-4 py-2 text-xs font-semibold text-white transition hover:border-[#A855F7]/50"
          >
            <ImagePlus className="h-3.5 w-3.5 text-[#A855F7]" />
            Upload Photo
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileUpload}
            className="hidden"
          />
        </div>
      </div>

      {/* Main Viewfinder + Studio Controls */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Large Camera Preview */}
        <div className="lg:col-span-8">
          <div className="rounded-3xl glass-panel border-gradient-glow p-3.5 sm:p-4">
            {/* Top HUD Bar */}
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-1">
              <div className="flex items-center gap-2.5 text-xs">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[11px] ${
                    cameraActive
                      ? 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-400/40'
                      : capturedImage
                        ? 'bg-[#A855F7]/20 text-purple-200 ring-1 ring-[#A855F7]/40'
                        : 'bg-white/5 text-white/60 ring-1 ring-white/10'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      cameraActive
                        ? 'animate-pulse bg-emerald-400'
                        : capturedImage
                          ? 'bg-[#FF72A8]'
                          : 'bg-white/40'
                    }`}
                  />
                  {cameraActive ? 'LIVE OPTICS' : capturedImage ? capturedTitle : 'STANDBY'}
                </span>
                <span className="hidden font-mono text-[11px] text-white/55 sm:inline">
                  {cameraMode === 'pro'
                    ? `PRO · ISO ${proIso} · ${proShutter} · ${proKelvin}K`
                    : cameraMode === 'night'
                      ? `NIGHT SIGHT · ${nightDurationSec.toFixed(1)}s STACK`
                      : `${profile.preferredGenre.toUpperCase()} · ZOOM ${digitalZoom.toFixed(1)}x · BRIGHT ${exposureBias}%`}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(['thirds', 'golden', 'crosshair', 'none'] as GridOverlayMode[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setGridMode(m)}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-medium capitalize transition ${
                      gridMode === m
                        ? 'bg-[#FF72A8]/25 text-white ring-1 ring-[#FF72A8]/50'
                        : 'bg-white/[0.04] text-white/55 hover:text-white'
                    }`}
                  >
                    {m === 'thirds' ? '3rds' : m === 'golden' ? 'Phi' : m}
                  </button>
                ))}
                {activeGuidance && (
                  <button
                    type="button"
                    onClick={() => setShowGuidanceOverlay((v) => !v)}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                      showGuidanceOverlay
                        ? 'bg-[#FFB36B]/25 text-[#FFB36B] ring-1 ring-[#FFB36B]/55'
                        : 'bg-white/[0.04] text-white/55 hover:text-white'
                    }`}
                  >
                    AI Placement
                  </button>
                )}
              </div>
            </div>

            {/* Interactive Viewfinder Frame */}
            <div
              onPointerDown={handleViewfinderPointerDown}
              onPointerMove={handleViewfinderPointerMove}
              onPointerUp={handleViewfinderPointerUp}
              onPointerCancel={() => {
                viewfinderDragRef.current.active = false;
                setIsDraggingBrightness(false);
              }}
              className="relative aspect-[16/10] w-full touch-none select-none cursor-crosshair overflow-hidden rounded-2xl bg-[#09090F] ring-1 ring-white/10"
            >
              {/* Real WebRTC Camera Stream */}
              <video
                ref={videoRef}
                playsInline
                muted
                className={`h-full w-full object-cover transition-transform duration-200 ${
                  cameraActive && !capturedImage ? 'block' : 'hidden'
                }`}
                style={{
                  filter: getComputedFilterString(),
                  transform: `scale(${digitalZoom})`,
                }}
              />

              {/* Captured or Uploaded Preview */}
              {capturedImage && (
                <img
                  src={capturedImage}
                  alt={capturedTitle}
                  className="h-full w-full object-cover"
                  style={{
                    filter: getComputedFilterString(),
                  }}
                />
              )}

              {/* Standby Prompt */}
              {!cameraActive && !capturedImage && (
                <div className="flex h-full flex-col items-center justify-center px-6 text-center">
                  <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-[#FF72A8]/20 via-[#A855F7]/20 to-[#FFB36B]/20 ring-1 ring-white/15">
                    <Aperture className="h-8 w-8 text-[#FF72A8]" />
                  </div>
                  <h2 className="font-display text-xl font-semibold text-white">
                    Ready to Frame & Direct Your Next Shot
                  </h2>
                  <p className="mt-2 max-w-md text-xs leading-relaxed text-white/60">
                    Start your live camera for optical framing and stability detection, upload a
                    frame, or load a curated studio shot for AI posing and composition coaching.
                  </p>
                  <div className="mt-5 flex flex-wrap justify-center gap-3">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        startCamera(selectedDeviceId || undefined);
                      }}
                      className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#FF72A8] via-[#A855F7] to-[#FFB36B] px-5 py-2.5 text-xs font-semibold text-[#09090F] shadow-neonPink transition hover:brightness-110"
                    >
                      <Camera className="h-4 w-4" />
                      Enable Live Camera
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        fileInputRef.current?.click();
                      }}
                      className="inline-flex items-center gap-2 rounded-full glass-pill px-5 py-2.5 text-xs font-semibold text-white transition hover:border-white/30"
                    >
                      <ImagePlus className="h-4 w-4 text-[#A855F7]" />
                      Upload Photo
                    </button>
                  </div>
                </div>
              )}

              {/* Live Motion Zone Bracket + Stability HUD Overlay */}
              {cameraActive && motionEnabled && motionMetrics && !capturedImage && (
                <>
                  {motionMetrics.hotspot && (
                    <div
                      style={{
                        left: `${motionMetrics.hotspot.col * 33.33}%`,
                        top: `${motionMetrics.hotspot.row * 33.33}%`,
                        width: '33.33%',
                        height: '33.33%',
                      }}
                      className="pointer-events-none absolute p-2 transition-all duration-150"
                    >
                      <div
                        className={`h-full w-full rounded-xl border border-dashed ${
                          motionMetrics.state === 'moving'
                            ? 'border-[#FF72A8]/80 bg-[#FF72A8]/10'
                            : 'border-[#FFB36B]/70 bg-[#FFB36B]/5'
                        }`}
                      />
                    </div>
                  )}

                  <div className="pointer-events-none absolute right-3 top-3 z-10 flex items-center gap-2 rounded-xl glass-pill px-3 py-1.5 text-[11px]">
                    <span
                      className={`h-2 w-2 rounded-full ${
                        motionMetrics.state === 'steady'
                          ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]'
                          : motionMetrics.state === 'sway'
                            ? 'bg-[#FFB36B] shadow-[0_0_8px_rgba(255,179,107,0.9)]'
                            : 'animate-ping bg-[#FF72A8]'
                      }`}
                    />
                    <span className="font-mono font-semibold text-white">
                      {motionMetrics.stabilityScore}% STEADY
                    </span>
                    <span className="hidden text-white/65 sm:inline">
                      · {motionMetrics.directionLabel}
                    </span>
                  </div>
                </>
              )}

              {/* Viewfinder Composition Grids */}
              {(cameraActive || capturedImage) && (
                <svg
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  className="pointer-events-none absolute inset-0 h-full w-full"
                >
                  <g stroke="rgba(255,255,255,0.45)" strokeWidth="0.45" fill="none">
                    <path d="M 3 9 L 3 3 L 9 3" />
                    <path d="M 91 3 L 97 3 L 97 9" />
                    <path d="M 3 91 L 3 97 L 9 97" />
                    <path d="M 91 97 L 97 97 L 97 91" />
                  </g>

                  {gridMode === 'thirds' && (
                    <g stroke="rgba(255,255,255,0.3)" strokeWidth="0.26">
                      <line x1="33.33" y1="0" x2="33.33" y2="100" />
                      <line x1="66.66" y1="0" x2="66.66" y2="100" />
                      <line x1="0" y1="33.33" x2="100" y2="33.33" />
                      <line x1="0" y1="66.66" x2="100" y2="66.66" />
                    </g>
                  )}

                  {gridMode === 'golden' && (
                    <g stroke="rgba(168,85,247,0.45)" strokeWidth="0.28" fill="none">
                      <line x1="38.2" y1="0" x2="38.2" y2="100" />
                      <line x1="61.8" y1="0" x2="61.8" y2="100" />
                      <line x1="0" y1="38.2" x2="100" y2="38.2" />
                      <line x1="0" y1="61.8" x2="100" y2="61.8" />
                    </g>
                  )}

                  {gridMode === 'crosshair' && (
                    <g stroke="rgba(255,255,255,0.38)" strokeWidth="0.28" fill="none">
                      <line x1="50" y1="8" x2="50" y2="92" strokeDasharray="1.4 1.4" />
                      <line x1="8" y1="50" x2="92" y2="50" strokeDasharray="1.4 1.4" />
                      <circle cx="50" cy="50" r="10" stroke="#FF72A8" strokeWidth="0.35" />
                    </g>
                  )}

                  {/* Active AI Subject Placement, Headroom & Lead-Space Guide */}
                  {activeGuidance && showGuidanceOverlay && (
                    <g>
                      <defs>
                        <marker
                          id="studioLeadArrow"
                          markerWidth="4"
                          markerHeight="4"
                          refX="2.8"
                          refY="2"
                          orient="auto"
                        >
                          <path d="M0,0 L4,2 L0,4 Z" fill="#FFB36B" />
                        </marker>
                      </defs>
                      <rect
                        x="0"
                        y="0"
                        width="100"
                        height={Math.max(4, activeGuidance.framingAndCrop.headroomPercent)}
                        fill="rgba(168, 85, 247, 0.14)"
                      />
                      <line
                        x1="0"
                        y1={Math.max(4, activeGuidance.framingAndCrop.headroomPercent)}
                        x2="100"
                        y2={Math.max(4, activeGuidance.framingAndCrop.headroomPercent)}
                        stroke="rgba(168, 85, 247, 0.65)"
                        strokeWidth="0.35"
                        strokeDasharray="1.6 1.4"
                      />
                      <circle
                        cx={activeGuidance.subjectPlacement.anchorCoords.x}
                        cy={activeGuidance.subjectPlacement.anchorCoords.y}
                        r="8.5"
                        fill="rgba(255, 114, 168, 0.1)"
                        stroke="#FF72A8"
                        strokeWidth="0.45"
                        strokeDasharray="1.5 1.2"
                      />
                      <circle
                        cx={activeGuidance.subjectPlacement.anchorCoords.x}
                        cy={activeGuidance.subjectPlacement.anchorCoords.y}
                        r="2.2"
                        fill="rgba(255, 179, 107, 0.35)"
                        stroke="#FFB36B"
                        strokeWidth="0.4"
                      />
                      {activeGuidance.subjectPlacement.gazeDirection !== 'center' && (
                        <line
                          x1={activeGuidance.subjectPlacement.anchorCoords.x}
                          y1={activeGuidance.subjectPlacement.anchorCoords.y}
                          x2={
                            activeGuidance.subjectPlacement.gazeDirection === 'right'
                              ? Math.min(92, activeGuidance.subjectPlacement.anchorCoords.x + 22)
                              : Math.max(8, activeGuidance.subjectPlacement.anchorCoords.x - 22)
                          }
                          y2={activeGuidance.subjectPlacement.anchorCoords.y}
                          stroke="#FFB36B"
                          strokeWidth="0.6"
                          strokeDasharray="1.5 1.2"
                          markerEnd="url(#studioLeadArrow)"
                        />
                      )}
                    </g>
                  )}
                </svg>
              )}

              {/* Active AI Angle & Framing HUD Badge */}
              {(cameraActive || capturedImage) && activeGuidance && showGuidanceOverlay && (
                <div className="pointer-events-none absolute left-3 top-3 z-10 max-w-[75%] rounded-xl glass-pill px-3 py-1.5 text-[11px] text-white/90">
                  <span className="font-semibold text-[#FFB36B]">
                    {activeGuidance.cameraAngle.elevationLabel} · {activeGuidance.cameraAngle.focalLength}:{' '}
                  </span>
                  <span className="text-white/80">
                    Place subject at {activeGuidance.subjectPlacement.anchorZone}
                  </span>
                </div>
              )}

              {/* Animated Mobile-Style Tap-to-Focus Reticle + Vertical Sun Brightness Slider */}
              {(cameraActive || capturedImage) && (
                <motion.div
                  key={focusPoint.key}
                  initial={{ scale: 1.45, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: 'spring', stiffness: 320, damping: 22 }}
                  style={{
                    left: `${focusPoint.x}%`,
                    top: `${focusPoint.y}%`,
                  }}
                  className="absolute z-10 -translate-x-1/2 -translate-y-1/2"
                >
                  <div className="relative flex items-center">
                    {/* Focus Square */}
                    <div className="pointer-events-none relative h-14 w-14 sm:h-16 sm:w-16">
                      <span className="absolute left-0 top-0 h-3 w-3 border-l-2 border-t-2 border-[#FFB36B]" />
                      <span className="absolute right-0 top-0 h-3 w-3 border-r-2 border-t-2 border-[#FFB36B]" />
                      <span className="absolute bottom-0 left-0 h-3 w-3 border-b-2 border-l-2 border-[#FFB36B]" />
                      <span className="absolute bottom-0 right-0 h-3 w-3 border-b-2 border-r-2 border-[#FFB36B]" />
                      <span className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#FFB36B] shadow-[0_0_10px_#FFB36B]" />
                    </div>

                    {/* Mobile Vertical Sun Exposure Slider attached to Focus Box */}
                    {showMobileSlider && (
                      <div
                        data-brightness-slider="true"
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          sliderDragActiveRef.current = true;
                          setIsDraggingBrightness(true);
                          e.currentTarget.setPointerCapture(e.pointerId);
                          updateBrightnessFromTrackY(e.clientY, e.currentTarget);
                        }}
                        onPointerMove={(e) => {
                          if (!sliderDragActiveRef.current) return;
                          e.stopPropagation();
                          updateBrightnessFromTrackY(e.clientY, e.currentTarget);
                        }}
                        onPointerUp={(e) => {
                          sliderDragActiveRef.current = false;
                          setIsDraggingBrightness(false);
                          e.stopPropagation();
                        }}
                        onDoubleClick={(e) => {
                          e.stopPropagation();
                          setExposureBias(100);
                        }}
                        title="Drag up/down to adjust brightness (double-click to reset)"
                        className={`absolute top-1/2 flex h-28 w-8 -translate-y-1/2 cursor-ns-resize touch-none flex-col items-center justify-center ${
                          focusPoint.x > 74 ? '-left-9' : '-right-9'
                        }`}
                      >
                        {/* Vertical Line Track */}
                        <div className="relative h-24 w-[2px] rounded-full bg-white/30">
                          {/* Center 0 EV tick */}
                          <span className="absolute left-1/2 top-1/2 h-[2px] w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/50" />
                          {/* Filled active portion from center */}
                          <div
                            className="absolute left-0 w-full rounded-full bg-[#FFB36B]"
                            style={{
                              top: `${
                                exposureBias >= 100
                                  ? ((MAX_BRIGHTNESS - exposureBias) /
                                      (MAX_BRIGHTNESS - MIN_BRIGHTNESS)) *
                                    100
                                  : 50
                              }%`,
                              height: `${
                                (Math.abs(exposureBias - 100) /
                                  (MAX_BRIGHTNESS - MIN_BRIGHTNESS)) *
                                100
                              }%`,
                            }}
                          />
                          {/* Draggable Sun Handle */}
                          <div
                            style={{
                              top: `${
                                ((MAX_BRIGHTNESS - exposureBias) /
                                  (MAX_BRIGHTNESS - MIN_BRIGHTNESS)) *
                                100
                              }%`,
                            }}
                            className={`absolute left-1/2 flex h-6 w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[#09090F]/85 ring-1 transition-transform ${
                              isDraggingBrightness
                                ? 'scale-115 ring-[#FFB36B] shadow-[0_0_14px_rgba(255,179,107,0.85)]'
                                : 'ring-[#FFB36B]/70'
                            }`}
                          >
                            <Sun className="h-3.5 w-3.5 text-[#FFB36B]" />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}

              {/* Live EV Pill while dragging or when adjusted + Mobile Swipe Hint */}
              {(cameraActive || capturedImage) && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="absolute bottom-3 right-3 z-10 flex items-center gap-2 rounded-full glass-pill px-3 py-1.5 text-[11px] backdrop-blur-md"
                >
                  <Sun className="h-3.5 w-3.5 text-[#FFB36B]" />
                  <span className="font-mono font-semibold text-[#FFB36B]">
                    {formatBrightnessEv(exposureBias)}
                  </span>
                  <span className="hidden text-[10px] text-white/55 sm:inline">
                    · Drag Sun or swipe ↕
                  </span>
                  {exposureBias !== 100 && (
                    <button
                      type="button"
                      onClick={() => setExposureBias(100)}
                      className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-medium text-white transition hover:bg-white/20"
                    >
                      Reset
                    </button>
                  )}
                </div>
              )}

              {/* Live Pose Cue Floating Banner */}
              {(cameraActive || capturedImage) && (activeSuggestion || activePosePreset) && (
                <div className="pointer-events-none absolute bottom-12 left-3 right-3 flex items-center justify-between gap-2 sm:bottom-3 sm:right-60">
                  <div className="rounded-xl glass-pill px-3 py-1.5 text-[11px] text-white/90">
                    <span className="font-semibold text-[#FF72A8]">
                      {activeSuggestion ? activeSuggestion.title : activePosePreset?.name}:{' '}
                    </span>
                    <span className="hidden sm:inline">
                      {activeSuggestion ? activeSuggestion.poseDirection : activePosePreset?.gazeCue}
                    </span>
                  </div>
                </div>
              )}

              {/* Night Mode Multi-Frame Stacking Overlay */}
              <AnimatePresence>
                {nightStackProgress && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#09090F]/45 backdrop-blur-[1px]"
                  >
                    <div className="rounded-2xl glass-panel border-gradient-glow px-5 py-3.5 text-center">
                      <div className="flex items-center justify-center gap-2 text-xs font-semibold text-[#FFB36B]">
                        <Moon className="h-4 w-4 animate-pulse" />
                        <span>
                          Hold Steady · Night Stack Frame {nightStackProgress.current}/
                          {nightStackProgress.total}
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 w-44 overflow-hidden rounded-full bg-white/10">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#A855F7] to-[#FFB36B] transition-all duration-150"
                          style={{
                            width: `${(nightStackProgress.current / nightStackProgress.total) * 100}%`,
                          }}
                        />
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Animated AI Scanning Line & Processing Overlay */}
              <AnimatePresence>
                {isAnalyzing && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#09090F]/55 backdrop-blur-[2px]"
                  >
                    <motion.div
                      initial={{ top: '0%' }}
                      animate={{ top: ['0%', '98%', '0%'] }}
                      transition={{ duration: 2.1, repeat: Infinity, ease: 'easeInOut' }}
                      className="absolute left-0 right-0 h-1 bg-gradient-to-r from-transparent via-[#FF72A8] to-transparent shadow-[0_0_24px_4px_rgba(255,114,168,0.85)]"
                    />
                    <div className="rounded-2xl glass-panel border-gradient-glow px-5 py-3 text-center">
                      <div className="flex items-center justify-center gap-2 text-xs font-semibold text-white">
                        <Sparkles className="h-4 w-4 animate-spin text-[#FF72A8]" />
                        <span>
                          AAKSHA AI Analyzing Pose, Lighting & Personalized Framing...
                        </span>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Live Camera Mode Bar: AUTO | PRO | NIGHT */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#09090F]/75 px-3 py-2.5 ring-1 ring-white/[0.07]">
              <div className="flex items-center gap-1.5">
                {[
                  { id: 'auto' as const, label: 'Auto', icon: Zap, activeCls: 'bg-[#FF72A8]/25 text-white ring-1 ring-[#FF72A8]/55' },
                  { id: 'pro' as const, label: 'Pro Mode', icon: Sliders, activeCls: 'bg-[#FFB36B]/25 text-[#FFB36B] ring-1 ring-[#FFB36B]/55' },
                  { id: 'night' as const, label: 'Night Mode', icon: Moon, activeCls: 'bg-[#A855F7]/30 text-purple-200 ring-1 ring-[#A855F7]/60' },
                ].map((m) => {
                  const Icon = m.icon;
                  const active = cameraMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setCameraMode(m.id)}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                        active ? m.activeCls : 'bg-white/[0.04] text-white/60 hover:text-white'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {m.label}
                    </button>
                  );
                })}
              </div>

              <div className="font-mono text-[11px] text-white/55">
                {cameraMode === 'auto' && 'Smart auto exposure & instant capture'}
                {cameraMode === 'pro' && `Manual ISO ${proIso} · ${proShutter} · ${proKelvin}K`}
                {cameraMode === 'night' &&
                  `Multi-frame low-light noise reduction (${nightDurationSec.toFixed(1)}s)`}
              </div>
            </div>

            {/* Pro Mode Manual Dials Strip */}
            {cameraMode === 'pro' && (
              <div className="mt-3 grid gap-3 rounded-2xl bg-[#09090F]/80 p-3.5 ring-1 ring-[#FFB36B]/25 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <div className="mb-1.5 flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-[#FFB36B]">ISO</span>
                    <span className="font-mono text-white">{proIso}</span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {PRO_ISO_STEPS.map((iso) => (
                      <button
                        key={iso}
                        type="button"
                        onClick={() => setProIso(iso)}
                        className={`rounded-lg px-2 py-1 font-mono text-[10px] transition ${
                          proIso === iso
                            ? 'bg-[#FFB36B] font-bold text-[#09090F]'
                            : 'bg-white/[0.05] text-white/70 hover:text-white'
                        }`}
                      >
                        {iso}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-[#FF72A8]">Shutter</span>
                    <span className="font-mono text-white">{proShutter}</span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {PRO_SHUTTER_STEPS.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setProShutter(s)}
                        className={`rounded-lg px-2 py-1 font-mono text-[10px] transition ${
                          proShutter === s
                            ? 'bg-[#FF72A8] font-bold text-[#09090F]'
                            : 'bg-white/[0.05] text-white/70 hover:text-white'
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-[#A855F7]">WB Kelvin</span>
                    <span className="font-mono text-white">{proKelvin}K</span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {PRO_KELVIN_STEPS.map((k) => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => setProKelvin(k)}
                        className={`rounded-lg px-2 py-1 font-mono text-[10px] transition ${
                          proKelvin === k
                            ? 'bg-[#A855F7] font-bold text-white'
                            : 'bg-white/[0.05] text-white/70 hover:text-white'
                        }`}
                      >
                        {k}K
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-emerald-300">Saturation</span>
                    <span className="font-mono text-white">{proSaturation}%</span>
                  </div>
                  <input
                    type="range"
                    min={70}
                    max={145}
                    value={proSaturation}
                    aria-label="Pro mode saturation"
                    onChange={(e) => setProSaturation(Number(e.target.value))}
                    className="mt-1 w-full accent-emerald-400"
                  />
                  <div className="mt-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        setProIso(400);
                        setProShutter('1/125s');
                        setProKelvin(5600);
                        setProSaturation(105);
                      }}
                      className="text-[10px] text-white/55 hover:text-white"
                    >
                      Reset Pro
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Night Mode Stack & Shadow Boost Controls */}
            {cameraMode === 'night' && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#09090F]/80 p-3.5 ring-1 ring-[#A855F7]/35">
                <div>
                  <div className="mb-1.5 text-[11px] font-semibold text-purple-200">
                    Night Exposure Stack
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {NIGHT_DURATION_OPTIONS.map((opt) => (
                      <button
                        key={opt.seconds}
                        type="button"
                        onClick={() => setNightDurationSec(opt.seconds)}
                        className={`rounded-full px-3 py-1 font-mono text-[10px] font-medium transition ${
                          nightDurationSec === opt.seconds
                            ? 'bg-gradient-to-r from-[#A855F7] to-[#FFB36B] font-semibold text-[#09090F]'
                            : 'bg-white/[0.05] text-white/70 hover:text-white'
                        }`}
                      >
                        {opt.label} ({opt.frames}f)
                      </button>
                    ))}
                  </div>
                </div>

                <div className="min-w-[200px] flex-1 max-w-xs">
                  <div className="mb-1 flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-[#FFB36B]">Low-Light Shadow Lift</span>
                    <span className="font-mono text-white">+{nightShadowBoost}%</span>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={60}
                    value={nightShadowBoost}
                    aria-label="Night mode low-light shadow lift"
                    onChange={(e) => setNightShadowBoost(Number(e.target.value))}
                    className="w-full accent-[#A855F7]"
                  />
                </div>
              </div>
            )}

            {/* Bottom Capture Bar */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-4 px-1">
              <div className="flex flex-wrap items-center gap-2.5">
                {cameraActive ? (
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-xs font-medium text-white transition hover:bg-white/15"
                  >
                    <CameraOff className="h-3.5 w-3.5 text-[#FF72A8]" />
                    Stop Camera
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => startCamera(selectedDeviceId || undefined)}
                    className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-xs font-medium text-white transition hover:bg-white/15"
                  >
                    <Camera className="h-3.5 w-3.5 text-emerald-400" />
                    Start Live Camera
                  </button>
                )}

                {cameraActive && devices.length > 1 && !capturedImage && (
                  <button
                    type="button"
                    onClick={() => {
                      const idx = devices.findIndex((d) => d.deviceId === selectedDeviceId);
                      const nextDevice = devices[(idx + 1) % devices.length];
                      if (nextDevice?.deviceId) {
                        setSelectedDeviceId(nextDevice.deviceId);
                        void startCamera(nextDevice.deviceId);
                      }
                    }}
                    title="Switch camera lens"
                    className="inline-flex items-center gap-1.5 rounded-full glass-pill px-3.5 py-2 text-xs font-medium text-white/85 transition hover:border-[#FF72A8]/50"
                  >
                    <SwitchCamera className="h-3.5 w-3.5 text-[#FFB36B]" />
                    <span className="hidden sm:inline">Flip Lens</span>
                  </button>
                )}

                {capturedImage && (
                  <>
                    <button
                      type="button"
                      onClick={() => setCapturedImage(null)}
                      className="inline-flex items-center gap-2 rounded-full glass-pill px-4 py-2 text-xs font-medium text-white/90 transition hover:border-[#FF72A8]/50"
                    >
                      <RotateCcw className="h-3.5 w-3.5 text-[#FFB36B]" />
                      {cameraActive ? 'Retake' : 'Clear Preview'}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleReanalyzeAdjusted()}
                      disabled={isAnalyzing}
                      className="inline-flex items-center gap-2 rounded-full glass-pill px-4 py-2 text-xs font-medium text-white/85 transition hover:border-[#A855F7]/50 disabled:opacity-50"
                    >
                      <RefreshCw className={`h-3.5 w-3.5 ${isAnalyzing ? 'animate-spin' : ''}`} />
                      Re-Analyze Frame
                    </button>
                  </>
                )}
              </div>

              {/* Glowing Camera Shutter Button */}
              <button
                type="button"
                onClick={handleCapture}
                disabled={!cameraActive || Boolean(capturedImage) || isAnalyzing || Boolean(nightStackProgress)}
                aria-label="Capture photo and analyze"
                className={`group relative flex items-center gap-3 rounded-full p-[2px] transition hover:scale-105 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 ${
                  cameraMode === 'night'
                    ? 'bg-gradient-to-r from-[#6366F1] via-[#A855F7] to-[#FFB36B] shadow-neonPurple'
                    : cameraMode === 'pro'
                      ? 'bg-gradient-to-r from-[#FFB36B] via-[#FF72A8] to-[#A855F7] shadow-neonPink'
                      : 'bg-gradient-to-r from-[#FF72A8] via-[#A855F7] to-[#FFB36B] shadow-neonPink'
                }`}
              >
                <span className="flex items-center gap-2.5 rounded-full bg-[#09090F] px-6 py-2.5 text-xs font-semibold text-white transition group-hover:bg-[#15131C]">
                  {cameraMode === 'night' ? (
                    <Moon className="h-3.5 w-3.5 text-[#FFB36B]" />
                  ) : (
                    <span className="h-3.5 w-3.5 rounded-full bg-gradient-to-tr from-[#FF72A8] to-[#FFB36B] shadow-[0_0_12px_#FF72A8]" />
                  )}
                  {nightStackProgress
                    ? `Stacking ${nightStackProgress.current}/${nightStackProgress.total}...`
                    : cameraMode === 'night'
                      ? `Night Capture (${nightDurationSec.toFixed(1)}s)`
                      : cameraMode === 'pro'
                        ? 'Pro Capture & Coach'
                        : 'Capture & Coach'}
                </span>
              </button>
            </div>

            {cameraError && (
              <div className="mt-4 flex items-start gap-2.5 rounded-2xl bg-[#FFB36B]/10 p-3.5 text-xs text-[#FFB36B] ring-1 ring-[#FFB36B]/30">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{cameraError}</span>
              </div>
            )}

            {analysisError && (
              <div className="mt-4 flex items-start gap-2.5 rounded-2xl bg-rose-500/10 p-3.5 text-xs text-rose-300 ring-1 ring-rose-500/30">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{analysisError}</span>
              </div>
            )}
          </div>
        </div>

        {/* Right Controls: Motion Detection + Live Pose Guide + Optical Controls */}
        <div className="space-y-5 lg:col-span-4">
          {/* Live Camera Movement Detection Card */}
          <div className="rounded-3xl glass-panel border-gradient-glow p-5">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-[#FF72A8]" />
                <h2 className="font-display text-base font-semibold text-white">
                  Live Movement Detection
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setMotionEnabled((v) => !v)}
                className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                  motionEnabled
                    ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/40'
                    : 'bg-white/5 text-white/55 hover:text-white'
                }`}
              >
                {motionEnabled ? 'Active' : 'Paused'}
              </button>
            </div>

            {motionEnabled ? (
              <div className="space-y-3">
                {/* Live Stability Meter */}
                <div className="rounded-2xl bg-[#09090F]/80 p-3.5 ring-1 ring-white/[0.06]">
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5 text-white/75">
                      <Move className="h-3.5 w-3.5 text-[#A855F7]" />
                      {cameraActive && motionMetrics
                        ? motionMetrics.directionLabel
                        : 'Enable camera to track motion'}
                    </span>
                    <span className="font-mono font-semibold text-white">
                      {cameraActive && motionMetrics
                        ? `${motionMetrics.stabilityScore}%`
                        : '--'}
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full transition-all duration-150"
                      style={{
                        width: `${cameraActive && motionMetrics ? motionMetrics.stabilityScore : 0}%`,
                        backgroundColor:
                          !motionMetrics || motionMetrics.state === 'steady'
                            ? '#34d399'
                            : motionMetrics.state === 'sway'
                              ? '#FFB36B'
                              : '#FF72A8',
                      }}
                    />
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[11px] text-white/55">
                    <span>
                      Min Shutter:{' '}
                      <strong className="font-mono text-white/85">
                        {cameraActive && motionMetrics
                          ? motionMetrics.recommendedShutter
                          : '1/125s'}
                      </strong>
                    </span>
                    <span>
                      Drift:{' '}
                      <strong className="font-mono text-white/85">
                        {cameraActive && motionMetrics
                          ? `${motionMetrics.vector.dx}, ${motionMetrics.vector.dy}`
                          : '0, 0'}
                      </strong>
                    </span>
                  </div>
                </div>

                {/* Sensitivity & Steady Auto-Shoot */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    {[
                      { label: 'Low', val: 0.65 },
                      { label: 'Normal', val: 1.0 },
                      { label: 'High', val: 1.55 },
                    ].map((s) => (
                      <button
                        key={s.label}
                        type="button"
                        onClick={() => setMotionSensitivity(s.val)}
                        className={`rounded-full px-2.5 py-1 text-[10px] font-medium transition ${
                          motionSensitivity === s.val
                            ? 'bg-[#A855F7]/25 text-white ring-1 ring-[#A855F7]/55'
                            : 'bg-white/[0.04] text-white/60 hover:text-white'
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    disabled={!cameraActive}
                    onClick={() => setAutoCaptureSteady((v) => !v)}
                    className={`rounded-full px-3 py-1 text-[10px] font-semibold transition disabled:opacity-40 ${
                      autoCaptureSteady
                        ? 'bg-[#FF72A8]/25 text-[#FF72A8] ring-1 ring-[#FF72A8]/55'
                        : 'bg-white/[0.05] text-white/70 hover:text-white'
                    }`}
                  >
                    {autoCaptureSteady ? 'Waiting for Steady...' : 'Auto-Shoot When Steady'}
                  </button>
                </div>

                {cameraActive && motionMetrics && (
                  <p className="text-[11px] leading-relaxed text-white/65">
                    {motionMetrics.guidanceText}
                  </p>
                )}
              </div>
            ) : (
              <p className="text-xs text-white/55">
                Live optical motion detection is paused. Enable it to monitor hand shake, camera
                panning, and subject movement in real time.
              </p>
            )}
          </div>

          {/* Live AI Pose & Directing Guide */}
          <div className="rounded-3xl glass-panel border-gradient-glow p-5">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <UserCheck className="h-4 w-4 text-[#FF72A8]" />
                <h2 className="font-display text-base font-semibold text-white">
                  Pose Directing Script
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setPoseOverlay('none')}
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-medium transition ${
                  poseOverlay === 'none'
                    ? 'bg-white/15 text-white'
                    : 'bg-white/5 text-white/55 hover:text-white'
                }`}
              >
                Clear Cue
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {POSE_PRESETS.map((preset) => {
                const active = poseOverlay === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setPoseOverlay(preset.id)}
                    className={`rounded-2xl p-2.5 text-left transition ${
                      active
                        ? 'bg-gradient-to-br from-[#FF72A8]/25 to-[#A855F7]/20 ring-1 ring-[#FF72A8]/60'
                        : 'bg-[#09090F]/70 ring-1 ring-white/[0.06] hover:border-white/20'
                    }`}
                  >
                    <div className="text-xs font-semibold text-white">{preset.name}</div>
                    <div className="mt-0.5 text-[10px] text-white/55">{preset.genre}</div>
                  </button>
                );
              })}
            </div>

            {activePosePreset && (
              <div className="mt-3.5 space-y-2 rounded-2xl bg-[#09090F]/75 p-3.5 text-xs ring-1 ring-white/[0.06]">
                <div className="font-mono text-[10px] uppercase tracking-wider text-[#FFB36B]">
                  {activePosePreset.cameraHint}
                </div>
                <p className="text-white/80">
                  <span className="font-semibold text-white">Posture: </span>
                  {activePosePreset.postureCue}
                </p>
                <p className="text-white/75">
                  <span className="font-semibold text-white">Hands: </span>
                  {activePosePreset.handCue}
                </p>
                <p className="text-white/75">
                  <span className="font-semibold text-white">Chin & Gaze: </span>
                  {activePosePreset.gazeCue}
                </p>
              </div>
            )}
          </div>

          {/* Optical Calibration Controls */}
          <div className="rounded-3xl glass-panel p-5">
            <div className="mb-4 flex items-center gap-2">
              <Sliders className="h-4 w-4 text-[#A855F7]" />
              <h2 className="font-display text-base font-semibold text-white">
                Studio Optics Controls
              </h2>
            </div>

            <div className="space-y-4">
              {devices.length > 1 && (
                <div>
                  <label htmlFor="studio-camera-select" className="mb-1.5 block text-xs text-white/65">
                    Camera Lens Source
                  </label>
                  <select
                    id="studio-camera-select"
                    value={selectedDeviceId}
                    onChange={(e) => {
                      setSelectedDeviceId(e.target.value);
                      startCamera(e.target.value);
                    }}
                    className="w-full rounded-xl border border-white/10 bg-[#09090F] px-3 py-2 text-xs text-white outline-none focus:border-[#FF72A8]"
                  >
                    {devices.map((d, i) => (
                      <option key={d.deviceId} value={d.deviceId}>
                        {d.label || `Camera ${i + 1}`}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 text-white/70">
                    <Sun className="h-3.5 w-3.5 text-[#FFB36B]" />
                    Live Camera Brightness
                    {cameraActive && hardwareBrightnessActive && (
                      <span className="rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[9px] font-semibold text-emerald-300">
                        HW
                      </span>
                    )}
                  </span>
                  <span className="font-mono text-white">
                    {exposureBias}% · {formatBrightnessEv(exposureBias)}
                  </span>
                </div>
                <input
                  type="range"
                  min={MIN_BRIGHTNESS}
                  max={MAX_BRIGHTNESS}
                  step={2}
                  value={exposureBias}
                  aria-label="Live camera brightness trim"
                  onChange={(e) => setExposureBias(Number(e.target.value))}
                  className="w-full accent-[#FFB36B]"
                />
                <div className="mt-1.5 flex items-center justify-between gap-1.5">
                  {[
                    { label: 'Low Light 75%', val: 75 },
                    { label: 'Normal 100%', val: 100 },
                    { label: 'Bright 130%', val: 130 },
                    { label: 'Boost 155%', val: 155 },
                  ].map((preset) => (
                    <button
                      key={preset.val}
                      type="button"
                      onClick={() => setExposureBias(preset.val)}
                      className={`flex-1 rounded-full py-1 text-[10px] font-medium transition ${
                        exposureBias === preset.val
                          ? 'bg-[#FFB36B]/25 text-[#FFB36B] ring-1 ring-[#FFB36B]/55'
                          : 'bg-white/[0.04] text-white/60 hover:text-white'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 text-white/70">
                    <Grid3X3 className="h-3.5 w-3.5 text-[#A855F7]" />
                    Contrast Curve
                  </span>
                  <span className="font-mono text-white">{contrastBias}%</span>
                </div>
                <input
                  type="range"
                  min={75}
                  max={135}
                  value={contrastBias}
                  aria-label="Studio contrast curve"
                  onChange={(e) => setContrastBias(Number(e.target.value))}
                  className="w-full accent-[#A855F7]"
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 text-white/70">
                    <Aperture className="h-3.5 w-3.5 text-[#FF72A8]" />
                    Optical Crop Zoom
                  </span>
                  <span className="font-mono text-white">{digitalZoom.toFixed(1)}x</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={2.4}
                  step={0.1}
                  value={digitalZoom}
                  aria-label="Optical crop zoom"
                  onChange={(e) => setDigitalZoom(Number(e.target.value))}
                  className="w-full accent-[#FFB36B]"
                />
              </div>
            </div>
          </div>

          {/* Test with Curated Photography Shots */}
          <div className="rounded-3xl glass-panel p-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-display text-sm font-semibold text-white">
                Test With Curated Shots
              </h3>
              <span className="text-[11px] text-white/50">Instant AI Demo</span>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {CURATED_SAMPLES.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => handleAnalyzeSample(sample)}
                  disabled={isAnalyzing}
                  className="group relative overflow-hidden rounded-2xl bg-[#09090F] text-left ring-1 ring-white/10 transition hover:ring-[#FF72A8]/55 disabled:opacity-50"
                >
                  <img
                    src={sample.imageUrl}
                    alt={sample.title}
                    className="aspect-[4/3] w-full object-cover opacity-85 transition duration-300 group-hover:scale-105 group-hover:opacity-100"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#09090F] via-transparent to-transparent" />
                  <div className="absolute bottom-1.5 left-2 right-2 truncate text-[10px] font-medium text-white">
                    {sample.title}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Requirement-Based AI Camera Angle, Subject Placement & Framing Coach */}
      <AIGuidancePlanner
        activePlan={activeGuidance}
        onApplyToStudio={(plan) => {
          onApplyGuidance(plan);
          setShowGuidanceOverlay(true);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      {/* Photo & Pose Suggestion Library (Aesthetic, Natural, Sitting, Standing, Couple, Solo, Girls, Boys) */}
      <PhotoSuggestionsBrowser
        activeSuggestionId={activeSuggestionId}
        onSelectForStudio={(item) => {
          onSelectSuggestion(item.id);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      {/* Live AI Analysis Output Section */}
      {resultSession && (
        <motion.section
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="pt-2"
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-sm font-semibold text-emerald-300">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4" />
              <span>Analysis Complete · Saved to Dashboard Sessions</span>
            </div>
            <Link
              to="/editor"
              className="inline-flex items-center gap-1.5 rounded-full glass-pill px-3.5 py-1.5 text-xs font-semibold text-white transition hover:border-[#FF72A8]/50"
            >
              <Palette className="h-3.5 w-3.5 text-[#FF72A8]" />
              Color Grade This Shot
            </Link>
          </div>
          <AnalysisVisuals
            session={resultSession}
            profile={profile}
            allSessions={sessions}
          />
        </motion.section>
      )}
    </div>
  );
}
