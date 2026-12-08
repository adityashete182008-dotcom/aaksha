import { Cpu, Flame, Moon, RotateCcw, Sparkles, UserCheck, Wand2, Zap } from 'lucide-react';
import {
  COLOR_PRESETS,
  type AiEnhanceMode,
  type AiEnhancementResult,
  type ColorGradingSettings,
  type CropAspect,
} from '../../utils/colorGrading';

interface ColorGradingPanelProps {
  settings: ColorGradingSettings;
  aiEnhancement: AiEnhancementResult | null;
  isEnhancing?: boolean;
  onChange: (next: ColorGradingSettings) => void;
  onAiEnhance: (mode: AiEnhanceMode) => void;
  onAutoGrade: () => void;
  onReset: () => void;
}

const ASPECTS: CropAspect[] = ['Original', '4:3', '1:1', '16:9', '9:16'];

interface SliderDef {
  key: keyof Omit<ColorGradingSettings, 'presetId' | 'aiFilterId' | 'aspect' | 'upscale2x'>;
  label: string;
  min: number;
  max: number;
  step?: number;
  unit?: string;
}

const ENHANCER_SLIDERS: SliderDef[] = [
  { key: 'sharpen', label: 'HD Detail Sharpen', min: 0, max: 100, unit: '%' },
  { key: 'denoise', label: 'Noise Reduction', min: 0, max: 100, unit: '%' },
  { key: 'hdrBoost', label: 'HDR Dynamic Range', min: 0, max: 100, unit: '%' },
];

const SLIDERS: SliderDef[] = [
  { key: 'exposure', label: 'Exposure', min: -50, max: 50 },
  { key: 'contrast', label: 'Contrast', min: -50, max: 50 },
  { key: 'shadows', label: 'Shadows', min: -50, max: 50 },
  { key: 'highlights', label: 'Highlights', min: -50, max: 50 },
  { key: 'warmth', label: 'Warmth', min: -50, max: 50 },
  { key: 'tint', label: 'Tint', min: -50, max: 50 },
  { key: 'saturation', label: 'Saturation', min: -100, max: 100 },
  { key: 'vibrance', label: 'Vibrance', min: -50, max: 50 },
  { key: 'clarity', label: 'Clarity', min: 0, max: 100 },
  { key: 'fade', label: 'Fade', min: 0, max: 50 },
  { key: 'vignette', label: 'Vignette', min: 0, max: 100 },
  { key: 'straighten', label: 'Straighten', min: -15, max: 15, step: 0.5, unit: '°' },
];

const AI_ENHANCE_MODES: Array<{
  id: AiEnhanceMode;
  presetId: 'auto' | 'heritage' | 'portrait' | 'lowlight' | 'hd2x';
  label: string;
  desc: string;
  icon: typeof Wand2;
}> = [
  { id: 'auto', presetId: 'auto', label: 'AI Auto Enhance', desc: 'Balanced sharpness, HDR & tone', icon: Wand2 },
  { id: 'heritage', presetId: 'heritage', label: 'Heritage Editorial', desc: 'Rich terracotta, crisp cream & skin', icon: Flame },
  { id: 'portrait', presetId: 'portrait', label: 'Portrait Clarity', desc: 'Softened contrast & crisp detail', icon: UserCheck },
  { id: 'low-light', presetId: 'lowlight', label: 'Low-Light Rescue', desc: 'Lift shadows & reduce the dark look', icon: Moon },
  { id: 'hd-upscale', presetId: 'hd2x', label: 'HD Detail 2×', desc: 'High-quality 2× canvas enlargement', icon: Zap },
];

export function ColorGradingPanel({
  settings,
  aiEnhancement,
  isEnhancing = false,
  onChange,
  onAiEnhance,
  onAutoGrade,
  onReset,
}: ColorGradingPanelProps) {
  const applyPreset = (presetId: string) => {
    const preset = COLOR_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    onChange({
      ...settings,
      ...preset.values,
      presetId,
      aiFilterId: null,
    });
  };

  const updateField = (
    key: keyof Omit<ColorGradingSettings, 'presetId' | 'aiFilterId' | 'aspect' | 'upscale2x'>,
    value: number
  ) => {
    onChange({
      ...settings,
      presetId: 'custom',
      [key]: value,
    });
  };

  return (
    <div className="space-y-5">
      {/* AI Photo Enhancer Card */}
      <div className="rounded-3xl glass-panel border-gradient-glow p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Cpu className="h-4 w-4 text-[#FF72A8]" />
            <span className="font-display text-sm font-semibold text-white">
              AI Photo Enhancer
            </span>
          </div>
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1 rounded-full bg-white/[0.05] px-2.5 py-1 text-[11px] text-white/70 transition hover:bg-white/10 hover:text-white"
          >
            <RotateCcw className="h-3 w-3" />
            Reset All
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {AI_ENHANCE_MODES.map((m) => {
            const Icon = m.icon;
            const active = settings.aiFilterId === m.presetId;
            return (
              <button
                key={m.id}
                type="button"
                disabled={isEnhancing}
                onClick={() => onAiEnhance(m.id)}
                aria-pressed={active}
                className={`rounded-2xl p-3 text-left transition disabled:opacity-50 ${
                  active
                    ? 'bg-gradient-to-br from-[#FF72A8]/25 via-[#A855F7]/20 to-[#09090F] ring-1 ring-[#FF72A8]/65'
                    : 'bg-[#09090F]/75 ring-1 ring-white/[0.08] hover:border-[#FF72A8]/45'
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                  <Icon className="h-3.5 w-3.5 text-[#FFB36B]" />
                  <span>{m.label}</span>
                </div>
                <div className="mt-1 text-[10px] text-white/55">{m.desc}</div>
              </button>
            );
          })}
        </div>

        {aiEnhancement && (
          <div className="mt-3 rounded-2xl bg-[#09090F]/80 p-3 text-[11px] ring-1 ring-[#FF72A8]/25">
            <div className="font-semibold text-[#FFB36B]">{aiEnhancement.modeLabel} Applied</div>
            <p className="mt-0.5 text-white/70">{aiEnhancement.summary}</p>
            <ul className="mt-1.5 space-y-0.5 text-white/80">
              {aiEnhancement.appliedActions.map((act, idx) => (
                <li key={idx}>• {act}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Manual Photo Enhancer Sliders (Sharpen, Denoise, HDR, 2x Upscale) */}
      <div className="rounded-3xl glass-panel p-5">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#FFB36B]">
            Photo Enhancer Controls
          </span>
          <button
            type="button"
            onClick={() => onChange({ ...settings, upscale2x: !settings.upscale2x })}
            className={`rounded-full px-3 py-1 font-mono text-[10px] font-semibold transition ${
              settings.upscale2x
                ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/50'
                : 'bg-white/[0.05] text-white/65 hover:text-white'
            }`}
          >
            {settings.upscale2x ? '2x HD Upscale ON' : '2x Upscale OFF'}
          </button>
        </div>

        <div className="space-y-3.5">
          {ENHANCER_SLIDERS.map((s) => {
            const value = settings[s.key];
            const pct = ((value - s.min) / (s.max - s.min)) * 100;
            return (
              <div key={s.key} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <button
                    type="button"
                    title="Double-click to reset slider"
                    onDoubleClick={() => updateField(s.key, 0)}
                    className="font-medium text-white/90 hover:text-[#FFB36B]"
                  >
                    {s.label}
                  </button>
                  <span className="font-mono text-xs tabular-nums text-[#FFB36B]">
                    +{value}%
                  </span>
                </div>
                <input
                  type="range"
                  min={s.min}
                  max={s.max}
                  step={s.step ?? 1}
                  value={value}
                  aria-label={s.label}
                  onChange={(e) => updateField(s.key, Number(e.target.value))}
                  className="aaksha-slider w-full"
                  style={{
                    background: `linear-gradient(90deg, #ff72a8 0%, #ffb36b ${pct}%, rgba(255,255,255,0.22) ${pct}%, rgba(255,255,255,0.22) 100%)`,
                  }}
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* Top Action Row + Color Presets */}
      <div className="rounded-3xl glass-panel p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-white/60">
            Color Presets
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onAutoGrade}
              className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#FF72A8]/25 via-[#A855F7]/25 to-[#FFB36B]/25 px-3 py-1 text-[11px] font-semibold text-white ring-1 ring-[#FF72A8]/45 transition hover:brightness-125"
            >
              <Sparkles className="h-3 w-3 text-[#FF72A8]" />
              AI Auto-Grade
            </button>
          </div>
        </div>

        {/* Preset Pills (matching luminous gradient active pill style) */}
        <div className="flex flex-wrap gap-2">
          {COLOR_PRESETS.map((preset) => {
            const active = settings.presetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset.id)}
                className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                  active
                    ? 'bg-gradient-to-r from-[#FF72A8] via-[#A855F7] to-[#60A5FA] text-white shadow-neonPurple'
                    : 'bg-[#09090F]/70 text-white/80 ring-1 ring-white/15 hover:border-[#FF72A8]/50 hover:text-white'
                }`}
              >
                {preset.name}
              </button>
            );
          })}
        </div>

        {/* Crop Aspect Selector */}
        <div className="mt-5">
          <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-white/55">
            Crop Aspect
          </div>
          <div className="flex flex-wrap gap-2">
            {ASPECTS.map((aspect) => {
              const active = settings.aspect === aspect;
              return (
                <button
                  key={aspect}
                  type="button"
                  onClick={() => onChange({ ...settings, aspect })}
                  className={`rounded-xl px-3.5 py-1.5 text-xs font-medium transition ${
                    active
                      ? 'bg-[#A855F7]/20 text-white ring-1 ring-[#A855F7]/75'
                      : 'bg-[#09090F]/65 text-white/70 ring-1 ring-white/10 hover:text-white'
                  }`}
                >
                  {aspect}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Sliders Panel */}
      <div className="rounded-3xl glass-panel p-5">
        <div className="space-y-3.5">
          {SLIDERS.map((s) => {
            const value = settings[s.key];
            const pct = ((value - s.min) / (s.max - s.min)) * 100;
            const formatted =
              s.unit === '°'
                ? `${value > 0 ? `+${value}` : value}°`
                : `${value > 0 ? `+${value}` : value}`;

            return (
              <div key={s.key} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <button
                    type="button"
                    title="Double-click to reset slider"
                    onDoubleClick={() => updateField(s.key, 0)}
                    className="font-medium text-white/90 hover:text-[#FF72A8]"
                  >
                    {s.label}
                  </button>
                  <span className="font-mono text-xs tabular-nums text-white/75">
                    {formatted}
                  </span>
                </div>
                <input
                  type="range"
                  min={s.min}
                  max={s.max}
                  step={s.step ?? 1}
                  value={value}
                  aria-label={s.label}
                  onChange={(e) => updateField(s.key, Number(e.target.value))}
                  className="aaksha-slider w-full"
                  style={{
                    background: `linear-gradient(90deg, #a78bfa 0%, #c084fc ${pct}%, rgba(255,255,255,0.22) ${pct}%, rgba(255,255,255,0.22) 100%)`,
                  }}
                />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

