import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Expand,
  Palette,
  Search,
  Shuffle,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import {
  PHOTO_SUGGESTIONS,
  SUGGESTION_CATEGORIES,
  type PhotoSuggestionItem,
  type SuggestionCategory,
} from '../../data/photoSuggestions';

interface PhotoSuggestionsBrowserProps {
  activeSuggestionId?: string;
  onSelectForStudio: (item: PhotoSuggestionItem) => void;
  compact?: boolean;
}

export function PhotoSuggestionsBrowser({
  activeSuggestionId,
  onSelectForStudio,
  compact = false,
}: PhotoSuggestionsBrowserProps) {
  const [selectedCat, setSelectedCat] = useState<SuggestionCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [previewItem, setPreviewItem] = useState<PhotoSuggestionItem | null>(null);

  const categoryCounts = useMemo(() => {
    const counts: Record<SuggestionCategory, number> = {
      All: PHOTO_SUGGESTIONS.length,
      Aesthetic: 0,
      Natural: 0,
      Sitting: 0,
      Standing: 0,
      Couple: 0,
      Solo: 0,
      Girls: 0,
      Boys: 0,
    };
    for (const item of PHOTO_SUGGESTIONS) {
      for (const cat of item.categories) {
        counts[cat] += 1;
      }
    }
    return counts;
  }, []);

  const filtered = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return PHOTO_SUGGESTIONS.filter((item) => {
      if (selectedCat !== 'All' && !item.categories.includes(selectedCat)) {
        return false;
      }
      if (!query) return true;
      return (
        item.title.toLowerCase().includes(query) ||
        item.poseDirection.toLowerCase().includes(query) ||
        item.handsAndExpression.toLowerCase().includes(query) ||
        item.lightingMood.toLowerCase().includes(query) ||
        item.cameraRecipe.toLowerCase().includes(query) ||
        item.categories.some((c) => c.toLowerCase().includes(query))
      );
    });
  }, [selectedCat, searchQuery]);

  const previewIndex = useMemo(() => {
    if (!previewItem) return -1;
    return filtered.findIndex((item) => item.id === previewItem.id);
  }, [filtered, previewItem]);

  useEffect(() => {
    if (!previewItem) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPreviewItem(null);
      } else if (e.key === 'ArrowRight' && filtered.length > 1) {
        const nextIdx = (Math.max(0, previewIndex) + 1) % filtered.length;
        setPreviewItem(filtered[nextIdx]);
      } else if (e.key === 'ArrowLeft' && filtered.length > 1) {
        const prevIdx = (Math.max(0, previewIndex) - 1 + filtered.length) % filtered.length;
        setPreviewItem(filtered[prevIdx]);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [previewItem, previewIndex, filtered]);

  const handleSurprise = () => {
    const pool = filtered.length > 0 ? filtered : PHOTO_SUGGESTIONS;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    if (pick) {
      onSelectForStudio(pick);
    }
  };

  return (
    <div className="rounded-3xl glass-panel border-gradient-glow p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-[#FF72A8]">
            <Sparkles className="h-3.5 w-3.5" />
            Curated Pose & Photo Ideas
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-2.5">
            <h2 className="font-display text-lg font-semibold text-white sm:text-xl">
              Photo & Pose Suggestion Library
            </h2>
            <span className="rounded-full bg-white/[0.06] px-2.5 py-0.5 font-mono text-[11px] text-[#FFB36B] ring-1 ring-white/10">
              {filtered.length} / {PHOTO_SUGGESTIONS.length} Poses
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-white/45" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search poses, lighting, lens..."
              aria-label="Search pose examples"
              className="w-52 rounded-full bg-[#09090F]/80 py-1.5 pl-8 pr-7 text-xs text-white placeholder:text-white/40 ring-1 ring-white/10 transition focus:outline-none focus:ring-[#FF72A8]/60 sm:w-60"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/50 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={handleSurprise}
            className="inline-flex items-center gap-1.5 rounded-full glass-pill px-3.5 py-1.5 text-xs font-semibold text-white transition hover:border-[#FF72A8]/50"
          >
            <Shuffle className="h-3.5 w-3.5 text-[#FFB36B]" />
            Random Shot Idea
          </button>
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="mb-5 flex flex-wrap gap-2">
        {SUGGESTION_CATEGORIES.map((cat) => {
          const active = selectedCat === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCat(cat.id)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                active
                  ? 'bg-gradient-to-r from-[#FF72A8] via-[#A855F7] to-[#60A5FA] text-white shadow-neonPurple'
                  : 'bg-[#09090F]/70 text-white/75 ring-1 ring-white/10 hover:border-[#FF72A8]/45 hover:text-white'
              }`}
            >
              <span>{cat.label}</span>
              <span
                className={`font-mono text-[10px] ${
                  active ? 'text-white/90' : 'text-white/45'
                }`}
              >
                {categoryCounts[cat.id]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Cards Grid */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl bg-[#09090F]/60 px-4 py-12 text-center ring-1 ring-white/[0.07]">
          <p className="text-sm font-medium text-white/80">
            No pose examples match &ldquo;{searchQuery}&rdquo; in this category.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCat('All');
              setSearchQuery('');
            }}
            className="mt-3 rounded-full glass-pill px-4 py-1.5 text-xs font-semibold text-[#FF72A8] transition hover:text-white"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div
          className={`grid gap-4 ${
            compact ? 'sm:grid-cols-2' : 'sm:grid-cols-2 lg:grid-cols-3'
          }`}
        >
          {filtered.map((item, idx) => {
            const isSelected = activeSuggestionId === item.id;
            return (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, delay: Math.min(idx * 0.025, 0.25) }}
                className={`group flex flex-col justify-between overflow-hidden rounded-2xl transition ${
                  isSelected
                    ? 'bg-gradient-to-br from-[#FF72A8]/18 via-[#A855F7]/15 to-[#09090F] ring-1 ring-[#FF72A8]/65'
                    : 'bg-[#09090F]/80 ring-1 ring-white/[0.08] hover:border-white/20'
                }`}
              >
                <div>
                  {/* Example Pose Photo Thumbnail */}
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#15131C]">
                    <img
                      src={item.imageUrl}
                      alt={`${item.title} example pose`}
                      loading="lazy"
                      onClick={() => setPreviewItem(item)}
                      className="h-full w-full cursor-pointer object-cover object-top transition duration-500 group-hover:scale-105"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090F] via-[#09090F]/20 to-transparent" />

                    <button
                      type="button"
                      onClick={() => setPreviewItem(item)}
                      title="View larger pose example"
                      className="absolute right-2.5 top-2.5 inline-flex h-8 w-8 items-center justify-center rounded-full glass-pill text-white/85 opacity-90 transition hover:scale-105 hover:text-white"
                    >
                      <Expand className="h-3.5 w-3.5" />
                    </button>

                    <div className="pointer-events-none absolute bottom-2.5 left-3 right-3 flex flex-wrap gap-1.5">
                      {item.categories.map((tag) => (
                        <span
                          key={tag}
                          className={`rounded-full px-2 py-0.5 text-[10px] font-medium backdrop-blur-md ${
                            tag === 'Aesthetic' || tag === 'Natural'
                              ? 'bg-[#FF72A8]/25 text-white ring-1 ring-[#FF72A8]/40'
                              : tag === 'Girls' || tag === 'Boys' || tag === 'Couple' || tag === 'Solo'
                                ? 'bg-[#A855F7]/25 text-white ring-1 ring-[#A855F7]/40'
                                : 'bg-[#FFB36B]/25 text-white ring-1 ring-[#FFB36B]/40'
                          }`}
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Text Directions */}
                  <div className="p-4 pb-2">
                    <h3 className="font-display text-sm font-semibold text-white">{item.title}</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-white/75">
                      {item.poseDirection}
                    </p>
                    <p className="mt-1.5 text-[11px] leading-relaxed text-white/60">
                      <span className="font-semibold text-white/80">Hands & Gaze: </span>
                      {item.handsAndExpression}
                    </p>
                  </div>
                </div>

                <div className="mx-4 mb-4 mt-2 space-y-2.5 border-t border-white/[0.06] pt-3">
                  <div className="flex items-start gap-1.5 text-[11px] text-white/60">
                    <Sun className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#FFB36B]" />
                    <span>{item.lightingMood}</span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[10px] text-white/55">
                      {item.cameraRecipe}
                    </span>

                    <div className="flex items-center gap-1.5">
                      <Link
                        to="/editor"
                        className="inline-flex items-center gap-1 rounded-full bg-white/[0.05] px-2.5 py-1 text-[10px] font-medium text-white/75 transition hover:bg-white/10 hover:text-white"
                      >
                        <Palette className="h-3 w-3 text-[#FFB36B]" />
                        {item.colorPresetName}
                      </Link>

                      <button
                        type="button"
                        onClick={() => onSelectForStudio(item)}
                        className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#FF72A8]/25 to-[#A855F7]/25 px-3 py-1 text-[10px] font-semibold text-white ring-1 ring-[#FF72A8]/45 transition hover:brightness-125"
                      >
                        <Camera className="h-3 w-3" />
                        {isSelected ? 'Active Cue' : 'Use in Studio'}
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Fullscreen Pose Example Lightbox */}
      <AnimatePresence>
        {previewItem && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={`${previewItem.title} pose example`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setPreviewItem(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl overflow-hidden rounded-3xl glass-panel border-gradient-glow"
            >
              <div className="relative bg-[#09090F]">
                <img
                  src={previewItem.imageUrl}
                  alt={previewItem.title}
                  className="max-h-[60vh] w-full object-contain"
                />
                {filtered.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        const prevIdx =
                          (Math.max(0, previewIndex) - 1 + filtered.length) % filtered.length;
                        setPreviewItem(filtered[prevIdx]);
                      }}
                      aria-label="Previous pose example"
                      className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full glass-pill p-2 text-white/85 transition hover:scale-105 hover:text-white"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const nextIdx = (Math.max(0, previewIndex) + 1) % filtered.length;
                        setPreviewItem(filtered[nextIdx]);
                      }}
                      aria-label="Next pose example"
                      className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full glass-pill p-2 text-white/85 transition hover:scale-105 hover:text-white"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setPreviewItem(null)}
                  aria-label="Close preview"
                  className="absolute right-3 top-3 rounded-full glass-pill p-2 text-white/80 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="space-y-2 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-lg font-bold text-white">
                    {previewItem.title}
                  </h3>
                  <span className="font-mono text-xs text-[#FFB36B]">
                    {previewItem.cameraRecipe}
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-white/80">
                  {previewItem.poseDirection}
                </p>
                <p className="text-xs leading-relaxed text-white/65">
                  <strong className="text-white/85">Hands & Gaze: </strong>
                  {previewItem.handsAndExpression}
                </p>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      onSelectForStudio(previewItem);
                      setPreviewItem(null);
                    }}
                    className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#FF72A8] via-[#A855F7] to-[#FFB36B] px-5 py-2 text-xs font-semibold text-[#09090F] shadow-neonPink transition hover:brightness-110"
                  >
                    <Camera className="h-3.5 w-3.5" />
                    Use This Pose in Studio
                  </button>
                  {previewIndex >= 0 && (
                    <span className="font-mono text-[11px] text-white/50">
                      {previewIndex + 1} of {filtered.length}
                    </span>
                  )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
