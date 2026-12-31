import os
import glob
from PIL import Image, ImageOps

IMG_DIR = os.path.join(
    os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
    "public",
    "images",
    "benelga",
)

MAX_FULL = 1200
MAX_THUMB = 192


def main():
    jpg_files = sorted(glob.glob(os.path.join(IMG_DIR, "*.jpg")))
    if not jpg_files:
        raise RuntimeError(f"No .jpg files found in {IMG_DIR}")

    total_jpg_before = 0
    total_jpg_after = 0
    total_webp = 0
    total_thumb = 0

    for path in jpg_files:
        orig_size = os.path.getsize(path)
        total_jpg_before += orig_size

        stem = os.path.splitext(path)[0]
        webp_path = f"{stem}.webp"
        thumb_path = f"{stem}.thumb.webp"

        with Image.open(path) as im:
            im = ImageOps.exif_transpose(im)
            if im.mode not in ("RGB", "RGBA"):
                im = im.convert("RGB")
            rgb = im.convert("RGB") if im.mode != "RGB" else im

            # Full WebP (max 1200px longest side)
            full_img = rgb.copy()
            full_img.thumbnail((MAX_FULL, MAX_FULL), Image.Resampling.LANCZOS)
            full_img.save(webp_path, "WEBP", quality=82, method=6)
            total_webp += os.path.getsize(webp_path)

            # Dedicated tiny thumbnail WebP (max 192px longest side)
            thumb_img = rgb.copy()
            thumb_img.thumbnail((MAX_THUMB, MAX_THUMB), Image.Resampling.LANCZOS)
            thumb_img.save(thumb_path, "WEBP", quality=78, method=6)
            total_thumb += os.path.getsize(thumb_path)

            # Re-save progressive optimized JPG only if smaller (keeps og:image lightweight)
            tmp_jpg = f"{path}.opt.tmp"
            full_img.save(tmp_jpg, "JPEG", quality=82, optimize=True, progressive=True)
            new_jpg_size = os.path.getsize(tmp_jpg)
            if new_jpg_size < orig_size:
                os.replace(tmp_jpg, path)
                total_jpg_after += new_jpg_size
            else:
                os.remove(tmp_jpg)
                total_jpg_after += orig_size

    mb = lambda b: f"{b / (1024 * 1024):.2f} MB"
    pct = (1 - (total_webp / total_jpg_before)) * 100
    print(f"Processed {len(jpg_files)} images:")
    print(f"  JPG before : {mb(total_jpg_before)}")
    print(f"  JPG after  : {mb(total_jpg_after)}")
    print(f"  WebP full  : {mb(total_webp)} (-{pct:.1f}% vs original JPG)")
    print(f"  WebP thumb : {mb(total_thumb)} (avg {total_thumb / len(jpg_files) / 1024:.1f} KB/thumb)")


if __name__ == "__main__":
    main()
