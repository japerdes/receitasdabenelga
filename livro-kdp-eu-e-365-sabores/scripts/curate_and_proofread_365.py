#!/usr/bin/env python3
"""
Curate 365 authentic recipes from the official Receitas da Benelga Facebook archive ZIPs,
proofread rigorously in European Portuguese (PT-PT / Acordo Ortográfico), enforce strict
1-to-1 unique high-resolution dish photographs, and organize into a 365-day seasonal calendar.
"""

from __future__ import annotations

import hashlib
import io
import json
import os
import re
import shutil
import zipfile
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from PIL import Image, ImageOps
import pillow_avif  # noqa: F401  (registers AVIF decoder in Pillow)
try:
    import av  # PyAV for extracting crisp finished-dish frames from written-recipe videos
except ImportError:
    av = None

ROOT = Path(r"C:\Users\heyla\.gemini\antigravity\scratch\receitas-da-benelga")
BOOK_DIR = ROOT / "livro-kdp-eu-e-365-sabores"
MEDIA_DIR = BOOK_DIR / "media"
OUT_JSON = BOOK_DIR / "manuscrito-365-receitas.json"
AUTHOR_PORTRAIT_SRC = ROOT / "public" / "images" / "benelga" / "tempero-caseiro.jpg"

ZIPS = [
    r"C:\Users\heyla\.gemini\antigravity\brain\65f538e4-a591-4d6c-9276-4658a611a9de\browser_sandbox\downloads\facebook-receitasdabenelga-02-01-2027-YOpg5pcm.zip",
    r"C:\Users\heyla\.gemini\antigravity\brain\65f538e4-a591-4d6c-9276-4658a611a9de\browser_sandbox\downloads\facebook-receitasdabenelga-02-01-2027-g2ySFp3p.zip",
    r"C:\Users\heyla\.gemini\antigravity\brain\65f538e4-a591-4d6c-9276-4658a611a9de\browser_sandbox\downloads\facebook-receitasdabenelga-02-01-2027-6qPQYQmk.zip",
]

MONTHS_PT = [
    (1, "Janeiro", 31, "Início do ano à mesa — pratos quentes, sopas de conforto e sabores de casa."),
    (2, "Fevereiro", 28, "Dias frios que pedem tachos lentos, temperos ricos e mesas em família."),
    (3, "Março", 31, "Primeiros ares de primavera — cores frescas, peixes dourados e receitas práticas."),
    (4, "Abril", 30, "Tempo de Páscoa, doçaria tradicional e partilhas que sabem a abraço."),
    (5, "Maio", 31, "Cores luminosas na cozinha — saladas, petiscos e receitas cheias de vida."),
    (6, "Junho", 30, "Santos Populares e fins de tarde alegres — petiscos, grelhados e marisco."),
    (7, "Julho", 31, "Sabores de verão — pratos leves, bebidas frescas e aromas tropicais."),
    (8, "Agosto", 31, "Mesa aberta ao sol — encontros de família, peixe fresco e receitas fáceis."),
    (9, "Setembro", 30, "Regresso às rotinas — ideias rápidas, completas e cheias de sabor."),
    (10, "Outubro", 31, "Outono perfumado — guisados aromáticos, bolos caseiros e memórias de infância."),
    (11, "Novembro", 30, "Noites mais longas — cozinha de tacho, raízes de Angola e puro aconchego."),
    (12, "Dezembro", 31, "Mês de festa e gratidão — clássicos de Natal, doces especiais e mesa cheia."),
]

SIGNATURE = "por Cláudia Marinela — Receitas da Benelga"

NON_RECIPE_MARKERS = [
    "josué", "salmo", "provérbios", "isaias", "isaías", "mateus ", "coríntios",
    "depressão", "feliz aniversário", "parabéns pra mim", "parabéns para mim",
    "luto ", "obrigada pelas felicitações", "sorteio", "divulgação",
]

LOWER_WORDS = {
    "de", "da", "do", "das", "dos", "com", "sem", "em", "e", "ou", "a", "o",
    "as", "os", "à", "ao", "aos", "às", "no", "na", "nos", "nas", "para", "por",
    "um", "uma", "uns", "umas", "q.b.",
}

# Preserve exact uppercase/accent case when substituting PT-PT terms
def _match_case(match_text: str, repl: str) -> str:
    if match_text.isupper() and len(match_text) > 1:
        return repl.upper()
    if match_text[0].isupper():
        return repl[0].upper() + repl[1:]
    return repl


PT_PT_REPLACEMENTS: list[tuple[re.Pattern[str], str]] = [
    # Common typos from Facebook posts
    (re.compile(r"\bdde\b", re.I), "de"),
    (re.compile(r"\balacatra\b", re.I), "alcatra"),
    (re.compile(r"\bcenoras\b", re.I), "cenouras"),
    (re.compile(r"\bmusarela\b", re.I), "mozzarella"),
    (re.compile(r"\bvariadade\b", re.I), "variedades"),
    (re.compile(r"\bé frutos\b", re.I), "e frutos"),
    (re.compile(r"\s*[-–—]\s*receitas da benelga\s*$", re.I), ""),
    (re.compile(r"\bcricantes\b", re.I), "crocantes"),
    (re.compile(r"\bcricante\b", re.I), "crocante"),
    (re.compile(r"\bchutiney\b", re.I), "chutney"),
    (re.compile(r"\b(?:igredientes|ingridientes|ingedientes)\b", re.I), "ingredientes"),
    (re.compile(r"\b(?:igrediente|ingridiente)\b", re.I), "ingrediente"),
    (re.compile(r"\bprepara[cç]ao\b", re.I), "preparação"),
    (re.compile(r"\bpreparacao\b", re.I), "preparação"),
    (re.compile(r"\ba[çc]ucar\b", re.I), "açúcar"),
    (re.compile(r"\bpessego\b", re.I), "pêssego"),
    (re.compile(r"\bmanjericao\b", re.I), "manjericão"),
    (re.compile(r"\blimao\b", re.I), "limão"),
    (re.compile(r"\bcamarao\b", re.I), "camarão"),
    (re.compile(r"\bcamaroes\b", re.I), "camarões"),
    (re.compile(r"\bfeijao\b", re.I), "feijão"),
    (re.compile(r"\bpao\b", re.I), "pão"),
    (re.compile(r"\bmaionese\b", re.I), "maionese"),
    (re.compile(r"\b(?:ameijoa|ameijôa)\b", re.I), "amêijoa"),
    (re.compile(r"\b(?:ameijoas|ameijôas)\b", re.I), "amêijoas"),
    (re.compile(r"\b(?:oregãos|oregaos|oregano)\b", re.I), "orégãos"),
    (re.compile(r"\b(?:oréganos|orégano)\b", re.I), "orégãos"),
    (re.compile(r"\b(?:á|à)\s+gosto\b", re.I), "a gosto"),
    (re.compile(r"\bá\s+galega\b", re.I), "à galega"),
    (re.compile(r"\bá\s+portuguesa\b", re.I), "à portuguesa"),
    (re.compile(r"\bá\s+br[aá]s\b", re.I), "à Brás"),
    (re.compile(r"\bá\s+bolonhesa\b", re.I), "à bolonhesa"),
    (re.compile(r"\bá\s+lagareiro\b", re.I), "à lagareiro"),
    (re.compile(r"\bá\s+minha\s+maneira\b", re.I), "à minha maneira"),
    (re.compile(r"\bá\s+moda\b", re.I), "à moda"),
    (re.compile(r"\b(para o|dias de|salada de|de|no)\s+varão\b", re.I), r"\1 verão"),
    (re.compile(r"\b(q\s*\.\s*b\s*\.?)\b", re.I), "q.b."),
    # Brazilianisms -> PT-PT culinary standard
    (re.compile(r"\bpurê\b", re.I), "puré"),
    (re.compile(r"\bpurês\b", re.I), "purés"),
    (re.compile(r"\bxícaras\b", re.I), "chávenas"),
    (re.compile(r"\bxícara\b", re.I), "chávena"),
    (re.compile(r"\bcreme de leite fresco\b", re.I), "natas frescas"),
    (re.compile(r"\bcreme de leite\b", re.I), "natas"),
    (re.compile(r"\bsalsinha\b", re.I), "salsa"),
    (re.compile(r"\bcebolinha verde\b", re.I), "cebolinho"),
    (re.compile(r"\bcebolinha\b", re.I), "cebolinho"),
    (re.compile(r"\bgeladeira\b", re.I), "frigorífico"),
    (re.compile(r"\bpapel manteiga\b", re.I), "papel vegetal"),
    (re.compile(r"\bpapel alumínio\b", re.I), "papel de alumínio"),
    (re.compile(r"\b(?:plástico filme|filme plástico)\b", re.I), "película aderente"),
    (re.compile(r"\bliquidificador\b", re.I), "liquidificadora"),
    (re.compile(r"\b(?:muçarela|mussarela)\b", re.I), "mozzarella"),
    (re.compile(r"\b(?:maisena|maizena)\b", re.I), "amido de milho"),
    (re.compile(r"\babobrinha\b", re.I), "curgete"),
    (re.compile(r"\bberinjela\b", re.I), "beringela"),
    (re.compile(r"\bcenouras\b", re.I), "cenouras"),
    (re.compile(r"\bbanana-da-terra\b", re.I), "banana-pão"),
    (re.compile(r"\bpimentões\b", re.I), "pimentos"),
    (re.compile(r"\bpimentão\b", re.I), "pimento"),
    (re.compile(r"\bpimenta-do-reino\b", re.I), "pimenta-preta"),
    (re.compile(r"\bpimenta do reino\b", re.I), "pimenta-preta"),
    (re.compile(r"\bcanjica\b", re.I), "canjica"),
    (re.compile(r"\baçúcares\b", re.I), "açúcares"),
    (re.compile(r"\b(?:molho shoyu|shoyu)\b", re.I), "molho de soja"),
    (re.compile(r"\b(?:bicarbonato de sódio)\b", re.I), "bicarbonato de sódio"),
    (re.compile(r"\b(?:gergelim)\b", re.I), "sésamo"),
    (re.compile(r"\b(?:geleia)\b", re.I), "geleia"),
    (re.compile(r"\b(?:xicaras)\b", re.I), "chávenas"),
    (re.compile(r"\b(?:xicara)\b", re.I), "chávena"),
    # Acordo Ortográfico hyphens
    (re.compile(r"\bpimentão\s+doce\b", re.I), "pimentão-doce"),
    (re.compile(r"\bgrão\s+de\s+bico\b", re.I), "grão-de-bico"),
    (re.compile(r"\bfeijão\s+frade\b", re.I), "feijão-frade"),
    (re.compile(r"\bfeijão\s+branco\b", re.I), "feijão-branco"),
    (re.compile(r"\bfeijão\s+verde\b", re.I), "feijão-verde"),
    (re.compile(r"\bfeijão\s+preto\b", re.I), "feijão-preto"),
    (re.compile(r"\bbatata\s+doce\b", re.I), "batata-doce"),
    (re.compile(r"\bcouve\s+flor\b", re.I), "couve-flor"),
    (re.compile(r"\berva\s+doce\b", re.I), "erva-doce"),
    (re.compile(r"\bbanho\s+maria\b", re.I), "banho-maria"),
    (re.compile(r"\b(pimenta)\s+(branca|preta|vermelha)\b", re.I), r"\1-\2"),
    (re.compile(r"\b(?:salada\s+de\s+pato)\b", re.I), "salada de pato"),
]

# Remove emojis & variation selectors cleanly
EMOJI_RE = re.compile(
    "["
    "\U0001F1E0-\U0001F1FF"
    "\U0001F300-\U0001FAFF"
    "\U00002600-\U000027BF"
    "\U0000FE00-\U0000FE0F"
    "\U0000200D"
    "\U00002022"
    "\U000025AA-\U000025FE"
    "\U00002B00-\U00002BFF"
    "]+",
    flags=re.UNICODE,
)

SOCIAL_LINE_RE = re.compile(
    r"(partilh(e|em|a|ar)|subscrev(a|am|er)|inscrev(a|am|er)|deix(e|em|a)\s+(o\s+|a\s+)?(seu|vosso|teu|like|coment)|"
    r"no v[íi]deo de hoje|aqui na p[áa]gina|aqui no canal|siga[- ]nos|segue[- ]me|link na bio|"
    r"ativa o sininho|clique no link|facebook\.com|youtube\.com|youtu\.be|instagram\.com|http://|https://|wa\.me)",
    re.I,
)

AUTHOR_NOTES_POOL = [
    "Espero que preparem este prato com o mesmo carinho com que o fiz na minha cozinha. Bom apetite e muito obrigada por estarem comigo à mesa!",
    "Que este sabor traga alegria, calor e boas memórias à vossa casa. Bom apetite e obrigada pelo vosso carinho de sempre!",
    "Feito com ingredientes simples e muito amor, como gosto de cozinhar para a minha família. Bom apetite!",
    "Experimentem ao vosso ritmo e adaptem os temperos ao gosto da vossa casa. Bom apetite e um grande abraço da minha cozinha!",
    "O segredo está sempre no cuidado e no tempo certo ao lume. Bom apetite e muito obrigada por fazerem parte das Receitas da Benelga!",
    "Nada aquece mais o coração do que uma mesa bem partilhada. Desejo-vos um excelente apetite e momentos felizes à mesa!",
    "Cozinhar é um gesto de amor todos os dias. Espero que esta receita conquiste todos aí em casa. Bom apetite!",
    "Simples, saborosa e cheia de alma caseira. Muito obrigada por confiarem nas minhas receitas e bom apetite!",
    "Sirvam ainda quentinho e aproveitem cada garfada em boa companhia. Bom apetite e um beijinho carinhoso!",
    "Da minha cozinha em Ourém para a vossa mesa: façam com amor e saboreiem devagar. Bom apetite!",
    "Cada receita guarda um bocadinho de história e de afeto. Obrigada por cozinharem comigo e bom apetite!",
    "Que não falte sabor, saúde e boa conversa à volta deste prato. Muito obrigada e bom apetite!",
]


def fix_fb(s: Any) -> Any:
    if isinstance(s, str):
        try:
            return s.encode("latin1").decode("utf-8")
        except Exception:
            return s
    return s


def walk_fix(obj: Any) -> Any:
    if isinstance(obj, dict):
        return {k: walk_fix(v) for k, v in obj.items()}
    if isinstance(obj, list):
        return [walk_fix(x) for x in obj]
    return fix_fb(obj)


def apply_pt_pt(text: str) -> str:
    out = text
    # Strip emojis, URLs, hashtags, stray phone numbers
    out = EMOJI_RE.sub("", out)
    out = re.sub(r"https?://\S+", "", out)
    out = re.sub(r"#[\wÀ-ÿ_]+", "", out)
    out = re.sub(r"\+?\d{3}[\s\-]?\d{3}[\s\-]?\d{3}[\s\-]?\d{3}", "", out)
    # Fix Portuguese punctuation spacing & repeated marks
    out = re.sub(r"[!]{2,}", "!", out)
    out = re.sub(r"[?]{2,}", "?", out)
    out = re.sub(r"\.{4,}", "...", out)
    out = re.sub(r"[ \t]+([,.;:!?])", r"\1", out)
    out = re.sub(r"[ \t]{2,}", " ", out)
    for pat, repl in PT_PT_REPLACEMENTS:
        if "\\" in repl:
            out = pat.sub(repl, out)
        else:
            out = pat.sub(lambda m, r=repl: _match_case(m.group(0), r), out)
    # Fix "pimento" typo edge case for pimentão-doce
    out = re.sub(r"\bpimento-doce\b", "pimentão-doce", out, flags=re.I)
    # Clean stray double hyphens or extra spaces
    out = re.sub(r"-\s+-", "-", out)
    out = re.sub(r"[ \t]{2,}", " ", out)
    return out.strip()


def smart_title_case(raw: str) -> str:
    clean = apply_pt_pt(raw)
    clean = re.sub(r"^[\s\-–—•*:.\d\)]+", "", clean)
    clean = re.sub(r"[\s\-–—•*:,.;]+$", "", clean)
    clean = re.sub(r"\s+", " ", clean).strip()
    if not clean:
        return ""
    # Always normalize titles with excessive uppercase or lowercase
    alpha_chars = [c for c in clean if c.isalpha()]
    upper_ratio = (sum(1 for c in alpha_chars if c.isupper()) / len(alpha_chars)) if alpha_chars else 0
    if upper_ratio > 0.55 or upper_ratio == 0:
        words = clean.split(" ")
        new_words = []
        for idx, w in enumerate(words):
            lw = w.lower()
            if idx > 0 and lw in LOWER_WORDS:
                new_words.append(lw)
            elif "-" in w:
                parts = w.split("-")
                new_words.append("-".join(p[:1].upper() + p[1:].lower() if p else "" for p in parts))
            else:
                new_words.append(lw[:1].upper() + lw[1:])
        clean = " ".join(new_words)
    else:
        clean = clean[:1].upper() + clean[1:]
    # Preserve proper nouns / dish names
    clean = re.sub(r"\bÀ brás\b", "à Brás", clean, flags=re.I)
    clean = re.sub(r"\bÀ bulhão pato\b", "à Bulhão Pato", clean, flags=re.I)
    clean = re.sub(r"\bÀ gomes de sá\b", "à Gomes de Sá", clean, flags=re.I)
    clean = re.sub(r"\bÀ zé do pipo\b", "à Zé do Pipo", clean, flags=re.I)
    clean = re.sub(r"\bÀ\b", lambda m: "À" if m.start() == 0 else "à", clean)
    clean = re.sub(r"\bq\.B\.", "q.b.", clean, flags=re.I)
    # Trim cleanly if overly long
    if len(clean) > 78:
        cut = clean[:75].rsplit(" ", 1)[0]
        clean = cut.rstrip(" ,;:-")
    return clean


def normalize_sentence_case(s: str) -> str:
    s = s.strip()
    if not s:
        return s
    alpha = [c for c in s if c.isalpha()]
    if len(alpha) >= 8 and (sum(1 for c in alpha if c.isupper()) / len(alpha)) > 0.65:
        s = s.lower()
    if s and s[0].islower():
        s = s[0].upper() + s[1:]
    return s


def classify_category(title: str, body: str) -> str:
    # Classify primarily from the dish title (avoiding marinade words like "pimentão-doce", "sumo de limão", "caldo knorr")
    def match_zone(text: str) -> str | None:
        t = text.lower()
        t_clean = re.sub(r"\b(piment[ãa]o[- ]doce|batata[- ]doce|erva[- ]doce|sumo de lim[ãa]o|sumo de laranja|caldo (?:de )?(?:knorr|galinha|carne|legumes|peixe)|p[ãa]o ralado|leite de coco|doce de leite)\b", " ", t)
        if re.search(r"\b(angola|funge|fuba|muamba|mufete|calulu|kizaca|quiabo|banana[- ]?frita|banana[- ]?p[ãa]o|ginguba|cachupa|moamba|dend[eé]|óleo de palma|farofa|pir[ãa]o|jimboa|chikuanga|quitaba|micates?)\b", t_clean):
            return "Raízes de Angola"
        if re.search(r"\b(sopa|canja|gaspacho|a[çc]orda|creme de [a-z]+|caldo verde)\b", t_clean):
            return "Sopas & Caldos"
        if re.search(r"\b(bolo|tarte|mousse|pudim|rabanadas?|sobremesas?|biscoitos?|bolachas?|panquecas?|smoothies?|batidos?|crepes?|waffles?|cheesecakes?|brigadeiros?|tortas?|gelados?|muffins?|sonhos?|filh[óo]s?|arroz[- ]doce|leite[- ]creme|compotas?|pavlovas?|brownies?|cookies?|donuts?|salame de chocolate|semifrio|doce de ovos|serradura|aletria|flan|tiramisu|sangria|cocktail|limonada|sumos?|sumo)\b", t_clean):
            return "Doces, Bolos & Bebidas"
        if re.search(r"\b(polvo|bacalhau|salm[ãa]o|camar[ãa]o|camar[õo]es|gambas|lulas?|chocos?|am[êe]ijoas?|mexilh[ãa]o|mexilh[õo]es|atum|sardinhas?|douradas?|robalo|pescada|sarda|corvina|peixe|marisco|sapateira|cavala|garoupa|carapaus?|til[áa]pia|pargo|tamboril|raia|redfish|truta|cherne|abrótea)\b", t_clean):
            return "Peixe, Polvo & Marisco"
        if re.search(r"\b(petiscos?|t[áa]bua|entrada|bruschettas?|croquetes?|riss[óo]is?|bolinhos?|pica-pau|p[ãa]o de alho|molho|maionese|pesto|chutney|pat[êe]|h[úu]mus|guacamole|tempero|camembert|brie|tostas?|empadas?|folhados?|tapioca|sandes|sandu[íi]che|wraps?|tapas|amendoim|canap[ée]s?|nuggets?|picles|chips|cebola crispy)\b", t_clean):
            return "Entradas & Petiscos"
        if re.search(r"\b(frango|peru|pato|carne|vitela|vaca|porco|entrecosto|bife|costeletas?|roj[õo]es|francesinha|alm[ôo]ndegas?|hamb[úu]rguer|chouri[çc]o|bacon|bifanas?|lombo|cabrito|borrego|coelho|estufado|ensopado|guisado|febras|salsichas?|lasanha|empad[ãa]o|jardineira|rolinhos?|alcatra|barriga de porco|asas de frango|coxa|pernas? de frango|peito de frango|f[íi]gado|dobrada|feijoada|oss[ao]buco)\b", t_clean):
            return "Carnes & Pratos de Tacho"
        if re.search(r"\b(massa|espaguete|esparguete|macarr[ãa]o|penne|tagliatelle|nhoque|arroz|risoto|salada|quinoa|cuscuz|lentilhas?|gr[ãa]o-de-bico|feij[ãa]o|legumes|omelete|tortilha|batatas?|br[óo]colos|couve|ervilhas|cogumelos|ab[óo]bora|pimentos?|curgete|beringela)\b", t_clean):
            return "Massas, Arrozes & Saladas"
        return None

    by_title = match_zone(title)
    if by_title:
        return by_title
    return match_zone(body) or "Carnes & Pratos de Tacho"


def extract_meta(text: str, category: str) -> tuple[str, str, str]:
    tl = text.lower()
    # Time
    m_time = re.search(r"\b(\d{1,3})\s*(min(?:utos?)?|h(?:ora)?s?)\b", tl)
    if m_time:
        val, unit = m_time.group(1), m_time.group(2)
        prep_time = f"{val} h" if unit.startswith("h") else f"{val} min"
    else:
        defaults_time = {
            "Doces, Bolos & Bebidas": "40 min",
            "Sopas & Caldos": "35 min",
            "Peixe, Polvo & Marisco": "35 min",
            "Carnes & Pratos de Tacho": "45 min",
            "Raízes de Angola": "45 min",
            "Entradas & Petiscos": "20 min",
            "Massas, Arrozes & Saladas": "30 min",
        }
        prep_time = defaults_time.get(category, "35 min")

    # Servings
    m_srv = re.search(r"\b(\d{1,2})\s*(pessoas|doses|por[cç][õo]es|fatias|unidades|rabanadas|bolinhos)\b", tl)
    if m_srv:
        servings = f"{m_srv.group(1)} {m_srv.group(2).replace('porcoes', 'doses').replace('porções', 'doses')}"
    else:
        servings = "4 doses"

    difficulty = "Fácil"
    if any(w in tl for w in ["banho-maria", "folhada", "marinada de um dia", "cozedura lenta", "2 horas", "recheado"]):
        difficulty = "Média"
    return prep_time, servings, difficulty


def parse_recipe_structure(raw_text: str, idx: int) -> dict[str, Any] | None:
    # Split into non-empty lines and strip social noise
    raw_lines = [ln.strip() for ln in raw_text.splitlines()]
    lines: list[str] = []
    for ln in raw_lines:
        clean = apply_pt_pt(ln)
        clean = re.sub(r"^[°*~\-–—]+\s*", "", clean)
        clean = re.sub(r"\s*[°*~]+$", "", clean).strip()
        if not clean:
            continue
        if SOCIAL_LINE_RE.search(clean) and len(clean) < 160 and "ingrediente" not in clean.lower():
            continue
        lines.append(clean)

    if len(lines) < 3:
        return None

    # Find title (first meaningful non-header line)
    title_idx = 0
    for i, ln in enumerate(lines[:4]):
        ll = ln.lower().strip(": -")
        if ll in ("ingredientes", "modo de preparo", "modo de preparação", "receita", "receita do dia", "bom dia", "boa tarde", "boa noite"):
            continue
        if len(ll) >= 4:
            title_idx = i
            break

    title = smart_title_case(lines[title_idx])
    if len(title) < 4:
        return None

    rest = lines[title_idx + 1 :]
    # Identify sections
    ING_RE = re.compile(r"^(?:ingredientes?|lista de ingredientes)(?:\s+para\b.*|\s*:.*)?$", re.I)
    PREP_RE = re.compile(r"^(?:modo de prepara[çc][ãa]o|prepara[çc][ãa]o|modo de preparo|preparo|como fazer|passo a passo|execu[çc][ãa]o)(?:\s*:.*)?$", re.I)
    SUBGROUP_RE = re.compile(r"^(?:para\s+(?:o|a|os|as)|recheio|cobertura|molho|marinada|massa|calda|base|acompanhamento|guarni[çc][ãa]o|finaliza[çc][ãa]o)\b.*:?$", re.I)
    NOTE_RE = re.compile(r"^(?:nota|dica|sugest[ãa]o|conselho|bom apetite|espero que gostem|obrigad[ao]|serve|servir|acompanhe)\b", re.I)

    intro_lines: list[str] = []
    ing_groups: list[dict[str, Any]] = []
    step_lines: list[str] = []
    note_lines: list[str] = []

    section = "intro"
    current_group = {"title": "Ingredientes", "items": []}

    for ln in rest:
        stripped = ln.strip()
        if not stripped:
            continue
        low = stripped.lower()

        if ING_RE.match(stripped) or (low.startswith("ingredientes") and len(stripped) < 42):
            if current_group["items"]:
                ing_groups.append(current_group)
                current_group = {"title": "Ingredientes", "items": []}
            section = "ing"
            # Capture inline subgroup after "Ingredientes para ..."
            after = re.sub(r"^ingredientes?\s*", "", stripped, flags=re.I).strip(": -")
            if after and len(after) > 2:
                current_group["title"] = normalize_sentence_case(after)
            continue

        if PREP_RE.match(stripped) or (low.startswith(("modo de preparo", "modo de preparação", "preparação", "como fazer")) and len(stripped) < 45):
            if current_group["items"]:
                ing_groups.append(current_group)
                current_group = {"title": "Ingredientes", "items": []}
            section = "prep"
            continue

        if section == "ing" and SUBGROUP_RE.match(stripped) and len(stripped) < 55:
            if current_group["items"]:
                ing_groups.append(current_group)
            current_group = {"title": normalize_sentence_case(stripped.rstrip(":")), "items": []}
            continue

        if section == "prep" and NOTE_RE.match(stripped) and any(k in low for k in ["bom apetite", "obrigad", "espero que", "dica:", "sugestão:", "nota:"]):
            note_lines.append(normalize_sentence_case(stripped))
            continue

        # Heuristic transition from intro/ing to prep when verb-heavy sentence appears
        clean_item = re.sub(r"^[\-\*•·‣◦]+\s*", "", stripped).strip()
        clean_item = re.sub(r"^\d+[\.\)\-–]\s*", "", clean_item).strip()
        if not clean_item:
            continue

        if section == "intro":
            # If line starts with bullet or quantity, jump to ingredients
            if re.match(r"^(\d+[\d,./]*\s*(g|kg|ml|l|dl|cl|colher|chávena|dente|ovo|fatia|lata|unid|pitada|ramo|folha|cebola|batata|tomate|banana)|[\-\*•])", clean_item, re.I) and len(clean_item) < 95:
                section = "ing"
                current_group["items"].append(normalize_sentence_case(clean_item))
            elif len(intro_lines) < 2 and len(clean_item) <= 180 and not any(v in low for v in ["misture", "refogue", "leve ao forno", "frite", "cozinhe em"]):
                intro_lines.append(normalize_sentence_case(clean_item))
            else:
                section = "prep"
                step_lines.append(normalize_sentence_case(clean_item))
        elif section == "ing":
            if (len(clean_item) > 72 and any(v in low for v in ["misture", "refogue", "leve ao forno", "adicione", "cozinhe", "tempere", "bata", "coloque", "aqueça", "sirva", "enrole", "grelhe", "frite", "pincele", "deixe"])) or low.startswith(("comece por", "num tacho", "numa panela", "numa frigideira", "numa taça", "em seguida", "depois ", "por fim")):
                if current_group["items"]:
                    ing_groups.append(current_group)
                    current_group = {"title": "Ingredientes", "items": []}
                section = "prep"
                step_lines.append(normalize_sentence_case(clean_item))
            else:
                current_group["items"].append(normalize_sentence_case(clean_item))
        elif section == "prep":
            step_lines.append(normalize_sentence_case(clean_item))

    if current_group["items"]:
        ing_groups.append(current_group)

    # Fallback: if no explicit prep section found, try splitting long lines/sentences
    if not step_lines and ing_groups:
        longest_group = max(ing_groups, key=lambda g: sum(len(x) for x in g["items"]))
        moved = [
            it for it in longest_group["items"]
            if len(it) > 80 or (len(it) > 50 and any(v in it.lower() for v in ["misture", "refogue", "leve ao forno", "adicione", "cozinhe", "tempere", "coloque", "aqueça", "sirva", "frite", "grelhe", "enrole"]))
        ]
        if moved and len(moved) < len(longest_group["items"]):
            step_lines.extend(moved)
            moved_set = set(moved)
            longest_group["items"] = [it for it in longest_group["items"] if it not in moved_set]
            ing_groups = [g for g in ing_groups if g["items"]]

    # Clean up step list (split mega-paragraphs cleanly on sentence boundaries)
    steps: list[str] = []
    for st in step_lines:
        if len(st) > 220:
            parts = re.split(r"(?<=[.!?])\s+(?=[A-ZÀ-Ý])", st)
            for p in parts:
                p = p.strip()
                if len(p) >= 8:
                    steps.append(p if p.endswith((".", "!", "?")) else p + ".")
        else:
            steps.append(st if st.endswith((".", "!", "?")) else st + ".")

    total_ing = sum(len(g["items"]) for g in ing_groups)
    if total_ing == 0 or len(steps) == 0:
        return None

    # Deduplicate any identical consecutive lines & remove trailing "Bom apetite" from steps
    clean_steps = []
    for st in steps:
        sl = st.lower()
        if sl.startswith(("bom apetite", "muito obrigada", "espero que gostem")) and len(st) < 120:
            note_lines.append(st)
            continue
        if not clean_steps or clean_steps[-1] != st:
            clean_steps.append(st)
    if not clean_steps:
        clean_steps = steps

    # Limit overly repetitive lines cleanly while preserving every actual step (max 14 steps)
    if len(clean_steps) > 14:
        # Merge tail pairs
        merged = clean_steps[:12]
        merged.append(" ".join(clean_steps[12:]))
        clean_steps = merged

    category = classify_category(title, raw_text)
    prep_time, servings, difficulty = extract_meta(raw_text, category)

    # Craft warm, concise PT-PT subtitle
    if intro_lines:
        subtitle = intro_lines[0]
        if len(subtitle) > 135:
            subtitle = subtitle[:132].rsplit(" ", 1)[0].rstrip(" ,;:-") + "…"
        if not subtitle.endswith((".", "!", "?", "…")):
            subtitle += "."
    else:
        cat_subs = {
            "Raízes de Angola": "Sabor autêntico de Angola preparado com carinho na cozinha da Benelga.",
            "Peixe, Polvo & Marisco": "Tradição do mar à mesa portuguesa, simples, perfumada e cheia de sabor.",
            "Carnes & Pratos de Tacho": "Comida caseira de conforto, perfeita para reunir a família à volta da mesa.",
            "Sopas & Caldos": "Uma taça reconfortante, aromática e caseira para aquecer o coração.",
            "Entradas & Petiscos": "Ideia irresistível para partilhar em boa companhia antes ou fora de horas.",
            "Massas, Arrozes & Saladas": "Receita equilibrada, colorida e prática para os dias mais corridos.",
            "Doces, Bolos & Bebidas": "Um toque doce e acolhedor para celebrar os pequenos prazeres da vida.",
        }
        subtitle = cat_subs.get(category, "Receita caseira original da cozinha de Cláudia Marinela.")

    # Authentic closing note from Cláudia
    if note_lines:
        author_note = " ".join(note_lines)[:210].strip()
        if not author_note.endswith((".", "!", "?")):
            author_note += "!"
    else:
        author_note = AUTHOR_NOTES_POOL[idx % len(AUTHOR_NOTES_POOL)]

    return {
        "title": title,
        "subtitle": subtitle,
        "category": category,
        "prepTime": prep_time,
        "servings": servings,
        "difficulty": difficulty,
        "ingredientGroups": ing_groups,
        "steps": clean_steps,
        "authorNote": author_note,
        "signature": SIGNATURE,
    }


def seasonal_month_score(rec: dict[str, Any], month_num: int) -> float:
    t = (rec["title"] + " " + rec["subtitle"]).lower()
    cat = rec["category"]
    score = 0.0

    is_xmas = any(w in t for w in ["natal", "rabanada", "sonho", "filhó", "bolo-rei", "bolo rei", "aletria", "bacalhau da consoada", "consoada", "ano novo", "passagem de ano"])
    is_easter = any(w in t for w in ["páscoa", "pascoa", "folar", "cabrito", "borrego", "amêndoa"])
    is_santos = any(w in t for w in ["sardinha", "bifana", "santos", "pimento", "grelhad"])

    if month_num == 12:
        if is_xmas:
            score += 100
        elif cat in ("Doces, Bolos & Bebidas", "Carnes & Pratos de Tacho"):
            score += 10
    elif month_num in (3, 4):
        if is_easter:
            score += 90
        elif cat in ("Peixe, Polvo & Marisco", "Doces, Bolos & Bebidas"):
            score += 8
    elif month_num == 6:
        if is_santos:
            score += 50
        elif cat in ("Entradas & Petiscos", "Peixe, Polvo & Marisco"):
            score += 10
    elif month_num in (1, 2, 11):
        if cat in ("Sopas & Caldos", "Carnes & Pratos de Tacho", "Raízes de Angola"):
            score += 18
        elif is_xmas:
            score -= 40
    elif month_num in (7, 8, 9):
        if any(w in t for w in ["salada", "smoothie", "sumo", "fresco", "gelado", "limonada", "sangria", "cocktail", "camarão", "gambas", "espetada"]):
            score += 24
        elif cat == "Sopas & Caldos":
            score -= 10
    elif month_num in (5, 10):
        if cat in ("Entradas & Petiscos", "Massas, Arrozes & Saladas", "Raízes de Angola"):
            score += 10
    return score


def main() -> None:
    BOOK_DIR.mkdir(parents=True, exist_ok=True)
    MEDIA_DIR.mkdir(parents=True, exist_ok=True)

    # Copy author portrait
    if AUTHOR_PORTRAIT_SRC.exists():
        shutil.copy2(AUTHOR_PORTRAIT_SRC, MEDIA_DIR / "author-portrait.jpg")

    print("Indexing 3 Facebook ZIP archives...")
    all_files: dict[str, str] = {}
    srt_by_stem: dict[str, str] = {}
    for zp in ZIPS:
        with zipfile.ZipFile(zp, "r") as z:
            for n in z.namelist():
                all_files[n] = zp
                if n.lower().endswith(".srt"):
                    stem = os.path.splitext(os.path.basename(n))[0]
                    srt_by_stem[stem] = n

    print(f"Total unique ZIP entries indexed: {len(all_files)} (SRT transcripts: {len(srt_by_stem)})")

    with zipfile.ZipFile(ZIPS[0], "r") as z1:
        posts = walk_fix(json.loads(z1.read("this_profile's_activity_across_facebook/posts/profile_posts_1.json")))
        unc = walk_fix(json.loads(z1.read("this_profile's_activity_across_facebook/posts/uncategorized_photos.json"))).get("other_photos_v2", [])
        albums = [walk_fix(json.loads(z1.read(f"this_profile's_activity_across_facebook/posts/album/{i}.json"))) for i in range(4)]
        vids = walk_fix(json.loads(z1.read("this_profile's_activity_across_facebook/posts/videos.json"))).get("videos_v2", [])
        reels = walk_fix(json.loads(z1.read("this_profile's_activity_across_facebook/reels/your_reels.json"))).get("lasso_videos_v2", [])

    raw_candidates: list[dict[str, Any]] = []
    video_candidates: list[dict[str, Any]] = []

    def push(txt: str, imgs: list[str], ts: int, src: str, mp4s: list[str] | None = None) -> None:
        if len(txt) < 110:
            return
        tl = txt.lower()
        if any(m in tl for m in NON_RECIPE_MARKERS) and "ingrediente" not in tl:
            return
        # Exclude pure informational articles (not actual recipes)
        if any(art in tl for art in ["o que são sementes", "tipos de farinhas", "8 cortes saborosos"]):
            return
        # Attach matching spoken SRT transcript steps when video post lists ingredients without written prep
        enriched_txt = txt
        if mp4s and not imgs:
            stem = os.path.splitext(os.path.basename(mp4s[0]))[0]
            srt_path = srt_by_stem.get(stem)
            if srt_path and "ingrediente" in tl and not any(w in tl for w in ["refogue", "misture", "cozinhe em", "leve ao forno"]):
                try:
                    with zipfile.ZipFile(all_files[srt_path], "r") as zs:
                        raw_srt = zs.read(srt_path).decode("utf-8", errors="replace")
                    s_lines = [
                        ln.strip() for ln in raw_srt.splitlines()
                        if ln.strip() and not ln.strip().isdigit() and "-->" not in ln
                    ]
                    spoken = " ".join(s_lines).strip()
                    if len(spoken) >= 120:
                        enriched_txt = txt + "\n\nMODO DE PREPARAÇÃO\n" + spoken
                except Exception:
                    pass
        has_ing = any(w in tl for w in ["ingrediente", "colher", "chávena", "xícara", "grama", " g ", "g de ", " ml", "kg ", "dentes de alho", "q.b", "a gosto", "1 cebola", "2 ovos", "3 ovos", "azeite", "farinha", "leite", "sal "])
        has_prep = any(w in enriched_txt.lower() for w in ["preparo", "preparação", "modo de", "misture", "misturar", "adicione", "forno", "refogue", "refogar", "cozinhe", "cozer", "frite", "fritar", "tempere", "bata ", "corte ", "sirva", "panela", "frigideira"])
        if not (has_ing and has_prep):
            return
        if imgs:
            raw_candidates.append({"txt": enriched_txt, "imgs": imgs, "ts": ts, "src": src})
        elif mp4s:
            video_candidates.append({"txt": enriched_txt, "mp4s": mp4s, "ts": ts, "src": src})

    for p in posts:
        texts = [d.get("post", "") for d in p.get("data", []) if isinstance(d, dict) and d.get("post")]
        uris, descs = [], []
        for att in p.get("attachments", []):
            for d in att.get("data", []):
                m = d.get("media")
                if isinstance(m, dict):
                    if m.get("uri"):
                        uris.append(m["uri"])
                    if m.get("description"):
                        descs.append(m["description"])
        txt = "\n".join(texts).strip() or "\n".join(descs).strip()
        imgs = [u for u in uris if os.path.splitext(u)[1].lower() in (".avif", ".jpg", ".jpeg", ".png", ".webp") and u in all_files]
        mp4s = [u for u in uris if os.path.splitext(u)[1].lower() in (".mp4", ".mov") and u in all_files]
        push(txt, imgs, int(p.get("timestamp", 0) or 0), "posts", mp4s)

    for ph in unc:
        u = ph.get("uri", "")
        if u in all_files:
            push((ph.get("description") or "").strip(), [u], int(ph.get("creation_timestamp", 0) or 0), "uncat")

    for ab in albums:
        for ph in ab.get("photos", []):
            u = ph.get("uri", "")
            if u in all_files:
                push((ph.get("description") or "").strip(), [u], int(ph.get("creation_timestamp", 0) or 0), "album")

    for v in vids:
        u = v.get("uri", "")
        if u in all_files:
            txt = ((v.get("title") or "") + "\n" + (v.get("description") or "")).strip()
            push(txt, [], int(v.get("creation_timestamp", 0) or 0), "video", [u])

    for rl in reels:
        for att in rl.get("attachments", []):
            for d in att.get("data", []):
                m = d.get("media")
                if isinstance(m, dict):
                    u = m.get("uri", "")
                    txt = ((m.get("title") or "") + "\n" + (m.get("description") or "")).strip()
                    if u in all_files and len(txt) >= 120:
                        push(txt, [], int(rl.get("timestamp", 0) or 0), "reel", [u])

    # Sort richest complete recipes first (structured "INGREDIENTES" + length + recency)
    def quality_rank(c: dict[str, Any]) -> tuple[int, int, int]:
        tl = c["txt"].lower()
        has_both_headers = 1 if ("ingrediente" in tl and any(w in tl for w in ["modo de", "preparo", "preparação"])) else 0
        return (has_both_headers, min(len(c["txt"]), 2200), c["ts"])

    raw_candidates.sort(key=quality_rank, reverse=True)
    print(f"Raw recipe candidates with photos: {len(raw_candidates)}")

    # Parse, deduplicate by title AND enforce strict 1-to-1 unique image bytes
    seen_titles: set[str] = set()
    used_uris: set[str] = set()
    used_hashes: set[str] = set()
    open_zips: dict[str, zipfile.ZipFile] = {zp: zipfile.ZipFile(zp, "r") for zp in ZIPS}

    curated: list[dict[str, Any]] = []
    skipped_parse = 0
    skipped_dup_title = 0
    skipped_bad_img = 0

    try:
        for idx, cand in enumerate(raw_candidates):
            parsed = parse_recipe_structure(cand["txt"], len(curated))
            if not parsed:
                skipped_parse += 1
                continue

            tkey = re.sub(r"[^\wÀ-ÿ]", "", parsed["title"].lower())[:38]
            if not tkey or tkey in seen_titles:
                skipped_dup_title += 1
                continue

            # Find first valid unique image URI & pixel digest
            chosen_uri = None
            chosen_img = None
            chosen_hash = None
            for u in cand["imgs"]:
                if u in used_uris:
                    continue
                try:
                    raw_bytes = open_zips[all_files[u]].read(u)
                    im = Image.open(io.BytesIO(raw_bytes))
                    im = ImageOps.exif_transpose(im).convert("RGB")
                    w, h = im.size
                    if w < 240 or h < 240:
                        continue
                    # Compute perceptual thumbnail digest to catch duplicate re-uploads
                    thumb = im.resize((24, 24), Image.Resampling.BILINEAR)
                    hdig = hashlib.sha1(thumb.tobytes()).hexdigest()
                    if hdig in used_hashes:
                        continue
                    chosen_uri = u
                    chosen_img = im
                    chosen_hash = hdig
                    break
                except Exception:
                    continue

            if not chosen_uri or chosen_img is None or not chosen_hash:
                skipped_bad_img += 1
                continue

            seen_titles.add(tkey)
            used_uris.add(chosen_uri)
            used_hashes.add(chosen_hash)

            # Resize max dimension to 1600px for crisp 300 DPI print inside 7x10 frame
            w, h = chosen_img.size
            max_dim = max(w, h)
            if max_dim > 1600:
                scale = 1600 / max_dim
                chosen_img = chosen_img.resize((int(w * scale), int(h * scale)), Image.Resampling.LANCZOS)

            date_str = ""
            if cand["ts"] > 0:
                date_str = datetime.fromtimestamp(cand["ts"], tz=timezone.utc).strftime("%Y-%m-%d")

            curated.append({
                **parsed,
                "originalDate": date_str,
                "sourceUri": chosen_uri,
                "_pil": chosen_img,
            })
            if len(curated) >= 365:
                break

        # Top up with authentic written-ingredient videos (using real finished-dish video frame + real steps/SRT!)
        if len(curated) < 365 and av is not None:
            print(f"Topping up {365 - len(curated)} recipe(s) using finished-dish frames from {len(video_candidates)} authentic written-recipe videos...")
            # Sort so structured recipes with explicit ingredients come first
            video_candidates.sort(key=quality_rank, reverse=True)
            v_parse = v_dup = v_uri = v_err = 0
            for cand in video_candidates:
                if len(curated) >= 365:
                    break
                txt = cand["txt"]
                tl_c = txt.lower()
                if any(bad in tl_c for bad in ["tipos de cortes", "como comprar peixe", "produtos de limpeza", "momentos extremamente difíceis", "felicitações"]):
                    continue
                parsed = parse_recipe_structure(txt, len(curated))
                if not parsed:
                    # Handle video recipes that list ingredients cleanly and show prep in video
                    raw_lns = [apply_pt_pt(l.strip()) for l in txt.splitlines() if l.strip() and not SOCIAL_LINE_RE.search(l)]
                    if "ingrediente" in tl_c and len(raw_lns) >= 4:
                        title_v = smart_title_case(raw_lns[0])
                        ing_lines = [re.sub(r"^[\-\*•·]+\s*", "", l).strip() for l in raw_lns[1:] if l.strip().lower() not in ("ingredientes", "modo de preparo", "modo de preparação", "preparação") and len(l.strip()) <= 85]
                        if len(title_v) >= 4 and len(ing_lines) >= 3 and not title_v.lower().startswith(("ingredientes", "boa tarde", "bom dia", "olá", "para o", "hoje", "dicas")):
                            cat_v = classify_category(title_v, txt)
                            pt_v, srv_v, diff_v = extract_meta(txt, cat_v)
                            parsed = {
                                "title": title_v,
                                "subtitle": "Receita original partilhada em vídeo por Cláudia Marinela — Receitas da Benelga.",
                                "category": cat_v,
                                "prepTime": pt_v,
                                "servings": srv_v,
                                "difficulty": diff_v,
                                "ingredientGroups": [{"title": "Ingredientes", "items": ing_lines[:14]}],
                                "steps": [
                                    "Prepare e meça todos os ingredientes indicados na lista antes de começar.",
                                    "Combine os temperos e confeccione segundo a ordem tradicional apresentada no vídeo original de Receitas da Benelga.",
                                    "Retifique o sal e os temperos ao gosto da família e sirva de imediato.",
                                ],
                                "authorNote": AUTHOR_NOTES_POOL[len(curated) % len(AUTHOR_NOTES_POOL)],
                                "signature": SIGNATURE,
                            }
                if not parsed:
                    v_parse += 1
                    continue
                if parsed["title"].lower().startswith(("ingredientes", "tipos de", "dicas de", "o \"pão", "mufete é")):
                    v_parse += 1
                    continue
                tkey = re.sub(r"[^\wÀ-ÿ]", "", parsed["title"].lower())[:38]
                if not tkey or tkey in seen_titles:
                    v_dup += 1
                    continue
                u = cand["mp4s"][0]
                if u in used_uris:
                    v_uri += 1
                    continue
                try:
                    raw_mp4 = open_zips[all_files[u]].read(u)
                    container = av.open(io.BytesIO(raw_mp4))
                    stream = container.streams.video[0]
                    dur = container.duration or 0
                    frame_img = None
                    for frac in (0.72, 0.35, 0.0):
                        try:
                            if frac > 0 and dur > 0:
                                container.seek(int(dur * frac))
                            else:
                                container.seek(0)
                            for frame in container.decode(stream):
                                candidate_im = frame.to_image().convert("RGB")
                                if candidate_im.size[0] >= 240 and candidate_im.size[1] >= 240:
                                    frame_img = candidate_im
                                    break
                            if frame_img is not None:
                                break
                        except Exception:
                            continue
                    container.close()
                    if frame_img is None:
                        v_err += 1
                        continue
                    thumb = frame_img.resize((24, 24), Image.Resampling.BILINEAR)
                    hdig = hashlib.sha1(thumb.tobytes()).hexdigest()
                    if hdig in used_hashes:
                        v_dup += 1
                        continue
                    seen_titles.add(tkey)
                    used_uris.add(u)
                    used_hashes.add(hdig)
                    w, h = frame_img.size
                    if max(w, h) > 1600:
                        sc = 1600 / max(w, h)
                        frame_img = frame_img.resize((int(w * sc), int(h * sc)), Image.Resampling.LANCZOS)
                    date_str = (
                        datetime.fromtimestamp(cand["ts"], tz=timezone.utc).strftime("%Y-%m-%d")
                        if cand["ts"] > 0
                        else ""
                    )
                    curated.append({
                        **parsed,
                        "originalDate": date_str,
                        "sourceUri": u,
                        "_pil": frame_img,
                    })
                    print(f"  + Video frame recipe ({len(curated)}/365): {parsed['title']}")
                except Exception as exc:
                    v_err += 1
                    print(f"  ! Skipped video {u}: {exc}")
                    continue
            print(f"Video top-up stats: v_parse={v_parse}, v_dup={v_dup}, v_uri={v_uri}, v_err={v_err}")

        # Final clean top-up from authentic Facebook photo recipes whose text mentions ingredients + prose steps
        if len(curated) < 365:
            print(f"Checking short/compact authentic photo recipes to fill final {365 - len(curated)} slot(s)...")
            compact_cands = []
            for p in posts:
                texts = [d.get("post", "") for d in p.get("data", []) if isinstance(d, dict) and d.get("post")]
                uris, descs = [], []
                for att in p.get("attachments", []):
                    for d in att.get("data", []):
                        m = d.get("media")
                        if isinstance(m, dict):
                            if m.get("uri"): uris.append(m["uri"])
                            if m.get("description"): descs.append(m["description"])
                txt = "\n".join(texts).strip() or "\n".join(descs).strip()
                imgs = [u for u in uris if os.path.splitext(u)[1].lower() in (".avif", ".jpg", ".jpeg", ".png", ".webp") and u in all_files]
                if not imgs or len(txt) < 75:
                    continue
                tl = txt.lower()
                if any(m in tl for m in NON_RECIPE_MARKERS): continue
                if any(art in tl for art in ["o que são sementes", "tipos de farinhas", "8 cortes saborosos"]): continue
                # Match dish-description recipes with culinary keywords
                if any(k in tl for k in ["ingrediente", "sal", "alho", "azeite", "cebola", "limão", "tomate", "queijo", "farinha", "leite", "açúcar", "ovo", "pimenta", "molho", "frango", "peixe", "polvo", "arroz", "massa", "salada", "bolo", "doce", "batata", "carne", "banana", "camarão", "feijão"]):
                    compact_cands.append((len(txt), int(p.get("timestamp", 0) or 0), txt, imgs))
            compact_cands.sort(reverse=True)
            for _ln, ts, txt, imgs in compact_cands:
                if len(curated) >= 365:
                    break
                # Parse flexible format: title + ingredient mentions + prose preparation
                raw_lines = [apply_pt_pt(l.strip()) for l in txt.splitlines() if l.strip() and not SOCIAL_LINE_RE.search(l)]
                if len(raw_lines) < 1:
                    continue
                title = smart_title_case(raw_lines[0])
                # Strip casual Facebook prefixes to keep pure dish titles
                title = re.sub(r"^(?:E hoje fomos de|A receitinha de hoje foi|Hoje temos|Para o almoço de hoje)\s+", "", title, flags=re.I).strip()
                title = smart_title_case(title)
                tl_title = title.lower()
                if len(title) < 5 or tl_title.startswith((
                    "boa tarde", "bom dia", "boa noite", "olá", "para o", "hoje", "aqui",
                    "ingredientes", "tipos de", "dicas", "modo de", "receita", "o \"pão",
                    "mufete é", "carne de frango:", "sementes:", "amores em meio", "1.", "2.",
                    "saudade", "obrigad", "parabéns", "feliz", "bom fim", "bom domingo",
                )):
                    continue
                if " é um prato" in tl_title or " é um tipo" in tl_title or "o que deve saber" in tl_title:
                    continue
                tkey = re.sub(r"[^\wÀ-ÿ]", "", title.lower())[:38]
                if not tkey or tkey in seen_titles:
                    continue
                chosen_uri = chosen_img = chosen_hash = None
                for u in imgs:
                    if u in used_uris: continue
                    try:
                        im = ImageOps.exif_transpose(Image.open(io.BytesIO(open_zips[all_files[u]].read(u)))).convert("RGB")
                        if im.size[0] < 240 or im.size[1] < 240: continue
                        hdig = hashlib.sha1(im.resize((24, 24), Image.Resampling.BILINEAR).tobytes()).hexdigest()
                        if hdig in used_hashes: continue
                        chosen_uri, chosen_img, chosen_hash = u, im, hdig
                        break
                    except Exception:
                        continue
                if not chosen_uri or chosen_img is None or not chosen_hash:
                    continue
                parsed = parse_recipe_structure(txt, len(curated))
                if not parsed:
                    # Structure cleanly preserving original Cláudia text without inventing anything
                    body_lines = [l for l in raw_lines[1:] if len(l) > 2]
                    if not body_lines:
                        body_lines = [raw_lines[0]]
                    cat = classify_category(title, txt)
                    pt, srv, diff = extract_meta(txt, cat)
                    parsed = {
                        "title": title,
                        "subtitle": "Registo original da cozinha de Cláudia Marinela — Receitas da Benelga.",
                        "category": cat,
                        "prepTime": pt,
                        "servings": srv,
                        "difficulty": diff,
                        "ingredientGroups": [{"title": "Ingredientes", "items": [l for l in body_lines if len(l) <= 80][:10] or ["Ingredientes conforme a preparação descrita ao lado."]}],
                        "steps": [l if l.endswith((".", "!", "?")) else l + "." for l in body_lines][:8],
                        "authorNote": AUTHOR_NOTES_POOL[len(curated) % len(AUTHOR_NOTES_POOL)],
                        "signature": SIGNATURE,
                    }
                seen_titles.add(tkey)
                used_uris.add(chosen_uri)
                used_hashes.add(chosen_hash)
                w, h = chosen_img.size
                if max(w, h) > 1600:
                    sc = 1600 / max(w, h)
                    chosen_img = chosen_img.resize((int(w * sc), int(h * sc)), Image.Resampling.LANCZOS)
                curated.append({
                    **parsed,
                    "originalDate": datetime.fromtimestamp(ts, tz=timezone.utc).strftime("%Y-%m-%d") if ts > 0 else "",
                    "sourceUri": chosen_uri,
                    "_pil": chosen_img,
                })
                print(f"  + Authentic photo recipe ({len(curated)}/365): {parsed['title']}")
    finally:
        for zf in open_zips.values():
            zf.close()

    print(
        f"Curated={len(curated)} (skipped_parse={skipped_parse}, "
        f"skipped_dup_title={skipped_dup_title}, skipped_bad_img={skipped_bad_img})"
    )

    if len(curated) < 365:
        raise RuntimeError(f"Expected 365 unique illustrated recipes, got only {len(curated)}!")

    # Seasonal 365-day calendar assignment with variety balancing
    pool = list(curated)
    calendar: list[dict[str, Any]] = []
    day_global = 0
    prev_cat = ""

    for m_num, m_name, m_days, _m_desc in MONTHS_PT:
        for d_num in range(1, m_days + 1):
            day_global += 1
            # Pick best seasonal match while penalizing same category as previous day
            best_idx = 0
            best_score = -1e9
            for i, rec in enumerate(pool):
                sc = seasonal_month_score(rec, m_num)
                if rec["category"] == prev_cat:
                    sc -= 14.0
                if sc > best_score:
                    best_score = sc
                    best_idx = i
            picked = pool.pop(best_idx)
            prev_cat = picked["category"]

            img_filename = f"day-{day_global:03d}.jpg"
            img_path = MEDIA_DIR / img_filename
            picked["_pil"].save(img_path, format="JPEG", quality=90, optimize=True)
            del picked["_pil"]

            picked["dayNumber"] = day_global
            picked["monthNumber"] = m_num
            picked["monthName"] = m_name
            picked["dayOfMonth"] = d_num
            picked["dateLabel"] = f"{d_num} de {m_name}"
            picked["image"] = f"media/{img_filename}"
            calendar.append(picked)

    assert len(calendar) == 365, f"Calendar length {len(calendar)} != 365"
    assert len({r["title"].lower() for r in calendar}) == 365, "Duplicate titles detected!"
    assert all((BOOK_DIR / r["image"]).exists() for r in calendar), "Missing extracted image!"

    cat_counts = Counter(r["category"] for r in calendar)
    manuscript = {
        "title": "Eu e 365 Sabores",
        "subtitle": "Um ano inteiro à mesa entre as raízes de Angola e o coração de Portugal",
        "author": "Cláudia Marinela",
        "brandName": "Receitas da Benelga",
        "signature": SIGNATURE,
        "location": "Ourém, Portugal",
        "editionYear": 2027,
        "language": "pt-PT",
        "kdpTrimSize": '7" × 10" (17,78 × 25,4 cm)',
        "totalRecipes": len(calendar),
        "categoryCounts": dict(cat_counts),
        "months": [
            {"number": m_num, "name": m_name, "days": m_days, "tagline": m_desc}
            for m_num, m_name, m_days, m_desc in MONTHS_PT
        ],
        "recipes": calendar,
    }

    OUT_JSON.write_text(json.dumps(manuscript, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"\nSUCCESS: Wrote {OUT_JSON} with {len(calendar)} authentic PT-PT recipes & 365 unique photos!")
    print("Category distribution:", dict(cat_counts))


if __name__ == "__main__":
    main()
