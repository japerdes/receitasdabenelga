/**
 * Converts a full-resolution original .webp image path into its dedicated
 * lightweight thumbnail (.thumb.webp, <= 192px, ~4–8 KB) for small UI slots.
 * Leaves data URLs, blob URLs, and external URLs untouched.
 */
export function toThumb(src: string): string {
  if (!src) return src;
  if (
    src.startsWith('data:') ||
    src.startsWith('blob:') ||
    /^https?:\/\//i.test(src)
  ) {
    return src;
  }
  return src.endsWith('.webp') && !src.endsWith('.thumb.webp')
    ? `${src.slice(0, -5)}.thumb.webp`
    : src;
}
