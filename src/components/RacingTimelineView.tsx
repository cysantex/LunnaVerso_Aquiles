import { useCallback, useEffect, useRef, useState } from 'react';
import {
  motion,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import { ArrowUp, ArrowUpRight, Flag, Pause, Play } from 'lucide-react';
import type { Chronicle, PortalSection } from '../types/portal';
import { SmartIllustration } from './SmartIllustration';

interface RacingTimelineViewProps {
  chronicles: Chronicle[];
  sectionMap: Record<string, PortalSection>;
  partOneTitle: string;
  partTwoTitle: string;
  onOpenChronicle: (chronicle: Chronicle) => void;
  onOpenGallery: () => void;
}

/**
 * Minimal top-down editorial sports coupe vector oriented downward along the track,
 * with twin headlight cones ahead and crimson taillights trailing behind.
 */
function TrackRacerCursor() {
  return (
    <div
      className="relative flex flex-col items-center pointer-events-none select-none"
      aria-hidden="true"
    >
      {/* Rear crimson taillight glow */}
      <div
        className="w-6 h-5 -mb-2 blur-md opacity-90"
        style={{ backgroundColor: 'var(--portal-accent)' }}
      />

      {/* Sleek top-down coupe silhouette pointing down */}
      <svg
        width="26"
        height="48"
        viewBox="0 0 26 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="relative z-10 drop-shadow-[0_6px_12px_rgba(0,0,0,0.85)]"
      >
        {/* Rear taillight bar */}
        <rect x="4" y="1" width="18" height="2.6" rx="1" fill="var(--portal-accent)" />
        {/* Chassis body */}
        <path
          d="M5 4C5 2.8 6.4 2 13 2C19.6 2 21 2.8 21 4L22.5 13V34C22.5 40.5 19.2 46 13 46C6.8 46 3.5 40.5 3.5 34V13L5 4Z"
          fill="#181515"
          stroke="#EDE6D8"
          strokeOpacity="0.6"
          strokeWidth="1.2"
        />
        {/* Center racing stripe */}
        <line
          x1="13"
          y1="3.5"
          x2="13"
          y2="44.5"
          stroke="var(--portal-accent)"
          strokeWidth="2.2"
        />
        {/* Rear glass */}
        <path d="M7.5 11H18.5L17.2 17H8.8L7.5 11Z" fill="#0A0909" stroke="#EDE6D8" strokeOpacity="0.28" strokeWidth="0.8" />
        {/* Cabin roof */}
        <rect x="8.8" y="17.5" width="8.4" height="9" rx="1.5" fill="#1F1B1B" />
        {/* Front windshield */}
        <path d="M8.5 27H17.5L19 33.5H7L8.5 27Z" fill="#EDE6D8" fillOpacity="0.22" />
        {/* Twin headlights */}
        <rect x="5.2" y="42.5" width="4" height="2" rx="1" fill="#F7F3EC" />
        <rect x="16.8" y="42.5" width="4" height="2" rx="1" fill="#F7F3EC" />
      </svg>

      {/* Forward headlight beams */}
      <div
        className="w-12 h-14 -mt-1 opacity-35"
        style={{
          background:
            'linear-gradient(180deg, rgba(247,243,236,0.85) 0%, rgba(247,243,236,0.18) 55%, transparent 100%)',
          clipPath: 'polygon(30% 0%, 70% 0%, 100% 100%, 0% 100%)',
        }}
      />
    </div>
  );
}

export function RacingTimelineView({
  chronicles,
  sectionMap,
  partOneTitle,
  partTwoTitle,
  onOpenChronicle,
  onOpenGallery,
}: RacingTimelineViewProps) {
  const trackContainerRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<Array<HTMLElement | null>>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isCruising, setIsCruising] = useState(false);
  const cruiseRafRef = useRef<number | null>(null);

  const { scrollYProgress } = useScroll({
    target: trackContainerRef,
    offset: ['start 38%', 'end 75%'],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 26,
    restDelta: 0.001,
  });

  const carTopPercent = useTransform(smoothProgress, [0, 1], ['1%', '96%']);

  // Keep active checkpoint synced with scroll position
  useMotionValueEvent(smoothProgress, 'change', (latest) => {
    if (chronicles.length <= 1) {
      setActiveIndex(0);
      return;
    }
    const idx = Math.min(
      chronicles.length - 1,
      Math.max(0, Math.round(latest * (chronicles.length - 1)))
    );
    setActiveIndex(idx);
  });

  const stopCruise = useCallback(() => {
    if (cruiseRafRef.current !== null) {
      cancelAnimationFrame(cruiseRafRef.current);
      cruiseRafRef.current = null;
    }
    setIsCruising(false);
  }, []);

  // Auto-cruise smooth drive down the circuit
  useEffect(() => {
    if (!isCruising) return;

    const handleUserInterrupt = () => {
      stopCruise();
    };

    window.addEventListener('wheel', handleUserInterrupt, { passive: true });
    window.addEventListener('touchstart', handleUserInterrupt, { passive: true });
    window.addEventListener('keydown', handleUserInterrupt);

    let lastTime = performance.now();
    const speedPxPerSec = 260;

    const step = (now: number) => {
      const dt = Math.min(64, now - lastTime) / 1000;
      lastTime = now;

      const el = trackContainerRef.current;
      if (!el) {
        stopCruise();
        return;
      }

      const rect = el.getBoundingClientRect();
      const endScrollY = window.scrollY + rect.bottom - window.innerHeight * 0.7;

      if (window.scrollY >= endScrollY - 4) {
        stopCruise();
        return;
      }

      window.scrollBy({ top: speedPxPerSec * dt, behavior: 'auto' });
      cruiseRafRef.current = requestAnimationFrame(step);
    };

    cruiseRafRef.current = requestAnimationFrame(step);

    return () => {
      window.removeEventListener('wheel', handleUserInterrupt);
      window.removeEventListener('touchstart', handleUserInterrupt);
      window.removeEventListener('keydown', handleUserInterrupt);
      if (cruiseRafRef.current !== null) {
        cancelAnimationFrame(cruiseRafRef.current);
        cruiseRafRef.current = null;
      }
    };
  }, [isCruising, stopCruise]);

  const jumpToCheckpoint = (idx: number) => {
    stopCruise();
    const target = cardRefs.current[idx];
    if (target) {
      const y = target.getBoundingClientRect().top + window.scrollY - 150;
      window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
    }
  };

  const toggleCruise = () => {
    if (isCruising) {
      stopCruise();
      return;
    }
    const el = trackContainerRef.current;
    if (el) {
      const rect = el.getBoundingClientRect();
      const endScrollY = window.scrollY + rect.bottom - window.innerHeight * 0.72;
      if (window.scrollY >= endScrollY - 16) {
        const startY = Math.max(0, window.scrollY + rect.top - 160);
        window.scrollTo({ top: startY, behavior: 'auto' });
      }
    }
    setIsCruising(true);
  };

  const activeChronicle = chronicles[activeIndex] ?? chronicles[0];

  return (
    <div className="space-y-8">
      {/* STICKY CIRCUIT TELEMETRY RAIL */}
      <div
        className="sticky top-16 z-30 -mx-5 sm:-mx-8 px-5 sm:px-8 py-3 border-y backdrop-blur-md"
        style={{
          backgroundColor: 'color-mix(in srgb, var(--portal-bg) 92%, transparent)',
          borderColor: 'var(--portal-border)',
        }}
      >
        <div className="max-w-[1320px] mx-auto flex flex-wrap items-center justify-between gap-4">
          {/* Active checkpoint indicator */}
          <div className="flex items-center gap-3 min-w-0">
            <span
              className="font-mono text-xs font-semibold tabular-nums shrink-0"
              style={{ color: 'var(--portal-accent)' }}
            >
              {String(activeIndex + 1).padStart(2, '0')} / {String(chronicles.length).padStart(2, '0')}
            </span>
            <span className="text-xs opacity-35" aria-hidden="true">
              /
            </span>
            <p className="text-xs sm:text-sm font-medium truncate max-w-[190px] sm:max-w-[260px]">
              {activeChronicle?.title ||
                activeChronicle?.fictionalDate ||
                `Acontecimento ${activeIndex + 1}`}
            </p>
          </div>

          {/* Interactive progress track with clickable checkpoint ticks */}
          <div className="hidden md:flex items-center gap-3 flex-1 max-w-md mx-2">
            <span
              className="text-[10px] font-mono uppercase tracking-wider shrink-0"
              style={{ color: 'var(--portal-muted)' }}
            >
              Pt. 1
            </span>
            <div className="relative flex-1 h-5 flex items-center">
              <div
                className="w-full h-[2px]"
                style={{ backgroundColor: 'var(--portal-border-strong)' }}
              />
              <motion.div
                className="absolute left-0 h-[2px] origin-left"
                style={{
                  width: '100%',
                  scaleX: smoothProgress,
                  backgroundColor: 'var(--portal-accent)',
                  boxShadow: '0 0 10px color-mix(in srgb, var(--portal-accent) 70%, transparent)',
                }}
              />
              <div className="absolute inset-x-0 flex items-center justify-between">
                {chronicles.map((item, idx) => {
                  const passed = idx <= activeIndex;
                  const current = idx === activeIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => jumpToCheckpoint(idx)}
                      title={`${String(idx + 1).padStart(2, '0')} · ${
                        item.title || item.fictionalDate || 'Cena'
                      }`}
                      aria-label={`Ir para marco ${idx + 1}`}
                      className="p-1.5 -m-1.5 cursor-pointer group focus:outline-none"
                    >
                      <span
                        className="block transition-all duration-200"
                        style={{
                          width: current ? '10px' : '6px',
                          height: current ? '10px' : '6px',
                          backgroundColor: passed
                            ? 'var(--portal-accent)'
                            : 'var(--portal-surface-2)',
                          border: passed
                            ? '1px solid var(--portal-accent)'
                            : '1px solid var(--portal-border-strong)',
                          transform: current ? 'rotate(45deg)' : 'none',
                        }}
                      />
                    </button>
                  );
                })}
              </div>
            </div>
            <span
              className="text-[10px] font-mono uppercase tracking-wider shrink-0"
              style={{ color: 'var(--portal-accent)' }}
            >
              Pt. 2
            </span>
          </div>

          {/* Cruise / Play button */}
          <button
            type="button"
            onClick={toggleCruise}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0"
            style={{
              borderColor: isCruising ? 'var(--portal-accent)' : 'var(--portal-border-strong)',
              backgroundColor: isCruising ? 'var(--portal-accent)' : 'transparent',
              color: isCruising ? 'var(--portal-accent-fg)' : 'var(--portal-text)',
            }}
          >
            {isCruising ? (
              <>
                <Pause className="w-3.5 h-3.5" />
                Pausar percurso
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" />
                Percorrer pista
              </>
            )}
          </button>
        </div>
      </div>

      {/* STARTING GRID GATE (LARGADA · PARTE 1) */}
      <div
        className="border p-6 sm:p-8 relative overflow-hidden"
        style={{
          borderColor: 'var(--portal-border)',
          backgroundColor: 'var(--portal-surface)',
        }}
      >
        <div className="checkered-trim mb-5" aria-hidden="true" />
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <span className="crimson-slash-bar" aria-hidden="true" />
              <p
                className="text-xs font-mono tracking-widest uppercase"
                style={{ color: 'var(--portal-accent)' }}
              >
                Largada · Início do intervalo
              </p>
            </div>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight">
              {partOneTitle || 'Parte 1'}
            </h2>
          </div>

          {/* 5-light race starting gantry */}
          <div className="flex items-center gap-3" aria-hidden="true">
            <span
              className="text-[11px] font-mono uppercase tracking-wider mr-1 hidden sm:inline"
              style={{ color: 'var(--portal-muted)' }}
            >
              Grid · {chronicles.length} {chronicles.length === 1 ? 'marco' : 'marcos'}
            </span>
            <div
              className="flex items-center gap-2 px-3 py-2 border"
              style={{
                borderColor: 'var(--portal-border-strong)',
                backgroundColor: 'var(--portal-bg)',
              }}
            >
              {[0, 1, 2, 3, 4].map((lamp) => (
                <motion.span
                  key={lamp}
                  initial={{ opacity: 0.2, scale: 0.85 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{
                    delay: 0.12 * lamp,
                    duration: 0.35,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="w-2.5 h-2.5 rounded-full block"
                  style={{
                    backgroundColor: 'var(--portal-accent)',
                    boxShadow:
                      '0 0 10px color-mix(in srgb, var(--portal-accent) 85%, transparent)',
                  }}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* KINETIC STREET-CIRCUIT TIMELINE SPINE + ALTERNATING CHECKPOINTS */}
      <div ref={trackContainerRef} className="relative py-8 sm:py-12">
        {/* Continuous Asphalt Lane (left on mobile, dead-center on desktop) */}
        <div
          className="racing-asphalt-lane absolute top-0 bottom-0 left-5 lg:left-1/2 -translate-x-1/2 w-8 lg:w-14 pointer-events-none"
          aria-hidden="true"
        >
          {/* Dashed road lane markings */}
          <div className="racing-lane-dashes absolute inset-y-0 left-1/2 -translate-x-1/2 w-[2px]" />

          {/* Scroll-driven glowing crimson taillight streak */}
          <motion.div
            className="absolute top-0 left-1/2 -translate-x-1/2 w-[3px] h-full origin-top"
            style={{
              scaleY: smoothProgress,
              backgroundColor: 'var(--portal-accent)',
              boxShadow:
                '0 0 16px color-mix(in srgb, var(--portal-accent) 80%, transparent)',
            }}
          />

          {/* Moving Top-Down Sports Coupe synced to scroll */}
          <motion.div
            className="absolute left-1/2 -translate-x-1/2 z-20 will-change-transform"
            style={{ top: carTopPercent }}
          >
            <TrackRacerCursor />
          </motion.div>
        </div>

        {/* All Chronicles in Exact Registration Order */}
        <div className="relative space-y-12 lg:space-y-16">
          {chronicles.map((item, idx) => {
            const sec = item.sectionId ? sectionMap[item.sectionId] : undefined;
            const isLeftLane = idx % 2 === 0;
            const isPassed = idx <= activeIndex;
            const isCurrent = idx === activeIndex;
            const numLabel = String(idx + 1).padStart(2, '0');
            const hasImage = Boolean(item.illustrationUrl);
            const hasText = Boolean(item.description || item.content);

            return (
              <div
                key={item.id}
                ref={(el) => {
                  cardRefs.current[idx] = el;
                }}
                className="relative grid grid-cols-1 lg:grid-cols-12 items-center"
              >
                {/* Checkpoint Timing Node on the Track */}
                <div
                  className="absolute left-5 lg:left-1/2 -translate-x-1/2 top-8 lg:top-1/2 lg:-translate-y-1/2 z-10 flex items-center justify-center"
                  aria-hidden="true"
                >
                  <motion.div
                    animate={{
                      scale: isCurrent ? 1.18 : 1,
                    }}
                    transition={{ duration: 0.25 }}
                    className="w-9 h-9 lg:w-11 lg:h-11 flex items-center justify-center border font-mono text-xs font-bold tabular-nums transition-colors duration-300"
                    style={{
                      backgroundColor: isPassed ? 'var(--portal-accent)' : 'var(--portal-bg)',
                      borderColor: isPassed
                        ? 'var(--portal-accent)'
                        : 'var(--portal-border-strong)',
                      color: isPassed ? 'var(--portal-accent-fg)' : 'var(--portal-muted)',
                      boxShadow: isCurrent
                        ? '0 0 22px color-mix(in srgb, var(--portal-accent) 75%, transparent)'
                        : 'none',
                    }}
                  >
                    {numLabel}
                  </motion.div>
                </div>

                {/* Desktop Horizontal Connector Arm */}
                <div
                  className={`hidden lg:block absolute top-1/2 -translate-y-1/2 h-[2px] w-10 pointer-events-none transition-colors duration-300 ${
                    isLeftLane ? 'right-1/2 mr-5' : 'left-1/2 ml-5'
                  }`}
                  style={{
                    backgroundColor: isPassed
                      ? 'var(--portal-accent)'
                      : 'var(--portal-border-strong)',
                  }}
                  aria-hidden="true"
                />

                {/* Checkpoint Card (Left lane for even indices, Right lane for odd indices on desktop) */}
                <motion.article
                  initial={{ opacity: 0, x: isLeftLane ? -28 : 28, y: 20 }}
                  whileInView={{ opacity: 1, x: 0, y: 0 }}
                  viewport={{ once: true, amount: 0.18 }}
                  transition={{ duration: 0.52, ease: [0.16, 1, 0.3, 1] }}
                  onClick={() => onOpenChronicle(item)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onOpenChronicle(item);
                    }
                  }}
                  tabIndex={0}
                  role="button"
                  className={`aquiles-card group pl-14 lg:pl-0 ${
                    isLeftLane
                      ? 'lg:col-start-1 lg:col-span-5 lg:pr-4'
                      : 'lg:col-start-8 lg:col-span-5 lg:pl-4'
                  } cursor-pointer focus:outline-none`}
                >
                  <div
                    className="border overflow-hidden transition-all duration-300 group-hover:translate-y-[-2px]"
                    style={{
                      backgroundColor: 'var(--portal-surface)',
                      borderColor: isCurrent
                        ? 'color-mix(in srgb, var(--portal-accent) 60%, var(--portal-border))'
                        : 'var(--portal-border)',
                    }}
                  >
                    {/* Visual Media Stage */}
                    {hasImage && (
                      <div
                        className="relative aspect-[16/10] overflow-hidden border-b"
                        style={{ borderColor: 'var(--portal-border)' }}
                      >
                        <SmartIllustration
                          src={item.illustrationUrl}
                          driveFileId={item.illustrationDriveFileId}
                          alt={item.illustrationCaption || item.title || `Cena ${numLabel}`}
                          fallbackTitle={item.title || `Marco ${numLabel}`}
                          className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent pointer-events-none" />

                        {/* Dramatic editorial checkpoint numeral watermark */}
                        <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-3 pointer-events-none">
                          <span className="font-serif text-4xl font-bold leading-none tracking-tight text-[#EDE6D8]/90 tabular-nums">
                            {numLabel}
                          </span>
                          {item.fictionalDate && (
                            <span className="text-[11px] font-mono text-[#EDE6D8]/85 tabular-nums text-right">
                              {item.fictionalDate}
                            </span>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Editorial Body */}
                    <div className="p-5 sm:p-6">
                      <div
                        className="flex flex-wrap items-center gap-2 text-xs mb-2.5"
                        style={{ color: 'var(--portal-muted)' }}
                      >
                        <span
                          className="font-mono uppercase tracking-wider tabular-nums"
                          style={{ color: 'var(--portal-accent)' }}
                        >
                          Marco {numLabel}
                        </span>
                        {!hasImage && item.fictionalDate && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">{item.fictionalDate}</span>
                          </>
                        )}
                        {sec && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{sec.name}</span>
                          </>
                        )}
                      </div>

                      {item.title && (
                        <h3 className="font-serif text-2xl sm:text-[26px] font-semibold tracking-tight leading-snug mb-2.5">
                          {item.title}
                        </h3>
                      )}

                      {hasText && (
                        <p
                          className="text-sm leading-relaxed line-clamp-3 mb-4"
                          style={{ color: 'var(--portal-muted)' }}
                        >
                          {item.description || item.content}
                        </p>
                      )}

                      {!hasText && item.illustrationCaption && (
                        <p
                          className="text-xs italic leading-relaxed mb-4"
                          style={{ color: 'var(--portal-muted)' }}
                        >
                          {item.illustrationCaption}
                        </p>
                      )}

                      <div
                        className="pt-3 border-t flex items-center justify-between text-xs font-medium"
                        style={{ borderColor: 'var(--portal-border)' }}
                      >
                        <span className="taillight-link">
                          {hasText ? 'Abrir cena completa' : 'Ampliar ilustração'}
                        </span>
                        <ArrowUpRight
                          className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                          style={{ color: 'var(--portal-accent)' }}
                        />
                      </div>
                    </div>
                  </div>
                </motion.article>
              </div>
            );
          })}
        </div>
      </div>

      {/* CHECKERED FINISH LINE GATE (CHEGADA · PARTE 2) */}
      <div
        className="border p-6 sm:p-8 relative overflow-hidden"
        style={{
          borderColor: 'var(--portal-border-strong)',
          backgroundColor: 'var(--portal-surface)',
        }}
      >
        <div className="checkered-finish-banner mb-6" aria-hidden="true" />
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div>
            <div className="flex items-center gap-2.5 mb-2">
              <Flag className="w-4 h-4" style={{ color: 'var(--portal-accent)' }} />
              <p
                className="text-xs font-mono tracking-widest uppercase"
                style={{ color: 'var(--portal-accent)' }}
              >
                Linha de chegada · Continua em
              </p>
            </div>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight">
              {partTwoTitle || 'Parte 2'}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => {
                stopCruise();
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium border cursor-pointer whitespace-nowrap"
              style={{ borderColor: 'var(--portal-border-strong)' }}
            >
              <ArrowUp className="w-3.5 h-3.5" />
              Voltar à largada
            </button>
            <button
              type="button"
              onClick={onOpenGallery}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium cursor-pointer whitespace-nowrap transition-opacity hover:opacity-90"
              style={{
                backgroundColor: 'var(--portal-accent)',
                color: 'var(--portal-accent-fg)',
              }}
            >
              <span>Ver Galeria</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
