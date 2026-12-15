import { type OpenGraphMakerState, createDefaultOgState } from './types';
import { readJson } from '../../core/storage';
import { safeHex, safeNum } from '../../core/validate';

export const STORAGE_KEY = 'everything:open-graph-maker:v1';

const VALID_BG_KINDS = new Set<string>(['painterly', 'mesh', 'linear', 'solid']);
const VALID_BG_FITS = new Set<string>(['cover', 'contain', 'inset', 'fill']);

export function loadState(): OpenGraphMakerState {
    const fallback = createDefaultOgState();
    const parsed = readJson(STORAGE_KEY);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
        return fallback;
    }
    const rec = parsed as Record<string, unknown>;
    const merged = { ...fallback, ...(parsed as Partial<OpenGraphMakerState>) };

    const rawKind = rec['bgKind'];
    if (rawKind === 'image' || typeof rawKind !== 'string' || !VALID_BG_KINDS.has(rawKind)) {
        merged.bgKind = 'painterly';
    }
    const rawFit = rec['bgImageFit'];
    if (typeof rawFit !== 'string' || !VALID_BG_FITS.has(rawFit)) {
        merged.bgImageFit = fallback.bgImageFit;
    }

    merged.bgImageOpacity = safeNum(merged.bgImageOpacity, fallback.bgImageOpacity, 0, 100);
    merged.bgImageScale = safeNum(merged.bgImageScale, fallback.bgImageScale, 50, 150);
    merged.bgImagePosY = safeNum(merged.bgImagePosY, fallback.bgImagePosY, -50, 50);
    merged.bgImageBlur = safeNum(merged.bgImageBlur, fallback.bgImageBlur, 0, 24);
    merged.bgImageDim = safeNum(merged.bgImageDim, fallback.bgImageDim, 0, 85);
    merged.patternOpacity = safeNum(merged.patternOpacity, fallback.patternOpacity, 0, 45);
    merged.grainAmount = safeNum(merged.grainAmount, fallback.grainAmount, 0, 40);

    merged.bgColor1 = safeHex(merged.bgColor1, fallback.bgColor1);
    merged.bgColor2 = safeHex(merged.bgColor2, fallback.bgColor2);
    merged.bgColor3 = safeHex(merged.bgColor3, fallback.bgColor3);
    merged.textColor = safeHex(merged.textColor, fallback.textColor);
    merged.mutedColor = safeHex(merged.mutedColor, fallback.mutedColor);
    merged.accentColor = safeHex(merged.accentColor, fallback.accentColor);
    merged.cardColor = safeHex(merged.cardColor, fallback.cardColor);
    merged.borderColor = safeHex(merged.borderColor, fallback.borderColor);
    // These are written into the preview and the meta tags as they are
    const oneOf = <T>(value: T, allowed: readonly T[], otherwise: T): T =>
        allowed.includes(value) ? value : otherwise;
    merged.ogType = oneOf(merged.ogType, ['website', 'article', 'profile'], fallback.ogType);
    merged.twitterCard = oneOf(merged.twitterCard, ['summary', 'summary_large_image'], fallback.twitterCard);
    merged.exportFormat = oneOf(merged.exportFormat, ['image/png', 'image/jpeg', 'image/webp'], fallback.exportFormat);
    merged.width = safeNum(merged.width, fallback.width, 200, 4096);
    merged.height = safeNum(merged.height, fallback.height, 200, 4096);
    merged.exportScale = oneOf(merged.exportScale, [1, 2], fallback.exportScale);
    return merged;
}
