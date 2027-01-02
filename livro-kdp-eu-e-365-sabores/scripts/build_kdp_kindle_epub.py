#!/usr/bin/env python3
"""
Build the Amazon Kindle Digital edition of «Eu e 365 Sabores»:
1. Official Kindle Cover: output/Eu-e-365-Sabores-Capa-Kindle-1600x2560.jpg (exact 1600 × 2560 px)
2. Valid EPUB 3.0 E-book: output/Eu-e-365-Sabores-Kindle-KDP.epub (clickable TOC, Category & A-Z Indexes,
   strict XML-validated XHTML5 + OPF + NCX, 365 illustrated recipes).
"""

from __future__ import annotations

import html
import io
import json
import subprocess
import uuid
import xml.etree.ElementTree as ET
import zipfile
from collections import defaultdict
from pathlib import Path
from typing import Any

from PIL import Image

ROOT = Path(r"C:\Users\heyla\.gemini\antigravity\scratch\receitas-da-benelga")
BOOK_DIR = ROOT / "livro-kdp-eu-e-365-sabores"
MEDIA_DIR = BOOK_DIR / "media"
BUILD_DIR = BOOK_DIR / "build"
OUTPUT_DIR = BOOK_DIR / "output"
FONTS_DIR = ROOT / "public" / "fonts" / "apple"
MANUSCRIPT_PATH = BOOK_DIR / "manuscrito-365-receitas.json"

KINDLE_COVER_HTML = BUILD_DIR / "kindle-cover.html"
KINDLE_COVER_PNG = BUILD_DIR / "kindle-cover.png"
KINDLE_COVER_JPG = OUTPUT_DIR / "Eu-e-365-Sabores-Capa-Kindle-1600x2560.jpg"
EPUB_PATH = OUTPUT_DIR / "Eu-e-365-Sabores-Kindle-KDP.epub"

SIGNATURE = "por Cláudia Marinela — Receitas da Benelga"


def xesc(s: Any) -> str:
    return html.escape(str(s or ""), quote=True)


def file_uri(p: Path) -> str:
    return p.resolve().as_uri()


def find_browser() -> str:
    candidates = [
        r"C:\Program Files\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
    ]
    for c in candidates:
        if Path(c).exists():
            return c
    raise RuntimeError("No Chromium/Chrome/Edge browser executable found.")


def build_kindle_cover(data: dict[str, Any]) -> None:
    recipes = data["recipes"]
    author_img = file_uri(MEDIA_DIR / "author-portrait.jpg")
    dish_1 = file_uri(BOOK_DIR / recipes[0]["image"])
    dish_2 = file_uri(BOOK_DIR / recipes[90]["image"])

    def ff(name: str, file: str, weight: str, style: str = "normal") -> str:
        path = FONTS_DIR / file
        return f"""@font-face {{
  font-family: '{name}';
  src: url('{file_uri(path)}') format('woff2');
  font-weight: {weight};
  font-style: {style};
}}""" if path.exists() else ""

    cover_html = f"""<!doctype html>
<html lang="pt-PT">
<head>
<meta charset="utf-8" />
<style>
{ff("SF Pro Display", "sf-pro-display-bold.woff2", "700")}
{ff("SF Pro Rounded", "sf-pro-rounded-bold.woff2", "700")}
{ff("New York", "new-york-italic-variable.woff2", "400 700", "italic")}
* {{ box-sizing: border-box; }}
html, body {{
  margin: 0;
  padding: 0;
  width: 1600px;
  height: 2560px;
  overflow: hidden;
  background: linear-gradient(168deg, #fffdf9 0%, #fbf6ef 48%, #f8e4ec 100%);
  font-family: 'SF Pro Display', sans-serif;
}}
.canvas {{
  width: 1600px;
  height: 2560px;
  padding: 130px 120px 120px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  align-items: center;
  text-align: center;
}}
.pill {{
  display: inline-block;
  padding: 18px 46px;
  border-radius: 999px;
  background: #c83e6b;
  color: #fffdf9;
  font-family: 'SF Pro Rounded', sans-serif;
  font-size: 28px;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}}
h1 {{
  font-family: 'SF Pro Display', sans-serif;
  font-size: 182px;
  line-height: 0.96;
  letter-spacing: -0.035em;
  color: #1e1513;
  margin: 46px 0 32px;
}}
h1 em {{
  font-family: 'New York', serif;
  font-style: italic;
  color: #b8325e;
}}
.sub {{
  font-family: 'New York', serif;
  font-style: italic;
  font-size: 46px;
  line-height: 1.38;
  color: #4a3b36;
  max-width: 1180px;
  margin: 0 auto;
  text-wrap: balance;
}}
.mosaic {{
  width: 100%;
  height: 1120px;
  display: grid;
  grid-template-columns: 1.25fr 1fr;
  grid-template-rows: 1fr 1fr;
  gap: 28px;
  margin: 34px 0;
}}
.mosaic img {{
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 42px;
  border: 10px solid #fffdf9;
  box-shadow: 0 32px 68px -22px rgba(30, 21, 19, 0.34);
}}
.mosaic img.hero {{
  grid-row: 1 / 3;
  object-position: center 20%;
}}
.bottom {{
  width: 100%;
  border-top: 3px solid rgba(200, 62, 107, 0.28);
  padding-top: 36px;
}}
.author {{
  font-family: 'SF Pro Display', sans-serif;
  font-size: 72px;
  font-weight: 700;
  color: #1e1513;
  margin: 0;
}}
.brand {{
  font-family: 'SF Pro Rounded', sans-serif;
  font-size: 40px;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: #b8325e;
  margin: 12px 0 0;
}}
</style>
</head>
<body>
  <div class="canvas">
    <div>
      <span class="pill">365 Receitas · 1 por dia</span>
      <h1>Eu e <em>365</em><br/>Sabores</h1>
      <p class="sub">Um ano inteiro à mesa entre as raízes de Angola e o coração de Portugal</p>
    </div>
    <div class="mosaic">
      <img class="hero" src="{author_img}" alt="Cláudia Marinela" />
      <img src="{dish_1}" alt="" />
      <img src="{dish_2}" alt="" />
    </div>
    <div class="bottom">
      <p class="author">Cláudia Marinela</p>
      <p class="brand">Receitas da Benelga</p>
    </div>
  </div>
</body>
</html>"""

    KINDLE_COVER_HTML.write_text(cover_html, encoding="utf-8")
    browser = find_browser()
    cmd = [
        browser,
        "--headless=new",
        "--disable-gpu",
        "--hide-scrollbars",
        "--window-size=1600,2560",
        "--allow-file-access-from-files",
        f"--screenshot={KINDLE_COVER_PNG}",
        file_uri(KINDLE_COVER_HTML),
    ]
    res = subprocess.run(cmd, capture_output=True, text=True, timeout=180)
    if res.returncode != 0 or not KINDLE_COVER_PNG.exists():
        cmd[1] = "--headless"
        res2 = subprocess.run(cmd, capture_output=True, text=True, timeout=180)
        if res2.returncode != 0 or not KINDLE_COVER_PNG.exists():
            raise RuntimeError(f"Kindle cover screenshot failed: {res.stderr}\n{res2.stderr}")

    im = Image.open(KINDLE_COVER_PNG).convert("RGB")
    if im.size != (1600, 2560):
        im = im.resize((1600, 2560), Image.Resampling.LANCZOS)
    im.save(KINDLE_COVER_JPG, format="JPEG", quality=95, optimize=True)
    print(f"Kindle cover saved: {KINDLE_COVER_JPG.name} | size={im.size} | MB={KINDLE_COVER_JPG.stat().st_size/(1024*1024):.2f}")


def validate_xml(label: str, xml_str: str) -> None:
    try:
        ET.fromstring(xml_str.encode("utf-8"))
    except ET.ParseError as exc:
        raise RuntimeError(f"XML validation FAILED in {label}: {exc}") from exc


def xhtml_doc(title: str, body: str) -> str:
    return f"""<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="pt-PT" xml:lang="pt-PT">
<head>
  <meta charset="utf-8" />
  <title>{xesc(title)}</title>
  <link rel="stylesheet" type="text/css" href="style.css" />
</head>
<body>
{body}
</body>
</html>"""


def resize_jpeg_bytes(path: Path, max_dim: int = 860, quality: int = 78) -> bytes:
    im = Image.open(path).convert("RGB")
    w, h = im.size
    if max(w, h) > max_dim:
        sc = max_dim / max(w, h)
        im = im.resize((int(w * sc), int(h * sc)), Image.Resampling.LANCZOS)
    buf = io.BytesIO()
    im.save(buf, format="JPEG", quality=quality, optimize=True)
    return buf.getvalue()


EPUB_CSS = """
body {
  font-family: Georgia, serif;
  color: #1e1513;
  line-height: 1.5;
  margin: 0;
  padding: 0 2%;
}
h1, h2, h3, h4 {
  font-family: sans-serif;
  color: #1e1513;
  line-height: 1.18;
}
.eyebrow {
  font-family: sans-serif;
  font-size: 0.78em;
  font-weight: bold;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: #b8325e;
  margin: 1em 0 0.3em;
}
.accent {
  color: #b8325e;
  font-style: italic;
}
.cover-wrap {
  text-align: center;
  margin: 0;
  padding: 0;
}
.cover-wrap img {
  max-width: 100%;
  height: auto;
}
.title-block {
  text-align: center;
  margin-top: 2em;
}
.title-block h1 {
  font-size: 2.3em;
  margin: 0.3em 0;
}
.subtitle {
  font-style: italic;
  color: #55423d;
  font-size: 1.05em;
}
.sig-footer {
  font-style: italic;
  font-size: 0.85em;
  color: #695650;
  border-top: 1px solid #d8c8be;
  margin-top: 1.2em;
  padding-top: 0.45em;
  text-align: center;
}
.month-opener {
  text-align: center;
  padding: 2em 0.5em;
  border-bottom: 2px solid #c83e6b;
  margin-bottom: 1.5em;
  page-break-before: always;
}
.recipe-entry {
  page-break-before: always;
  margin-bottom: 1.5em;
}
.recipe-meta {
  font-family: sans-serif;
  font-size: 0.82em;
  color: #55423d;
  margin: 0.4em 0 0.8em;
  padding: 0.35em 0;
  border-top: 1px solid #e0d3ca;
  border-bottom: 1px solid #e0d3ca;
}
.recipe-photo {
  text-align: center;
  margin: 0.6em 0 0.9em;
}
.recipe-photo img {
  max-width: 100%;
  max-height: 380px;
  height: auto;
  border-radius: 6px;
}
.note-box {
  background: #fdf0f4;
  border-left: 3px solid #c83e6b;
  padding: 0.6em 0.9em;
  margin: 1em 0;
  font-style: italic;
}
.idx-list {
  list-style: none;
  padding-left: 0;
  margin: 0.4em 0 1.2em;
}
.idx-list li {
  margin: 0.25em 0;
  font-size: 0.92em;
}
.idx-list a {
  color: #9e2b51;
  text-decoration: none;
}
table {
  width: 100%;
  border-collapse: collapse;
  margin: 0.6em 0 1em;
  font-size: 0.9em;
}
td, th {
  border-bottom: 1px solid #dfd3ca;
  padding: 0.35em;
  text-align: left;
}
"""


def build_epub(data: dict[str, Any]) -> None:
    recipes: list[dict[str, Any]] = data["recipes"]
    months: list[dict[str, Any]] = data["months"]
    by_month: dict[int, list[dict[str, Any]]] = defaultdict(list)
    for r in recipes:
        by_month[r["monthNumber"]].append(r)

    book_uid = f"urn:uuid:{uuid.uuid5(uuid.NAMESPACE_URL, 'https://receitasdabenelga.com/eu-e-365-sabores-2027')}"

    # Store text docs in memory & validate XML before writing ZIP
    docs: list[tuple[str, str, str]] = []  # (id, href, content)

    docs.append((
        "cover-page",
        "cover.xhtml",
        xhtml_doc("Capa", '<div class="cover-wrap"><img src="images/cover.jpg" alt="Eu e 365 Sabores — Cláudia Marinela" /></div>'),
    ))

    docs.append((
        "front-title",
        "title.xhtml",
        xhtml_doc(
            "Folha de Rosto",
            f"""
            <div class="title-block">
              <p class="eyebrow">365 Receitas Originais · Português Europeu</p>
              <h1>Eu e <span class="accent">365</span> Sabores</h1>
              <p class="subtitle">Um ano inteiro à mesa entre as raízes de Angola e o coração de Portugal</p>
              <p><strong>Cláudia Marinela</strong><br/><em>Receitas da Benelga</em></p>
              <p>Ourém, Portugal · 2027</p>
            </div>
            <hr/>
            <h2>Ficha Técnica</h2>
            <p><strong>Direitos de Autor:</strong> © 2027 Cláudia Marinela — Receitas da Benelga. Todos os direitos reservados.</p>
            <p><strong>Revisão ortográfica:</strong> Português Europeu (PT-PT, Acordo Ortográfico de 1990).</p>
            <p><strong>Fotografias:</strong> Arquivo original @receitasdabenelga.</p>
            <p><strong>Website oficial:</strong> receitasdabenelga.com</p>
            <p class="sig-footer">{xesc(SIGNATURE)}</p>""",
        ),
    ))

    docs.append((
        "front-intro",
        "intro.xhtml",
        xhtml_doc(
            "Dedicatória, Palavra da Autora e Biografia",
            f"""
            <p class="eyebrow">Dedicatória</p>
            <p><em>À minha família, às minhas raízes em Angola, a Ourém e a cada pessoa que me dá carinho todos os dias. Este livro é para vocês.</em></p>
            <h2>Bem-vindos à minha <span class="accent">cozinha</span></h2>
            <p>Boa tarde, meus amores! Reuni aqui 365 receitas originais, uma para cada dia do ano, todas acompanhadas da sua própria fotografia real. Da simplicidade ao sabor sofisticado, a melhor receita é sempre aquela que junta pessoas à mesa.</p>
            <h2>Biografia de Cláudia Marinela</h2>
            <p style="text-align:center;"><img src="images/author.jpg" alt="Cláudia Marinela" style="max-width:260px;height:auto;border-radius:12px;" /></p>
            <p><strong>Cláudia Marinela</strong> nasceu com raízes profundas em Angola e reside em Ourém, Portugal. A 7 de abril de 2019 criou a página <strong>Receitas da Benelga</strong>, que hoje reúne mais de 58 mil seguidores e mais de mil memórias fotográficas partilhadas com carinho.</p>
            <h2>Guia Rápido de Medidas</h2>
            <table>
              <tr><th>Medida</th><th>Equivalência</th></tr>
              <tr><td>1 chávena (líquidos)</td><td>240 ml</td></tr>
              <tr><td>1 colher de sopa</td><td>15 ml</td></tr>
              <tr><td>1 colher de chá</td><td>5 ml</td></tr>
              <tr><td>1 chávena de farinha</td><td>120 g</td></tr>
              <tr><td>1 chávena de açúcar</td><td>200 g</td></tr>
              <tr><td>Forno médio</td><td>180 °C</td></tr>
            </table>
            <p class="sig-footer">{xesc(SIGNATURE)}</p>""",
        ),
    ))

    # 12 Monthly Chapters containing all 365 recipes
    nav_month_links = []
    ncx_points = []
    play_order = 1

    def add_ncx(label: str, src: str) -> None:
        nonlocal play_order
        ncx_points.append(
            f'<navPoint id="np-{play_order}" playOrder="{play_order}">'
            f'<navLabel><text>{xesc(label)}</text></navLabel>'
            f'<content src="{xesc(src)}"/></navPoint>'
        )
        play_order += 1

    add_ncx("Capa", "cover.xhtml")
    add_ncx("Folha de Rosto", "title.xhtml")
    add_ncx("Introdução e Biografia", "intro.xhtml")

    for m in months:
        mn = m["number"]
        m_file = f"mes-{mn:02d}.xhtml"
        m_recs = by_month[mn]
        parts = [
            f"""<div class="month-opener">
              <p class="eyebrow">Capítulo {mn:02d} de 12</p>
              <h1>{xesc(m['name'])}</h1>
              <p class="subtitle">{xesc(m['tagline'])}</p>
              <p><strong>{m['days']} receitas originais</strong></p>
            </div>"""
        ]
        for rec in m_recs:
            dn = rec["dayNumber"]
            ing_html = []
            for grp in rec["ingredientGroups"]:
                if len(rec["ingredientGroups"]) > 1 or grp["title"].lower() != "ingredientes":
                    ing_html.append(f"<h4>{xesc(grp['title'])}</h4>")
                ing_html.append("<ul>" + "".join(f"<li>{xesc(it)}</li>" for it in grp["items"]) + "</ul>")
            steps_html = "<ol>" + "".join(f"<li>{xesc(st)}</li>" for st in rec["steps"]) + "</ol>"
            parts.append(
                f"""<section class="recipe-entry" id="dia-{dn:03d}">
                  <p class="eyebrow">Dia {dn:03d} · {xesc(rec['dateLabel'])} · {xesc(rec['category'])}</p>
                  <h2>{xesc(rec['title'])}</h2>
                  <p class="subtitle">{xesc(rec['subtitle'])}</p>
                  <p class="recipe-meta"><strong>Tempo:</strong> {xesc(rec['prepTime'])} · <strong>Rendimento:</strong> {xesc(rec['servings'])} · <strong>Dificuldade:</strong> {xesc(rec['difficulty'])}</p>
                  <div class="recipe-photo"><img src="images/day-{dn:03d}.jpg" alt="{xesc(rec['title'])}" /></div>
                  <h3>Ingredientes</h3>
                  {''.join(ing_html)}
                  <h3>Modo de Preparação</h3>
                  {steps_html}
                  <div class="note-box"><strong>Nota da Autora:</strong> {xesc(rec['authorNote'])}</div>
                  <p class="sig-footer">{xesc(SIGNATURE)}</p>
                </section>"""
            )
        docs.append((f"mes-{mn:02d}", m_file, xhtml_doc(m["name"], "\n".join(parts))))
        nav_month_links.append(f'<li><a href="{m_file}">{xesc(m["name"])} ({m["days"]} receitas)</a></li>')
        add_ncx(m["name"], m_file)

    # Clickable Category Index
    by_cat: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for r in recipes:
        by_cat[r["category"]].append(r)
    cat_html = ['<h1>Índice por <span class="accent">Categorias</span></h1>']
    for cname, items in sorted(by_cat.items()):
        cat_html.append(f"<h2>{xesc(cname)} ({len(items)})</h2><ul class=\"idx-list\">")
        for r in sorted(items, key=lambda x: x["title"].lower()):
            cat_html.append(
                f'<li><a href="mes-{r["monthNumber"]:02d}.xhtml#dia-{r["dayNumber"]:03d}">'
                f'Dia {r["dayNumber"]:03d} — {xesc(r["title"])}</a></li>'
            )
        cat_html.append("</ul>")
    cat_html.append(f'<p class="sig-footer">{xesc(SIGNATURE)}</p>')
    docs.append(("idx-cat", "index-categorias.xhtml", xhtml_doc("Índice por Categorias", "\n".join(cat_html))))
    add_ncx("Índice por Categorias", "index-categorias.xhtml")

    # Clickable A-Z Index
    alpha_html = ['<h1>Índice Alfabético <span class="accent">(A–Z)</span></h1><ul class="idx-list">']
    for r in sorted(recipes, key=lambda x: x["title"].lower()):
        alpha_html.append(
            f'<li><a href="mes-{r["monthNumber"]:02d}.xhtml#dia-{r["dayNumber"]:03d}">'
            f'{xesc(r["title"])} ({xesc(r["dateLabel"])})</a></li>'
        )
    alpha_html.append(f'</ul><p class="sig-footer">{xesc(SIGNATURE)}</p>')
    docs.append(("idx-az", "index-az.xhtml", xhtml_doc("Índice Alfabético", "\n".join(alpha_html))))
    add_ncx("Índice Alfabético (A–Z)", "index-az.xhtml")

    # EPUB 3 Navigation Document
    nav_xhtml = xhtml_doc(
        "Índice Geral",
        f"""
        <nav epub:type="toc" id="toc">
          <h1>Índice Geral</h1>
          <ol>
            <li><a href="cover.xhtml">Capa</a></li>
            <li><a href="title.xhtml">Folha de Rosto &amp; Ficha Técnica</a></li>
            <li><a href="intro.xhtml">Introdução, Biografia &amp; Medidas</a></li>
            {''.join(nav_month_links)}
            <li><a href="index-categorias.xhtml">Índice por Categorias</a></li>
            <li><a href="index-az.xhtml">Índice Alfabético (A–Z)</a></li>
          </ol>
        </nav>""",
    )

    # Validate every XHTML document strictly!
    for doc_id, href, content in docs:
        validate_xml(href, content)
    validate_xml("nav.xhtml", nav_xhtml)

    # Manifest & Spine
    manifest_items = [
        '<item id="style" href="style.css" media-type="text/css"/>',
        '<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>',
        '<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>',
        '<item id="img-cover" href="images/cover.jpg" media-type="image/jpeg" properties="cover-image"/>',
        '<item id="img-author" href="images/author.jpg" media-type="image/jpeg"/>',
    ]
    for r in recipes:
        dn = r["dayNumber"]
        manifest_items.append(
            f'<item id="img-d{dn:03d}" href="images/day-{dn:03d}.jpg" media-type="image/jpeg"/>'
        )
    spine_items = []
    for doc_id, href, _content in docs:
        manifest_items.append(f'<item id="{doc_id}" href="{href}" media-type="application/xhtml+xml"/>')
        spine_items.append(f'<itemref idref="{doc_id}"/>')

    content_opf = f"""<?xml version="1.0" encoding="utf-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="bookid">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:identifier id="bookid">{book_uid}</dc:identifier>
    <dc:title>Eu e 365 Sabores</dc:title>
    <dc:creator>Cláudia Marinela</dc:creator>
    <dc:publisher>Receitas da Benelga</dc:publisher>
    <dc:language>pt-PT</dc:language>
    <dc:description>Um ano inteiro à mesa entre as raízes de Angola e o coração de Portugal — 365 receitas originais com fotografias reais de Cláudia Marinela (Receitas da Benelga).</dc:description>
    <meta property="dcterms:modified">2027-01-02T03:00:00Z</meta>
    <meta name="cover" content="img-cover"/>
  </metadata>
  <manifest>
    {''.join(manifest_items)}
  </manifest>
  <spine toc="ncx">
    {''.join(spine_items)}
  </spine>
</package>"""
    validate_xml("content.opf", content_opf)

    toc_ncx = f"""<?xml version="1.0" encoding="utf-8"?>
<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1">
  <head>
    <meta name="dtb:uid" content="{book_uid}"/>
    <meta name="dtb:depth" content="1"/>
    <meta name="dtb:totalPageCount" content="0"/>
    <meta name="dtb:maxPageNumber" content="0"/>
  </head>
  <docTitle><text>Eu e 365 Sabores</text></docTitle>
  <navMap>
    {''.join(ncx_points)}
  </navMap>
</ncx>"""
    validate_xml("toc.ncx", toc_ncx)

    container_xml = """<?xml version="1.0" encoding="utf-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>"""
    validate_xml("container.xml", container_xml)

    print("Packaging EPUB 3.0 with 365 recipe photos...")
    with zipfile.ZipFile(EPUB_PATH, "w") as zf:
        # Mandatory uncompressed first entry: mimetype
        zf.writestr("mimetype", "application/epub+zip", compress_type=zipfile.ZIP_STORED)
        zf.writestr("META-INF/container.xml", container_xml.encode("utf-8"), compress_type=zipfile.ZIP_DEFLATED)
        zf.writestr("OEBPS/content.opf", content_opf.encode("utf-8"), compress_type=zipfile.ZIP_DEFLATED)
        zf.writestr("OEBPS/nav.xhtml", nav_xhtml.encode("utf-8"), compress_type=zipfile.ZIP_DEFLATED)
        zf.writestr("OEBPS/toc.ncx", toc_ncx.encode("utf-8"), compress_type=zipfile.ZIP_DEFLATED)
        zf.writestr("OEBPS/style.css", EPUB_CSS.encode("utf-8"), compress_type=zipfile.ZIP_DEFLATED)

        for _doc_id, href, content in docs:
            zf.writestr(f"OEBPS/{href}", content.encode("utf-8"), compress_type=zipfile.ZIP_DEFLATED)

        # Images
        zf.write(KINDLE_COVER_JPG, "OEBPS/images/cover.jpg", compress_type=zipfile.ZIP_DEFLATED)
        zf.writestr("OEBPS/images/author.jpg", resize_jpeg_bytes(MEDIA_DIR / "author-portrait.jpg", 900, 82), compress_type=zipfile.ZIP_DEFLATED)
        for r in recipes:
            dn = r["dayNumber"]
            img_bytes = resize_jpeg_bytes(BOOK_DIR / r["image"], 860, 78)
            zf.writestr(f"OEBPS/images/day-{dn:03d}.jpg", img_bytes, compress_type=zipfile.ZIP_DEFLATED)

    print(f"SUCCESS: Built {EPUB_PATH.name} | MB={EPUB_PATH.stat().st_size/(1024*1024):.2f} | All XHTML/OPF/NCX strictly validated!")


def main() -> None:
    BUILD_DIR.mkdir(parents=True, exist_ok=True)
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    data = json.loads(MANUSCRIPT_PATH.read_text(encoding="utf-8"))
    build_kindle_cover(data)
    build_epub(data)


if __name__ == "__main__":
    main()
