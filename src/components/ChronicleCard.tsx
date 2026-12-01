import { ArrowUpRight } from 'lucide-react';
import type { Chronicle, PortalSection } from '../types/portal';
import { SmartIllustration } from './SmartIllustration';

interface ChronicleCardProps {
  chronicle: Chronicle;
  section?: PortalSection;
  index: number;
  featuredSpan?: boolean;
  onOpen: (chronicle: Chronicle) => void;
}

export function ChronicleCard({
  chronicle,
  section,
  index,
  featuredSpan = false,
  onOpen,
}: ChronicleCardProps) {
  const hasImage = Boolean(chronicle.illustrationUrl);
  const hasTitle = Boolean(chronicle.title);
  const hasDescription = Boolean(chronicle.description);
  const hasContent = Boolean(chronicle.content);
  const isVisualPlate = hasImage && !hasContent;

  const displayIndex = String(index + 1).padStart(2, '0');
  const excerpt =
    chronicle.description ||
    (chronicle.content
      ? chronicle.content.slice(0, 175).trim() + (chronicle.content.length > 175 ? '…' : '')
      : '');

  // Featured horizontal split spread on large screens
  if (featuredSpan && hasImage) {
    return (
      <article
        onClick={() => onOpen(chronicle)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onOpen(chronicle);
          }
        }}
        tabIndex={0}
        role="button"
        className="aquiles-card group lg:col-span-2 grid grid-cols-1 lg:grid-cols-12 border overflow-hidden transition-colors cursor-pointer focus-visible:outline-2"
        style={{
          backgroundColor: 'var(--portal-surface)',
          borderColor: 'var(--portal-border)',
        }}
      >
        <div className="lg:col-span-7 aspect-[16/10] lg:aspect-auto lg:min-h-[360px] overflow-hidden relative">
          <SmartIllustration
            src={chronicle.illustrationUrl}
            driveFileId={chronicle.illustrationDriveFileId}
            alt={chronicle.illustrationCaption || chronicle.title || 'Ilustração em destaque'}
            fallbackTitle={chronicle.title || `Registro ${displayIndex}`}
            className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
        </div>

        <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div>
            <div
              className="flex flex-wrap items-center gap-2 text-xs mb-4"
              style={{ color: 'var(--portal-muted)' }}
            >
              <span className="font-mono tabular-nums" style={{ color: 'var(--portal-accent)' }}>
                {displayIndex}
              </span>
              {chronicle.fictionalDate && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{chronicle.fictionalDate}</span>
                </>
              )}
              {section && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{section.name}</span>
                </>
              )}
            </div>

            {hasTitle && (
              <h3 className="font-serif text-3xl sm:text-4xl font-semibold leading-[1.08] tracking-tight text-balance mb-4">
                {chronicle.title}
              </h3>
            )}

            {excerpt && (
              <p
                className="text-sm sm:text-[15px] leading-relaxed line-clamp-4"
                style={{ color: 'var(--portal-muted)' }}
              >
                {excerpt}
              </p>
            )}
          </div>

          <div
            className="pt-5 border-t flex items-center justify-between text-xs font-medium"
            style={{ borderColor: 'var(--portal-border)' }}
          >
            <span className="taillight-link">
              {hasContent ? 'Ler crônica completa' : 'Ver ilustração em tela cheia'}
            </span>
            <ArrowUpRight
              className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              style={{ color: 'var(--portal-accent)' }}
            />
          </div>
        </div>
      </article>
    );
  }

  // Visual plate (illustration-led entry with optional short title/caption)
  if (isVisualPlate) {
    return (
      <article
        onClick={() => onOpen(chronicle)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onOpen(chronicle);
          }
        }}
        tabIndex={0}
        role="button"
        className="aquiles-card group relative border overflow-hidden flex flex-col justify-end min-h-[340px] cursor-pointer focus-visible:outline-2"
        style={{
          backgroundColor: 'var(--portal-surface)',
          borderColor: 'var(--portal-border)',
        }}
      >
        <div className="absolute inset-0">
          <SmartIllustration
            src={chronicle.illustrationUrl}
            driveFileId={chronicle.illustrationDriveFileId}
            alt={chronicle.illustrationCaption || chronicle.title || 'Ilustração do arquivo'}
            fallbackTitle={chronicle.title || `Prancha ${displayIndex}`}
            className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />
        </div>

        <div className="relative z-10 p-6 text-[#F4EFE6]">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#D6CFC4] mb-2.5">
            <span className="font-mono tabular-nums">{displayIndex}</span>
            {chronicle.fictionalDate && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{chronicle.fictionalDate}</span>
              </>
            )}
            {section && (
              <>
                <span aria-hidden="true">·</span>
                <span>{section.name}</span>
              </>
            )}
          </div>

          {hasTitle && (
            <h3 className="font-serif text-2xl sm:text-[26px] font-medium leading-snug text-balance mb-1.5">
              {chronicle.title}
            </h3>
          )}
          {hasDescription && (
            <p className="text-xs sm:text-sm text-[#D6CFC4] line-clamp-2 leading-relaxed">
              {chronicle.description}
            </p>
          )}
        </div>
      </article>
    );
  }

  // Standard illustrated or pure-text monograph card
  return (
    <article
      onClick={() => onOpen(chronicle)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpen(chronicle);
        }
      }}
      tabIndex={0}
      role="button"
      className="aquiles-card group border overflow-hidden flex flex-col justify-between transition-colors cursor-pointer focus-visible:outline-2"
      style={{
        backgroundColor: 'var(--portal-surface)',
        borderColor: 'var(--portal-border)',
      }}
    >
      <div>
        {hasImage && (
          <div className="aspect-[4/3] overflow-hidden border-b" style={{ borderColor: 'var(--portal-border)' }}>
            <SmartIllustration
              src={chronicle.illustrationUrl}
              driveFileId={chronicle.illustrationDriveFileId}
              alt={chronicle.illustrationCaption || chronicle.title || 'Ilustração'}
              fallbackTitle={chronicle.title || `Registro ${displayIndex}`}
              className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
            />
          </div>
        )}

        <div className="p-6">
          <div
            className="flex flex-wrap items-center gap-2 text-xs mb-3.5"
            style={{ color: 'var(--portal-muted)' }}
          >
            <span className="font-mono tabular-nums" style={{ color: 'var(--portal-accent)' }}>
              {displayIndex}
            </span>
            {chronicle.fictionalDate && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{chronicle.fictionalDate}</span>
              </>
            )}
            {section && (
              <>
                <span aria-hidden="true">·</span>
                <span>{section.name}</span>
              </>
            )}
          </div>

          {hasTitle && (
            <h3 className="font-serif text-2xl sm:text-[27px] font-semibold leading-[1.12] tracking-tight text-balance mb-3">
              {chronicle.title}
            </h3>
          )}

          {excerpt && (
            <p
              className="text-sm leading-relaxed line-clamp-4"
              style={{ color: 'var(--portal-muted)' }}
            >
              {excerpt}
            </p>
          )}
        </div>
      </div>

      <div
        className="px-6 py-4 border-t flex items-center justify-between text-xs font-medium"
        style={{ borderColor: 'var(--portal-border)' }}
      >
        <span className="taillight-link">
          {hasContent ? 'Abrir crônica' : 'Ver registro'}
        </span>
        <ArrowUpRight
          className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          style={{ color: 'var(--portal-accent)' }}
        />
      </div>
    </article>
  );
}
