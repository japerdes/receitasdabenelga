#!/usr/bin/env python3
"""
Deterministic editorial polish pass for «Eu e 365 Sabores» (manuscrito-365-receitas.json).

Fixes:
1. Malformed / truncated / bracketed / typoed recipe titles & missing prepended flour items (Days 244, 349).
2. Clean PT-PT category classification (eliminating "colher de sopa" false positives).
3. Refreshes generic/placeholder subtitles to match final categories.
4. Cleans recipe steps (removes dummy "1:passo." lines, strips duplicate "1:"/"2:" prefixes,
   splits overly long paragraphs, folds bare subheaders onto next step, balances step count <= 11).
5. Corrects spacing, units, temperatures, double dots, and typos across ingredients, steps, subtitles, and notes.
"""

from __future__ import annotations

import json
import re
from collections import Counter
from pathlib import Path
from typing import Any

MANUSCRIPT_PATH = Path(
    r"C:\Users\heyla\.gemini\antigravity\scratch\receitas-da-benelga\livro-kdp-eu-e-365-sabores\manuscrito-365-receitas.json"
)

TITLE_FIXES: dict[int, str] = {
    3: "Pernas de Frango Recheadas",
    10: "Almoço de Domingo à Moda da Casa",
    13: "Asas de Frango Crocantes Estilo KFC",
    15: "Carne de Porco à Alentejana",
    18: "Charuto à Moda Angolana",
    26: "Frango no Forno com Batatinhas",
    39: "Carne de Vaca à Catalã",
    46: "Pica-Pau à Portuguesa",
    49: "Vitela Estufada com Ervilhas e Pimentos",
    50: "Omelete de Forno e Frigideira para o Lanche",
    51: "Peitos de Frango no Forno com Massa de Lacinhos",
    53: "Costeletas de Porco com Mostarda",
    54: "Sopa Fresca de Alho-Francês",
    62: "Crepes de Espinafres com Abacate, Tomate e Cebola",
    64: "Bolas de Berlim com Recheio de Leite Condensado",
    66: "Cheesecake de Pêssego",
    68: "Cheesecake de Morango",
    73: "Arroz de Polvo Malandrinho à Minha Maneira",
    79: "Focaccia de Atum, Tomate e Azeitonas",
    105: "Bacalhau com Puré de Grão-de-Bico",
    106: "Bolo de Amendoim (Bolo de Ginguba)",
    122: "Tortilha de Farinha de Trigo",
    125: "Asas de Frango Crocantes com Molho de Picles",
    151: "Filetes de Solha com Molho",
    166: "Pizza com Salmão Fumado e Rúcula",
    168: "Arroz de Atum Malandrinho com Grão-de-Bico",
    169: "Bolinhos Rústicos de Laranja",
    181: "Rocambole de Massa Folhada com Fiambre e Queijo",
    187: "Salada Fresca de Polvo com Mozzarella e Salsa",
    192: "Salada de Tomate com Orégãos",
    193: "Batido Cremoso de Morango",
    194: "Cebolete (Salada de Cebola)",
    196: "Salada de Peras",
    206: "Panquecas Caseiras (Bliny)",
    212: "Galette à Moda Angolana (Waffle)",
    213: "Pés de Galinha Guisados",
    215: "Frango Suado com Iogurte",
    228: "Pudim Molotof (Pudim de Claras)",
    235: "Rabinho de Porco à Moda Africana",
    244: "Bolo Caseiro Fofinho de Manteiga",
    255: "Linguado à Benelga",
    267: "Feijão de Óleo de Palma (Dendém)",
    275: "Massa Folhada Recheada com Creme de Avelã",
    282: "Ginguba Salgada (Amendoim Torrado)",
    287: "Grão-de-Bico Crocante para Aperitivo",
    291: "Conserva de Cebola-Roxa em Vinagre de Vinho Branco",
    292: "Pão Indiano (Chapati)",
    300: "Tiras de Curgete com Orégãos",
    302: "Canjica à Moda da Avó",
    308: "Petit Gâteau de Leite Condensado Cozido",
    311: "Tábua de Frutas Frescas para Festa",
    312: "Pavlova de Frutos Vermelhos com Baunilha",
    313: "Picles Caseiros de Minipepinos",
    317: "Frango à Passarinho",
    322: "Cabrito Fingido",
    328: "Makayabu Fingido",
    331: "Doce de Loengo",
    334: "Batido Fresco de Manga com Leite de Coco e Mel",
    343: "Almoço Especial do Dia do Pai",
    346: "Trança Doce de Laranja e Chocolate",
    349: "Pãezinhos Caseiros Crocantes ao Vapor",
    353: "Almoço de Sábado à Moda da Casa",
    356: "Espargos Verdes com Presunto",
    359: "Sunomono (Pepino Agridoce)",
    360: "Esparguete com Atum",
    365: "Limões em Conserva de Sal, Hortelã e Açafrão",
}

RESET_SUBTITLE_DAYS = {26, 49, 106, 187, 334, 346}

PREPEND_INGREDIENTS: dict[int, tuple[str, str]] = {
    244: ("300 g de farinha de trigo sem fermento", "farinha"),
    349: ("1 kg de farinha de trigo", "farinha"),
}

CAT_SUBTITLES = {
    "Raízes de Angola": "Sabor autêntico de Angola preparado com carinho na cozinha da Benelga.",
    "Peixe, Polvo & Marisco": "Tradição do mar à mesa portuguesa, simples, perfumada e cheia de sabor.",
    "Carnes & Pratos de Tacho": "Comida caseira de conforto, perfeita para reunir a família à volta da mesa.",
    "Sopas & Caldos": "Uma taça reconfortante, aromática e caseira para aquecer o coração.",
    "Entradas & Petiscos": "Ideia irresistível para partilhar em boa companhia antes ou fora de horas.",
    "Massas, Arrozes & Saladas": "Receita equilibrada, colorida e prática para os dias mais corridos.",
    "Doces, Bolos & Bebidas": "Um toque doce e acolhedor para celebrar os pequenos prazeres da vida.",
}
GENERIC_SUBTITLE_SET = set(CAT_SUBTITLES.values())

# Exact word/phrase typo fixes (applied with case awareness where needed)
TEXT_FIXES: list[tuple[re.Pattern[str], str]] = [
    (re.compile(r"\bq\.b\.\.+", re.I), "q.b."),
    (re.compile(r"\bÁgua\s+b\.b\.?\b", re.I), "Água q.b."),
    (re.compile(r"\bb\.b\.?\b", re.I), "q.b."),
    (re.compile(r"\bsopade\b", re.I), "sopa de"),
    (re.compile(r"\bcolher\s+se\s+sopa\b", re.I), "colher de sopa"),
    (re.compile(r"\bcolheres\s+se\s+sopa\b", re.I), "colheres de sopa"),
    (re.compile(r"\bdentes\s+se\s+alho\b", re.I), "dentes de alho"),
    (re.compile(r"\bosabor\b", re.I), "o sabor"),
    (re.compile(r"\basua\b", re.I), "à sua"),
    (re.compile(r"\bpelomenos\b", re.I), "pelo menos"),
    (re.compile(r"\bpolvilhecom\b", re.I), "polvilhe com"),
    (re.compile(r"\bcomgelados\b", re.I), "congelados"),
    (re.compile(r"\bliquidificasor\b", re.I), "liquidificadora"),
    (re.compile(r"\btejela\b", re.I), "tigela"),
    (re.compile(r"\bmagarina\b", re.I), "margarina"),
    (re.compile(r"\bvinnho\b", re.I), "vinho"),
    (re.compile(r"\boléo\b", re.I), "óleo"),
    (re.compile(r"\bortelã\b", re.I), "hortelã"),
    (re.compile(r"\bóregãos\b", re.I), "orégãos"),
    (re.compile(r"\byogurte\b", re.I), "iogurte"),
    (re.compile(r"\bfarimha\b", re.I), "farinha"),
    (re.compile(r"\bcondesado\b", re.I), "condensado"),
    (re.compile(r"\bcosido\b", re.I), "cozido"),
    (re.compile(r"\btenpere\b", re.I), "tempere"),
    (re.compile(r"\bcomeçe\b", re.I), "comece"),
    (re.compile(r"\bcomoque\b", re.I), "coloque"),
    (re.compile(r"\blevedarar\b", re.I), "levedar"),
    (re.compile(r"\bleve ao formo\b", re.I), "leve ao forno"),
    (re.compile(r"\bmecha a massa\b", re.I), "mexa a massa"),
    (re.compile(r"\bcu se dura\b", re.I), "cozedura"),
    (re.compile(r"\bfazer a espinha\b", re.I), "fazer a esponja"),
    (re.compile(r"\bcoloque a espinja\b", re.I), "coloque a esponja"),
    (re.compile(r"\bna frigorífico\b", re.I), "no frigorífico"),
    (re.compile(r"\banti aderente\b", re.I), "antiaderente"),
    (re.compile(r"\bpré aquec", re.I), "pré-aquec"),
    (re.compile(r"\bcostoletas\b", re.I), "costeletas"),
    (re.compile(r"\bpicadoa\b", re.I), "picados"),
    (re.compile(r"\bpara á\b", re.I), "para a"),
    (re.compile(r"\bá sua\b", re.I), "à sua"),
    (re.compile(r"\bchococolate\b", re.I), "chocolate"),
    (re.compile(r"\bcrocancia\b", re.I), "crocância"),
    (re.compile(r"\balgums\b", re.I), "alguns"),
    (re.compile(r"\b(em uma|numa)\s+", re.I), "numa "),
]

RE_DUMMY_STEP = re.compile(r"^\s*\d+\s*[:°º.\-)]*\s*passo\.?\s*$", re.I)
RE_NUM_PREFIX = re.compile(r"^\s*(\d+)\s*[:°º.\-–)]\s*(.+)$")
RE_SPACE_NUM_VERB = re.compile(r"^\s*(\d+)\s+([A-ZÀ-Ý][a-zà-ÿ]{2,}\b.*)$")
RE_UNITS = re.compile(
    r"\b(\d+(?:[.,]\d+)?)\s*(bife|bifes|colher|colheres|pimento|pimentos|dentes|fatias|ovos|latas|ML|ml|KG|Kg|kg|G|g|CL|cl|L)\b"
)
RE_TEMP = re.compile(r"\b(\d{2,3})\s*[°º\"]\s*[Cc]°?|\b(\d{2,3})\s*[Cc]°")
RE_DOUBLE_DOT = re.compile(r"(?<!\.)\.\.(?!\.)")
RE_MISSING_SPACE_AFTER_PUNCT = re.compile(r"(?<![qQ]\.)([,;])([A-Za-zÀ-ÿ])")
RE_MISSING_SPACE_AFTER_DOT = re.compile(r"([a-zà-ÿ]{2,})\.(ou|e|o|a|os|as|em|com|por|para|mas|de|do|da|se|ao|no|na|[A-ZÀ-Ý][a-zà-ÿ])", re.UNICODE)


def preserve_case_sub(pat: re.Pattern[str], repl: str, text: str) -> str:
    def _rep(m: re.Match[str]) -> str:
        s = m.group(0)
        if not s:
            return repl
        if s.isupper() and len(s) > 1 and repl.lower() not in ("q.b.",):
            return repl.upper()
        if s[0].isupper() and repl[0].islower():
            return repl[0].upper() + repl[1:]
        return repl

    return pat.sub(_rep, text)


def clean_text(text: str) -> str:
    if not text:
        return text
    out = text
    for pat, repl in TEXT_FIXES:
        out = preserve_case_sub(pat, repl, out)

    # Normalize temperatures like 180"c -> 180 °C, 200C° -> 200 °C
    def _temp_rep(m: re.Match[str]) -> str:
        deg = m.group(1) or m.group(2)
        return f"{deg} °C"

    out = RE_TEMP.sub(_temp_rep, out)

    # Normalize stuck numbers/units: 1bife -> 1 bife, 350ML -> 350 ml, 1Kg -> 1 kg
    def _unit_rep(m: re.Match[str]) -> str:
        num, unit = m.group(1), m.group(2)
        ul = unit.lower()
        if ul in ("ml", "kg", "g", "cl"):
            return f"{num} {ul}"
        if ul == "l" and unit == "L":
            return f"{num} L"
        return f"{num} {unit}"

    out = RE_UNITS.sub(_unit_rep, out)

    # Missing spaces after , ; and . (protecting q.b. and decimals)
    out = RE_MISSING_SPACE_AFTER_PUNCT.sub(r"\1 \2", out)
    # Only insert space after dot when NOT inside q.b.
    out = re.sub(
        r"(?<!\bq)(?<!\bQ)\b([a-zà-ÿ]{2,})\.(ou|e|o|a|os|as|em|com|por|para|mas|de|do|da|se|ao|no|na)\b",
        r"\1, \2",
        out,
    )
    out = re.sub(
        r"(?<!\bq)(?<!\bQ)\b([a-zà-ÿ]{2,})\.([A-ZÀ-Ý][a-zà-ÿ]+)",
        r"\1. \2",
        out,
    )
    # Double dots (preserve ellipsis ...)
    out = RE_DOUBLE_DOT.sub(".", out)
    # Collapse spaces & tidy punctuation spacing
    out = re.sub(r"[ \t]+([,.;:!?])", r"\1", out)
    out = re.sub(r"[ \t]{2,}", " ", out)
    out = re.sub(r"-\s+-", "-", out)
    out = re.sub(r"q\.b\.\.+", "q.b.", out, flags=re.I)
    return out.strip()


def normalize_title(raw: str) -> str:
    t = raw.strip().strip("[]").strip()
    t = re.sub(r"-De-", "-de-", t)
    t = re.sub(r"-Da-", "-da-", t)
    t = re.sub(r"-Do-", "-do-", t)
    t = re.sub(r"\bq\.B\.", "q.b.", t)
    t = re.sub(r"\s{2,}", " ", t)
    return t


def classify_category(title: str, body: str) -> str:
    tl = title.lower()
    # Strip known false-positive phrases from fallback body
    bl = re.sub(r"\bcolheres?\s+(?:de|se)\s+sopa\b|\bsopade\b", " ", body.lower())
    bl = re.sub(
        r"\b(piment[ãa]o[- ]doce|batata[- ]doce|erva[- ]doce|sumo de lim[ãa]o|sumo de laranja|caldo (?:de )?(?:knorr|galinha|carne|legumes|peixe)|p[ãa]o ralado|leite de coco|doce de leite)\b",
        " ",
        bl,
    )

    # 1. Raízes de Angola (keep Gelado de Múcua & Doce de Loengo in Doces, Bolos & Bebidas)
    if tl in ("gelado de múcua", "doce de loengo"):
        return "Doces, Bolos & Bebidas"
    if re.search(
        r"\b(angola|angolana|angolano|funge|fuba|muamba|moamba|mufete|calulu|kizaca|ginguba|cachupa|óleo de palma|dendém|paracuca|micates?|menha ndungo|makayabu|catato|loengo|múcua|magoga|franguite|pincho à moda angolana|banana frita)\b",
        tl,
    ):
        return "Raízes de Angola"

    # 2. Sopas & Caldos (strictly title-based!)
    if re.search(r"\b(sopa|sopas|canja|caldo verde|creme à camponesa|creme de|açorda|gaspacho)\b", tl):
        return "Sopas & Caldos"

    # 3. Peixe, Polvo & Marisco
    if re.search(
        r"\b(polvo|bacalhau|salmão|camarão|camarões|gambas|lulas?|chocos?|pota|amêijoas?|mexilhões|búzio|atum|sardinhas?|douradas?|robalo|pescada|sarda|solha|linguado|corvina|peixe|marisco|sapateira|carapaus?|pargo|tamboril|polaco|ceviche|sushi)\b",
        tl,
    ):
        return "Peixe, Polvo & Marisco"

    # 4. Doces, Bolos & Bebidas
    if re.search(
        r"\b(bolo|tarte(?! de cogumelos)|torta|mousse|pudim|molotof|rabanadas?|sobremesas?|biscoitos?|bolachas?|panquecas?|bliny|batidos?|smoothies?|crepes (?:simples|primavera)|waffles?|galette|cheesecakes?|rocambole de prestígio|gelados?|gelatinas?|muffins?|bolas de berlim|compotas?|pavlovas?|brownies?|salame de chocolate|semifrio|doce de|serradura|sangria|limonada|queques?|queijadinhas?|quindim|cocada|baba de camelo|churros|palmiers|pastéis de nata|pão de deus|pãezinhos de canela|cinnamon rolls|folar da páscoa|plum cake|petit gâteau|morangos com chocolate|caramelo salgado|maçã assada|pé de moça|barrinhas de oreo|canjica|bolinhos? (?:de chuva|de canela|de manteiga|rústicos de laranja)|argolas fritas|triângulos de chocolate|creme de avelã|trança doce|tábua de frutas|ilha de banana)\b",
        tl,
    ):
        return "Doces, Bolos & Bebidas"

    # 5. Entradas & Petiscos
    if re.search(
        r"\b(petiscos?|tábua|entrada|croquetes?|rissóis|bolinhos? de (?:alheira|batata-doce|cenoura)|triângulos de cenoura|pastéis de massa tenra|pastel da vó|chamuças?|pica-pau|moelas|iscas|torresmos|ovos recheados|queijinhos?|queijo gouda|requeijão|pão(?! de deus)|pãezinhos caseiros|broa|baguete|pretzel|sanduíches?|pizza|focaccia|croissant|enroladinhos?|folhadinhos?|folhados de 2 queijos|tarte de cogumelos|quiche|tortilha|omelete|corn dog|palitos de polenta|tiras de curgete|espargos verdes|grão-de-bico crocante|sunomono|conserva|picles|polpa de tomate|malagueta líquida|molho|maionese|chutney|patê|guacamole|tempero|marinada|canapés?|nuggets|cebola crispy|limões em conserva)\b",
        tl,
    ):
        return "Entradas & Petiscos"

    # 6. Carnes & Pratos de Tacho
    if re.search(
        r"\b(frango|pato|carne|vitela|vaca|porco|entrecosto|bife|costeletas?|rojões|francesinha|chouriço|bifanas?|lombo|lombinho|cabrito|ensopado|feijoada|cozido à portuguesa|rancho|ossobuco|dobrada|alcatra|asas de frango|coxa de frango|pernas de frango|peito|peitos|pés de galinha|fígado|guioza|tacos|espetadas?|almoço|barriga de porco|presuntos?)\b",
        tl,
    ):
        return "Carnes & Pratos de Tacho"

    # 7. Massas, Arrozes & Saladas
    if re.search(
        r"\b(massa caseira|esparguete|macarrão|tagliatelle|ravioli|arroz|salada|cebolete|taboulé|batatas?|legumes|jardineira|feijão-preto|lentilhas|quiabos com leite de coco|pimentos?|couve)\b",
        tl,
    ):
        return "Massas, Arrozes & Saladas"

    # Body fallback (without "colher de sopa")
    if re.search(r"\b(frango|carne|vitela|porco|entrecosto|bacon|chouriço)\b", bl):
        return "Carnes & Pratos de Tacho"
    return "Massas, Arrozes & Saladas"


def is_bare_subheader(step: str) -> bool:
    s = step.strip().rstrip(".:")
    words = s.split()
    if not (1 <= len(words) <= 4):
        return False
    if len(s) > 38:
        return False
    low = s.lower()
    if low.startswith(("para ", "montagem ", "montar ", "finalização", "aquecer ", "grelhar ", "preparar ", "cozinhar ", "enriquecer ", "adicionar ", "decorar ", "recheio", "cobertura", "marinada", "molho", "massa", "base", "esponja", "refogar ")):
        return True
    if low in ("marinada", "molho", "recheio", "cobertura", "finalização", "apresentação", "dicas"):
        return True
    return False


def cap_first(s: str) -> str:
    s = s.strip()
    if not s:
        return s
    return s[0].upper() + s[1:]


def clean_steps(raw_steps: list[str]) -> list[str]:
    cleaned: list[str] = []
    for st in raw_steps:
        if RE_DUMMY_STEP.match(st.strip()):
            continue
        s = st.strip()
        # Strip duplicate leading step numbers
        m1 = RE_NUM_PREFIX.match(s)
        if m1 and int(m1.group(1)) <= 30:
            s = m1.group(2).strip()
        else:
            m2 = RE_SPACE_NUM_VERB.match(s)
            if m2 and int(m2.group(1)) <= 30:
                s = m2.group(2).strip()
        s = clean_text(s)
        if not s:
            continue
        # Ensure clean sentence ending
        if not s.endswith((".", "!", "?", ":")):
            s += "."
        # Split overly long paragraphs (>240 chars) at sentence boundaries
        if len(s) > 240:
            parts = re.split(r"(?<=[.!?])\s+(?=[A-ZÀ-Ý])", s)
            for p in parts:
                p = p.strip()
                if len(p) >= 6:
                    cleaned.append(cap_first(p if p.endswith((".", "!", "?")) else p + "."))
        else:
            cleaned.append(cap_first(s))

    # Drop redundant consecutive bare subheaders & fold remaining subheaders onto following step
    deduped_hdr: list[str] = []
    for i, s in enumerate(cleaned):
        if is_bare_subheader(s) and i + 1 < len(cleaned) and is_bare_subheader(cleaned[i + 1]):
            continue
        deduped_hdr.append(s)

    folded: list[str] = []
    i = 0
    while i < len(deduped_hdr):
        s = deduped_hdr[i]
        if is_bare_subheader(s) and i + 1 < len(deduped_hdr):
            hdr = s.rstrip(".:")
            nxt = deduped_hdr[i + 1]
            # Avoid duplicating exact prefix
            if nxt.lower().startswith(hdr.lower()):
                folded.append(nxt)
            else:
                folded.append(f"{hdr}: {nxt}")
            i += 2
        else:
            folded.append(s)
            i += 1

    # Balance step count <= 11 by merging shortest adjacent pairs evenly
    while len(folded) > 11:
        best_idx = min(
            range(len(folded) - 1),
            key=lambda k: len(folded[k]) + len(folded[k + 1]),
        )
        folded[best_idx] = folded[best_idx].rstrip() + " " + folded[best_idx + 1].lstrip()
        del folded[best_idx + 1]

    return folded if folded else [cap_first(clean_text(raw_steps[0]))]


def main() -> None:
    data = json.loads(MANUSCRIPT_PATH.read_text(encoding="utf-8"))
    recipes: list[dict[str, Any]] = data["recipes"]

    title_changes = 0
    cat_changes = 0
    step_prefix_before = 0
    double_dot_before = 0

    for r in recipes:
        if any(RE_NUM_PREFIX.match(s) and int(RE_NUM_PREFIX.match(s).group(1)) <= 30 for s in r["steps"]):
            step_prefix_before += 1
        if ".." in json.dumps(r, ensure_ascii=False).replace("...", ""):
            double_dot_before += 1

        day = r["dayNumber"]
        old_title = r["title"]
        new_title = TITLE_FIXES.get(day, old_title)
        new_title = normalize_title(new_title)
        if new_title != old_title:
            r["title"] = new_title
            title_changes += 1

        # Prepend missing first ingredient if lost during original Facebook extraction
        if day in PREPEND_INGREDIENTS:
            ing_txt, marker = PREPEND_INGREDIENTS[day]
            items = r["ingredientGroups"][0]["items"]
            if not any(marker in it.lower() for it in items):
                items.insert(0, ing_txt)

        # Clean ingredient groups
        for g in r["ingredientGroups"]:
            g["title"] = cap_first(clean_text(g["title"]))
            g["items"] = [clean_text(it) for it in g["items"] if clean_text(it)]

        # Clean steps
        r["steps"] = clean_steps(r["steps"])

        # Reclassify category cleanly
        old_cat = r["category"]
        body_text = " ".join(
            [r.get("subtitle", "")]
            + [it for g in r["ingredientGroups"] for it in g["items"]]
            + r["steps"]
        )
        new_cat = classify_category(r["title"], body_text)
        if new_cat != old_cat:
            r["category"] = new_cat
            cat_changes += 1

        # Clean & refresh subtitle
        old_sub = r.get("subtitle", "")
        if day in RESET_SUBTITLE_DAYS or old_sub in GENERIC_SUBTITLE_SET or len(old_sub.strip()) < 14:
            r["subtitle"] = CAT_SUBTITLES[r["category"]]
        else:
            r["subtitle"] = cap_first(clean_text(old_sub))

        # Clean author note
        r["authorNote"] = cap_first(clean_text(r.get("authorNote", "")))

    # Update root categoryCounts
    counts = Counter(r["category"] for r in recipes)
    data["categoryCounts"] = dict(counts)

    # Assertions
    assert len(recipes) == 365, f"Expected 365 recipes, got {len(recipes)}"
    lower_titles = [r["title"].lower() for r in recipes]
    if len(set(lower_titles)) != 365:
        dups = [t for t, c in Counter(lower_titles).items() if c > 1]
        raise AssertionError(f"Duplicate titles detected: {dups}")
    bad_starts = [r["title"] for r in recipes if r["title"].startswith("[") or r["title"][0].isdigit()]
    assert not bad_starts, f"Bad title starts: {bad_starts}"

    # Verify zero remaining duplicate step prefixes & double dots
    rem_prefix = sum(
        1 for r in recipes
        if any(re.match(r"^\s*\d+\s*[:°º.\-–)]\s*", s) for s in r["steps"])
    )
    rem_dots = sum(
        1 for r in recipes
        if ".." in json.dumps(r, ensure_ascii=False).replace("...", "")
    )
    max_steps = max(len(r["steps"]) for r in recipes)

    MANUSCRIPT_PATH.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")

    print(f"SUCCESS: Polished {len(recipes)} recipes!")
    print(f"  Titles updated: {title_changes}")
    print(f"  Categories corrected: {cat_changes}")
    print(f"  Step numeric prefixes: {step_prefix_before} -> {rem_prefix}")
    print(f"  Double dots ('..'): {double_dot_before} -> {rem_dots}")
    print(f"  Max steps per recipe: {max_steps}")
    print(f"  Updated category distribution: {dict(counts.most_common())}")


if __name__ == "__main__":
    main()
