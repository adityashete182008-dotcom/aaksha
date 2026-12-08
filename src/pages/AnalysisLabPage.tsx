import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Aperture, Camera, ImagePlus, Palette, Sparkles } from 'lucide-react';
import { AnalysisVisuals } from '../components/analysis/AnalysisVisuals';
import { analyzePhotoWithGemini, fetchAiHealthStatus } from '../services/geminiService';
import type { PhotoSession, PhotographerProfile } from '../types/photography';
import { analyzeImagePixels } from '../utils/pixelAnalyzer';

interface AnalysisLabPageProps {
  sessions: PhotoSession[];
  selectedSessionId: string;
  profile: PhotographerProfile;
  onSelectSession: (id: string) => void;
  onSessionCreated: (session: PhotoSession) => void;
}

export function AnalysisLabPage({
  sessions,
  selectedSessionId,
  profile,
  onSelectSession,
  onSessionCreated,
}: AnalysisLabPageProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [aiStatus, setAiStatus] = useState<{ aiConfigured: boolean; model: string } | null>(null);

  useEffect(() => {
    void fetchAiHealthStatus().then(setAiStatus);
  }, []);

  const activeSession =
    sessions.find((s) => s.id === selectedSessionId) ?? sessions[0];

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) {
        setUploadError('Could not read the selected image file.');
        return;
      }
      setAnalyzing(true);
      try {
        const telemetry = await analyzeImagePixels(dataUrl);
        const analysis = await analyzePhotoWithGemini(dataUrl, telemetry, profile, sessions);
        const session: PhotoSession = {
          id: `lab-${Date.now()}`,
          title: file.name.replace(/\.[^.]+$/, '') || 'Lab Inspection',
          imageUrl: dataUrl,
          capturedAt: new Date().toISOString(),
          category: 'Lab Upload',
          telemetry,
          analysis,
        };
        onSessionCreated(session);
        onSelectSession(session.id);
      } catch (err) {
        setUploadError(
          err instanceof Error
            ? err.message
            : 'Unable to analyze this image. Please try a JPEG, PNG, or WebP photo.'
        );
      } finally {
        setAnalyzing(false);
      }
    };
    reader.onerror = () => {
      setUploadError('Failed to read the uploaded file.');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 pb-20 pt-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#A855F7]">
            <Aperture className="h-3.5 w-3.5" />
            SVG Composition & Optical Lab
          </div>
          <h1 className="mt-1 font-display text-3xl font-bold text-white sm:text-4xl">
            AI Analysis Visualization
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
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={analyzing}
            className="inline-flex items-center gap-2 rounded-full glass-pill px-4 py-2 text-xs font-semibold text-white transition hover:border-[#FF72A8]/50 disabled:opacity-50"
          >
            {analyzing ? (
              <Sparkles className="h-3.5 w-3.5 animate-spin text-[#FF72A8]" />
            ) : (
              <ImagePlus className="h-3.5 w-3.5 text-[#FF72A8]" />
            )}
            {analyzing ? 'Analyzing Frame...' : 'Analyze New Photo'}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            onChange={handleUpload}
            className="hidden"
          />
          <Link
            to="/editor"
            className="inline-flex items-center gap-2 rounded-full glass-pill px-4 py-2 text-xs font-semibold text-white transition hover:border-[#FF72A8]/50"
          >
            <Palette className="h-3.5 w-3.5 text-[#FFB36B]" />
            Color Grade
          </Link>
          <Link
            to="/studio"
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#FF72A8] via-[#A855F7] to-[#FFB36B] px-5 py-2 text-xs font-semibold text-[#09090F] shadow-neonPink transition hover:brightness-110"
          >
            <Camera className="h-3.5 w-3.5" />
            Open Camera Studio
          </Link>
        </div>
      </div>

      {uploadError && (
        <div className="flex items-start gap-2.5 rounded-2xl bg-rose-500/15 px-4 py-3 text-xs text-rose-200 ring-1 ring-rose-500/30">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{uploadError}</span>
        </div>
      )}

      {/* Session Switcher Strip */}
      <div className="flex gap-3 overflow-x-auto pb-2">
        {sessions.map((s) => {
          const selected = activeSession?.id === s.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => onSelectSession(s.id)}
              className={`flex shrink-0 items-center gap-3 rounded-2xl p-2 pr-4 transition ${
                selected
                  ? 'glass-panel ring-1 ring-[#FF72A8]/60'
                  : 'bg-white/[0.03] ring-1 ring-white/[0.07] hover:bg-white/[0.06]'
              }`}
            >
              <img
                src={s.imageUrl}
                alt={s.title}
                className="h-11 w-14 rounded-xl object-cover"
              />
              <div className="text-left">
                <div className="max-w-[140px] truncate text-xs font-semibold text-white">
                  {s.title}
                </div>
                <div className="font-mono text-[11px] text-[#FF72A8]">
                  {s.analysis.overallScore} pts · {s.category}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {activeSession && (
        <AnalysisVisuals
          session={activeSession}
          profile={profile}
          allSessions={sessions}
        />
      )}
    </div>
  );
}

