export const MAX_CV_FILE_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_CSV_IMPORT_ROWS = 200;

export const ALLOWED_CV_EXTENSIONS = ['.pdf', '.doc', '.docx'] as const;
export const ALLOWED_CV_MIME_TYPES = new Set<string>([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

export const STORAGE_CV_PREFIX = 'storage:cvs/';

export function isStorageCvRef(value?: string | null): value is string {
  return Boolean(value && value.startsWith(STORAGE_CV_PREFIX));
}

export function extractStorageCvPath(ref: string): string {
  return ref.slice(STORAGE_CV_PREFIX.length);
}

export function toStorageCvRef(path: string): string {
  return `${STORAGE_CV_PREFIX}${path.replace(/^\/+/, '')}`;
}

export function validateCvFile(
  file: File
): { valid: true } | { valid: false; error: string } {
  if (file.size <= 0) {
    return { valid: false, error: 'El archivo seleccionado está vacío.' };
  }
  if (file.size > MAX_CV_FILE_BYTES) {
    return { valid: false, error: 'El archivo supera el límite permitido de 10 MB.' };
  }

  const lowerName = file.name.toLowerCase();
  const hasValidExt = ALLOWED_CV_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
  if (!hasValidExt) {
    return {
      valid: false,
      error: 'Solo se permiten archivos PDF, DOC o DOCX.',
    };
  }

  // Some browsers on Windows emit empty MIME for .doc/.docx; if MIME is present it must be allowlisted
  if (file.type && !ALLOWED_CV_MIME_TYPES.has(file.type)) {
    return {
      valid: false,
      error: 'El formato MIME del archivo no corresponde a un documento PDF/Word válido.',
    };
  }

  return { valid: true };
}

/**
 * Validates URLs before placing them in <a href> or opening them in a new tab.
 * Blocks javascript:, vbscript:, data:text/html, data:image/svg+xml, etc.
 */
export function sanitizeSafeUrl(
  rawUrl: string | undefined | null,
  options?: { allowLocalCvData?: boolean }
): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  if (options?.allowLocalCvData) {
    if (trimmed.startsWith('blob:')) {
      return trimmed;
    }
    if (
      trimmed.startsWith('data:application/pdf;base64,') ||
      trimmed.startsWith('data:application/msword;base64,') ||
      trimmed.startsWith(
        'data:application/vnd.openxmlformats-officedocument.wordprocessingml.document;base64,'
      )
    ) {
      return trimmed;
    }
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Neutralizes CSV Formula Injection (=, +, -, @, tab, CR) and escapes quotes per RFC 4180.
 */
export function sanitizeCsvCell(value: string | number | null | undefined): string {
  const raw = String(value ?? '').replace(/\r?\n/g, ' ');
  const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  const escaped = neutralized.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function clampText(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}
