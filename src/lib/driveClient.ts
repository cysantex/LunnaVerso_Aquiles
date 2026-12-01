export function extractDriveFileIdFromUrl(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  const patterns = [
    /\/file\/d\/([a-zA-Z0-9_-]{10,})/,
    /\/d\/([a-zA-Z0-9_-]{10,})/,
    /[?&]id=([a-zA-Z0-9_-]{10,})/,
  ];

  for (const regex of patterns) {
    const match = trimmed.match(regex);
    if (match?.[1]) {
      return match[1];
    }
  }
  return null;
}

export function buildDrivePublicImageUrl(fileId: string): string {
  return `https://lh3.googleusercontent.com/d/${encodeURIComponent(fileId)}=w1600`;
}

export function buildDriveThumbnailFallbackUrl(fileId: string): string {
  return `https://drive.google.com/thumbnail?id=${encodeURIComponent(fileId)}&sz=w1600`;
}

export function normalizeIllustrationInput(raw: string): {
  url: string;
  driveFileId: string;
} {
  const trimmed = raw.trim();
  const extractedDriveId = extractDriveFileIdFromUrl(trimmed);
  if (extractedDriveId) {
    return {
      url: buildDrivePublicImageUrl(extractedDriveId),
      driveFileId: extractedDriveId,
    };
  }
  return {
    url: raw,
    driveFileId: '',
  };
}
