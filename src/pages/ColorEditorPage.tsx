import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Eye,
  ImagePlus,
  Palette,
  Save,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { ColorGradingPanel } from '../components/editor/ColorGradingPanel';
import { analyzePhotoWithGemini } from '../services/geminiService';
import type { PhotoSession, PhotographerProfile } from '../types/photography';
import {
  computeAiAutoGrade,
  computeAiPhotoEnhancement,
  DEFAULT_GRADING,
  renderGradedImage,
  type AiEnhanceMode,
  type AiEnhancementResult,
  type ColorGradingSettings,
} from '../utils/colorGrading';
import { analyzeImagePixels } from '../utils/pixelAnalyzer';

interface ColorEditorPageProps {
  sessions: PhotoSession[];
  selectedSessionId: string;
  profile: PhotographerProfile;
  onSelectSession: (id: string) => void;
  onSessionCreated: (session: PhotoSession) => void;
}

export function ColorEditorPage({
  sessions,
  selectedSessionId,
  profile,
  onSelectSession,
  onSessionCreated,
}: ColorEditorPageProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const activeSession =
    sessions.find((s) => s.id === selectedSessionId) ?? sessions[0];

  const [sourceUrl, setSourceUrl] = useState<string>(activeSession?.imageUrl ?? '');
  const [sourceTitle, setSourceTitle] = useState<string>(activeSession?.title ?? 'Studio Grade');
  const [settings, setSettings] = useState<ColorGradingSettings>(DEFAULT_GRADING);
  const [gradedPreviewUrl, setGradedPreviewUrl] = useState<string>('');
  const [splitPercent, setSplitPercent] = useState<number>(100); // 100 = full graded, <100 = before/after wipe
  const [holdCompare, setHoldCompare] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [isEnhancing, setIsEnhancing] = useState<boolean>(false);
  const [aiEnhancement, setAiEnhancement] = useState<AiEnhancementResult | null>(null);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);

  useEffect(() => {
    if (activeSession) {
      setSourceUrl(activeSession.imageUrl);
      setSourceTitle(activeSession.title);
      setSettings(DEFAULT_GRADING);
      setAiEnhancement(null);
      setSaveNotice(null);
    }
  }, [activeSession]);

  // Debounced live canvas render of graded preview (720px preview for snappy real-time slider feedback)
  useEffect(() => {
    if (!sourceUrl) return;
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        const canvas = await renderGradedImage(sourceUrl, settings, 820);
        if (!cancelled) {
          setGradedPreviewUrl(canvas.toDataURL('image/jpeg', 0.9));
        }
      } catch {
        // Keep previous preview if load fails
      }
    }, 35);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [sourceUrl, settings]);

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorNotice(null);
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) {
        setErrorNotice('Could not read the selected image file.');
        return;
      }
      setSourceUrl(dataUrl);
      setSourceTitle(file.name.replace(/\.[^.]+$/, '') || 'Custom Edit');
      setSettings(DEFAULT_GRADING);
      setAiEnhancement(null);
      setSaveNotice(null);
    };
    reader.onerror = () => {
      setErrorNotice('Failed to load the selected image. Please try a JPEG, PNG, or WebP file.');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleAiEnhance = async (mode: AiEnhanceMode) => {
    if (!sourceUrl) return;
    setIsEnhancing(true);
    setErrorNotice(null);
    try {
      const telemetry =
        activeSession && activeSession.imageUrl === sourceUrl
          ? activeSession.telemetry
          : await analyzeImagePixels(sourceUrl);
      const result = computeAiPhotoEnhancement(telemetry, mode, settings.aspect);
      setSettings(result.settings);
      setAiEnhancement(result);
      setSaveNotice(`${result.modeLabel} applied.`);
    } catch (err) {
      setErrorNotice(err instanceof Error ? err.message : 'Unable to enhance this image.');
    } finally {
      setIsEnhancing(false);
    }
  };

  const handleAutoGrade = async () => {
    if (!sourceUrl) return;
    setErrorNotice(null);
    try {
      const telemetry =
        activeSession && activeSession.imageUrl === sourceUrl
          ? activeSession.telemetry
          : await analyzeImagePixels(sourceUrl);
      setAiEnhancement(null);
      setSettings((prev) => computeAiAutoGrade(telemetry, prev.aspect));
    } catch (err) {
      setErrorNotice(err instanceof Error ? err.message : 'Unable to auto-grade this image.');
    }
  };

  const handleDownload = async () => {
    if (!sourceUrl) return;
    setErrorNotice(null);
    try {
      const targetDim = settings.upscale2x ? 2400 : 2048;
      const fullCanvas = await renderGradedImage(sourceUrl, settings, targetDim);
      const link = document.createElement('a');
      link.download = `${sourceTitle.toLowerCase().replace(/\s+/g, '-')}-${
        settings.upscale2x ? 'enhanced-2x' : 'enhanced'
      }.jpg`;
      link.href = fullCanvas.toDataURL('image/jpeg', 0.94);
      link.click();
    } catch (err) {
      setErrorNotice(err instanceof Error ? err.message : 'Failed to export image.');
    }
  };

  const handleSaveSession = async () => {
    if (!sourceUrl) return;
    setIsSaving(true);
    setSaveNotice(null);
    setErrorNotice(null);
    try {
      const exportCanvas = await renderGradedImage(sourceUrl, settings, 1280);
      const gradedDataUrl = exportCanvas.toDataURL('image/jpeg', 0.9);
      const telemetry = await analyzeImagePixels(gradedDataUrl);
      const analysis = await analyzePhotoWithGemini(
        gradedDataUrl,
        telemetry,
        profile,
        sessions
      );
      const newSession: PhotoSession = {
        id: `graded-${Date.now()}`,
        title: `${sourceTitle} (Graded)`,
        imageUrl: gradedDataUrl,
        capturedAt: new Date().toISOString(),
        category: activeSession?.category || 'Color Graded',
        telemetry,
        analysis,
      };
      onSessionCreated(newSession);
      onSelectSession(newSession.id);
      setSaveNotice('Saved graded photo & updated AI score in Dashboard.');
    } catch (err) {
      setErrorNotice(err instanceof Error ? err.message : 'Failed to save graded shot.');
    } finally {
      setIsSaving(false);
    }
  };

  const displayPercent = holdCompare ? 0 : splitPercent;

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 pb-20 pt-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#FF72A8]">
            <Palette className="h-3.5 w-3.5" />
            AI Photo Enhancer & Pro Color Studio
          </div>
          <h1 className="mt-1 font-display text-3xl font-bold text-white sm:text-4xl">
            AAKSHA Enhancer & Color Studio
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-full glass-pill px-4 py-2 text-xs font-semibold text-white transition hover:border-[#A855F7]/50"
          >
            <ImagePlus className="h-3.5 w-3.5 text-[#A855F7]" />
            Open Photo
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            onChange={handleUpload}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => void handleAiEnhance('auto')}
            disabled={isEnhancing || !sourceUrl}
            className="inline-flex items-center gap-2 rounded-full glass-pill px-4 py-2 text-xs font-semibold text-white transition hover:border-[#FF72A8]/55 disabled:opacity-50"
          >
            <Sparkles className={`h-3.5 w-3.5 text-[#FF72A8] ${isEnhancing ? 'animate-spin' : ''}`} />
            {isEnhancing ? 'Enhancing...' : 'AI Enhance'}
          </button>

          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-2 rounded-full glass-pill px-4 py-2 text-xs font-semibold text-white transition hover:border-[#FF72A8]/50"
          >
            <Download className="h-3.5 w-3.5 text-[#FFB36B]" />
            {settings.upscale2x ? 'Export 2x HD' : 'Export JPEG'}
          </button>

          <button
            type="button"
            onClick={handleSaveSession}
            disabled={isSaving}
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#FF72A8] via-[#A855F7] to-[#FFB36B] px-5 py-2 text-xs font-semibold text-[#09090F] shadow-neonPink transition hover:brightness-110 disabled:opacity-50"
          >
            {isSaving ? (
              <Sparkles className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Save className="h-3.5 w-3.5" />
            )}
            {isSaving ? 'Re-Scoring Grade...' : 'Save Graded Shot'}
          </button>
        </div>
      </div>

      {/* Session Picker Strip */}
      <div className="flex gap-3 overflow-x-auto pb-1">
        {sessions.map((s) => {
          const selected = activeSession?.id === s.id && sourceUrl === s.imageUrl;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                onSelectSession(s.id);
                setSourceUrl(s.imageUrl);
                setSourceTitle(s.title);
                setSettings(DEFAULT_GRADING);
                setAiEnhancement(null);
                setSaveNotice(null);
                setErrorNotice(null);
              }}
              className={`flex shrink-0 items-center gap-3 rounded-2xl p-2 pr-4 transition ${
                selected
                  ? 'glass-panel ring-1 ring-[#FF72A8]/60'
                  : 'bg-white/[0.03] ring-1 ring-white/[0.07] hover:bg-white/[0.06]'
              }`}
            >
              <img
                src={s.imageUrl}
                alt={s.title}
                className="h-10 w-13 rounded-xl object-cover"
              />
              <div className="text-left">
                <div className="max-w-[140px] truncate text-xs font-semibold text-white">
                  {s.title}
                </div>
                <div className="font-mono text-[10px] text-white/55">{s.category}</div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Split Workspace: Canvas Preview Left, Presets + Sliders Right */}
      <div className="grid items-start gap-6 lg:grid-cols-12">
        {/* Left Canvas Preview + Before/After Controls */}
        <div className="lg:col-span-7 lg:sticky lg:top-24">
          <div className="rounded-3xl glass-panel border-gradient-glow p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs">
                <SlidersHorizontal className="h-3.5 w-3.5 text-[#FF72A8]" />
                <span className="font-display font-semibold text-white">{sourceTitle}</span>
                <span className="rounded-full bg-white/[0.06] px-2.5 py-0.5 font-mono text-[10px] text-white/70">
                  {settings.aspect}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onPointerDown={() => setHoldCompare(true)}
                  onPointerUp={() => setHoldCompare(false)}
                  onPointerLeave={() => setHoldCompare(false)}
                  className="inline-flex items-center gap-1.5 rounded-full glass-pill px-3 py-1 text-[11px] font-medium text-white/80 transition hover:text-white"
                >
                  <Eye className="h-3.5 w-3.5 text-[#FFB36B]" />
                  {holdCompare ? 'Original' : 'Hold for Original'}
                </button>
                <button
                  type="button"
                  onClick={() => setSplitPercent((p) => (p === 100 ? 50 : 100))}
                  className={`rounded-full px-3 py-1 text-[11px] font-medium transition ${
                    splitPercent < 100
                      ? 'bg-[#A855F7]/25 text-white ring-1 ring-[#A855F7]/55'
                      : 'bg-white/[0.05] text-white/70 hover:text-white'
                  }`}
                >
                  {splitPercent < 100 ? 'Split Compare ON' : 'Split Compare'}
                </button>
              </div>
            </div>

            {/* Preview Frame (fixed height so photo never moves/jumps during enhancement) */}
            <div className="relative flex h-[380px] items-center justify-center overflow-hidden rounded-2xl bg-[#09090F] ring-1 ring-white/10 sm:h-[520px]">
              {/* Original Image Base */}
              {sourceUrl && (
                <img
                  src={sourceUrl}
                  alt="Original frame"
                  className="h-full w-full object-contain opacity-100"
                />
              )}

              {/* Graded Image Clipped Overlay */}
              {gradedPreviewUrl && (
                <img
                  src={gradedPreviewUrl}
                  alt="Color graded preview"
                  className="absolute inset-0 h-full w-full object-contain"
                  style={{
                    clipPath: `inset(0 ${100 - displayPercent}% 0 0)`,
                  }}
                />
              )}

              {/* Split Divider Line */}
              {splitPercent < 100 && !holdCompare && (
                <div
                  style={{ left: `${splitPercent}%` }}
                  className="pointer-events-none absolute bottom-0 top-0 z-10 w-0.5 bg-gradient-to-b from-[#FF72A8] via-white to-[#A855F7] shadow-[0_0_14px_#FF72A8]"
                >
                  <span className="absolute left-1/2 top-3 -translate-x-1/2 rounded-full bg-[#09090F]/90 px-2 py-0.5 font-mono text-[10px] text-white ring-1 ring-white/20">
                    Enhanced | Original
                  </span>
                </div>
              )}
            </div>

            {saveNotice && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="mt-3 flex items-center gap-2 rounded-2xl bg-emerald-500/15 px-3.5 py-2 text-xs font-medium text-emerald-300 ring-1 ring-emerald-400/35"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{saveNotice}</span>
              </motion.div>
            )}

            {errorNotice && (
              <div className="mt-3 flex items-center gap-2 rounded-2xl bg-rose-500/15 px-3.5 py-2 text-xs font-medium text-rose-200 ring-1 ring-rose-400/35">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{errorNotice}</span>
              </div>
            )}

            {splitPercent < 100 && (
              <div className="mt-3 flex items-center gap-3 px-1">
                <span className="text-[11px] text-white/55">Wipe</span>
                <input
                  type="range"
                  min={5}
                  max={95}
                  value={splitPercent}
                  aria-label="Before and after split compare wipe"
                  onChange={(e) => setSplitPercent(Number(e.target.value))}
                  className="aaksha-slider w-full"
                  style={{
                    background: `linear-gradient(90deg, #ff72a8 0%, #a855f7 ${splitPercent}%, rgba(255,255,255,0.2) ${splitPercent}%)`,
                  }}
                />
              </div>
            )}
          </div>
        </div>

        {/* Right Grading & Enhancer Controls */}
        <div className="lg:col-span-5">
          <ColorGradingPanel
            settings={settings}
            aiEnhancement={aiEnhancement}
            isEnhancing={isEnhancing}
            onChange={(next) => {
              setSettings(next);
              if (next.presetId !== 'ai-enhanced') {
                setAiEnhancement(null);
              }
            }}
            onAiEnhance={(mode) => void handleAiEnhance(mode)}
            onAutoGrade={handleAutoGrade}
            onReset={() => {
              setSettings(DEFAULT_GRADING);
              setAiEnhancement(null);
              setSaveNotice(null);
            }}
          />
        </div>
      </div>
    </div>
  );
}

