import os
from fontTools import subset
from fontTools.ttLib import TTFont

SRC_DIR = os.path.expandvars(r"%LOCALAPPDATA%\Microsoft\Windows\Fonts")
OUT_DIR = r"C:\Users\heyla\.gemini\antigravity\scratch\receitas-da-benelga\public\fonts\apple"

# (src_filename, out_filename, css_family, css_weight, css_style)
FONT_SPECS = [
    ("SF-Pro-Display-Regular.otf", "sf-pro-display-regular.woff2", "SF Pro Display", "400", "normal"),
    ("SF-Pro-Display-Medium.otf", "sf-pro-display-medium.woff2", "SF Pro Display", "500", "normal"),
    ("SF-Pro-Display-Semibold.otf", "sf-pro-display-semibold.woff2", "SF Pro Display", "600", "normal"),
    ("SF-Pro-Display-SemiboldItalic.otf", "sf-pro-display-semibold-italic.woff2", "SF Pro Display", "600", "italic"),
    ("SF-Pro-Display-Bold.otf", "sf-pro-display-bold.woff2", "SF Pro Display", "700", "normal"),
    ("SF-Pro-Text-Regular.otf", "sf-pro-text-regular.woff2", "SF Pro Text", "400", "normal"),
    ("SF-Pro-Text-RegularItalic.otf", "sf-pro-text-regular-italic.woff2", "SF Pro Text", "400", "italic"),
    ("SF-Pro-Text-Medium.otf", "sf-pro-text-medium.woff2", "SF Pro Text", "500", "normal"),
    ("SF-Pro-Text-Semibold.otf", "sf-pro-text-semibold.woff2", "SF Pro Text", "600", "normal"),
    ("SF-Pro-Text-Bold.otf", "sf-pro-text-bold.woff2", "SF Pro Text", "700", "normal"),
    ("SF-Pro-Rounded-Regular.otf", "sf-pro-rounded-regular.woff2", "SF Pro Rounded", "400", "normal"),
    ("SF-Pro-Rounded-Medium.otf", "sf-pro-rounded-medium.woff2", "SF Pro Rounded", "500", "normal"),
    ("SF-Pro-Rounded-Semibold.otf", "sf-pro-rounded-semibold.woff2", "SF Pro Rounded", "600", "normal"),
    ("SF-Pro-Rounded-Bold.otf", "sf-pro-rounded-bold.woff2", "SF Pro Rounded", "700", "normal"),
    ("SF-Compact-Text-Medium.otf", "sf-compact-text-medium.woff2", "SF Compact Text", "500", "normal"),
    ("SF-Compact-Text-Semibold.otf", "sf-compact-text-semibold.woff2", "SF Compact Text", "600", "normal"),
    ("SF-Compact-Text-Bold.otf", "sf-compact-text-bold.woff2", "SF Compact Text", "700", "normal"),
    ("SF-Mono-Regular.otf", "sf-mono-regular.woff2", "SF Mono", "400", "normal"),
    ("SF-Mono-Medium.otf", "sf-mono-medium.woff2", "SF Mono", "500", "normal"),
    ("SF-Mono-Semibold.otf", "sf-mono-semibold.woff2", "SF Mono", "600", "normal"),
    ("SF-Mono-Bold.otf", "sf-mono-bold.woff2", "SF Mono", "700", "normal"),
    ("NewYork.ttf", "new-york-variable.woff2", "New York", "400 800", "normal"),
    ("NewYorkItalic.ttf", "new-york-italic-variable.woff2", "New York", "400 800", "italic"),
]

UNICODE_RANGES = [
    (0x0020, 0x007E),  # Basic Latin
    (0x00A0, 0x024F),  # Latin-1 Supplement + Latin Extended-A/B (full Portuguese + fractions)
    (0x02B0, 0x036F),  # Spacing modifiers + combining diacritics
    (0x2000, 0x20CF),  # General punctuation, quotes, dashes, spaces, currency (€)
    (0x2100, 0x21FF),  # Letterlike symbols, arrows (→ ← ↗ ↘)
    (0x2200, 0x22FF),  # Math operators (× ≤ ≥ •)
    (0x25A0, 0x27BF),  # Geometric shapes, misc symbols, dingbats (♥ ✓)
]


def build_unicodes():
    cps = set()
    for start, end in UNICODE_RANGES:
        cps.update(range(start, end + 1))
    return cps


def subset_font(src_path, out_path, unicodes):
    options = subset.Options()
    options.flavor = "woff2"
    options.layout_features = ["kern", "liga", "calt", "tnum", "pnum", "frac", "ordn", "case"]
    options.name_IDs = [0, 1, 2, 3, 4, 5, 6]
    options.desubroutinize = False
    options.drop_tables += ["DSIG"]
    options.ignore_missing_unicodes = True

    font = TTFont(src_path)
    subsetter = subset.Subsetter(options=options)
    subsetter.populate(unicodes=unicodes)
    subsetter.subset(font)
    font.flavor = "woff2"
    font.save(out_path)
    font.close()


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    unicodes = build_unicodes()
    css_blocks = [
        "/* Self-hosted subsetted Apple system webfonts (Latin/Portuguese + UI symbols) */"
    ]
    total_bytes = 0

    for src_name, out_name, family, weight, style in FONT_SPECS:
        src_path = os.path.join(SRC_DIR, src_name)
        out_path = os.path.join(OUT_DIR, out_name)
        if not os.path.exists(src_path):
            raise FileNotFoundError(f"Missing source font: {src_path}")

        subset_font(src_path, out_path, unicodes)
        size = os.path.getsize(out_path)
        total_bytes += size
        print(f"[OK] {out_name:38s} {size / 1024:6.1f} KB  ({family} {weight} {style})")

        css_blocks.append(
            f"""@font-face {{
  font-family: '{family}';
  src: url('./{out_name}') format('woff2');
  font-weight: {weight};
  font-style: {style};
  font-display: swap;
}}"""
        )

    css_path = os.path.join(OUT_DIR, "apple-fonts.css")
    with open(css_path, "w", encoding="utf-8") as f:
        f.write("\n\n".join(css_blocks) + "\n")

    print(f"\nGenerated {len(FONT_SPECS)} WOFF2 files ({total_bytes / 1024:.1f} KB total) + apple-fonts.css")


if __name__ == "__main__":
    main()
