import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight, Maximize2, Minimize2, X } from 'lucide-react';
import type { Chronicle, PortalSection } from '../types/portal';
import { SmartIllustration } from './SmartIllustration';

interface ChronicleReaderModalProps {
  chronicle: Chronicle | null;
  section?: PortalSection;
  hasPrev: boolean;
  hasNext: boolean;
  onPrev: () => void;
  onNext: () => void;
  onClose: () => void;
}

function estimateReadingMinutes(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  if (words === 0) return 0;
  return Math.max(1, Math.ceil(words / 190));
}

export function ChronicleReaderModal({
  chronicle,
  section,
  hasPrev,
  hasNext,
  onPrev,
  onNext,
  onClose,
}: ChronicleReaderModalProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    if (!chronicle) return;
    setZoomed(false);
    setScrollProgress(0);
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
  }, [chronicle?.id]);

  useEffect(() => {
    if (!chronicle) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (zoomed) {
          setZoomed(false);
        } else {
          onClose();
        }
      } else if (e.key === 'ArrowLeft' && hasPrev && !zoomed) {
        onPrev();
      } else if (e.key === 'ArrowRight' && hasNext && !zoomed) {
        onNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [chronicle, zoomed, hasPrev, hasNext, onPrev, onNext, onClose]);

  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const maxScroll = el.scrollHeight - el.clientHeight;
    if (maxScroll <= 0) {
      setScrollProgress(1);
      return;
    }
    setScrollProgress(Math.min(1, Math.max(0, el.scrollTop / maxScroll)));
  };

  return (
    <AnimatePresence>
      {chronicle && (
        <motion.div
          key="reader-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[70] flex flex-col"
          style={{ backgroundColor: 'var(--portal-bg)' }}
          role="dialog"
          aria-modal="true"
          aria-label={chronicle.title || 'Leitura da crônica'}
        >
          {/* Top reading progress hairline */}
          <div className="h-[2px] w-full relative overflow-hidden shrink-0" style={{ backgroundColor: 'var(--portal-border)' }}>
            <div
              className="h-full origin-left transition-transform duration-150"
              style={{
                backgroundColor: 'var(--portal-accent)',
                transform: `scaleX(${scrollProgress})`,
              }}
            />
          </div>

          {/* Minimal editorial modal header */}
          <div
            className="flex items-center justify-between gap-4 px-5 sm:px-8 py-4 border-b shrink-0"
            style={{ borderColor: 'var(--portal-border)' }}
          >
            <div className="flex items-center gap-2.5 text-xs min-w-0 truncate" style={{ color: 'var(--portal-muted)' }}>
              {section && <span className="truncate">{section.name}</span>}
              {section && chronicle.fictionalDate && <span aria-hidden="true">·</span>}
              {chronicle.fictionalDate && (
                <span className="font-mono tabular-nums truncate">{chronicle.fictionalDate}</span>
              )}
              {!section && !chronicle.fictionalDate && <span>Arquivo de crônica</span>}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0"
              style={{
                borderColor: 'var(--portal-border-strong)',
                color: 'var(--portal-text)',
              }}
            >
              <span>Fechar</span>
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Main reading canvas */}
          <div
            ref={scrollContainerRef}
            onScroll={handleScroll}
            className="flex-1 overflow-y-auto"
          >
            <motion.article
              key={chronicle.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="max-w-3xl mx-auto px-5 sm:px-8 py-10 sm:py-16"
            >
              {/* Clean unboxed editorial metadata */}
              {(chronicle.fictionalDate || section || chronicle.content) && (
                <div
                  className="flex flex-wrap items-center gap-2 text-xs mb-5"
                  style={{ color: 'var(--portal-muted)' }}
                >
                  {chronicle.fictionalDate && (
                    <span className="font-mono tabular-nums" style={{ color: 'var(--portal-accent)' }}>
                      {chronicle.fictionalDate}
                    </span>
                  )}
                  {chronicle.fictionalDate && section && <span aria-hidden="true">·</span>}
                  {section && <span>{section.name}</span>}
                  {(chronicle.fictionalDate || section) && estimateReadingMinutes(chronicle.content) > 0 && (
                    <span aria-hidden="true">·</span>
                  )}
                  {estimateReadingMinutes(chronicle.content) > 0 && (
                    <span className="tabular-nums">
                      {estimateReadingMinutes(chronicle.content)} min de leitura
                    </span>
                  )}
                </div>
              )}

              {/* Title (optional) */}
              {chronicle.title && (
                <h1 className="font-serif text-4xl sm:text-5xl font-bold leading-[1.06] tracking-tight text-balance mb-5">
                  {chronicle.title}
                </h1>
              )}

              {/* Description / Epigraph (optional) */}
              {chronicle.description && (
                <p
                  className="italic text-lg sm:text-xl leading-relaxed mb-9"
                  style={{ color: 'var(--portal-muted)' }}
                >
                  {chronicle.description}
                </p>
              )}

              {/* Illustration (optional) */}
              {chronicle.illustrationUrl && (
                <figure className="mb-10">
                  <div
                    className={`relative border overflow-hidden ${
                      zoomed ? 'max-h-none' : 'aspect-[16/10]'
                    }`}
                    style={{
                      borderColor: 'var(--portal-border)',
                      backgroundColor: 'var(--portal-surface)',
                    }}
                  >
                    <SmartIllustration
                      src={chronicle.illustrationUrl}
                      driveFileId={chronicle.illustrationDriveFileId}
                      alt={chronicle.illustrationCaption || chronicle.title || 'Ilustração da crônica'}
                      fallbackTitle={chronicle.title || 'Ilustração'}
                      className={zoomed ? 'w-full h-auto object-contain' : 'w-full h-full object-cover'}
                    />
                    <button
                      type="button"
                      onClick={() => setZoomed((z) => !z)}
                      aria-label={zoomed ? 'Reduzir ilustração' : 'Ampliar ilustração'}
                      className="absolute bottom-3 right-3 p-2.5 backdrop-blur-sm border transition-opacity hover:opacity-100 opacity-85 cursor-pointer"
                      style={{
                        backgroundColor: 'var(--portal-scrim)',
                        borderColor: 'var(--portal-border-strong)',
                        color: '#F4EFE6',
                      }}
                    >
                      {zoomed ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                    </button>
                  </div>
                  {chronicle.illustrationCaption && (
                    <figcaption
                      className="text-xs mt-3 leading-relaxed"
                      style={{ color: 'var(--portal-muted)' }}
                    >
                      {chronicle.illustrationCaption}
                    </figcaption>
                  )}
                </figure>
              )}

              {/* Literary Prose (optional) */}
              {chronicle.content && (
                <div
                  className="editorial-prose text-base sm:text-[17px] leading-[1.82] max-w-[65ch] tracking-[0.008em]"
                  style={{ color: 'var(--portal-text)' }}
                >
                  {chronicle.content
                    .split(/\n{2,}/)
                    .map((para) => para.trim())
                    .filter(Boolean)
                    .map((para, idx) => (
                      <p key={idx} className="whitespace-pre-line">
                        {para}
                      </p>
                    ))}
                </div>
              )}

              {/* Previous / Next navigation footer */}
              <nav
                aria-label="Navegação entre crônicas"
                className="mt-16 pt-8 border-t flex items-center justify-between gap-4"
                style={{ borderColor: 'var(--portal-border)' }}
              >
                <button
                  type="button"
                  onClick={onPrev}
                  disabled={!hasPrev}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm border transition-opacity disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                  style={{ borderColor: 'var(--portal-border-strong)' }}
                >
                  <ChevronLeft className="w-4 h-4" />
                  Anterior
                </button>
                <button
                  type="button"
                  onClick={onNext}
                  disabled={!hasNext}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm border transition-opacity disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                  style={{ borderColor: 'var(--portal-border-strong)' }}
                >
                  Próxima
                  <ChevronRight className="w-4 h-4" />
                </button>
              </nav>
            </motion.article>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
