/**
 * Converts a full-resolution editorial .webp image path into its dedicated
 * lightweight thumbnail (.thumb.webp, <= 192px, ~4–8 KB) for small UI slots.
 */
export function toThumb(src: string): string {
  return src.endsWith('.webp') ? `${src.slice(0, -5)}.thumb.webp` : src;
}
