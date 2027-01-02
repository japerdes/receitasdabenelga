#!/usr/bin/env python3
"""
Build the complete Amazon KDP Physical Print edition of «Eu e 365 Sabores» (7" × 10" / 17,78 × 25,4 cm):
1. Interior PDF: output/Eu-e-365-Sabores-Interior-KDP-7x10in.pdf (compatible with Capa Mole & Capa Dura)
2. Full-Wrap Cover PDF: output/Eu-e-365-Sabores-Capa-Completa-KDP-7x10in.pdf
Also renders PNG proofs using headless Edge/Chrome or pypdfium2 when available.
"""

from __future__ import annotations

import html
import json
import math
import subprocess
import sys
from collections import defaultdict
from pathlib import Path
from typing import Any

from pypdf import PdfReader

ROOT = Path(r"C:\Users\heyla\.gemini\antigravity\scratch\receitas-da-benelga")
BOOK_DIR = ROOT / "livro-kdp-eu-e-365-sabores"
MEDIA_DIR = BOOK_DIR / "media"
BUILD_DIR = BOOK_DIR / "build"
OUTPUT_DIR = BOOK_DIR / "output"
FONTS_DIR = ROOT / "public" / "fonts" / "apple"
MANUSCRIPT_PATH = BOOK_DIR / "manuscrito-365-receitas.json"

INTERIOR_HTML = BUILD_DIR / "interior-kdp-7x10.html"
INTERIOR_PDF = OUTPUT_DIR / "Eu-e-365-Sabores-Interior-KDP-7x10in.pdf"
COVER_HTML = BUILD_DIR / "cover-wrap-kdp.html"
COVER_PDF = OUTPUT_DIR / "Eu-e-365-Sabores-Capa-Completa-KDP-7x10in.pdf"

SIGNATURE = "por Cláudia Marinela — Receitas da Benelga"

GLOSSARY_TERMS = [
    ("Amêijoa", "Molusco bivalve muito apreciado na costa portuguesa, excelente salteado com azeite, alho, coentros e limão."),
    ("Banho-maria", "Método de cozedura suave que consiste em colocar um recipiente dentro de outro com água quente em lume brando."),
    ("Banana-pão", "Variedade de banana mais firme e menos doce (também chamada banana-da-terra), ideal para fritar em rodelas douradas."),
    ("Calulu", "Prato emblemático de Angola preparado com peixe ou carne seca, folhas verdes, quiabos, tomate, cebola e óleo de palma."),
    ("Chávena", "Medida culinária portuguesa equivalente a cerca de 240 ml de líquido."),
    ("Chutney", "Condimento agridoce espesso feito com fruta, pimentos ou legumes cozinhados lentamente com vinagre e especiarias."),
    ("Coentros", "Erva aromática essencial na cozinha portuguesa e angolana, usada fresca no final da confeção."),
    ("Curgete", "Legume verde suave e versátil (abobrinha), ótimo em sopas, refogados, gratinados ou recheado."),
    ("Dente de alho", "Gomo individual da cabeça de alho; base indispensável dos refogados de família."),
    ("Escabeche", "Molho aromático à base de azeite, vinagre, cebola, alho e louro usado para temperar e conservar peixe frito."),
    ("Estufado", "Cozedura lenta em tacho tapado com pouco líquido, permitindo que carnes e molhos apurem devagar."),
    ("Farofa", "Acompanhamento crocante de farinha de mandioca torrada em manteiga ou óleo, muitas vezes com cebola ou bacon."),
    ("Fuba", "Farinha fina de mandioca ou de milho usada em Angola para preparar o tradicional funge."),
    ("Funge", "Acompanhamento tradicional angolano de consistência macia e elástica, preparado cozendo fuba em água a ferver."),
    ("Gindungo", "Malagueta picante angolana muito aromática; deve ser usada com moderação ao gosto da mesa."),
    ("Malandrinho", "Ponto de arroz caldoso e cremoso, servido de imediato antes de absorver todo o caldo."),
    ("Muamba", "Guisado rico angolano de galinha ou carne com quiabos, abóbora, alho e óleo de palma."),
    ("Natas", "Laticínio cremoso (creme de leite) usado tanto em molhos salgados como em sobremesas."),
    ("Óleo de palma (dendém)", "Óleo avermelhado e perfumado da palmeira, alma de muitos pratos tradicionais de Angola."),
    ("Orégãos", "Erva seca perfumada muito usada em peixes, saladas, molhos de tomate e marinadas."),
    ("Papel vegetal", "Folha antiaderente resistente ao calor (papel manteiga) usada para forrar tabuleiros de forno."),
    ("Película aderente", "Filme plástico alimentar transparente ideal para envolver taças e repousar marinadas no frigorífico."),
    ("Pimentão-doce", "Especiaria vermelha doce em pó obtida a partir de pimentos secos, fundamental nos temperos portugueses."),
    ("Puré", "Preparado cremoso de legumes ou frutos cozidos e triturados, como puré de batata ou de abacate."),
    ("Q.b.", "Abreviatura de «quanto baste»: quantidade livre ajustada ao gosto pessoal ou ao tamanho do tacho."),
    ("Quiabo", "Legume verde alongado e macio que ajuda a engrossar naturalmente molhos como na muamba e no calulu."),
    ("Refogado", "Base culinária feita cozinhando lentamente cebola e alho em azeite até ficarem translúcidos e perfumados."),
    ("Tacho", "Panela baixa e larga, ideal para estufados, arrozes malandrinhos e cozinha tradicional de família."),
]


def esc(s: Any) -> str:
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
    raise RuntimeError("No Chromium/Chrome/Edge browser executable found for PDF rendering.")


def density_tier(rec: dict[str, Any]) -> str:
    ing_items = [it for g in rec["ingredientGroups"] for it in g["items"]]
    ing_chars = sum(len(x) for x in ing_items)
    step_chars = sum(len(x) for x in rec["steps"])
    score = (
        ing_chars
        + step_chars
        + 42 * len(ing_items)
        + 52 * len(rec["steps"])
        + 25 * len(rec["ingredientGroups"])
    )
    if score < 880:
        return "tier-airy"
    if score < 1280:
        return "tier-normal"
    if score < 1720:
        return "tier-compact"
    if score < 2300:
        return "tier-dense"
    return "tier-ultra"


def font_faces_css() -> str:
    def f(name: str, file: str, weight: str, style: str = "normal") -> str:
        path = FONTS_DIR / file
        if not path.exists():
            return ""
        return f"""
@font-face {{
  font-family: '{name}';
  src: url('{file_uri(path)}') format('woff2');
  font-weight: {weight};
  font-style: {style};
  font-display: block;
}}"""

    return "\n".join([
        f("SF Pro Display", "sf-pro-display-regular.woff2", "400"),
        f("SF Pro Display", "sf-pro-display-medium.woff2", "500"),
        f("SF Pro Display", "sf-pro-display-semibold.woff2", "600"),
        f("SF Pro Display", "sf-pro-display-bold.woff2", "700"),
        f("SF Pro Text", "sf-pro-text-regular.woff2", "400"),
        f("SF Pro Text", "sf-pro-text-medium.woff2", "500"),
        f("SF Pro Text", "sf-pro-text-semibold.woff2", "600"),
        f("SF Pro Text", "sf-pro-text-bold.woff2", "700"),
        f("SF Pro Rounded", "sf-pro-rounded-medium.woff2", "500"),
        f("SF Pro Rounded", "sf-pro-rounded-semibold.woff2", "600"),
        f("SF Pro Rounded", "sf-pro-rounded-bold.woff2", "700"),
        f("New York", "new-york-regular-variable.woff2", "400 700", "normal"),
        f("New York", "new-york-italic-variable.woff2", "400 700", "italic"),
        f("SF Mono", "sf-mono-regular.woff2", "400"),
        f("SF Mono", "sf-mono-bold.woff2", "700"),
    ])


def render_footer(page_num: int, show_signature: bool = True) -> str:
    sig_html = f'<span class="kdp-sig">{esc(SIGNATURE)}</span>' if show_signature else '<span class="kdp-sig">&nbsp;</span>'
    return f"""
    <footer class="kdp-footer">
      {sig_html}
      <span class="kdp-pnum">{page_num}</span>
    </footer>"""


def build_interior_html(data: dict[str, Any]) -> tuple[str, int]:
    recipes: list[dict[str, Any]] = data["recipes"]
    months: list[dict[str, Any]] = data["months"]
    author_img_uri = file_uri(MEDIA_DIR / "author-portrait.jpg")

    # Group recipes by month
    by_month: dict[int, list[dict[str, Any]]] = defaultdict(list)
    for r in recipes:
        by_month[r["monthNumber"]].append(r)

    # Pre-calculate exact page numbers BEFORE rendering any HTML!
    # Front matter: pages 1..13
    p = 1
    p_half = p; p += 1           # 1
    p_verso = p; p += 1          # 2
    p_title = p; p += 1          # 3
    p_copyright = p; p += 1      # 4
    p_dedication = p; p += 1     # 5
    p_thanks = p; p += 1         # 6
    p_author_word = p; p += 1    # 7
    p_bio_1 = p; p += 1          # 8
    p_bio_2 = p; p += 1          # 9
    p_toc_1 = p; p += 1          # 10
    p_toc_2 = p; p += 1          # 11
    p_guide_1 = p; p += 1        # 12
    p_guide_2 = p; p += 1        # 13

    month_start_pages: dict[int, int] = {}
    recipe_pages: dict[int, int] = {}
    for m in months:
        m_num = m["number"]
        month_start_pages[m_num] = p
        p += 1  # Monthly chapter divider page
        for rec in by_month[m_num]:
            recipe_pages[rec["dayNumber"]] = p
            p += 1

    # Post-textual: Glossary (2 pages)
    p_glossary_1 = p; p += 1
    p_glossary_2 = p; p += 1

    # Category Index (paginated cleanly into 2 columns per page, max 52 rows/page)
    by_cat: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for r in recipes:
        by_cat[r["category"]].append(r)
    cat_order = [
        "Raízes de Angola",
        "Entradas & Petiscos",
        "Sopas & Caldos",
        "Peixe, Polvo & Marisco",
        "Carnes & Pratos de Tacho",
        "Massas, Arrozes & Saladas",
        "Doces, Bolos & Bebidas",
    ]
    cat_chunks: list[list[tuple[str, str]]] = []  # tuples ('hdr'|'item', html)
    cat_entries: list[tuple[str, str, int, int]] = []
    for cname in cat_order:
        items = sorted(by_cat.get(cname, []), key=lambda x: x["title"].lower())
        if not items:
            continue
        cat_entries.append(("hdr", cname, 0, len(items)))
        for it in items:
            cat_entries.append(("item", it["title"], recipe_pages[it["dayNumber"]], it["dayNumber"]))

    CAT_PER_PAGE = 54
    cat_pages_data = [
        cat_entries[i : i + CAT_PER_PAGE] for i in range(0, len(cat_entries), CAT_PER_PAGE)
    ]
    p_cat_index_start = p
    p += len(cat_pages_data)

    # Alphabetical Index A-Z (60 entries/page in 2 columns -> 7 pages)
    alpha_sorted = sorted(recipes, key=lambda x: x["title"].lower())
    ALPHA_PER_PAGE = 62
    alpha_pages_data = [
        alpha_sorted[i : i + ALPHA_PER_PAGE] for i in range(0, len(alpha_sorted), ALPHA_PER_PAGE)
    ]
    p_alpha_index_start = p
    p += len(alpha_pages_data)

    # Add 1 or 2 lined Notes pages to guarantee an even total page count (KDP print best practice)
    p_notes_start = p
    notes_count = 2 if (p + 1) % 2 == 0 else 1
    p += notes_count
    total_pages = p - 1
    assert total_pages % 2 == 0, f"Total pages {total_pages} must be even!"

    pages_html: list[str] = []

    def page_cls(num: int, extra: str = "") -> str:
        side = "is-odd" if num % 2 == 1 else "is-even"
        return f"kdp-page {side} {extra}".strip()

    # p.1 — Half Title
    pages_html.append(f"""
    <section class="{page_cls(p_half, 'page-half-title')}">
      <div class="half-title-box">
        <div class="orn-rule"></div>
        <h1>Eu e <em>365</em> Sabores</h1>
        <p class="half-sub">Cláudia Marinela · Receitas da Benelga</p>
        <div class="orn-rule"></div>
      </div>
    </section>""")

    # p.2 — Ornamental Epigraph Verso
    pages_html.append(f"""
    <section class="{page_cls(p_verso, 'page-verso')}">
      <div class="verso-quote">
        <p>«Cozinhar é transformar ingredientes simples em abraços que ficam guardados para sempre na memória da família.»</p>
        <span>— Cláudia Marinela</span>
      </div>
    </section>""")

    # p.3 — Full Title Page
    pages_html.append(f"""
    <section class="{page_cls(p_title, 'page-title')}">
      <div class="title-top-kicker">EDIÇÃO OFICIAL • PORTUGUÊS EUROPEU</div>
      <div class="title-center">
        <div class="title-badge">365 RECEITAS ORIGINAIS</div>
        <h1 class="book-main-title">Eu e <em>365</em><br/>Sabores</h1>
        <p class="book-subtitle">Um ano inteiro à mesa entre as raízes de Angola<br/>e o coração de Portugal</p>
        <div class="title-divider"></div>
        <p class="book-author">Cláudia Marinela</p>
        <p class="book-brand">Receitas da Benelga</p>
      </div>
      <div class="title-bottom">
        <span>Ourém · Portugal</span>
        <span>2027</span>
      </div>
    </section>""")

    # p.4 — Copyright / Ficha Técnica
    pages_html.append(f"""
    <section class="{page_cls(p_copyright, 'page-copyright')}">
      <div class="copyright-block">
        <h2>Ficha Técnica</h2>
        <p><strong>Título:</strong> Eu e 365 Sabores</p>
        <p><strong>Subtítulo:</strong> Um ano inteiro à mesa entre as raízes de Angola e o coração de Portugal</p>
        <p><strong>Autora:</strong> Cláudia Marinela</p>
        <p><strong>Nome artístico / Marca:</strong> Receitas da Benelga</p>
        <p><strong>Direção editorial, paginação e revisão ortográfica:</strong> Português Europeu (PT-PT, Acordo Ortográfico de 1990)</p>
        <p><strong>Fotografias:</strong> Arquivo original <em>@receitasdabenelga</em></p>
        <p><strong>Formato de impressão:</strong> 7&quot; × 10&quot; (17,78 × 25,4 cm) — Amazon KDP</p>
        <p><strong>Ano de edição:</strong> 2027 · 1.ª Edição</p>
        <p><strong>Local:</strong> Ourém, Portugal</p>
        <p><strong>ISBN (Capa Mole / Capa Dura):</strong> ___________________________</p>
        <p><strong>Depósito Legal:</strong> ___________________________</p>
        <div class="copyright-legal">
          <p>© 2027 Cláudia Marinela — Receitas da Benelga. Todos os direitos reservados.</p>
          <p>Nenhuma parte desta publicação pode ser reproduzida, armazenada em sistema de recuperação ou transmitida por qualquer forma ou meio — eletrónico, mecânico, fotocópia, gravação ou outro — sem a autorização prévia e por escrito da autora.</p>
          <p>Site oficial: receitasdabenelga.com · Facebook: @receitasdabenelga · YouTube: @receitasdabenelga1</p>
        </div>
      </div>
      {render_footer(p_copyright, False)}
    </section>""")

    # p.5 — Dedicatória
    pages_html.append(f"""
    <section class="{page_cls(p_dedication, 'page-dedication')}">
      <div class="dedication-inner">
        <span class="kdp-eyebrow">DEDICATÓRIA</span>
        <p class="ded-text">
          À minha família, que sempre provou cada experiência à mesa com sorriso no rosto;<br/><br/>
          às minhas raízes em Angola, que perfumam cada memória e cada tempero;<br/><br/>
          a Ourém e a Portugal, onde fiz lar e encontrei novos sabores;<br/><br/>
          e a cada uma das pessoas que, do outro lado do ecrã, me deu força, carinho e companhia todos os dias.
        </p>
        <p class="ded-sig">Este livro é para vocês.<br/><em>Cláudia Marinela</em></p>
      </div>
      {render_footer(p_dedication, False)}
    </section>""")

    # p.6 — Agradecimentos
    pages_html.append(f"""
    <section class="{page_cls(p_thanks, 'page-prose')}">
      <div class="prose-wrap">
        <span class="kdp-eyebrow">AGRADECIMENTOS</span>
        <h2 class="prose-h2">A quem caminhou <em>comigo</em></h2>
        <p>Escrever e reunir 365 receitas num só livro só é possível quando existe amor verdadeiro no que se faz — e ainda mais quando esse amor é retribuído por tanta gente bonita.</p>
        <p>Agradeço primeiro a Deus pela saúde, pela paz nos dias difíceis e pela força para recomeçar sempre que a vida pediu pausa.</p>
        <p>Agradeço de coração à minha família pela paciência nas horas em que a cozinha se encheu de tachos, fotografias, notas e novos temperos — e por celebrarem cada prato como uma pequena festa.</p>
        <p>E um obrigada imenso à comunidade <strong>Receitas da Benelga</strong>: mais de cinquenta e oito mil seguidores no Facebook e tantos amigos no YouTube que comentam, partilham, experimentam em casa e me mandam mensagens de carinho que iluminam qualquer dia cinzento.</p>
        <p>Que este livro fique aberto na bancada da vossa cozinha durante muitos anos, manchado de azeite, de canela e de boas lembranças.</p>
        <p class="prose-sign">Com todo o carinho,<br/><strong>Cláudia Marinela</strong><br/><em>Receitas da Benelga</em></p>
      </div>
      {render_footer(p_thanks)}
    </section>""")

    # p.7 — Palavra da Autora
    pages_html.append(f"""
    <section class="{page_cls(p_author_word, 'page-prose')}">
      <div class="prose-wrap">
        <span class="kdp-eyebrow">PALAVRA DA AUTORA</span>
        <h2 class="prose-h2">Bem-vindos à minha <em>cozinha</em></h2>
        <p>Boa tarde, meus amores!</p>
        <p>Se abriram este livro hoje, façam de conta que acabaram de entrar em minha casa em Ourém e sentiram logo o cheirinho de alho picado, cebola a refogar em azeite ou canela acabada de sair do forno.</p>
        <p>Desde 2019, quando criei a página <strong>Receitas da Benelga</strong>, nunca quis fazer pratos complicados nem cheios de regras frias. A minha cozinha sempre nasceu do afeto: da simplicidade bem temperada, do aproveitamento inteligente, da fusão natural entre Angola — onde trago as minhas raízes — e Portugal, que hoje é a minha casa.</p>
        <p>Reuni aqui <strong>365 receitas originais</strong>, uma para cada dia do ano, todas acompanhadas da sua própria fotografia real de quando saíram prontas da minha cozinha. Há dias de sopa quentinha, dias de tacho lento, dias de petisco alegre, dias de peixe e polvo, sabores angolanos de matar saudades e doces de festa para celebrar quem mais amamos.</p>
        <p>Não tenham medo de ajustar uma pitada de sal, um pouco mais de alho ou uma erva aromática ao gosto da vossa casa. A melhor receita é sempre aquela que junta pessoas à mesa.</p>
        <p class="prose-sign">Bom apetite e muito obrigada!<br/><strong>Cláudia Marinela</strong></p>
      </div>
      {render_footer(p_author_word)}
    </section>""")

    # p.8 — Biografia da Autora (Retrato)
    pages_html.append(f"""
    <section class="{page_cls(p_bio_1, 'page-bio-photo')}">
      <div class="bio-photo-frame">
        <img src="{author_img_uri}" alt="Cláudia Marinela — Receitas da Benelga" />
      </div>
      <div class="bio-caption-card">
        <span class="kdp-eyebrow">A AUTORA</span>
        <h2>Cláudia Marinela</h2>
        <p>Angolana de coração e residente em Ourém, Portugal. Fundadora de <strong>Receitas da Benelga</strong> desde 7 de abril de 2019.</p>
      </div>
      {render_footer(p_bio_1)}
    </section>""")

    # p.9 — Biografia da Autora (Texto)
    pages_html.append(f"""
    <section class="{page_cls(p_bio_2, 'page-prose')}">
      <div class="prose-wrap">
        <span class="kdp-eyebrow">BIOGRAFIA DA AUTORA</span>
        <h2 class="prose-h2">De Angola a <em>Ourém</em>, a cozinha como cura</h2>
        <p><strong>Cláudia Marinela</strong> nasceu com raízes profundas em Angola e encontrou em Ourém, Portugal, o palco onde duas culturas gastronómicas se abraçam todos os dias à mesma mesa.</p>
        <p>Em abril de 2019, num momento em que procurava luz e propósito para dias exigentes, decidiu entrar na cozinha e partilhar o que sabia fazer com mais verdade: comida caseira, honesta e cheia de carinho. Assim nasceu a página <strong>Receitas da Benelga</strong> — um espaço pensado para acolher, inspirar e simplificar o dia a dia de qualquer família.</p>
        <p>O que começou como uma forma de cura depressa se transformou numa grande comunidade. Hoje, mais de <strong>58 mil seguidores</strong> acompanham as suas publicações, mais de <strong>mil fotografias originais</strong> e centenas de vídeos e receitas escritas que viajam entre Portugal, Angola e toda a diáspora lusófona.</p>
        <div class="bio-milestones">
          <div><strong>2019</strong><span>Criação da página Receitas da Benelga (7 de abril)</span></div>
          <div><strong>2022</strong><span>Consolidação da marca e canal YouTube oficial</span></div>
          <div><strong>2025</strong><span>Mais de 1.076 memórias fotográficas partilhadas</span></div>
          <div><strong>2027</strong><span>Lançamento do livro <em>Eu e 365 Sabores</em></span></div>
        </div>
      </div>
      {render_footer(p_bio_2)}
    </section>""")

    # p.10 — Sumário (Parte 1: Abertura + Janeiro a Junho)
    def toc_row(label: str, sub: str, pnum: int) -> str:
        return f"""
        <div class="toc-row">
          <div class="toc-left"><strong>{esc(label)}</strong><span>{esc(sub)}</span></div>
          <span class="toc-dots"></span>
          <span class="toc-pnum">{pnum}</span>
        </div>"""

    toc_front = [
        toc_row("Folha de Rosto & Ficha Técnica", "Créditos editoriais e direitos", p_title),
        toc_row("Dedicatória & Agradecimentos", "A quem caminhou comigo", p_dedication),
        toc_row("Palavra da Autora", "Bem-vindos à minha cozinha", p_author_word),
        toc_row("Biografia de Cláudia Marinela", "De Angola a Ourém", p_bio_1),
        toc_row("Guia Prático «Antes de Começar»", "Medidas, equivalências e despensa", p_guide_1),
    ]
    toc_m1 = []
    for m in months[:6]:
        mn = m["number"]
        first_day = by_month[mn][0]["dayNumber"]
        last_day = by_month[mn][-1]["dayNumber"]
        toc_m1.append(
            toc_row(
                f"{m['name']}",
                f"Dias {first_day:03d}–{last_day:03d} · {m['days']} receitas",
                month_start_pages[mn],
            )
        )

    pages_html.append(f"""
    <section class="{page_cls(p_toc_1, 'page-toc')}">
      <span class="kdp-eyebrow">ÍNDICE GERAL • 1/2</span>
      <h2 class="prose-h2">Sumário do <em>Livro</em></h2>
      <div class="toc-group-title">Abertura</div>
      {''.join(toc_front)}
      <div class="toc-group-title" style="margin-top: 14pt;">Primeiro Semestre · Janeiro a Junho</div>
      {''.join(toc_m1)}
      {render_footer(p_toc_1)}
    </section>""")

    # p.11 — Sumário (Parte 2: Julho a Dezembro + Índices Finais)
    toc_m2 = []
    for m in months[6:]:
        mn = m["number"]
        first_day = by_month[mn][0]["dayNumber"]
        last_day = by_month[mn][-1]["dayNumber"]
        toc_m2.append(
            toc_row(
                f"{m['name']}",
                f"Dias {first_day:03d}–{last_day:03d} · {m['days']} receitas",
                month_start_pages[mn],
            )
        )
    toc_back = [
        toc_row("Glossário Culinário Luso-Angolano", "Termos e ingredientes tradicionais", p_glossary_1),
        toc_row("Índice por Categorias", "As 365 receitas organizadas por tipo", p_cat_index_start),
        toc_row("Índice Alfabético Geral (A–Z)", "Procura rápida pelo nome do prato", p_alpha_index_start),
        toc_row("Notas da Minha Cozinha", "Espaço para apontamentos de família", p_notes_start),
    ]
    pages_html.append(f"""
    <section class="{page_cls(p_toc_2, 'page-toc')}">
      <span class="kdp-eyebrow">ÍNDICE GERAL • 2/2</span>
      <h2 class="prose-h2">Segundo Semestre &amp; <em>Índices</em></h2>
      <div class="toc-group-title">Julho a Dezembro</div>
      {''.join(toc_m2)}
      <div class="toc-group-title" style="margin-top: 14pt;">Consulta Rápida &amp; Fecho</div>
      {''.join(toc_back)}
      {render_footer(p_toc_2)}
    </section>""")

    # p.12 — Guia Prático 1: Medidas e Equivalências
    pages_html.append(f"""
    <section class="{page_cls(p_guide_1, 'page-guide')}">
      <span class="kdp-eyebrow">ANTES DE COMEÇAR • 1/2</span>
      <h2 class="prose-h2">Tabela de Medidas &amp; <em>Equivalências</em></h2>
      <p class="guide-lead">Para que todas as 365 receitas corram sempre na perfeição, use estas referências práticas na sua cozinha.</p>
      <div class="guide-grid-2">
        <div class="guide-card">
          <h3>Líquidos</h3>
          <table class="guide-table">
            <tr><td>1 chávena</td><td>240 ml</td></tr>
            <tr><td>½ chávena</td><td>120 ml</td></tr>
            <tr><td>¼ chávena</td><td>60 ml</td></tr>
            <tr><td>1 colher de sopa</td><td>15 ml</td></tr>
            <tr><td>1 colher de sobremesa</td><td>10 ml</td></tr>
            <tr><td>1 colher de chá</td><td>5 ml</td></tr>
            <tr><td>1 dl (decilitro)</td><td>100 ml</td></tr>
          </table>
        </div>
        <div class="guide-card">
          <h3>Ingredientes Secos</h3>
          <table class="guide-table">
            <tr><td>1 chávena de farinha</td><td>120 g</td></tr>
            <tr><td>1 chávena de açúcar</td><td>200 g</td></tr>
            <tr><td>1 chávena de arroz</td><td>190 g</td></tr>
            <tr><td>1 colher de sopa de farinha</td><td>10 g</td></tr>
            <tr><td>1 colher de sopa de açúcar</td><td>15 g</td></tr>
            <tr><td>1 colher de sopa de manteiga</td><td>15 g</td></tr>
            <tr><td>1 colher de sopa de amido</td><td>10 g</td></tr>
          </table>
        </div>
      </div>
      <div class="guide-card" style="margin-top: 12pt;">
        <h3>Temperaturas de Forno</h3>
        <table class="guide-table">
          <tr><td>Forno baixo / suave</td><td>140 °C – 150 °C</td><td>Merengues, cozedura lenta</td></tr>
          <tr><td>Forno médio-baixo</td><td>160 °C – 170 °C</td><td>Bolos altos e tartes delicadas</td></tr>
          <tr><td>Forno médio</td><td>180 °C</td><td>Maioria dos bolos e assados</td></tr>
          <tr><td>Forno médio-alto</td><td>190 °C – 200 °C</td><td>Gratinados, carnes e legumes</td></tr>
          <tr><td>Forno alto</td><td>210 °C – 220 °C</td><td>Dourar, pizzas e crostas estaladiças</td></tr>
        </table>
      </div>
      {render_footer(p_guide_1)}
    </section>""")

    # p.13 — Guia Prático 2: A Despensa da Benelga
    pages_html.append(f"""
    <section class="{page_cls(p_guide_2, 'page-guide')}">
      <span class="kdp-eyebrow">ANTES DE COMEÇAR • 2/2</span>
      <h2 class="prose-h2">A Despensa da <em>Benelga</em></h2>
      <p class="guide-lead">Os ingredientes-base e utensílios simples que dão alma a grande parte das receitas deste livro.</p>
      <div class="guide-grid-2">
        <div class="guide-card">
          <h3>Temperos &amp; Aromas</h3>
          <ul class="guide-list">
            <li>Azeite virgem extra</li>
            <li>Alho fresco e cebola</li>
            <li>Folha de louro e salsa fresca</li>
            <li>Coentros e manjericão</li>
            <li>Pimentão-doce e orégãos</li>
            <li>Pimenta-preta e pimenta-branca</li>
            <li>Vinagre, limão e sal fino</li>
            <li>Gindungo ou malagueta (opcional)</li>
          </ul>
        </div>
        <div class="guide-card">
          <h3>Básicos de Casa</h3>
          <ul class="guide-list">
            <li>Tomate pelado e polpa de tomate</li>
            <li>Arroz agulha ou carolino</li>
            <li>Farinha de trigo e amido de milho</li>
            <li>Fuba de mandioca ou de milho</li>
            <li>Leite, natas e ovos frescos</li>
            <li>Leite condensado cozido</li>
            <li>Canela em pau e em pó</li>
            <li>Óleo de palma (para pratos angolanos)</li>
          </ul>
        </div>
      </div>
      <div class="guide-card" style="margin-top: 12pt;">
        <h3>Como Ler Cada Receita</h3>
        <div class="legend-row">
          <div><strong>DIA 001 – 365</strong><span>Sugestão de calendário para cozinhar ao longo do ano inteiro.</span></div>
          <div><strong>TEMPO / DOSES</strong><span>Estimativa orientativa — ajuste sempre ao tamanho da sua família.</span></div>
          <div><strong>NOTA DA AUTORA</strong><span>Mensagem final de Cláudia com carinho e desejo de bom apetite.</span></div>
        </div>
      </div>
      {render_footer(p_guide_2)}
    </section>""")

    # 12 Monthly Chapters + 365 Daily Illustrated Recipe Pages
    for m in months:
        mn = m["number"]
        m_recs = by_month[mn]
        mpage = month_start_pages[mn]
        first_day = m_recs[0]["dayNumber"]
        last_day = m_recs[-1]["dayNumber"]
        preview_imgs = [file_uri(BOOK_DIR / m_recs[i]["image"]) for i in (0, len(m_recs) // 3, (2 * len(m_recs)) // 3)]

        pages_html.append(f"""
        <section class="{page_cls(mpage, 'page-month')}">
          <div class="month-top-bar">
            <span>CAPÍTULO {mn:02d} DE 12</span>
            <span>DIAS {first_day:03d} — {last_day:03d}</span>
          </div>
          <div class="month-hero">
            <div class="month-num">{mn:02d}</div>
            <h2 class="month-title">{esc(m['name'])}</h2>
            <p class="month-tagline">{esc(m['tagline'])}</p>
            <div class="month-count-pill">{m['days']} receitas originais</div>
          </div>
          <div class="month-mosaic">
            <img src="{preview_imgs[0]}" alt="" />
            <img src="{preview_imgs[1]}" alt="" />
            <img src="{preview_imgs[2]}" alt="" />
          </div>
          {render_footer(mpage)}
        </section>""")

        for rec in m_recs:
            dn = rec["dayNumber"]
            rp = recipe_pages[dn]
            tier = density_tier(rec)
            img_uri = file_uri(BOOK_DIR / rec["image"])

            ing_blocks = []
            for grp in rec["ingredientGroups"]:
                show_gt = len(rec["ingredientGroups"]) > 1 or grp["title"].lower() != "ingredientes"
                gt_html = f'<h4 class="rec-subhead">{esc(grp["title"])}</h4>' if show_gt else ""
                items_html = "".join(f"<li>{esc(it)}</li>" for it in grp["items"])
                ing_blocks.append(f"{gt_html}<ul class=\"rec-ing-list\">{items_html}</ul>")

            steps_html = "".join(
                f'<li><span class="step-idx">{si}</span><span class="step-txt">{esc(st)}</span></li>'
                for si, st in enumerate(rec["steps"], 1)
            )

            pages_html.append(f"""
            <section class="{page_cls(rp, f'page-recipe {tier}')}">
              <header class="rec-head">
                <div class="rec-kicker-row">
                  <span class="rec-day-pill">DIA {dn:03d} · {esc(rec['dateLabel']).upper()}</span>
                  <span class="rec-cat-pill">{esc(rec['category'])}</span>
                </div>
                <h2 class="rec-title">{esc(rec['title'])}</h2>
                <p class="rec-subtitle">{esc(rec['subtitle'])}</p>
                <div class="rec-meta-row">
                  <span><strong>Tempo:</strong> {esc(rec['prepTime'])}</span>
                  <span>•</span>
                  <span><strong>Rendimento:</strong> {esc(rec['servings'])}</span>
                  <span>•</span>
                  <span><strong>Dificuldade:</strong> {esc(rec['difficulty'])}</span>
                </div>
              </header>

              <div class="rec-photo-wrap">
                <img src="{img_uri}" alt="{esc(rec['title'])}" />
              </div>

              <div class="rec-body-grid">
                <div class="rec-col rec-col-ing">
                  <h3 class="rec-col-title">Ingredientes</h3>
                  {''.join(ing_blocks)}
                </div>
                <div class="rec-col rec-col-prep">
                  <h3 class="rec-col-title">Modo de Preparação</h3>
                  <ol class="rec-steps-list">
                    {steps_html}
                  </ol>
                </div>
              </div>

              <div class="rec-note-box">
                <span class="rec-note-label">Nota da Autora</span>
                <p>{esc(rec['authorNote'])}</p>
              </div>

              {render_footer(rp)}
            </section>""")

    # Post-textual: Glossary (2 pages)
    mid_g = math.ceil(len(GLOSSARY_TERMS) / 2)
    for gi, (gp, gslice) in enumerate([(p_glossary_1, GLOSSARY_TERMS[:mid_g]), (p_glossary_2, GLOSSARY_TERMS[mid_g:])], 1):
        items_html = "".join(
            f'<div class="gloss-item"><strong>{esc(term)}</strong><p>{esc(defn)}</p></div>'
            for term, defn in gslice
        )
        pages_html.append(f"""
        <section class="{page_cls(gp, 'page-glossary')}">
          <span class="kdp-eyebrow">GLOSSÁRIO • {gi}/2</span>
          <h2 class="prose-h2">Dicionário Culinário <em>Luso-Angolano</em></h2>
          <div class="gloss-grid">{items_html}</div>
          {render_footer(gp)}
        </section>""")

    # Category Index Pages
    for ci, chunk in enumerate(cat_pages_data):
        cp = p_cat_index_start + ci
        rows_html = []
        for kind, label, pg, dn in chunk:
            if kind == "hdr":
                rows_html.append(f'<div class="idx-cat-hdr">{esc(label)} <span>({dn})</span></div>')
            else:
                rows_html.append(
                    f'<div class="idx-row"><span class="idx-name">{esc(label)}</span>'
                    f'<span class="idx-dots"></span><span class="idx-pg">{pg}</span></div>'
                )
        pages_html.append(f"""
        <section class="{page_cls(cp, 'page-index')}">
          <span class="kdp-eyebrow">ÍNDICE POR CATEGORIAS • {ci + 1}/{len(cat_pages_data)}</span>
          <h2 class="prose-h2 idx-h2">Receitas por <em>Categoria</em></h2>
          <div class="idx-cols">{''.join(rows_html)}</div>
          {render_footer(cp)}
        </section>""")

    # Alphabetical Index A-Z Pages
    for ai, chunk in enumerate(alpha_pages_data):
        ap = p_alpha_index_start + ai
        rows_html = []
        last_letter = ""
        for rec in chunk:
            letter = rec["title"][0].upper()
            if letter != last_letter:
                last_letter = letter
                rows_html.append(f'<div class="idx-letter">{esc(letter)}</div>')
            pg = recipe_pages[rec["dayNumber"]]
            rows_html.append(
                f'<div class="idx-row"><span class="idx-name">{esc(rec["title"])}</span>'
                f'<span class="idx-dots"></span><span class="idx-pg">{pg}</span></div>'
            )
        pages_html.append(f"""
        <section class="{page_cls(ap, 'page-index')}">
          <span class="kdp-eyebrow">ÍNDICE ALFABÉTICO • {ai + 1}/{len(alpha_pages_data)}</span>
          <h2 class="prose-h2 idx-h2">Todas as <em>365 Receitas</em> (A–Z)</h2>
          <div class="idx-cols">{''.join(rows_html)}</div>
          {render_footer(ap)}
        </section>""")

    # Lined Notes pages
    for ni in range(notes_count):
        np = p_notes_start + ni
        lines_html = "".join('<div class="notes-line"></div>' for _ in range(22))
        pages_html.append(f"""
        <section class="{page_cls(np, 'page-notes')}">
          <span class="kdp-eyebrow">CADERNO PESSOAL</span>
          <h2 class="prose-h2">Notas da Minha <em>Cozinha</em></h2>
          <p class="guide-lead">Guarde aqui adaptações de família, datas especiais e memórias à mesa.</p>
          <div class="notes-lines">{lines_html}</div>
          {render_footer(np)}
        </section>""")

    full_html = f"""<!doctype html>
<html lang="pt-PT">
<head>
<meta charset="utf-8" />
<title>Eu e 365 Sabores — Interior KDP 7x10</title>
<style>
{font_faces_css()}

@page {{
  size: 7in 10in;
  margin: 0;
}}

* {{
  box-sizing: border-box;
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}}

html, body {{
  margin: 0;
  padding: 0;
  background: #ffffff;
  color: #1e1513;
  font-family: 'SF Pro Text', sans-serif;
}}

.kdp-page {{
  width: 7in;
  height: 9.985in;
  position: relative;
  overflow: hidden;
  page-break-after: always;
  break-after: page;
  background: #fffdf9;
  display: flex;
  flex-direction: column;
}}

.kdp-page:last-child {{
  page-break-after: auto;
  break-after: auto;
}}

/* Official KDP Mirrored Spine Gutter (22mm inner, 15mm outer) */
.kdp-page.is-odd {{
  padding: 12mm 15mm 11.5mm 22mm;
}}
.kdp-page.is-even {{
  padding: 12mm 22mm 11.5mm 15mm;
}}

/* Shared Typography & Footer */
.kdp-eyebrow {{
  display: inline-block;
  font-family: 'SF Pro Rounded', sans-serif;
  font-size: 7pt;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: #b8325e;
  margin-bottom: 5pt;
}}

.kdp-footer {{
  margin-top: auto;
  padding-top: 5pt;
  border-top: 0.6pt solid rgba(30, 21, 19, 0.14);
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 6.7pt;
  color: #6c5751;
}}

.kdp-sig {{
  font-family: 'New York', serif;
  font-style: italic;
  font-size: 7pt;
  color: #5c4640;
}}

.kdp-pnum {{
  font-family: 'SF Mono', monospace;
  font-size: 7pt;
  font-weight: 700;
  color: #1e1513;
}}

/* Front Matter */
.page-half-title, .page-verso, .page-title, .page-dedication {{
  justify-content: center;
  align-items: center;
  text-align: center;
  background: #fbf6ef;
}}

.half-title-box h1 {{
  font-family: 'SF Pro Display', sans-serif;
  font-size: 26pt;
  font-weight: 700;
  margin: 12pt 0 6pt;
  letter-spacing: -0.02em;
}}
.half-title-box h1 em {{
  font-family: 'New York', serif;
  font-style: italic;
  color: #b8325e;
}}
.half-sub {{
  font-family: 'SF Pro Rounded', sans-serif;
  font-size: 10pt;
  color: #5c4640;
  margin: 0 0 12pt;
}}
.orn-rule {{
  width: 68pt;
  height: 1.5pt;
  background: linear-gradient(90deg, transparent, #c83e6b, transparent);
  margin: 0 auto;
}}

.verso-quote {{
  max-width: 78%;
}}
.verso-quote p {{
  font-family: 'New York', serif;
  font-style: italic;
  font-size: 14pt;
  line-height: 1.65;
  color: #3d2c28;
  margin: 0 0 12pt;
}}
.verso-quote span {{
  font-family: 'SF Pro Rounded', sans-serif;
  font-size: 9pt;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #b8325e;
}}

.page-title {{
  justify-content: space-between;
  padding-top: 22mm !important;
  padding-bottom: 18mm !important;
}}
.title-top-kicker {{
  font-family: 'SF Pro Rounded', sans-serif;
  font-size: 7.5pt;
  font-weight: 700;
  letter-spacing: 0.16em;
  color: #7d625b;
}}
.title-badge {{
  display: inline-block;
  padding: 4pt 14pt;
  border-radius: 999pt;
  background: #f7dde6;
  color: #9e2b51;
  font-family: 'SF Pro Rounded', sans-serif;
  font-size: 8pt;
  font-weight: 700;
  letter-spacing: 0.12em;
  margin-bottom: 14pt;
}}
.book-main-title {{
  font-family: 'SF Pro Display', sans-serif;
  font-size: 46pt;
  line-height: 1.02;
  letter-spacing: -0.03em;
  margin: 0;
  color: #1e1513;
}}
.book-main-title em {{
  font-family: 'New York', serif;
  font-style: italic;
  color: #b8325e;
}}
.book-subtitle {{
  font-family: 'New York', serif;
  font-style: italic;
  font-size: 13pt;
  line-height: 1.45;
  color: #4a3b36;
  margin: 14pt 0 20pt;
}}
.title-divider {{
  width: 72pt;
  height: 2pt;
  background: #c83e6b;
  margin: 0 auto 18pt;
  border-radius: 2pt;
}}
.book-author {{
  font-family: 'SF Pro Display', sans-serif;
  font-size: 17pt;
  font-weight: 700;
  margin: 0;
  color: #1e1513;
}}
.book-brand {{
  font-family: 'SF Pro Rounded', sans-serif;
  font-size: 11pt;
  font-weight: 600;
  color: #b8325e;
  margin: 3pt 0 0;
  letter-spacing: 0.04em;
}}
.title-bottom {{
  width: 100%;
  display: flex;
  justify-content: space-between;
  font-family: 'SF Pro Rounded', sans-serif;
  font-size: 8.5pt;
  color: #695650;
  border-top: 0.7pt solid rgba(30, 21, 19, 0.14);
  padding-top: 8pt;
}}

.page-copyright {{
  justify-content: flex-end;
}}
.copyright-block {{
  margin-bottom: 18pt;
  font-size: 8.5pt;
  line-height: 1.55;
  color: #3d2c28;
}}
.copyright-block h2 {{
  font-family: 'SF Pro Display', sans-serif;
  font-size: 12pt;
  margin: 0 0 10pt;
  color: #b8325e;
}}
.copyright-block p {{
  margin: 0 0 4.5pt;
}}
.copyright-legal {{
  margin-top: 16pt;
  padding-top: 10pt;
  border-top: 0.7pt solid rgba(30, 21, 19, 0.14);
  font-size: 7.7pt;
  color: #5c4640;
}}

.dedication-inner {{
  max-width: 78%;
  margin: auto 0;
}}
.ded-text {{
  font-family: 'New York', serif;
  font-style: italic;
  font-size: 12.5pt;
  line-height: 1.65;
  color: #2f211e;
  margin: 14pt 0 22pt;
}}
.ded-sig {{
  font-family: 'SF Pro Rounded', sans-serif;
  font-size: 10pt;
  color: #5c4640;
}}
.ded-sig em {{
  font-family: 'New York', serif;
  font-style: italic;
  color: #b8325e;
  font-size: 12pt;
}}

.prose-wrap {{
  margin-top: 10mm;
}}
.prose-h2 {{
  font-family: 'SF Pro Display', sans-serif;
  font-size: 22pt;
  line-height: 1.1;
  letter-spacing: -0.025em;
  margin: 0 0 12pt;
  color: #1e1513;
}}
.prose-h2 em {{
  font-family: 'New York', serif;
  font-style: italic;
  color: #b8325e;
}}
.page-prose p {{
  font-size: 10.2pt;
  line-height: 1.62;
  color: #2d201d;
  margin: 0 0 10pt;
  text-align: left;
}}
.prose-sign {{
  margin-top: 18pt !important;
  font-family: 'New York', serif;
  font-style: italic;
  font-size: 11pt !important;
  color: #5c4640 !important;
}}
.prose-sign strong {{
  font-family: 'SF Pro Display', sans-serif;
  font-style: normal;
  color: #1e1513;
}}

.bio-photo-frame {{
  flex: 1;
  border-radius: 16pt;
  overflow: hidden;
  border: 1pt solid rgba(30, 21, 19, 0.1);
  margin-bottom: 12pt;
  max-height: 175mm;
}}
.bio-photo-frame img {{
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center 20%;
}}
.bio-caption-card {{
  background: #fbf6ef;
  border-radius: 12pt;
  padding: 12pt 14pt;
  border-left: 3pt solid #c83e6b;
  margin-bottom: 8pt;
}}
.bio-caption-card h2 {{
  font-family: 'SF Pro Display', sans-serif;
  font-size: 16pt;
  margin: 0 0 4pt;
}}
.bio-caption-card p {{
  margin: 0;
  font-size: 9.2pt;
  color: #4a3b36;
  line-height: 1.45;
}}

.bio-milestones {{
  margin-top: 14pt;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8pt;
}}
.bio-milestones div {{
  background: #fbf6ef;
  border-radius: 10pt;
  padding: 9pt 11pt;
  border: 0.7pt solid rgba(200, 62, 107, 0.2);
}}
.bio-milestones strong {{
  display: block;
  font-family: 'SF Mono', monospace;
  font-size: 12pt;
  color: #b8325e;
  margin-bottom: 2pt;
}}
.bio-milestones span {{
  font-size: 8.2pt;
  color: #4a3b36;
  line-height: 1.35;
}}

/* TOC */
.toc-group-title {{
  font-family: 'SF Pro Rounded', sans-serif;
  font-size: 7.8pt;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: #215558;
  border-bottom: 1pt solid rgba(33, 85, 88, 0.25);
  padding-bottom: 3pt;
  margin-bottom: 6pt;
}}
.toc-row {{
  display: flex;
  align-items: baseline;
  gap: 6pt;
  padding: 4.5pt 0;
}}
.toc-left strong {{
  font-family: 'SF Pro Display', sans-serif;
  font-size: 10.2pt;
  color: #1e1513;
  margin-right: 6pt;
}}
.toc-left span {{
  font-size: 8pt;
  color: #695650;
}}
.toc-dots {{
  flex: 1;
  border-bottom: 0.8pt dotted rgba(30, 21, 19, 0.3);
  margin-bottom: 2pt;
}}
.toc-pnum {{
  font-family: 'SF Mono', monospace;
  font-size: 9pt;
  font-weight: 700;
  color: #b8325e;
}}

/* Guide Pages */
.guide-lead {{
  font-size: 9.2pt;
  color: #5c4640;
  margin: -4pt 0 12pt;
  line-height: 1.45;
}}
.guide-grid-2 {{
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10pt;
}}
.guide-card {{
  background: #fbf6ef;
  border-radius: 12pt;
  padding: 11pt 12pt;
  border: 0.7pt solid rgba(30, 21, 19, 0.1);
}}
.guide-card h3 {{
  font-family: 'SF Pro Display', sans-serif;
  font-size: 10.5pt;
  color: #b8325e;
  margin: 0 0 7pt;
}}
.guide-table {{
  width: 100%;
  border-collapse: collapse;
  font-size: 8.3pt;
}}
.guide-table td {{
  padding: 4pt 3pt;
  border-bottom: 0.5pt dashed rgba(30, 21, 19, 0.14);
  color: #2f211e;
}}
.guide-table td:nth-child(2) {{
  font-family: 'SF Mono', monospace;
  font-weight: 700;
  color: #215558;
  text-align: right;
}}
.guide-table tr:last-child td {{
  border-bottom: none;
}}
.guide-list {{
  margin: 0;
  padding-left: 13pt;
  font-size: 8.6pt;
  line-height: 1.55;
  color: #2f211e;
}}
.legend-row {{
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8pt;
}}
.legend-row div {{
  background: #fffdf9;
  border-radius: 8pt;
  padding: 7pt 8pt;
  border: 0.6pt solid rgba(30, 21, 19, 0.09);
}}
.legend-row strong {{
  display: block;
  font-family: 'SF Pro Rounded', sans-serif;
  font-size: 7pt;
  letter-spacing: 0.08em;
  color: #b8325e;
  margin-bottom: 3pt;
}}
.legend-row span {{
  font-size: 7.5pt;
  color: #4a3b36;
  line-height: 1.35;
}}

/* Monthly Chapter Opener */
.page-month {{
  background: #fbf6ef;
}}
.month-top-bar {{
  display: flex;
  justify-content: space-between;
  font-family: 'SF Pro Rounded', sans-serif;
  font-size: 7.5pt;
  font-weight: 700;
  letter-spacing: 0.14em;
  color: #695650;
  border-bottom: 0.8pt solid rgba(30, 21, 19, 0.14);
  padding-bottom: 6pt;
}}
.month-hero {{
  text-align: center;
  margin: 18mm 0 12mm;
}}
.month-num {{
  font-family: 'SF Mono', monospace;
  font-size: 16pt;
  font-weight: 700;
  color: #c83e6b;
  letter-spacing: 0.2em;
}}
.month-title {{
  font-family: 'SF Pro Display', sans-serif;
  font-size: 40pt;
  font-weight: 700;
  margin: 4pt 0 8pt;
  letter-spacing: -0.03em;
  color: #1e1513;
}}
.month-tagline {{
  font-family: 'New York', serif;
  font-style: italic;
  font-size: 11.5pt;
  line-height: 1.48;
  color: #4a3b36;
  max-width: 82%;
  margin: 0 auto 12pt;
}}
.month-count-pill {{
  display: inline-block;
  padding: 4pt 14pt;
  border-radius: 999pt;
  background: #fffdf9;
  border: 0.8pt solid rgba(200, 62, 107, 0.35);
  color: #9e2b51;
  font-family: 'SF Pro Rounded', sans-serif;
  font-size: 8pt;
  font-weight: 700;
}}
.month-mosaic {{
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 7pt;
  height: 76mm;
  margin-bottom: 10pt;
}}
.month-mosaic img {{
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 12pt;
  border: 0.8pt solid rgba(30, 21, 19, 0.1);
}}

/* Daily Recipe Page (Adaptive 5-Tier Single-Page Layout) */
.rec-head {{
  margin-bottom: 6pt;
}}
.rec-kicker-row {{
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6pt;
  margin-bottom: 3pt;
}}
.rec-day-pill {{
  font-family: 'SF Mono', monospace;
  font-size: 6.7pt;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: #b8325e;
}}
.rec-cat-pill {{
  font-family: 'SF Pro Rounded', sans-serif;
  font-size: 6.5pt;
  font-weight: 700;
  padding: 1.5pt 7pt;
  border-radius: 999pt;
  background: #f5ebe0;
  color: #215558;
}}
.rec-title {{
  font-family: 'SF Pro Display', sans-serif;
  font-size: 16.5pt;
  line-height: 1.09;
  font-weight: 700;
  letter-spacing: -0.02em;
  margin: 0 0 2.5pt;
  color: #1e1513;
}}
.rec-subtitle {{
  font-family: 'New York', serif;
  font-style: italic;
  font-size: 8.8pt;
  line-height: 1.32;
  color: #55423d;
  margin: 0 0 4pt;
}}
.rec-meta-row {{
  display: flex;
  flex-wrap: wrap;
  gap: 5pt;
  font-size: 7.1pt;
  color: #5c4640;
  border-top: 0.6pt solid rgba(30, 21, 19, 0.12);
  border-bottom: 0.6pt solid rgba(30, 21, 19, 0.12);
  padding: 2.5pt 0;
}}
.rec-meta-row strong {{
  color: #1e1513;
}}

.rec-photo-wrap {{
  width: 100%;
  height: 56mm;
  border-radius: 10pt;
  overflow: hidden;
  border: 0.7pt solid rgba(30, 21, 19, 0.1);
  margin: 5pt 0 7pt;
  flex-shrink: 0;
}}
.rec-photo-wrap img {{
  width: 100%;
  height: 100%;
  object-fit: cover;
}}

.rec-body-grid {{
  display: grid;
  grid-template-columns: 38% 1fr;
  gap: 10pt;
  flex: 1;
  min-height: 0;
  overflow: hidden;
}}
.rec-col-ing {{
  background: #fbf6ef;
  border-radius: 9pt;
  padding: 7pt 8pt;
  border: 0.6pt solid rgba(30, 21, 19, 0.08);
}}
.rec-col-title {{
  font-family: 'SF Pro Rounded', sans-serif;
  font-size: 7.8pt;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.09em;
  color: #b8325e;
  margin: 0 0 4.5pt;
  padding-bottom: 2.5pt;
  border-bottom: 0.7pt solid rgba(200, 62, 107, 0.28);
}}
.rec-col-prep .rec-col-title {{
  color: #215558;
  border-bottom-color: rgba(33, 85, 88, 0.28);
}}
.rec-subhead {{
  font-family: 'SF Pro Display', sans-serif;
  font-size: 7.6pt;
  font-weight: 700;
  color: #215558;
  margin: 4pt 0 2pt;
}}
.rec-ing-list {{
  margin: 0;
  padding-left: 10pt;
  font-size: 7.9pt;
  line-height: 1.32;
  color: #2a1e1b;
}}
.rec-ing-list li {{
  margin-bottom: 2pt;
}}
.rec-steps-list {{
  list-style: none;
  margin: 0;
  padding: 0;
  font-size: 8pt;
  line-height: 1.34;
  color: #2a1e1b;
}}
.rec-steps-list li {{
  display: flex;
  gap: 5pt;
  margin-bottom: 4pt;
  align-items: flex-start;
}}
.step-idx {{
  min-width: 13pt;
  height: 13pt;
  border-radius: 50%;
  background: #215558;
  color: #fffdf9;
  font-family: 'SF Mono', monospace;
  font-size: 6.5pt;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  margin-top: 1pt;
}}

.rec-note-box {{
  margin-top: 6pt;
  margin-bottom: 4pt;
  background: #fdf0f4;
  border-left: 2.5pt solid #c83e6b;
  border-radius: 0 8pt 8pt 0;
  padding: 5pt 8pt;
  flex-shrink: 0;
}}
.rec-note-label {{
  display: block;
  font-family: 'SF Pro Rounded', sans-serif;
  font-size: 6.2pt;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: #9e2b51;
  margin-bottom: 1.5pt;
}}
.rec-note-box p {{
  margin: 0;
  font-family: 'New York', serif;
  font-style: italic;
  font-size: 7.8pt;
  line-height: 1.28;
  color: #3f2b27;
}}

/* Adaptive Density Tiers */
.tier-airy .rec-photo-wrap {{ height: 68mm; }}
.tier-airy .rec-ing-list, .tier-airy .rec-steps-list {{ font-size: 8.6pt; line-height: 1.4; }}
.tier-airy .rec-steps-list li {{ margin-bottom: 5.5pt; }}

.tier-normal .rec-photo-wrap {{ height: 59mm; }}
.tier-normal .rec-ing-list, .tier-normal .rec-steps-list {{ font-size: 8.1pt; line-height: 1.34; }}

.tier-compact .rec-photo-wrap {{ height: 48mm; margin: 4pt 0 5pt; }}
.tier-compact .rec-title {{ font-size: 14.8pt; }}
.tier-compact .rec-subtitle {{ font-size: 8.1pt; }}
.tier-compact .rec-ing-list {{ font-size: 7.3pt; line-height: 1.24; }}
.tier-compact .rec-ing-list li {{ margin-bottom: 1.3pt; }}
.tier-compact .rec-steps-list {{ font-size: 7.3pt; line-height: 1.26; }}
.tier-compact .rec-steps-list li {{ margin-bottom: 2.6pt; }}
.tier-compact .rec-note-box p {{ font-size: 7.2pt; }}

.tier-dense .rec-photo-wrap {{ height: 41mm; margin: 3pt 0 4pt; }}
.tier-dense .rec-title {{ font-size: 13.6pt; }}
.tier-dense .rec-subtitle {{ font-size: 7.6pt; margin-bottom: 2.5pt; }}
.tier-dense .rec-col-ing {{ padding: 5pt 6pt; }}
.tier-dense .rec-ing-list {{ font-size: 6.75pt; line-height: 1.19; }}
.tier-dense .rec-ing-list li {{ margin-bottom: 1pt; }}
.tier-dense .rec-steps-list {{ font-size: 6.8pt; line-height: 1.2; }}
.tier-dense .rec-steps-list li {{ margin-bottom: 2pt; }}
.tier-dense .step-idx {{ min-width: 11pt; height: 11pt; font-size: 5.8pt; }}
.tier-dense .rec-note-box {{ padding: 3.5pt 7pt; margin-top: 4pt; }}
.tier-dense .rec-note-box p {{ font-size: 6.8pt; }}

.tier-ultra .rec-photo-wrap {{ height: 34mm; margin: 2pt 0 3.5pt; }}
.tier-ultra .rec-title {{ font-size: 12.6pt; }}
.tier-ultra .rec-subtitle {{ font-size: 7.2pt; margin-bottom: 2pt; }}
.tier-ultra .rec-col-ing {{ padding: 4pt 5pt; }}
.tier-ultra .rec-ing-list {{ font-size: 6.2pt; line-height: 1.15; }}
.tier-ultra .rec-ing-list li {{ margin-bottom: 0.8pt; }}
.tier-ultra .rec-steps-list {{ font-size: 6.25pt; line-height: 1.15; }}
.tier-ultra .rec-steps-list li {{ margin-bottom: 1.4pt; }}
.tier-ultra .step-idx {{ min-width: 10pt; height: 10pt; font-size: 5.4pt; }}
.tier-ultra .rec-note-box {{ padding: 3pt 6pt; margin-top: 3pt; }}
.tier-ultra .rec-note-box p {{ font-size: 6.4pt; }}

/* Post-textual: Glossary & Indexes */
.gloss-grid {{
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8pt;
}}
.gloss-item {{
  background: #fbf6ef;
  border-radius: 8pt;
  padding: 6.5pt 8pt;
  border-left: 2pt solid #c83e6b;
}}
.gloss-item strong {{
  display: block;
  font-family: 'SF Pro Display', sans-serif;
  font-size: 8.6pt;
  color: #1e1513;
  margin-bottom: 1.5pt;
}}
.gloss-item p {{
  margin: 0;
  font-size: 7.5pt;
  line-height: 1.32;
  color: #4a3b36;
}}

.idx-h2 {{
  font-size: 18pt;
  margin-bottom: 8pt;
}}
.idx-cols {{
  column-count: 2;
  column-gap: 14pt;
  font-size: 7.2pt;
  line-height: 1.28;
}}
.idx-cat-hdr {{
  font-family: 'SF Pro Rounded', sans-serif;
  font-size: 7.6pt;
  font-weight: 700;
  color: #b8325e;
  border-bottom: 0.7pt solid rgba(200, 62, 107, 0.3);
  padding: 3pt 0 1.5pt;
  margin: 4pt 0 2pt;
  break-after: avoid;
}}
.idx-cat-hdr span {{
  color: #695650;
  font-weight: 600;
}}
.idx-letter {{
  font-family: 'SF Pro Display', sans-serif;
  font-size: 9pt;
  font-weight: 700;
  color: #215558;
  margin: 3pt 0 1pt;
  break-after: avoid;
}}
.idx-row {{
  display: flex;
  align-items: baseline;
  gap: 3pt;
  padding: 1.3pt 0;
  break-inside: avoid;
}}
.idx-name {{
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 82%;
  color: #2a1e1b;
}}
.idx-dots {{
  flex: 1;
  border-bottom: 0.5pt dotted rgba(30, 21, 19, 0.28);
}}
.idx-pg {{
  font-family: 'SF Mono', monospace;
  font-size: 6.7pt;
  font-weight: 700;
  color: #b8325e;
}}

.notes-lines {{
  margin-top: 8pt;
}}
.notes-line {{
  height: 7.8mm;
  border-bottom: 0.6pt solid rgba(30, 21, 19, 0.16);
}}
</style>
</head>
<body>
{''.join(pages_html)}
</body>
</html>"""

    return full_html, total_pages


def build_cover_wrap_html(data: dict[str, Any], total_pages: int) -> tuple[str, float, float, float]:
    # Official Amazon KDP Paperback Color Standard paper thickness (~0.002252 in/page)
    spine_in = round(total_pages * 0.002252, 4)
    bleed_in = 0.125
    trim_w = 7.0
    trim_h = 10.0
    wrap_w = round(bleed_in + trim_w + spine_in + trim_w + bleed_in, 4)
    wrap_h = round(bleed_in + trim_h + bleed_in, 4)

    recipes = data["recipes"]
    author_img = file_uri(MEDIA_DIR / "author-portrait.jpg")
    # Pick 4 signature-looking dish photos from the curated set
    mosaic_imgs = [
        file_uri(BOOK_DIR / recipes[i]["image"])
        for i in (0, 90, 185, 355)
    ]

    cover_html = f"""<!doctype html>
<html lang="pt-PT">
<head>
<meta charset="utf-8" />
<title>Eu e 365 Sabores — Capa Completa KDP</title>
<style>
{font_faces_css()}
@page {{
  size: {wrap_w}in {wrap_h}in;
  margin: 0;
}}
* {{
  box-sizing: border-box;
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}}
html, body {{
  margin: 0;
  padding: 0;
  width: {wrap_w}in;
  height: {wrap_h}in;
  overflow: hidden;
  font-family: 'SF Pro Text', sans-serif;
  background: #fbf6ef;
}}
.wrap {{
  display: grid;
  grid-template-columns: {bleed_in + trim_w}in {spine_in}in {trim_w + bleed_in}in;
  width: {wrap_w}in;
  height: {wrap_h}in;
}}
.back {{
  background: linear-gradient(155deg, #2d1f1d 0%, #1e1513 60%, #3a1f28 100%);
  color: #fbf6ef;
  padding: 0.72in 0.58in 0.65in 0.72in;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}}
.back-eyebrow {{
  font-family: 'SF Pro Rounded', sans-serif;
  font-size: 8.5pt;
  font-weight: 700;
  letter-spacing: 0.16em;
  color: #ffbfd1;
  text-transform: uppercase;
}}
.back h2 {{
  font-family: 'SF Pro Display', sans-serif;
  font-size: 24pt;
  line-height: 1.1;
  margin: 10pt 0 12pt;
  color: #fffdf9;
}}
.back h2 em {{
  font-family: 'New York', serif;
  font-style: italic;
  color: #ffbfd1;
}}
.back p {{
  font-size: 10.6pt;
  line-height: 1.6;
  color: rgba(251, 246, 239, 0.9);
  margin: 0 0 11pt;
}}
.back-quote {{
  font-family: 'New York', serif;
  font-style: italic;
  font-size: 12.2pt;
  color: #ffd3e0;
  border-left: 2.5pt solid #c83e6b;
  padding-left: 12pt;
  margin: 12pt 0;
}}
.back-bottom {{
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16pt;
}}
.back-author {{
  display: flex;
  align-items: center;
  gap: 10pt;
}}
.back-author img {{
  width: 0.78in;
  height: 0.78in;
  border-radius: 50%;
  object-fit: cover;
  object-position: center 20%;
  border: 2pt solid #ffbfd1;
}}
.back-author strong {{
  display: block;
  font-family: 'SF Pro Display', sans-serif;
  font-size: 11.5pt;
  color: #fffdf9;
}}
.back-author span {{
  display: block;
  font-size: 8.5pt;
  color: rgba(251, 246, 239, 0.78);
}}
/* Mandatory clear white barcode zone on bottom-right of back cover (2.0" × 1.2") */
.kdp-barcode-box {{
  width: 2.0in;
  height: 1.2in;
  background: #ffffff;
  border-radius: 3pt;
  flex-shrink: 0;
}}

.spine {{
  background: #9e2b51;
  color: #fffdf9;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  border-left: 0.5pt solid rgba(255,255,255,0.16);
  border-right: 0.5pt solid rgba(255,255,255,0.16);
}}
.spine-text {{
  writing-mode: vertical-rl;
  transform: rotate(180deg);
  white-space: nowrap;
  font-family: 'SF Pro Display', sans-serif;
  font-size: 10.5pt;
  font-weight: 700;
  letter-spacing: 0.08em;
}}
.spine-text span {{
  font-family: 'New York', serif;
  font-style: italic;
  font-weight: 400;
  margin-left: 16pt;
  color: #ffd3e0;
}}

.front {{
  background: linear-gradient(168deg, #fffdf9 0%, #fbf6ef 48%, #f8e4ec 100%);
  padding: 0.65in 0.72in 0.62in 0.58in;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  position: relative;
}}
.front-top {{
  text-align: center;
}}
.front-pill {{
  display: inline-block;
  padding: 5pt 15pt;
  border-radius: 999pt;
  background: #c83e6b;
  color: #fffdf9;
  font-family: 'SF Pro Rounded', sans-serif;
  font-size: 8.5pt;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}}
.front-title {{
  font-family: 'SF Pro Display', sans-serif;
  font-size: 52pt;
  line-height: 0.98;
  letter-spacing: -0.035em;
  color: #1e1513;
  margin: 14pt 0 10pt;
}}
.front-title em {{
  font-family: 'New York', serif;
  font-style: italic;
  color: #b8325e;
}}
.front-sub {{
  font-family: 'New York', serif;
  font-style: italic;
  font-size: 13pt;
  line-height: 1.38;
  color: #4a3b36;
  margin: 0 auto;
  max-width: 90%;
  text-wrap: balance;
}}
.front-mosaic {{
  display: grid;
  grid-template-columns: 1.25fr 1fr;
  grid-template-rows: 1fr 1fr;
  gap: 8pt;
  height: 4.55in;
  margin: 14pt 0;
}}
.front-mosaic img {{
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 14pt;
  border: 2.5pt solid #fffdf9;
  box-shadow: 0 10px 24px -10px rgba(30, 21, 19, 0.35);
}}
.front-mosaic img.hero-p {{
  grid-row: 1 / 3;
  object-position: center 20%;
}}
.front-bottom {{
  text-align: center;
  border-top: 1pt solid rgba(200, 62, 107, 0.25);
  padding-top: 10pt;
}}
.front-author {{
  font-family: 'SF Pro Display', sans-serif;
  font-size: 20pt;
  font-weight: 700;
  color: #1e1513;
  margin: 0;
}}
.front-brand {{
  font-family: 'SF Pro Rounded', sans-serif;
  font-size: 11.5pt;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: #b8325e;
  margin: 3pt 0 0;
}}
</style>
</head>
<body>
  <div class="wrap">
    <section class="back">
      <div>
        <div class="back-eyebrow">365 Receitas Originais · Português Europeu</div>
        <h2>Um ano inteiro de <em>sabor</em>,<br/>carinho e tradição</h2>
        <p><strong>Eu e 365 Sabores</strong> reúne, numa única obra ilustrada, as receitas autênticas de <strong>Cláudia Marinela</strong> (<em>Receitas da Benelga</em>), celebrando o encontro caloroso entre as raízes angolanas e a mesa portuguesa de Ourém.</p>
        <p>Organizado dia a dia de 1 de janeiro a 31 de dezembro, cada prato surge com a sua própria fotografia real, lista clara de ingredientes, preparação passo a passo revista em Português Europeu (PT-PT) e uma nota carinhosa da autora.</p>
        <div class="back-quote">«Da simplicidade ao sabor sofisticado, a melhor receita é sempre aquela que junta a família à mesa.»</div>
      </div>
      <div class="back-bottom">
        <div class="back-author">
          <img src="{author_img}" alt="Cláudia Marinela" />
          <div>
            <strong>Cláudia Marinela</strong>
            <span>Receitas da Benelga · Ourém, Portugal</span>
            <span>receitasdabenelga.com</span>
          </div>
        </div>
        <div class="kdp-barcode-box" aria-label="Espaço reservado para código de barras KDP"></div>
      </div>
    </section>

    <section class="spine">
      <div class="spine-text">EU E 365 SABORES <span>Cláudia Marinela · Receitas da Benelga</span></div>
    </section>

    <section class="front">
      <div class="front-top">
        <span class="front-pill">365 Receitas · 1 por dia</span>
        <h1 class="front-title">Eu e <em>365</em><br/>Sabores</h1>
        <p class="front-sub">Um ano inteiro à mesa entre as raízes de Angola e o coração de Portugal</p>
      </div>
      <div class="front-mosaic">
        <img class="hero-p" src="{author_img}" alt="Cláudia Marinela" />
        <img src="{mosaic_imgs[0]}" alt="" />
        <img src="{mosaic_imgs[1]}" alt="" />
      </div>
      <div class="front-bottom">
        <p class="front-author">Cláudia Marinela</p>
        <p class="front-brand">Receitas da Benelga</p>
      </div>
    </section>
  </div>
</body>
</html>"""
    return cover_html, wrap_w, wrap_h, spine_in


def render_pdf(browser_exe: str, html_path: Path, pdf_path: Path) -> None:
    cmd = [
        browser_exe,
        "--headless=new",
        "--disable-gpu",
        "--no-pdf-header-footer",
        "--allow-file-access-from-files",
        f"--print-to-pdf={pdf_path}",
        file_uri(html_path),
    ]
    res = subprocess.run(cmd, capture_output=True, text=True, timeout=600)
    if res.returncode != 0 or not pdf_path.exists():
        # Retry with legacy --headless flag if --headless=new differs
        cmd[1] = "--headless"
        res2 = subprocess.run(cmd, capture_output=True, text=True, timeout=600)
        if res2.returncode != 0 or not pdf_path.exists():
            raise RuntimeError(f"PDF render failed: {res.stderr}\n{res2.stderr}")


def main() -> None:
    BUILD_DIR.mkdir(parents=True, exist_ok=True)
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

    data = json.loads(MANUSCRIPT_PATH.read_text(encoding="utf-8"))
    print(f"Loaded manuscript: {data['totalRecipes']} recipes")

    interior_html, expected_pages = build_interior_html(data)
    INTERIOR_HTML.write_text(interior_html, encoding="utf-8")
    print(f"Wrote {INTERIOR_HTML} (expected exact pages: {expected_pages})")

    browser = find_browser()
    print(f"Rendering Interior PDF with {browser}...")
    render_pdf(browser, INTERIOR_HTML, INTERIOR_PDF)

    reader = PdfReader(str(INTERIOR_PDF))
    actual_pages = len(reader.pages)
    box = reader.pages[0].mediabox
    w_pt, h_pt = float(box.width), float(box.height)
    print(
        f"Interior PDF built: {INTERIOR_PDF.name} | "
        f"pages={actual_pages} (expected={expected_pages}) | "
        f"size={w_pt:.1f}x{h_pt:.1f} pt ({w_pt/72:.2f}x{h_pt/72:.2f} in) | "
        f"MB={INTERIOR_PDF.stat().st_size / (1024*1024):.2f}"
    )
    if actual_pages != expected_pages:
        print(f"WARNING: actual_pages ({actual_pages}) != expected_pages ({expected_pages})!", file=sys.stderr)

    cover_html, wrap_w, wrap_h, spine_in = build_cover_wrap_html(data, actual_pages)
    COVER_HTML.write_text(cover_html, encoding="utf-8")
    print(f"Rendering Full-Wrap Cover PDF ({wrap_w:.4f}in x {wrap_h:.4f}in, spine={spine_in:.4f}in)...")
    render_pdf(browser, COVER_HTML, COVER_PDF)

    creader = PdfReader(str(COVER_PDF))
    cbox = creader.pages[0].mediabox
    print(
        f"Cover PDF built: {COVER_PDF.name} | "
        f"pages={len(creader.pages)} | "
        f"size={float(cbox.width)/72:.3f}x{float(cbox.height)/72:.3f} in | "
        f"MB={COVER_PDF.stat().st_size / (1024*1024):.2f}"
    )


if __name__ == "__main__":
    main()
