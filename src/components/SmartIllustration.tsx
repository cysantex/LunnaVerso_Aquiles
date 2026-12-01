import { useEffect, useState } from 'react';
import { ImageOff } from 'lucide-react';
import {
  buildDrivePublicImageUrl,
  buildDriveThumbnailFallbackUrl,
  extractDriveFileIdFromUrl,
} from '../lib/driveClient';

interface SmartIllustrationProps {
  src: string;
  driveFileId?: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

function resolveInitialUrl(src: string, driveFileId?: string): string {
  const trimmed = src.trim();
  if (!trimmed) return '';
  const extractedId = driveFileId || extractDriveFileIdFromUrl(trimmed);
  if (extractedId && trimmed.includes('drive.google.com/')) {
    return buildDrivePublicImageUrl(extractedId);
  }
  return trimmed;
}

export function SmartIllustration({
  src,
  driveFileId,
  alt,
  className = 'w-full h-full object-cover',
  fallbackTitle,
}: SmartIllustrationProps) {
  const effectiveDriveId = driveFileId || extractDriveFileIdFromUrl(src) || '';
  const [resolvedSrc, setResolvedSrc] = useState<string>(() =>
    resolveInitialUrl(src, driveFileId)
  );
  const [attempt, setAttempt] = useState<number>(0);
  const [failed, setFailed] = useState<boolean>(false);

  useEffect(() => {
    setResolvedSrc(resolveInitialUrl(src, driveFileId));
    setAttempt(0);
    setFailed(false);
  }, [src, driveFileId]);

  const handleImageError = () => {
    if (attempt === 0 && effectiveDriveId) {
      setAttempt(1);
      setResolvedSrc(buildDriveThumbnailFallbackUrl(effectiveDriveId));
      return;
    }

    setFailed(true);
  };

  if (!src || failed) {
    return (
      <div
        className="w-full h-full flex flex-col items-center justify-center p-6 text-center select-none"
        style={{
          background:
            'radial-gradient(circle at 25% 20%, rgba(200,30,58,0.14), transparent 55%), linear-gradient(145deg, var(--portal-surface) 0%, var(--portal-bg) 100%)',
        }}
      >
        <ImageOff
          className="w-6 h-6 mb-3 opacity-50"
          style={{ color: 'var(--portal-muted)' }}
          aria-hidden="true"
        />
        <p className="font-serif text-lg max-w-xs leading-snug" style={{ color: 'var(--portal-text)' }}>
          {fallbackTitle || 'Ilustração indisponível'}
        </p>
        {effectiveDriveId && (
          <p className="text-xs mt-2 max-w-xs" style={{ color: 'var(--portal-muted)' }}>
            Verifique se o arquivo no Google Drive está compartilhado como “Qualquer pessoa com o
            link (Leitor)”.
          </p>
        )}
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={handleImageError}
      className={className}
      loading="lazy"
    />
  );
}
