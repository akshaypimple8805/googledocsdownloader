#!/usr/bin/env python3
"""Static site generator for GDocsDownloader (googledocsdownloader.maharashtraboardsolutions.net).

Generates:
- /index.html (Workspace Mint Studio URL Builder + 2,400+ word EAVE SEO Article + 4 Tables + 10 Mined FAQs)
- /<lang>/index.html via --render-locales for every valid lang/*.json file (72-language rollout)
- 6 dedicated English split tool pages:
  - /google-docs-to-pdf/
  - /google-docs-to-word/
  - /google-sheets-downloader/
  - /google-slides-downloader/
  - /google-drive-direct-download-link/
  - /google-docs-image-extractor/
- 5 unique bespoke English legal & trust pages (/about/, /contact/, /privacy-policy/, /disclaimer/, /terms/)
- Root infra (CNAME, ads.txt, robots.txt, llms.txt, manifest.webmanifest, sw.js with auto SHA-256, sitemap.xml)
"""

import argparse
import hashlib
import html as html_lib
import json
import os
import re
import sys

ROOT = r"d:\vehicle speed test blogger\googledocsdownloader.maharashtraboardsolutions.net"
BASE = "https://googledocsdownloader.maharashtraboardsolutions.net"
CONTACT_EMAIL = "kpimple234+gdocs@gmail.com"
GSC_META = "oMStCj0zk7dWoqtt4HiTJuTRxqi1zZ3og45bGlebfhA"
LAST_UPDATED = "December 14, 2026"
LAST_UPDATED_ISO = "2026-12-14"

DEMO_DOC_URL = "https://docs.google.com/document/d/1F8kfSE9pz5R6Chfz6MI_saHNfOdiWT0UY88S8YRl1IE/edit"
DEMO_SHEET_URL = "https://docs.google.com/spreadsheets/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms/edit#gid=0"
DEMO_SLIDE_URL = "https://docs.google.com/presentation/d/1u2hcbi7N7M1fjXfrZPSyfP3ZZM3Y3F_1roHTq5PtKNU/edit"
DEMO_DRIVE_URL = "https://drive.google.com/file/d/1F8kfSE9pz5R6Chfz6MI_saHNfOdiWT0UY88S8YRl1IE/view?usp=sharing"

TEMPLATE_DIR = r"d:\vehicle speed test blogger\templates"
if TEMPLATE_DIR not in sys.path:
    sys.path.insert(0, TEMPLATE_DIR)

from translate_template import LANGUAGES  # noqa: E402

assert len(LANGUAGES) == 72, f"Expected 72 languages, found {len(LANGUAGES)}"

RUNTIME_I18N_KEYS = (
    "themeLight",
    "themeDark",
    "copiedEmail",
    "copiedLink",
    "copiedSnippet",
    "copiedAll",
    "contactSuccess",
    "contactError",
    "statusWaiting",
    "statusReady",
    "statusWarning",
    "statusError",
    "detectValid",
    "detectNeedId",
    "invalidUrlError",
    "formsUnsupportedError",
    "foldersNoteError",
    "pubIdNote",
    "batchSummary",
    "btnDownload",
    "btnCopy",
    "btnOpenPreview",
    "mobile_see_result",
    "stickyDefault",
    "stickyReady",
    "zipHint",
    "zipReading",
    "zipReady",
    "zipEmptyError",
    "zipBadError",
    "imagesCountLabel",
    "qrReady",
    "bareIdHint",
    "clipboardDenied",
)

BRAND_SVG = (
    '<svg class="brand-mark" viewBox="0 0 64 64" width="30" height="30" fill="none" aria-hidden="true">'
    '<rect width="64" height="64" rx="15" fill="#0f766e"/>'
    '<path d="M17 11h21l11 11v29a4 4 0 0 1-4 4H17a4 4 0 0 1-4-4V15a4 4 0 0 1 4-4z" fill="#f6f8f7"/>'
    '<path d="M38 11l11 11h-9a2 2 0 0 1-2-2V11z" fill="#99d5cc"/>'
    '<rect x="19" y="21" width="16" height="3.2" rx="1.6" fill="#2563eb"/>'
    '<rect x="19" y="27" width="22" height="2.8" rx="1.4" fill="#15803d"/>'
    '<path d="M32 34v13m0 0l-5.5-5.5M32 47l5.5-5.5" stroke="#0f766e" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>'
    '<path d="M21 51h22" stroke="#d97706" stroke-width="3" stroke-linecap="round"/>'
    "</svg>"
)

DOCS_FORMATS = [
    ("pdf", "PDF", ".pdf"),
    ("docx", "Word", ".docx"),
    ("odt", "ODT", ".odt"),
    ("rtf", "RTF", ".rtf"),
    ("txt", "Text", ".txt"),
    ("html", "HTML", ".html"),
    ("epub", "EPUB", ".epub"),
    ("md", "Markdown", ".md"),
    ("zip", "ZIP", "images"),
]

SHEETS_FORMATS = [
    ("xlsx", "Excel", ".xlsx"),
    ("csv", "CSV", ".csv"),
    ("tsv", "TSV", ".tsv"),
    ("ods", "ODS", ".ods"),
    ("pdf", "PDF", ".pdf"),
    ("zip", "HTML ZIP", ".zip"),
]

SLIDES_FORMATS = [
    ("pptx", "PowerPoint", ".pptx"),
    ("pdf", "PDF", ".pdf"),
    ("odp", "ODP", ".odp"),
    ("txt", "Notes TXT", ".txt"),
    ("png", "Slide PNG", ".png"),
    ("jpeg", "Slide JPG", ".jpg"),
    ("svg", "Slide SVG", ".svg"),
]

DRIVE_FORMATS = [
    ("drive_direct", "Direct URL", "usercontent"),
    ("drive_uc", "Classic UC", "uc?export"),
]

ALL_FORMAT_BUTTONS = [
    ("docs", "pdf", "PDF", ".pdf"),
    ("docs", "docx", "DOCX", "Word"),
    ("docs", "odt", "ODT", "Writer"),
    ("docs", "rtf", "RTF", "RichText"),
    ("docs", "txt", "TXT", "Plain"),
    ("docs", "html", "HTML", "Web"),
    ("docs", "epub", "EPUB", "eBook"),
    ("docs", "md", "Markdown", ".md"),
    ("docs", "zip", "ZIP", "Images"),
    ("sheets", "xlsx", "XLSX", "Excel"),
    ("sheets", "csv", "CSV", "Tab Data"),
    ("sheets", "tsv", "TSV", "Tab-Sep"),
    ("sheets", "ods", "ODS", "Calc"),
    ("sheets", "pdf", "PDF", "Print"),
    ("sheets", "zip", "HTML ZIP", "Archive"),
    ("sheets", "html", "HTML", "Web"),
    ("slides", "pptx", "PPTX", "Deck"),
    ("slides", "pdf", "PDF", "Handout"),
    ("slides", "odp", "ODP", "Impress"),
    ("slides", "txt", "Notes TXT", "Speaker"),
    ("slides", "png", "PNG", "Slide Img"),
    ("slides", "jpeg", "JPEG", "Slide Img"),
    ("slides", "svg", "SVG", "Vector"),
    ("drive", "drive_direct", "Direct URL", "Fast DL"),
    ("drive", "drive_uc", "Classic UC", "Legacy"),
]


def compute_asset_version():
    h = hashlib.sha256()
    for rel in ("assets/css/styles.css", "assets/js/gdocs-engine.js", "assets/js/gdocs-ui.js"):
        p = os.path.join(ROOT, rel)
        if os.path.exists(p):
            with open(p, "rb") as f:
                h.update(f.read())
    return h.hexdigest()[:8]


ASSET_VER = compute_asset_version()


def write_file(rel_path, content):
    full = os.path.join(ROOT, rel_path)
    os.makedirs(os.path.dirname(full), exist_ok=True)
    with open(full, "w", encoding="utf-8", newline="\n") as f:
        f.write(content)


def sanity_check_text(obj, context="", is_html=False):
    if isinstance(obj, dict):
        for k, v in obj.items():
            sanity_check_text(v, f"{context}.{k}", is_html)
    elif isinstance(obj, list):
        for i, v in enumerate(obj):
            sanity_check_text(v, f"{context}[{i}]", is_html)
    elif isinstance(obj, str):
        if "\u2014" in obj:
            raise ValueError(f"Forbidden em-dash in {context}")
        text_only = re.sub(r"<!--[\s\S]*?-->", " ", obj) if is_html else obj
        if is_html:
            text_only = re.sub(r"<script[\s\S]*?</script>", " ", text_only, flags=re.I)
            text_only = re.sub(r"<style[\s\S]*?</style>", " ", text_only, flags=re.I)
            text_only = re.sub(r"<[^>]+>", " ", text_only)
        if "--" in text_only:
            raise ValueError(f"Forbidden double-hyphen in {context}")
        if "Direct Answer:" in obj:
            raise ValueError(f"Forbidden boilerplate 'Direct Answer:' in {context}")
        if "Maharashtra, India" in obj:
            raise ValueError(f"Forbidden location string in {context}")


def load_en():
    en_path = os.path.join(ROOT, "lang", "en.json")
    with open(en_path, "r", encoding="utf-8") as f:
        data = json.load(f)
    sanity_check_text(data, "en.json")
    for rk in RUNTIME_I18N_KEYS:
        if rk not in data:
            raise KeyError(f"Missing required runtime key '{rk}' in lang/en.json")
    return data


def site_scripts_html(t):
    runtime = {k: t[k] for k in RUNTIME_I18N_KEYS if k in t}
    return (
        f'  <script id="i18n-data" type="application/json">{json.dumps(runtime, ensure_ascii=False)}</script>\n'
        f'  <script src="/assets/js/gdocs-engine.js?v={ASSET_VER}" defer></script>\n'
        f'  <script src="/assets/js/gdocs-ui.js?v={ASSET_VER}" defer></script>\n'
        '  <script>if ("serviceWorker" in navigator) { window.addEventListener("load", function () { navigator.serviceWorker.register("/sw.js").catch(function () {}); }); }</script>'
    )


def hreflang_block():
    lines = []
    for code, href, _, _ in LANGUAGES:
        u = f"{BASE}/" if code == "en" else f"{BASE}/{code}/"
        lines.append(f'  <link rel="alternate" hreflang="{href}" href="{u}">')
    lines.append(f'  <link rel="alternate" hreflang="x-default" href="{BASE}/">')
    return "\n".join(lines)


def lang_options_html(selected_code="en"):
    opts = []
    for code, _, native, _ in LANGUAGES:
        sel = " selected" if code == selected_code else ""
        opts.append(f'<option value="{code}"{sel}>{html_lib.escape(native)}</option>')
    return "".join(opts)


def head_icons_html():
    return (
        '  <link rel="icon" type="image/svg+xml" href="/favicon.svg">\n'
        '  <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">\n'
        '  <link rel="shortcut icon" href="/favicon.ico">\n'
        '  <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">\n'
        '  <link rel="manifest" href="/manifest.webmanifest">\n'
        f'  <link rel="stylesheet" href="/assets/css/styles.css?v={ASSET_VER}">'
    )


def build_head(*, lang_code, dir_attr, title, description, canonical_url, is_home_or_locale, schema_graph):
    hreflang = f"\n{hreflang_block()}" if is_home_or_locale else ""
    ld_json = json.dumps({"@context": "https://schema.org", "@graph": schema_graph}, ensure_ascii=False)
    return f"""<!DOCTYPE html>
<html lang="{lang_code}" dir="{dir_attr}" data-theme="day">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
  <title>{html_lib.escape(title)}</title>
  <meta name="description" content="{html_lib.escape(description)}">
  <meta name="theme-color" content="#0f766e">
  <meta name="google-site-verification" content="{GSC_META}">
  <link rel="canonical" href="{canonical_url}">{hreflang}
  <meta property="og:type" content="website">
  <meta property="og:title" content="{html_lib.escape(title)}">
  <meta property="og:description" content="{html_lib.escape(description)}">
  <meta property="og:url" content="{canonical_url}">
  <meta property="og:image" content="{BASE}/og-image.png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="{html_lib.escape(title)}">
  <meta name="twitter:description" content="{html_lib.escape(description)}">
  <meta name="twitter:image" content="{BASE}/og-image.png">
{head_icons_html()}
  <script type="application/ld+json">{ld_json}</script>
</head>"""


def header_html(active="docs", selected_lang="en", t=None):
    home_href = "/" if selected_lang == "en" else f"/{selected_lang}/"
    start_href = "#tool-shell" if active != "legal" else "/#tool-shell"
    cls = lambda k: ' class="active" aria-current="page"' if active == k else ""
    return f"""  <header id="site-header" class="site-header">
    <div class="container header-inner">
      <a href="{home_href}" class="brand" aria-label="{html_lib.escape(t['brand_name'])}">
        {BRAND_SVG}
        <span class="brand-name">{html_lib.escape(t['brand_name'])}</span>
      </a>
      <nav id="main-nav" aria-label="Primary navigation">
        <a href="{home_href}"{cls('docs')}>{html_lib.escape(t['nav_home'])}</a>
        <a href="/google-docs-to-pdf/"{cls('pdf')}>{html_lib.escape(t['nav_pdf'])}</a>
        <a href="/google-docs-to-word/"{cls('word')}>{html_lib.escape(t['nav_word'])}</a>
        <a href="/google-sheets-downloader/"{cls('sheets')}>{html_lib.escape(t['nav_sheets'])}</a>
        <a href="/google-slides-downloader/"{cls('slides')}>{html_lib.escape(t['nav_slides'])}</a>
        <a href="/google-drive-direct-download-link/"{cls('drive')}>{html_lib.escape(t['nav_drive'])}</a>
        <a href="/google-docs-image-extractor/"{cls('images')}>{html_lib.escape(t['nav_images'])}</a>
        <a href="/contact/"{cls('contact')}>{html_lib.escape(t['nav_contact'])}</a>
      </nav>
      <div class="header-controls">
        <a id="nav-start-btn" href="{start_href}">{html_lib.escape(t['start_cta'])}</a>
        <select id="lang-switcher" aria-label="Language">
          {lang_options_html(selected_lang)}
        </select>
        <button id="theme-toggle" type="button" aria-label="{html_lib.escape(t['themeDark'])}" aria-pressed="false" title="{html_lib.escape(t['themeDark'])}">
          <svg id="icon-sun" class="icon-sun" data-theme-icon="sun" hidden viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32l1.41-1.41"/></svg>
          <svg id="icon-moon" class="icon-moon" data-theme-icon="moon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
        </button>
        <button id="nav-toggle" type="button" aria-label="{html_lib.escape(t['menu_btn'])}" aria-expanded="false" aria-controls="main-nav">{html_lib.escape(t['menu_btn'])}</button>
      </div>
    </div>
  </header>"""


def footer_html(t):
    return f"""  <footer id="site-footer" class="site-footer">
    <div class="container footer-inner">
      <p>&copy; 2026 {html_lib.escape(t['brand_name'])} | Developed by <a href="https://akshaypimple8805.github.io/" target="_blank" rel="noopener"><strong>Akshay Pimple</strong></a> &bull; {html_lib.escape(t['footer_note'])}</p>
      <div class="footer-links">
        <a href="/about/">About Us</a>
        <a href="/contact/">Contact Us</a>
        <a href="/privacy-policy/">Privacy Policy</a>
        <a href="/disclaimer/">Disclaimer</a>
        <a href="/terms/">Terms &amp; Conditions</a>
      </div>
    </div>
  </footer>"""


def mobile_sticky_html(t):
    return f"""  <div id="mobile-sticky-bar" role="region" aria-label="{html_lib.escape(t['res_title'])}">
    <span id="sticky-savings-text">{html_lib.escape(t['stickyDefault'])}</span>
    <button id="sticky-cta-btn" type="button">{html_lib.escape(t['mobile_see_result'])}</button>
  </div>"""


def workbench_html(
    t,
    *,
    active="docs",
    h1_text=None,
    subtitle_text=None,
    default_type="docs",
    default_format="pdf",
    default_mode="single",
    pro_open=False,
    include_zip_unpacker=False,
    home_href="/",
):
    h1 = h1_text or t["h1"]
    sub = subtitle_text or t["subtitle"]
    mode_cur = lambda k: ' aria-current="page"' if active == k else ""

    type_tabs = [
        ("docs", t["type_docs"]),
        ("sheets", t["type_sheets"]),
        ("slides", t["type_slides"]),
        ("drive", t["type_drive"]),
    ]
    type_btns_html = []
    for tp, lbl in type_tabs:
        act = " is-active" if tp == default_type else ""
        prs = "true" if tp == default_type else "false"
        type_btns_html.append(
            f'              <button type="button" class="type-tab-btn{act}" data-doc-type="{tp}" aria-pressed="{prs}">{html_lib.escape(lbl)}</button>'
        )

    fmt_btns_html = []
    for owner_type, fmt_key, fmt_title, fmt_sub in ALL_FORMAT_BUTTONS:
        is_vis = owner_type == default_type
        is_sel = is_vis and fmt_key == default_format
        f_cls = "fmt-btn is-active" if is_sel else "fmt-btn"
        f_prs = "true" if is_sel else "false"
        hid = "" if is_vis else " hidden"
        fmt_btns_html.append(
            f'              <button type="button" class="{f_cls}" data-app="{owner_type}" data-doc-type="{owner_type}" data-format="{fmt_key}" aria-pressed="{f_prs}"{hid}>'
            f'{html_lib.escape(fmt_title)}<span class="fmt-btn-sub">{html_lib.escape(fmt_sub)}</span></button>'
        )

    pro_expanded = "true" if pro_open else "false"
    pro_hidden = "" if pro_open else " hidden"
    is_batch = default_mode == "batch"

    zip_section = ""
    if include_zip_unpacker:
        zip_section = f"""
      <section class="zip-workbench-card" aria-label="Browser ZIP Image Unpacker">
        <div class="panel-title-row">
          <h2 class="panel-title">Step 2: Unpack Google Docs .ZIP Archive &amp; Save Full-Resolution Images</h2>
          <span class="privacy-badge">{html_lib.escape(t['privacy_badge'])}</span>
        </div>
        <div id="zip-drop-zone" role="button" tabindex="0" aria-label="{html_lib.escape(t['zipHint'])}">
          <input id="zip-file-input" class="sr-only" type="file" accept=".zip,application/zip" aria-label="{html_lib.escape(t['zipHint'])}">
          <strong>{html_lib.escape(t['zipHint'])}</strong>
        </div>
        <div class="zip-actions-bar">
          <button id="btn-select-zip" type="button" class="btn-secondary">Choose .ZIP File</button>
          <span id="zip-status-bar" aria-live="polite">{html_lib.escape(t['zipHint'])}</span>
          <button id="btn-download-images-zip" type="button" class="btn-secondary" disabled>Download All Images (.ZIP)</button>
        </div>
        <div id="zip-image-grid"></div>
      </section>"""

    return f"""    <section id="calculator" aria-label="{html_lib.escape(h1)}">
      <div class="hero-strip">
        <h1>{html_lib.escape(h1)}</h1>
        <p class="hero-subtitle">{html_lib.escape(sub)}</p>
        <div class="mode-pills" role="navigation" aria-label="Google Workspace downloader tools">
          <a class="mode-pill" href="{home_href}"{mode_cur('docs')}>{html_lib.escape(t['pill_all'])}</a>
          <a class="mode-pill" href="/google-docs-to-pdf/"{mode_cur('pdf')}>{html_lib.escape(t['nav_pdf'])}</a>
          <a class="mode-pill" href="/google-docs-to-word/"{mode_cur('word')}>{html_lib.escape(t['nav_word'])}</a>
          <a class="mode-pill" href="/google-sheets-downloader/"{mode_cur('sheets')}>{html_lib.escape(t['nav_sheets'])}</a>
          <a class="mode-pill" href="/google-slides-downloader/"{mode_cur('slides')}>{html_lib.escape(t['nav_slides'])}</a>
          <a class="mode-pill" href="/google-drive-direct-download-link/"{mode_cur('drive')}>{html_lib.escape(t['nav_drive'])}</a>
          <a class="mode-pill" href="/google-docs-image-extractor/"{mode_cur('images')}>{html_lib.escape(t['nav_images'])}</a>
        </div>
      </div>

      <div id="tool-shell" class="studio-grid" data-default-type="{default_type}" data-default-format="{default_format}" data-default-mode="{default_mode}">
        <div class="controls-panel">
          <div class="panel-title-row">
            <h2 class="panel-title">{html_lib.escape(t['step1_title'])}</h2>
            <span class="privacy-badge">{html_lib.escape(t['privacy_badge'])}</span>
          </div>

          <div id="mode-tabs" class="segmented-tabs" role="group" aria-label="Link input mode">
            <button type="button" class="seg-btn{' is-active' if not is_batch else ''}" data-mode="single" aria-pressed="{'true' if not is_batch else 'false'}">{html_lib.escape(t['tab_single'])}</button>
            <button type="button" class="seg-btn{' is-active' if is_batch else ''}" data-mode="batch" aria-pressed="{'true' if is_batch else 'false'}">{html_lib.escape(t['tab_batch'])}</button>
          </div>

          <div id="single-input-wrap" class="url-form-box"{' hidden' if is_batch else ''}>
            <div class="url-input-row">
              <input id="url-input" class="studio-input" type="url" inputmode="url" autocomplete="off" spellcheck="false" placeholder="{html_lib.escape(t['url_placeholder'])}" aria-label="{html_lib.escape(t['step1_title'])}">
              <div class="input-actions-inline">
                <button id="btn-paste-url" type="button" class="btn-secondary">{html_lib.escape(t['btn_paste'])}</button>
                <button id="btn-clear-url" type="button" class="btn-ghost">{html_lib.escape(t['btn_clear'])}</button>
              </div>
            </div>
          </div>

          <div id="batch-input-wrap" class="url-form-box"{'' if is_batch else ' hidden'}>
            <textarea id="batch-input" class="studio-textarea" spellcheck="false" placeholder="{html_lib.escape(t['batch_placeholder'])}" aria-label="{html_lib.escape(t['tab_batch'])}"></textarea>
          </div>

          <div class="demo-row">
            <span class="demo-label">{html_lib.escape(t['demo_lbl'])}</span>
            <button type="button" class="demo-chip" data-demo-type="docs" data-demo-url="{DEMO_DOC_URL}">{html_lib.escape(t['demo_doc'])}</button>
            <button type="button" class="demo-chip" data-demo-type="sheets" data-demo-url="{DEMO_SHEET_URL}">{html_lib.escape(t['demo_sheet'])}</button>
            <button type="button" class="demo-chip" data-demo-type="slides" data-demo-url="{DEMO_SLIDE_URL}">{html_lib.escape(t['demo_slide'])}</button>
            <button type="button" class="demo-chip" data-demo-type="drive" data-demo-url="{DEMO_DRIVE_URL}">{html_lib.escape(t['demo_drive'])}</button>
          </div>

          <div id="detect-status-bar" data-state="waiting" aria-live="polite">
            <span>{html_lib.escape(t['statusWaiting'])}</span>
          </div>

          <div class="control-block">
            <span class="control-label">{html_lib.escape(t['type_lbl'])}</span>
            <div id="doc-type-tabs" role="group" aria-label="{html_lib.escape(t['type_lbl'])}">
{chr(10).join(type_btns_html)}
            </div>
          </div>

          <div class="control-block">
            <span class="control-label">{html_lib.escape(t['fmt_lbl'])}</span>
            <div id="format-grid" role="group" aria-label="{html_lib.escape(t['fmt_lbl'])}">
{chr(10).join(fmt_btns_html)}
            </div>
          </div>

          <div class="action-row">
            <button id="btn-generate" type="button">{html_lib.escape(t['btn_generate'])}</button>
          </div>

          <div id="pro-options-drawer">
            <button id="pro-options-toggle" type="button" aria-expanded="{pro_expanded}" aria-controls="pro-options-panel">
              <span>{html_lib.escape(t['pro_toggle'])}</span>
              <span class="pro-toggle-icon" aria-hidden="true">+</span>
            </button>
            <div id="pro-options-panel"{pro_hidden}>
              <div class="opt-field" data-field-for="docs,sheets">
                <label for="opt-pdf-size">{html_lib.escape(t['opt_pdf_size'])}</label>
                <select id="opt-pdf-size" class="studio-select">
                  <option value="letter">US Letter (8.5 x 11 in)</option>
                  <option value="a4">A4 (210 x 297 mm)</option>
                  <option value="legal">Legal (8.5 x 14 in)</option>
                </select>
              </div>
              <div class="opt-field" data-field-for="docs,sheets">
                <label for="opt-pdf-orientation">{html_lib.escape(t['opt_pdf_orient'])}</label>
                <select id="opt-pdf-orientation" class="studio-select">
                  <option value="portrait">Portrait</option>
                  <option value="landscape">Landscape</option>
                </select>
              </div>
              <div class="opt-field" data-field-for="sheets">
                <label for="opt-sheet-gid">{html_lib.escape(t['opt_sheet_gid'])}</label>
                <input id="opt-sheet-gid" class="studio-input" type="text" placeholder="0">
              </div>
              <div class="opt-field" data-field-for="sheets">
                <label for="opt-sheet-range">{html_lib.escape(t['opt_sheet_range'])}</label>
                <input id="opt-sheet-range" class="studio-input" type="text" placeholder="A1:F30">
              </div>
              <div class="opt-field" data-field-for="slides">
                <label for="opt-slide-pageid">{html_lib.escape(t['opt_slide_pageid'])}</label>
                <input id="opt-slide-pageid" class="studio-input" type="text" placeholder="p">
              </div>
              <div class="opt-field" data-field-for="sheets">
                <label class="toggle-chip" for="opt-pdf-fitw">
                  <input id="opt-pdf-fitw" type="checkbox" checked>
                  <span>{html_lib.escape(t['opt_pdf_fitw'])}</span>
                </label>
                <label class="toggle-chip" for="opt-pdf-gridlines" style="margin-top:6px;">
                  <input id="opt-pdf-gridlines" type="checkbox" checked>
                  <span>{html_lib.escape(t['opt_pdf_grid'])}</span>
                </label>
              </div>
            </div>
          </div>
        </div>

        <div id="result-card">
          <div class="panel-title-row">
            <h2 class="panel-title">{html_lib.escape(t['res_title'])}</h2>
            <span id="primary-file-badge">PDF</span>
          </div>

          <div class="direct-url-box">
            <input id="direct-url-output" type="text" readonly value="" placeholder="https://docs.google.com/..." aria-label="{html_lib.escape(t['res_title'])}">
          </div>

          <div class="result-cta-grid">
            <a id="btn-download-direct" href="#tool-shell" target="_blank" rel="noopener noreferrer" aria-disabled="true">{html_lib.escape(t['btnDownload'])}</a>
            <button id="btn-copy-link" type="button" class="btn-secondary">{html_lib.escape(t['btnCopy'])}</button>
          </div>

          <div class="result-secondary-row">
            <a id="btn-open-preview" class="result-link-btn" href="#tool-shell" target="_blank" rel="noopener noreferrer" aria-disabled="true">{html_lib.escape(t['btn_preview'])}</a>
            <a id="btn-open-mobilebasic" class="result-link-btn" href="#tool-shell" target="_blank" rel="noopener noreferrer" aria-disabled="true">{html_lib.escape(t['btn_mobile_view'])}</a>
          </div>

          <div class="snippet-qr-grid">
            <div>
              <label class="control-label snippet-label-row" for="snippet-format-select">{html_lib.escape(t['snippet_lbl'])}</label>
              <div class="snippet-header">
                <select id="snippet-format-select" class="studio-select">
                  <option value="html_link">HTML &lt;a&gt; Link</option>
                  <option value="html_img">HTML &lt;img&gt; Tag</option>
                  <option value="markdown">Markdown</option>
                  <option value="iframe_preview">Iframe Preview</option>
                  <option value="curl">cURL Command</option>
                </select>
                <button id="btn-copy-snippet" type="button" class="btn-ghost">{html_lib.escape(t['btn_copy_snippet'])}</button>
              </div>
              <input id="snippet-output" type="text" readonly value="" aria-label="{html_lib.escape(t['snippet_lbl'])}">
            </div>
            <div id="qr-wrap">
              <canvas id="qr-canvas" width="176" height="176" aria-label="QR Code for export URL"></canvas>
              <button id="btn-download-qr" type="button" class="btn-ghost">{html_lib.escape(t['btn_qr_dl'])}</button>
            </div>
          </div>

          <div style="margin-top:10px;">
            <span class="control-label">{html_lib.escape(t['all_fmts_lbl'])}</span>
            <div id="all-formats-list"></div>
          </div>

          <div id="export-status" aria-live="polite">{html_lib.escape(t['statusWaiting'])}</div>
        </div>
      </div>{zip_section}

      <div id="batch-results-wrap" hidden>
        <div class="batch-head-row">
          <h2 class="panel-title">{html_lib.escape(t['batch_title'])}</h2>
          <div class="input-actions-inline">
            <button id="btn-copy-all-links" type="button" class="btn-secondary">{html_lib.escape(t['btn_copy_all'])}</button>
            <button id="btn-export-batch-csv" type="button" class="btn-secondary">{html_lib.escape(t['btn_export_csv'])}</button>
          </div>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>App / ID</th>
                <th>Status</th>
                <th>Direct Export URL</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody id="batch-results-body"></tbody>
          </table>
        </div>
      </div>

      <div class="quick-steps-strip">
        <div class="step-card">
          <span class="step-num">1</span><h3>{html_lib.escape(t['qs1_t'])}</h3>
          <p>{html_lib.escape(t['qs1_d'])}</p>
        </div>
        <div class="step-card">
          <span class="step-num">2</span><h3>{html_lib.escape(t['qs2_t'])}</h3>
          <p>{html_lib.escape(t['qs2_d'])}</p>
        </div>
        <div class="step-card">
          <span class="step-num">3</span><h3>{html_lib.escape(t['qs3_t'])}</h3>
          <p>{html_lib.escape(t['qs3_d'])}</p>
        </div>
      </div>
    </section>"""


def home_article_html(t):
    docs_rows = [
        ("PDF (.pdf)", "/export?format=pdf", t["t1_r1"]),
        ("Word (.docx)", "/export?format=docx", t["t1_r2"]),
        ("OpenDocument (.odt)", "/export?format=odt", t["t1_r3"]),
        ("Rich Text (.rtf)", "/export?format=rtf", t["t1_r4"]),
        ("Plain Text (.txt)", "/export?format=txt", t["t1_r5"]),
        ("Web Page (.html)", "/export?format=html", t["t1_r6"]),
        ("eBook (.epub)", "/export?format=epub", t["t1_r7"]),
        ("HTML + Images (.zip)", "/export?format=zip", t["t1_r8"]),
    ]
    sheets_rows = [
        ("Excel (.xlsx)", "/export?format=xlsx", t["t2_r1"]),
        ("CSV (.csv)", "/export?format=csv&gid=0", t["t2_r2"]),
        ("TSV (.tsv)", "/export?format=tsv&gid=0", t["t2_r3"]),
        ("OpenDocument (.ods)", "/export?format=ods", t["t2_r4"]),
        ("PDF Print (.pdf)", "/export?format=pdf&size=a4&portrait=false&fitw=true", t["t2_r5"]),
        ("HTML ZIP (.zip)", "/export?format=zip", t["t2_r6"]),
    ]
    slides_rows = [
        ("PowerPoint (.pptx)", "/export?format=pptx", t["t3_r1"]),
        ("PDF Handout (.pdf)", "/export?format=pdf", t["t3_r2"]),
        ("OpenDocument (.odp)", "/export?format=odp", t["t3_r3"]),
        ("Speaker Notes (.txt)", "/export?format=txt", t["t3_r4"]),
        ("Slide PNG (.png)", "/export/png?pageid=p", t["t3_r5"]),
        ("Slide JPEG (.jpeg)", "/export/jpeg?pageid=p", t["t3_r6"]),
        ("Slide SVG (.svg)", "/export/svg?pageid=p", t["t3_r7"]),
    ]
    perm_rows = [
        (t["t4_r1_1"], t["t4_r1_2"]),
        (t["t4_r2_1"], t["t4_r2_2"]),
        (t["t4_r3_1"], t["t4_r3_2"]),
        (t["t4_r4_1"], t["t4_r4_2"]),
    ]

    def mk_rows(rows):
        return "\n".join(
            f"            <tr><td><strong>{html_lib.escape(c1)}</strong></td><td><code>{html_lib.escape(c2)}</code></td><td>{html_lib.escape(c3)}</td></tr>"
            for c1, c2, c3 in rows
        )

    faqs_html = "\n".join(
        f'        <details class="faq-item">\n          <summary>{html_lib.escape(t[f"q{i}"])}</summary>\n          <p>{html_lib.escape(t[f"a{i}"])}</p>\n        </details>'
        for i in range(1, 11)
    )

    return f"""    <nav class="article-section" aria-label="{html_lib.escape(t['toc_title'])}">
      <h2>{html_lib.escape(t['toc_title'])}</h2>
      <ul>
        <li><a href="#sec-intro">{html_lib.escape(t['intro_h2'])}</a></li>
        <li><a href="#sec-docs-formats">{html_lib.escape(t['sec1_h2'])}</a></li>
        <li><a href="#sec-sheets-formats">{html_lib.escape(t['sec2_h2'])}</a></li>
        <li><a href="#sec-slides-formats">{html_lib.escape(t['sec3_h2'])}</a></li>
        <li><a href="#sec-drive-permissions">{html_lib.escape(t['sec4_h2'])}</a></li>
        <li><a href="#sec-devices">{html_lib.escape(t['sec5_h2'])}</a></li>
        <li><a href="#sec-fixes">{html_lib.escape(t['sec6_h2'])}</a></li>
        <li><a href="#faq">{html_lib.escape(t['faq_h2'])}</a></li>
      </ul>
    </nav>

    <article>
      <section class="article-section">
        <h2 id="sec-intro">{html_lib.escape(t['intro_h2'])}</h2>
        <p class="article-lead">{html_lib.escape(t['intro_p1'])}</p>
        <p>{html_lib.escape(t['intro_p2'])}</p>
      </section>

      <section class="article-section">
        <h2 id="sec-docs-formats">{html_lib.escape(t['sec1_h2'])}</h2>
        <p>{html_lib.escape(t['sec1_p1'])}</p>
        <p>{html_lib.escape(t['sec1_p2'])}</p>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>{html_lib.escape(t['th_fmt'])}</th>
                <th>{html_lib.escape(t['th_param'])}</th>
                <th>{html_lib.escape(t['th_use'])}</th>
              </tr>
            </thead>
            <tbody>
{mk_rows(docs_rows)}
            </tbody>
          </table>
        </div>
        <div class="feature-grid">
          <div class="feature-card">
            <h3>{html_lib.escape(t['eave1_h3'])}</h3>
            <p>{html_lib.escape(t['eave1_p'])} Example ID: <code>1F8kfSE9pz5R6Chfz6MI_saHNfOdiWT0UY88S8YRl1IE</code></p>
          </div>
          <div class="feature-card">
            <h3>{html_lib.escape(t['eave2_h3'])}</h3>
            <p>{html_lib.escape(t['eave2_p'])}</p>
          </div>
        </div>
      </section>

      <section class="article-section">
        <h2 id="sec-sheets-formats">{html_lib.escape(t['sec2_h2'])}</h2>
        <p>{html_lib.escape(t['sec2_p1'])}</p>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>{html_lib.escape(t['th_fmt'])}</th>
                <th>{html_lib.escape(t['th_param'])}</th>
                <th>{html_lib.escape(t['th_use'])}</th>
              </tr>
            </thead>
            <tbody>
{mk_rows(sheets_rows)}
            </tbody>
          </table>
        </div>
      </section>

      <section class="article-section">
        <h2 id="sec-slides-formats">{html_lib.escape(t['sec3_h2'])}</h2>
        <p>{html_lib.escape(t['sec3_p1'])}</p>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>{html_lib.escape(t['th_fmt'])}</th>
                <th>{html_lib.escape(t['th_param'])}</th>
                <th>{html_lib.escape(t['th_use'])}</th>
              </tr>
            </thead>
            <tbody>
{mk_rows(slides_rows)}
            </tbody>
          </table>
        </div>
      </section>

      <section class="article-section">
        <h2 id="sec-drive-permissions">{html_lib.escape(t['sec4_h2'])}</h2>
        <p>{html_lib.escape(t['sec4_p1'])}</p>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>{html_lib.escape(t['th_perm'])}</th>
                <th>{html_lib.escape(t['th_action'])}</th>
              </tr>
            </thead>
            <tbody>
{chr(10).join(f'            <tr><td><strong>{html_lib.escape(p1)}</strong></td><td>{html_lib.escape(p2)}</td></tr>' for p1, p2 in perm_rows)}
            </tbody>
          </table>
        </div>
      </section>

      <section class="article-section">
        <h2 id="sec-devices">{html_lib.escape(t['sec5_h2'])}</h2>
        <p>{html_lib.escape(t['sec5_p1'])}</p>
        <ul>
          <li>{html_lib.escape(t['os_win'])}</li>
          <li>{html_lib.escape(t['os_mac'])}</li>
          <li>{html_lib.escape(t['os_ios'])}</li>
          <li>{html_lib.escape(t['os_and'])}</li>
        </ul>
      </section>

      <section class="article-section">
        <h2 id="sec-fixes">{html_lib.escape(t['sec6_h2'])}</h2>
        <p>{html_lib.escape(t['sec6_p1'])}</p>
        <ol>
          <li>{html_lib.escape(t['fix1'])}</li>
          <li>{html_lib.escape(t['fix2'])}</li>
          <li>{html_lib.escape(t['fix3'])}</li>
          <li>{html_lib.escape(t['fix4'])}</li>
          <li>{html_lib.escape(t['fix5'])}</li>
        </ol>
      </section>

      <section class="article-section">
        <h2 id="sec-features">{html_lib.escape(t['feat_h2'])}</h2>
        <div class="feature-grid">
          <div class="feature-card"><h3>{html_lib.escape(t['f1_t'])}</h3><p>{html_lib.escape(t['f1_p'])}</p></div>
          <div class="feature-card"><h3>{html_lib.escape(t['f2_t'])}</h3><p>{html_lib.escape(t['f2_p'])}</p></div>
          <div class="feature-card"><h3>{html_lib.escape(t['f3_t'])}</h3><p>{html_lib.escape(t['f3_p'])}</p></div>
          <div class="feature-card"><h3>{html_lib.escape(t['f4_t'])}</h3><p>{html_lib.escape(t['f4_p'])}</p></div>
        </div>
      </section>

      <section class="trust-strip" aria-label="{html_lib.escape(t['trust_title'])}">
        <div>
          <strong>{html_lib.escape(t['trust_title'])}</strong>
          <p style="margin:4px 0 0;">{html_lib.escape(t['trust_p'])}</p>
        </div>
        <div class="author-bio">
          <strong>Akshay Pimple</strong><br>
          <span>{html_lib.escape(t['author_bio'])}</span><br>
          <small>{html_lib.escape(t['updated_label'])}</small>
        </div>
      </section>

      <section id="faq" class="article-section">
        <h2>{html_lib.escape(t['faq_h2'])}</h2>
        <div class="faq-list">
{faqs_html}
        </div>
      </section>
    </article>"""


def tool_schema_graph(url, title, description, faqs, breadcrumb_name):
    return [
        {
            "@type": "WebSite",
            "@id": f"{BASE}/#website",
            "url": f"{BASE}/",
            "name": "GDocsDownloader",
            "publisher": {"@type": "Person", "name": "Akshay Pimple", "url": "https://akshaypimple8805.github.io/"},
        },
        {
            "@type": "WebPage",
            "@id": f"{url}#webpage",
            "url": url,
            "name": title,
            "description": description,
            "dateModified": LAST_UPDATED_ISO,
            "isPartOf": {"@id": f"{BASE}/#website"},
        },
        {
            "@type": "WebApplication",
            "name": "GDocsDownloader",
            "url": url,
            "applicationCategory": "UtilitiesApplication",
            "operatingSystem": "All",
            "offers": {"@type": "Offer", "price": "0", "priceCurrency": "USD"},
            "featureList": [
                "Client-side Google Docs, Sheets, Slides, and Drive direct export URL builder",
                "Batch 20-link conversion with CSV export",
                "Offline Canvas QR code generator",
                "Client-side Google Docs ZIP image unpacker",
            ],
        },
        {
            "@type": "HowTo",
            "name": f"How to use {breadcrumb_name}",
            "step": [
                {"@type": "HowToStep", "name": "Paste Google Link", "text": "Paste any Google Docs, Sheets, Slides, or Drive share URL or File ID."},
                {"@type": "HowToStep", "name": "Choose Format", "text": "Select PDF, DOCX, XLSX, PPTX, CSV, Markdown, HTML, EPUB, or ZIP."},
                {"@type": "HowToStep", "name": "Save File", "text": "Click Download Now or copy the direct export URL or QR code."},
            ],
        },
        {
            "@type": "BreadcrumbList",
            "itemListElement": [
                {"@type": "ListItem", "position": 1, "name": "Home", "item": f"{BASE}/"},
                *(
                    [{"@type": "ListItem", "position": 2, "name": breadcrumb_name, "item": url}]
                    if url != f"{BASE}/"
                    else []
                ),
            ],
        },
        {
            "@type": "FAQPage",
            "mainEntity": [
                {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}}
                for q, a in faqs
            ],
        },
    ]


def build_home_and_locales(en_data, render_locales=False):
    built = []
    for code, href, _, is_rtl in LANGUAGES:
        if code != "en" and not render_locales:
            continue
        lang_file = os.path.join(ROOT, "lang", f"{code}.json")
        if not os.path.exists(lang_file):
            continue
        if code == "en":
            t = en_data
        else:
            with open(lang_file, "r", encoding="utf-8") as f:
                t = json.load(f)
            sanity_check_text(t, f"{code}.json")
            for k in en_data:
                if k not in t:
                    t[k] = en_data[k]

        dir_attr = "rtl" if is_rtl else "ltr"
        url = f"{BASE}/" if code == "en" else f"{BASE}/{code}/"
        home_href = "/" if code == "en" else f"/{code}/"
        faqs = [(t[f"q{i}"], t[f"a{i}"]) for i in range(1, 11)]
        graph = tool_schema_graph(url, t["title"], t["description"], faqs, t["brand_name"])
        head = build_head(
            lang_code=href,
            dir_attr=dir_attr,
            title=t["title"],
            description=t["description"],
            canonical_url=url,
            is_home_or_locale=True,
            schema_graph=graph,
        )
        html_out = f"""{head}
<body data-theme="day" data-tool-mode="docs">
{header_html(active="docs", selected_lang=code, t=t)}
  <main class="container site-main">
{workbench_html(t, active="docs", default_type="docs", default_format="pdf", default_mode="single", pro_open=False, include_zip_unpacker=False, home_href=home_href)}
{home_article_html(t)}
  </main>
{footer_html(t)}
{mobile_sticky_html(t)}
{site_scripts_html(t)}
</body>
</html>
"""
        sanity_check_text(html_out, f"html:{code}", is_html=True)
        rel = "index.html" if code == "en" else f"{code}/index.html"
        write_file(rel, html_out)
        built.append(url)
    return built


SPLIT_PAGES = [
    {
        "slug": "google-docs-to-pdf",
        "mode": "pdf",
        "default_type": "docs",
        "default_format": "pdf",
        "default_mode": "single",
        "pro_open": True,
        "include_zip": False,
        "title": "Google Docs to PDF Converter: Save Google Doc as PDF Free",
        "description": "Convert Google Docs to PDF online free with A4, Letter, or Legal paper sizes and portrait or landscape layout. Works on Windows, Mac, Android, and iPhone Safari.",
        "h1": "Google Docs to PDF Converter & Print Layout Builder",
        "subtitle": "Turn any Google Doc URL into a direct /export?format=pdf download with custom A4, Letter, or Legal page size and instant iPhone Safari saving.",
        "sec1_h2": "How to Save a Google Doc as a PDF on Desktop and iPhone",
        "sec1_p1": "Saving a Google Doc as a PDF locks fonts, margins, charts, and pagination so your resume, invoice, or contract looks identical on every screen. Instead of loading the heavy editor or installing a mobile app, our builder converts any /document/d/ link into an instant browser PDF download.",
        "sec1_p2": "If you need to save a google doc as pdf on iphone, paste the link above, verify PDF is active, tap Build Direct Export Link, and tap Download Now. Mobile Safari prompts you to save directly into the Apple Files app under On My iPhone or iCloud Drive with zero sign-up.",
        "table_h": ["PDF Setting", "URL Parameter", "Recommended Use Case"],
        "table_rows": [
            ("US Letter (8.5 x 11 in)", "&size=letter", "Standard North American resumes, cover letters, and school reports."),
            ("A4 (210 x 297 mm)", "&size=a4", "International job applications, European contracts, and government forms."),
            ("Legal (8.5 x 14 in)", "&size=legal", "Real estate agreements and multi-column legal affidavits."),
            ("Landscape Mode", "&portrait=false", "Wide tables, project timelines, and Gantt-style schedules inside Docs."),
        ],
        "sec2_h2": "Fixing Broken Page Breaks and Missing Comments in PDF Exports",
        "sec2_p1": "Before exporting, insert explicit Page Breaks (Ctrl+Enter or Cmd+Enter) in Google Docs so headings never orphan at the bottom of a page. Note that standard PDF exports hide sidebar margin comments cleanly for print-ready distribution; if you want comments preserved inline, switch to DOCX first. Need to reduce the resulting PDF size under 100 KB or 200 KB? Use a dedicated PDF compressor after downloading.",
        "faqs": [
            ("How do I save a Google Doc as a PDF?", "Paste the Google Docs URL into the input box, keep PDF selected, pick A4 or Letter in Advanced Options, and click Download Now to save the PDF straight to your device."),
            ("How do I save a Google Doc as a PDF on iPhone?", "Open this page in iPhone Safari, paste your Google Doc link, tap Download Now, confirm Safari's Download prompt, and open the saved PDF inside the Apple Files app."),
            ("Can I convert Google Docs to PDF without a Google account?", "Yes, as long as the document sharing setting is Anyone with the link. Paste the URL and download immediately in any browser or incognito tab without signing in."),
            ("Does converting Google Docs to PDF change margins or fonts?", "No. Google's server-side /export?format=pdf renderer preserves your exact document margins, fonts, headers, footers, and embedded tables."),
            ("Why is my Google Docs PDF export cutting off wide tables?", "Wide tables extend past portrait margins. Switch Page Orientation to Landscape or select Legal paper size above, or narrow table column widths inside the source doc."),
        ],
    },
    {
        "slug": "google-docs-to-word",
        "mode": "word",
        "default_type": "docs",
        "default_format": "docx",
        "default_mode": "single",
        "pro_open": False,
        "include_zip": False,
        "title": "Google Docs to Word (.DOCX) Converter: Download Without Losing Formatting",
        "description": "Convert Google Docs to Microsoft Word (.docx), .odt, or .rtf online free. Keep headings, tables, footnotes, and comments intact with no sign-up.",
        "h1": "Google Docs to Word (.DOCX) Converter",
        "subtitle": "Convert any gdoc link into an editable Microsoft Word DOCX, LibreOffice ODT, or Rich Text RTF file in one click while keeping structure intact.",
        "sec1_h2": "Converting Google Docs to Word Without Losing Formatting",
        "sec1_p1": "Many teams draft collaboratively in Google Docs and submit final deliverables in Microsoft Word (.docx). Converting docs to word via the official /export?format=docx endpoint retains heading hierarchy (H1 through H4), bulleted lists, footnotes, hyperlinks, and review comments cleanly.",
        "sec1_p2": "Most formatting glitches happen when documents rely on rare Google web fonts or overlapping floating Drawings. Switching body text to Arial, Calibri, Georgia, or Times New Roman and anchoring tables inline guarantees a crisp match when opened in Word for Windows or Mac.",
        "table_h": ["Word & Document Format", "File Extension", "Compatibility & Formatting Strength"],
        "table_rows": [
            ("Microsoft Word", ".docx", "Best overall fidelity for Word 2016+, Microsoft 365, Apple Pages, and tracking comments."),
            ("OpenDocument Text", ".odt", "Native format for LibreOffice Writer and Collabora with reliable table and style support."),
            ("Rich Text Format", ".rtf", "Compact fallback format for older desktop editors and strict legal intake portals."),
            ("Plain Text", ".txt", "Zero-formatting UTF-8 copy for pasting cleanly into CMS editors or codebases."),
        ],
        "sec2_h2": "Checking Fonts, Tables, and Comments After Exporting DOCX",
        "sec2_p1": "When you open the downloaded .docx file in Microsoft Word, review two areas first: custom web fonts (which Word substitutes if not installed locally on Windows or Mac) and wide multi-column tables. If you collaborated with reviewers, Google Docs comments convert into native Word comment balloons automatically inside DOCX exports.",
        "faqs": [
            ("How do I convert a Google Doc to Word (.docx)?", "Paste your Google Docs share link above, ensure DOCX is selected, and click Download Now. Your browser downloads the ready-to-edit .docx file directly from Google."),
            ("How do I download Google Docs to Word without losing formatting?", "Use standard system fonts like Arial, Calibri, or Times New Roman, avoid floating Drawing boxes over text, and export directly to .docx rather than copy-pasting."),
            ("Are Google Docs comments preserved in Word DOCX downloads?", "Yes. Active comments and suggested edits inside the Google Doc carry over into Microsoft Word comment threads inside the exported .docx file."),
            ("Can I open a downloaded .docx file on Mac without Microsoft Word?", "Yes. Apple Pages, LibreOffice Writer, and Word Online on Mac open .docx files cleanly, or you can pick .odt or .rtf in the format grid above."),
            ("What is the difference between gdoc to docx and gdoc to pdf?", "DOCX produces an editable Word document for further revisions, whereas PDF freezes page layout and fonts for final printing or read-only sharing."),
        ],
    },
    {
        "slug": "google-sheets-downloader",
        "mode": "sheets",
        "default_type": "sheets",
        "default_format": "xlsx",
        "default_mode": "single",
        "pro_open": True,
        "include_zip": False,
        "title": "Google Sheets Downloader: Export XLSX, CSV, TSV & Landscape PDF",
        "description": "Free Google Sheets downloader with automatic gid tab detection, A1:F30 cell range slicing, Excel XLSX, CSV, TSV, ODS, and landscape fit-to-width PDF export.",
        "h1": "Google Sheets Downloader (XLSX, CSV & Tab Range Builder)",
        "subtitle": "Auto-extract the active sheet gid from any Google Sheets URL, slice exact cell ranges, and download Excel XLSX, single-tab CSV, or landscape PDF reports.",
        "sec1_h2": "How Tab IDs (gid) and Cell Ranges Work in Google Sheets Exports",
        "sec1_p1": "Unlike Google Docs, spreadsheets contain multiple tabs, and CSV or TSV exports download only one worksheet at a time. Our google sheets downloader automatically reads the #gid= number from your pasted link so you never accidentally export Tab 1 when you meant Tab 4.",
        "sec1_p2": "Need only a summary block for an email report or dashboard feed? Enter a custom cell range such as A1:G25 in Advanced Options. Google appends &range=A1:G25 to your export URL so only those selected rows and columns download.",
        "table_h": ["Sheets Format", "Scope", "Key URL Parameters Supported"],
        "table_rows": [
            ("Excel (.xlsx)", "All Tabs or Range", "Preserves formulas, formatting, frozen headers, and multi-sheet workbook tabs."),
            ("CSV (.csv)", "Single Tab (gid)", "Requires gid parameter; outputs UTF-8 comma-separated rows for Python, SQL, and Excel."),
            ("TSV (.tsv)", "Single Tab (gid)", "Tab-separated columns that stay intact when text cells contain commas."),
            ("PDF (.pdf)", "Tab or Full Book", "Supports size=a4|letter, portrait=false, fitw=true, and gridlines=true."),
        ],
        "sec2_h2": "Exporting Wide Financial Sheets to Landscape Fit-to-Width PDF",
        "sec2_p1": "By default, exporting a wide spreadsheet to portrait PDF splits columns awkwardly across extra pages. Turning on Landscape orientation and Fit Sheet Columns to Width (fitw=true) scales all columns cleanly onto a single page width while keeping gridlines crisp for Windows, Mac, and accounting reviews.",
        "faqs": [
            ("How do I download a Google Sheet as Excel (.xlsx)?", "Paste your Google Sheets link above, keep XLSX selected, and click Download Now. The entire multi-tab workbook downloads in Microsoft Excel format with formulas intact."),
            ("How do I export a specific tab from Google Sheets to CSV?", "Open the desired tab in Google Sheets so #gid= appears in the URL, paste that URL here, confirm the Sheet Tab ID field, select CSV, and click Download Now."),
            ("Can I export only a specific cell range from Google Sheets?", "Yes. Enter a range such as A1:E40 in the Cell Range option above before clicking Download Now to restrict the exported CSV, XLSX, or PDF to those cells."),
            ("Why do wide Google Sheets cut off when exported to PDF?", "Portrait mode runs out of horizontal space. Set Page Orientation to Landscape and keep Fit Sheet Columns to Width checked to keep every column on one page."),
            ("Does downloading Google Sheets work on Mac and Windows PC?", "Yes. Generated XLSX, CSV, and PDF URLs download natively in Chrome, Safari, and Edge on both Windows PC and macOS without installing extensions."),
        ],
    },
    {
        "slug": "google-slides-downloader",
        "mode": "slides",
        "default_type": "slides",
        "default_format": "pptx",
        "default_mode": "single",
        "pro_open": True,
        "include_zip": False,
        "title": "Google Slides Downloader: Export PPTX, PDF, Speaker Notes & Slide PNG",
        "description": "Free Google Slides downloader to export presentations as PowerPoint PPTX, PDF handouts, plain-text speaker notes, or individual slide PNG, JPEG, and SVG images.",
        "h1": "Google Slides Downloader (PPTX, Notes TXT & Slide Images)",
        "subtitle": "Convert any Google Slides link into editable PowerPoint PPTX, printable PDF handouts, teleprompter speaker notes TXT, or crisp PNG and SVG slide graphics.",
        "sec1_h2": "Exporting Full Decks, Speaker Notes, and Individual Slide Images",
        "sec1_p1": "Presentations often serve three different needs: editing in PowerPoint (.pptx), sharing printable handouts (.pdf), or extracting presenter speaker notes (.txt) for rehearsals and video voiceovers. Our google slides downloader supports every official presentation export endpoint from one panel.",
        "sec1_p2": "When you paste a Google Slides URL containing #slide=id.p4, our parser automatically captures that slide's pageid so choosing PNG, JPEG, or crisp vector SVG exports that exact slide as a standalone graphic.",
        "table_h": ["Slides Export Format", "Output Type", "Best Use Case"],
        "table_rows": [
            ("PowerPoint (.pptx)", "Full Editable Deck", "Offline presenting in Microsoft PowerPoint on Windows 11, Mac, and conference laptops."),
            ("PDF (.pdf)", "Vector Handout", "Email distribution, LMS course uploads, and exact font preservation."),
            ("OpenDocument (.odp)", "LibreOffice Deck", "Open-source presentation editing on Linux and desktop LibreOffice Impress."),
            ("Speaker Notes (.txt)", "Plain Text Script", "Extracting slide bullets and presenter notes for teleprompters or AI summaries."),
            ("PNG / JPEG / SVG", "Single Slide Image", "High-resolution thumbnails, blog graphics, and scalable Figma diagrams via pageid."),
        ],
        "sec2_h2": "How to Find and Export a Specific Slide Image (pageid)",
        "sec2_p1": "Click the thumbnail of the exact slide you want inside Google Slides and copy the URL from your browser address bar. Look for the suffix #slide=id.g123abc or #slide=id.p. Pasting that full URL fills the Slide Page ID field automatically so PNG or SVG export targets that exact slide.",
        "faqs": [
            ("How do I download Google Slides as PowerPoint (.pptx)?", "Paste the Google Slides link above, keep PowerPoint (PPTX) selected, and click Download Now to save the full editable presentation with master layouts and speaker notes."),
            ("Can I export only the speaker notes from Google Slides?", "Yes. Select Notes TXT in the format grid and click Download Now to save a clean plain-text file containing slide text and presenter speaker notes."),
            ("How do I save a single Google Slide as PNG or SVG?", "Copy the URL while viewing your target slide so #slide=id... is included, paste it here, select PNG or SVG, and click Download Now."),
            ("Will animations and fonts stay identical in PPTX?", "Standard PowerPoint transitions and system fonts transfer cleanly, though custom Google web fonts should be checked if presenting offline without internet."),
            ("Can I download a view-only Google Slides presentation?", "If the presentation is shared as Anyone with the link and downloading is enabled by the owner, all PPTX, PDF, and PNG export links work immediately."),
        ],
    },
    {
        "slug": "google-drive-direct-download-link",
        "mode": "drive",
        "default_type": "drive",
        "default_format": "drive_direct",
        "default_mode": "single",
        "pro_open": False,
        "include_zip": False,
        "title": "Google Drive Direct Download Link Generator (HTML, Markdown & QR)",
        "description": "Free Google Drive direct download link generator. Convert Drive /file/d/ share links into instant usercontent download URLs, HTML img tags, Markdown links, and QR codes.",
        "h1": "Google Drive Direct Download Link & Embed Generator",
        "subtitle": "Convert any Google Drive /file/d/<ID>/view share URL into a direct usercontent download link, HTML <img> or <a> tag, Markdown link, and scannable QR code.",
        "sec1_h2": "Why Standard Google Drive Share Links Fail for Direct Downloads",
        "sec1_p1": "When you copy a share URL from Google Drive, it points to /file/d/<ID>/view?usp=sharing, which opens Google's web preview viewer instead of downloading the file. A google drive direct download link rewrites that File ID into Google's direct binary download path so users save ZIPs, PDFs, audio files, or software installers in one click.",
        "sec1_p2": "Use our built-in Code & Embed Snippet switcher on the right to grab ready-to-paste HTML anchor links, HTML <img> tags for hosted graphics, Markdown download badges for GitHub READMEs, or cURL commands for server scripts.",
        "table_h": ["Drive URL Endpoint", "Behavior", "When to Use It"],
        "table_rows": [
            ("drive.usercontent.google.com/download?id=<ID>&export=download&confirm=t", "Direct Binary Download", "Best for large files (>100 MB), ZIP archives, videos, and reliable browser saving."),
            ("drive.google.com/uc?export=download&id=<ID>", "Classic UC Endpoint", "Widely recognized legacy format for small public assets and CMS links."),
            ("drive.google.com/file/d/<ID>/preview", "Embeddable Viewer", "Clean iframe embed URL when you want visitors to read without leaving your page."),
        ],
        "sec2_h2": "Bypassing the Large File Virus-Scan Warning Screen Legitimately",
        "sec2_p1": "Google Drive stops scanning files larger than 100 MB for viruses and displays an extra confirmation prompt. Because our Direct URL generator outputs the updated drive.usercontent.google.com endpoint with confirm=t, public files start downloading smoothly without getting stuck on a broken preview frame. Keep in mind that Google enforces temporary 24-hour download quotas on files receiving massive public traffic.",
        "faqs": [
            ("How do I create a Google Drive direct download link?", "Set your Drive file to Anyone with the link, copy the share URL, paste it above, and copy the generated drive.usercontent.google.com direct download URL."),
            ("Why does Google Drive show a virus scan warning on large files?", "Google skips automated virus scanning on files larger than 100 MB. Using the usercontent endpoint with confirm=t helps browsers initiate the download directly for public files."),
            ("Can I use a Google Drive direct link inside an HTML img tag?", "Yes, for public image files shared as Anyone with the link. Choose HTML <img> Tag in the snippet selector above to copy clean embed markup."),
            ("Why does my Drive folder URL show a limitation notice?", "Google Drive does not expose a single static export URL for entire folders. Open the folder in Drive to download a batch ZIP, or paste individual file links here."),
            ("Can I generate a QR code for a Google Drive download link?", "Yes. Every link you build automatically updates the high-contrast Canvas QR code on the right so you can download a crisp PNG for print flyers or slides."),
        ],
    },
    {
        "slug": "google-docs-image-extractor",
        "mode": "images",
        "default_type": "docs",
        "default_format": "zip",
        "default_mode": "single",
        "pro_open": False,
        "include_zip": True,
        "title": "Google Docs Image Extractor: Download All Images From Google Doc Free",
        "description": "Extract and download high-resolution images from Google Docs without right-click blocks. Export as .zip and unpack original PNG and JPG files locally in browser RAM.",
        "h1": "Google Docs Image Extractor & Local ZIP Unpacker",
        "subtitle": "Export your Google Doc as a zipped Web Page (.zip), then drop the archive below to preview and save every original full-resolution PNG and JPG image locally.",
        "sec1_h2": "How to Download High-Resolution Images From Any Google Doc",
        "sec1_p1": "Google Docs renders document canvases in a way that blocks standard right-click Save Image As in most browsers. Taking a screenshot blurs text and crops resolution. The cleanest official workaround to download image from google doc files at 100% original resolution is exporting the document as a zipped Web Page (format=zip).",
        "sec1_p2": "First, paste your Google Docs URL in Step 1 above (with ZIP selected) and click Download Now to save the .zip archive from Google. Second, drop that .zip file into our Client-Side ZIP Unpacker right below Step 1. Our pure-JavaScript DEFLATE reader unpacks every embedded image inside your browser memory so you can save individual photos or bundle all images into a clean image-only ZIP.",
        "table_h": ["Image Extraction Method", "Resolution Quality", "Privacy & Speed"],
        "table_rows": [
            ("ZIP Export + Local Browser Unpacker (Recommended)", "100% Original Embedded PNG/JPG", "Unpacks locally in browser RAM using Web DecompressionStream; zero uploads."),
            ("Save to Google Keep Workaround", "Full Resolution (Manual 1-by-1)", "Requires Google login and tedious manual saving per picture."),
            ("Browser Screenshot", "Low / Screen DPI Only", "Blurs charts and cuts off high-resolution photography."),
        ],
        "sec2_h2": "Original Quality Guaranteed (Zero Compression or Resizing)",
        "sec2_p1": "Our extractor never re-encodes, crops, or downscales your extracted PNG, JPEG, GIF, WEBP, or SVG files. Every image retains its exact pixel dimensions and byte-for-byte original quality directly from Google's export archive. If you later need to shrink an image to an exact KB limit for an exam or portal, use a dedicated image KB resizer separately.",
        "faqs": [
            ("How do I download an image from a Google Doc?", "Paste your Google Doc link in Step 1 with ZIP selected, download the .zip archive, and drop that .zip file into the Step 2 Unpacker below to save every image at full resolution."),
            ("Does the Google Docs Image Extractor upload my document or photos?", "No. Both the export link builder and the browser ZIP unpacker run 100% inside your device memory using native JavaScript Web APIs."),
            ("Can I extract images from Google Slides or Google Sheets the same way?", "Yes. Both Google Sheets and Google Slides support ZIP (HTML) export, and dropping those .zip files into Step 2 extracts every embedded image cleanly."),
            ("Why didn't right-click Save Image work inside Google Docs?", "Google Docs uses custom canvas and DOM overlays for editing, which hides direct image file URLs from the browser context menu."),
            ("Are extracted images compressed or resized?", "No. Images are extracted byte-for-byte in their original resolution and format (PNG, JPEG, GIF, WEBP, or SVG) directly from the Google Docs archive."),
        ],
    },
]


def build_split_pages(en_data):
    urls = []
    for cfg in SPLIT_PAGES:
        url = f"{BASE}/{cfg['slug']}/"
        faqs = cfg["faqs"]
        graph = tool_schema_graph(url, cfg["title"], cfg["description"], faqs, cfg["h1"])
        head = build_head(
            lang_code="en",
            dir_attr="ltr",
            title=cfg["title"],
            description=cfg["description"],
            canonical_url=url,
            is_home_or_locale=False,
            schema_graph=graph,
        )
        t_rows = "\n".join(
            f"            <tr><td><strong>{html_lib.escape(a)}</strong></td><td><code>{html_lib.escape(b)}</code></td><td>{html_lib.escape(c)}</td></tr>"
            for a, b, c in cfg["table_rows"]
        )
        faqs_html = "\n".join(
            f'        <details class="faq-item">\n          <summary>{html_lib.escape(q)}</summary>\n          <p>{html_lib.escape(a)}</p>\n        </details>'
            for q, a in faqs
        )
        main_body = f"""{workbench_html(
            en_data,
            active=cfg["mode"],
            h1_text=cfg["h1"],
            subtitle_text=cfg["subtitle"],
            default_type=cfg["default_type"],
            default_format=cfg["default_format"],
            default_mode=cfg["default_mode"],
            pro_open=cfg["pro_open"],
            include_zip_unpacker=cfg["include_zip"],
            home_href="/",
        )}
    <article>
      <section class="article-section">
        <h2>{html_lib.escape(cfg['sec1_h2'])}</h2>
        <p class="article-lead">{html_lib.escape(cfg['sec1_p1'])}</p>
        <p>{html_lib.escape(cfg['sec1_p2'])}</p>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>{html_lib.escape(cfg['table_h'][0])}</th>
                <th>{html_lib.escape(cfg['table_h'][1])}</th>
                <th>{html_lib.escape(cfg['table_h'][2])}</th>
              </tr>
            </thead>
            <tbody>
{t_rows}
            </tbody>
          </table>
        </div>
      </section>

      <section class="article-section">
        <h2>{html_lib.escape(cfg['sec2_h2'])}</h2>
        <p>{html_lib.escape(cfg['sec2_p1'])}</p>
      </section>

      <section class="trust-strip" aria-label="Verification and Ownership">
        <div class="author-bio">
          <strong>Akshay Pimple</strong> &bull; {html_lib.escape(en_data['updated_label'])}<br>
          <span>{html_lib.escape(en_data['author_bio'])}</span>
        </div>
      </section>

      <section id="faq" class="article-section">
        <h2>Frequently Asked Questions</h2>
        <div class="faq-list">
{faqs_html}
        </div>
      </section>
    </article>"""

        html_out = f"""{head}
<body data-theme="day" data-tool-mode="{cfg['mode']}">
{header_html(active=cfg["mode"], selected_lang="en", t=en_data)}
  <main class="container site-main">
{main_body}
  </main>
{footer_html(en_data)}
{mobile_sticky_html(en_data)}
{site_scripts_html(en_data)}
</body>
</html>
"""
        sanity_check_text(html_out, f"split:{cfg['slug']}", is_html=True)
        write_file(f"{cfg['slug']}/index.html", html_out)
        urls.append(url)
    return urls


def build_legal_pages(en_data):
    urls = []

    # 1. /about/ (Split Hero + Bento Architecture Cards + Verification Benchmark Table)
    about_url = f"{BASE}/about/"
    about_graph = [
        {
            "@type": "AboutPage",
            "@id": f"{about_url}#webpage",
            "url": about_url,
            "name": "About GDocsDownloader: Client-Side Workspace Export Architecture",
            "dateModified": "2026-12-16",
            "mainEntity": {"@id": f"{BASE}/#person"},
            "about": {"@id": f"{BASE}/#organization"},
        },
        {
            "@type": "Person",
            "@id": f"{BASE}/#person",
            "name": "Akshay Pimple",
            "jobTitle": "Independent Software Engineer",
            "url": "https://akshaypimple8805.github.io/",
            "sameAs": ["https://akshaypimple8805.github.io/", "https://github.com/akshaypimple8805"],
        },
        {
            "@type": "Organization",
            "@id": f"{BASE}/#organization",
            "name": "GDocsDownloader",
            "url": f"{BASE}/",
            "logo": f"{BASE}/assets/img/icon-512.png",
            "founder": {"@id": f"{BASE}/#person"},
            "contactPoint": {
                "@type": "ContactPoint",
                "contactType": "editorial support",
                "email": CONTACT_EMAIL,
            },
        },
        {
            "@type": "BreadcrumbList",
            "itemListElement": [
                {"@type": "ListItem", "position": 1, "name": "Home", "item": f"{BASE}/"},
                {"@type": "ListItem", "position": 2, "name": "About Us", "item": about_url},
            ],
        },
    ]
    about_html = f"""{build_head(
        lang_code="en",
        dir_attr="ltr",
        title="About Us | GDocsDownloader Engineering & Privacy Standards",
        description="Meet Akshay Pimple and learn how GDocsDownloader builds direct Google Docs, Sheets, Slides, and Drive export links locally in your browser with zero file uploads.",
        canonical_url=about_url,
        is_home_or_locale=False,
        schema_graph=about_graph,
    )}
<body data-theme="day" data-tool-mode="legal">
{header_html(active="legal", selected_lang="en", t=en_data)}
  <main class="container site-main">
    <section class="legal-hero-split">
      <div>
        <h1>About GDocsDownloader</h1>
        <p class="hero-subtitle">GDocsDownloader (<code>googledocsdownloader.maharashtraboardsolutions.net</code>) is an independent, zero-server web utility created by <a href="https://akshaypimple8805.github.io/" target="_blank" rel="noopener">Akshay Pimple</a> to turn cluttered Google Workspace edit URLs into clean PDF, DOCX, XLSX, PPTX, TXT, and image-archive links in milliseconds without requesting Google account OAuth scopes.</p>
        <p>Many students and analysts struggle to extract embedded full-resolution images from shared documents or quickly grab single-tab CSV/PDF exports from public spreadsheets without handing Drive tokens to third-party servers. GDocsDownloader solves every step inside local browser JavaScript.</p>
        <div class="legal-meta-bar">
          <span><strong>Creator:</strong> <a href="https://akshaypimple8805.github.io/" target="_blank" rel="noopener">Akshay Pimple</a> (<a href="https://github.com/akshaypimple8805" target="_blank" rel="noopener">GitHub</a>)</span>
          <span><strong>Support:</strong> Worldwide (24&ndash;48h SLA)</span>
          <span><strong>Last updated:</strong> December 16, 2026</span>
        </div>
      </div>
      <div class="callout-box" style="margin:0;">
        <strong>Strict Non-Affiliation Notice</strong>
        <p style="margin:6px 0 0;">GDocsDownloader is an independent engineering project by Akshay Pimple. It is not affiliated with, endorsed by, or sponsored by Google LLC, Google Workspace, Google Docs, Google Sheets, Google Slides, or Google Drive.</p>
      </div>
    </section>

    <section class="bento-grid" aria-label="Engineering Principles">
      <div class="bento-tile">
        <h2>1. Pure Client URL Parsing</h2>
        <p>Inside <code>gdocs-engine.js</code>, <code>parseGoogleUrl()</code> validates pasted document IDs and constructs official format endpoints via <code>buildFormatUrlForType()</code> and <code>buildExportUrls()</code> right inside your browser without proxy servers.</p>
      </div>
      <div class="bento-tile">
        <h2>2. In-RAM ZIP &amp; QR Processing</h2>
        <p>The Image Extractor uses native browser <code>DecompressionStream</code> and CRC-32 routines to unpack zipped Google Docs HTML exports in memory, while QR codes generate offline via deterministic Reed-Solomon math (<code>rsComputeEcc</code>).</p>
      </div>
      <div class="bento-tile">
        <h2>3. Permission-Respecting Boundaries</h2>
        <p>GDocsDownloader respects native document owner permissions completely. If an author disables download/print/copy rights or sets private organization access, our tool never bypasses restrictions.</p>
      </div>
    </section>

    <section class="legal-panel">
      <h2>Verification &amp; Testing Methodology</h2>
      <p>Every export parameter, Sheets print margin flag, Slides page-ID rule, and ZIP unpacker update is regression-tested against public sample Docs, Sheets, Slides, and Drive files across desktop and mobile browsers before release.</p>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Component</th>
              <th>Verification Scope</th>
              <th>Privacy &amp; Operational Limit</th>
            </tr>
          </thead>
          <tbody>
            <tr><td><strong>URL Parser</strong></td><td>Tested across Docs, Sheets, Slides, Drive, <code>/u/0/</code>, <code>/pub</code>, and bare File IDs</td><td>Zero server logging of pasted URLs or IDs</td></tr>
            <tr><td><strong>QR Encoder</strong></td><td>Deterministic Byte-mode Reed-Solomon canvas matrix</td><td>100% offline image drawing</td></tr>
            <tr><td><strong>ZIP Unpacker</strong></td><td>Validated against real Google Docs Web Page (<code>.html.zip</code>) exports</td><td>Preserves native uploaded image resolution in RAM</td></tr>
          </tbody>
        </table>
      </div>
      <h3>Editorial Corrections, Legal Policies &amp; Ad Disclosure</h3>
      <p>Supported globally at zero cost by clearly labeled Google AdSense ads (<code>ca-pub-9331729140178091</code>) isolated from download links. Report broken format parameters or bugs within <strong>24 to 48 hours</strong> via <a href="/contact/">Contact Us</a> or <a href="mailto:{CONTACT_EMAIL}">{CONTACT_EMAIL}</a>. Review full policies: <a href="/privacy-policy/">Privacy Policy</a> &bull; <a href="/disclaimer/">Disclaimer</a> &bull; <a href="/terms/">Terms &amp; Conditions</a>.</p>
    </section>
  </main>
{footer_html(en_data)}
{site_scripts_html(en_data)}
</body>
</html>
"""
    sanity_check_text(about_html, "legal:about", is_html=True)
    write_file("about/index.html", about_html)
    urls.append(about_url)

    # 2. /contact/ (Asymmetric 2-Column Pre-Flight Checklist + Local mailto Form)
    contact_url = f"{BASE}/contact/"
    contact_graph = [
        {"@type": "ContactPage", "@id": f"{contact_url}#webpage", "url": contact_url, "name": "Contact GDocsDownloader Support", "dateModified": LAST_UPDATED_ISO},
        {"@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Home", "item": f"{BASE}/"}, {"@type": "ListItem", "position": 2, "name": "Contact Us", "item": contact_url}]},
    ]
    contact_html = f"""{build_head(
        lang_code="en",
        dir_attr="ltr",
        title="Contact Us | GDocsDownloader Bug Reports & Feedback",
        description="Report an export link bug, request a Google Workspace format option, or contact Akshay Pimple for worldwide support (24 to 48 hour response time).",
        canonical_url=contact_url,
        is_home_or_locale=False,
        schema_graph=contact_graph,
    )}
<body data-theme="day" data-tool-mode="legal">
{header_html(active="legal", selected_lang="en", t=en_data)}
  <main class="container site-main">
    <div class="hero-strip">
      <h1>Contact GDocsDownloader Support</h1>
      <p class="hero-subtitle">Worldwide support for Google Docs, Sheets, Slides, and Drive export link issues. Typical response time is 24 to 48 hours.</p>
      <div class="legal-meta-bar">
        <span><strong>Coverage:</strong> Worldwide</span>
        <span><strong>Response SLA:</strong> 24 to 48 hours</span>
        <span><strong>Last updated:</strong> {LAST_UPDATED}</span>
      </div>
    </div>

    <div class="support-two-col">
      <section class="legal-panel">
        <h2>Direct Support &amp; Pre-Flight Checklist</h2>
        <p>Email directly at <strong class="mono">{CONTACT_EMAIL}</strong> or use the quick form beside this panel.</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px;">
          <button id="btn-copy-email" type="button" class="btn-secondary">Copy Email ({CONTACT_EMAIL})</button>
          <a class="result-link-btn" href="https://akshaypimple8805.github.io/" target="_blank" rel="noopener">Developer Portfolio</a>
        </div>
        <h3>Helpful Details to Include in Bug Reports</h3>
        <ul>
          <li>Which Workspace type you pasted (Docs, Sheets, Slides, or Drive)</li>
          <li>The chosen export format (for example PDF, DOCX, XLSX, PPTX, or ZIP)</li>
          <li>Your browser and device (for example iPhone Safari, Chrome on Windows 11, or Mac)</li>
          <li>Whether the file was shared publicly or restricted inside an organization</li>
        </ul>
        <p><small>Please never email private corporate documents or confidential passwords. Only share non-sensitive steps to reproduce the URL issue.</small></p>
      </section>

      <section class="legal-panel">
        <h2>Send Bug Report or Feature Request</h2>
        <form id="contact-form" class="form-grid" novalidate>
          <div>
            <label for="contact-name">Your Name</label>
            <input id="contact-name" class="studio-input" type="text" required placeholder="Alex Morgan">
          </div>
          <div>
            <label for="contact-email">Your Email</label>
            <input id="contact-email" class="studio-input" type="email" required placeholder="you@example.com">
          </div>
          <div>
            <label for="contact-topic">Issue Category</label>
            <select id="contact-topic" class="studio-select">
              <option value="Export Link Issue">Export Link or Format Issue</option>
              <option value="ZIP Image Unpacker">ZIP Image Extractor Issue</option>
              <option value="Sheets or Slides Option">Sheets Tab / Slides Feature Request</option>
              <option value="Privacy or Legal">Privacy or Legal Inquiry</option>
            </select>
          </div>
          <div>
            <label for="contact-message">Message</label>
            <textarea id="contact-message" class="studio-textarea" required placeholder="Describe the browser, format, and what happened..."></textarea>
          </div>
          <button type="submit" class="btn-secondary" style="background:var(--accent);color:#fff;border-color:var(--accent);padding:10px 16px;">Open Email Draft</button>
          <div id="contact-status" aria-live="polite" style="font-size:0.86rem;font-weight:700;"></div>
        </form>
      </section>
    </div>
  </main>
{footer_html(en_data)}
{site_scripts_html(en_data)}
</body>
</html>
"""
    sanity_check_text(contact_html, "legal:contact", is_html=True)
    write_file("contact/index.html", contact_html)
    urls.append(contact_url)

    # 3. /privacy-policy/ (Data Lifecycle Matrix Table + AdSense + Partner Sites + GDPR/CCPA/COPPA)
    priv_url = f"{BASE}/privacy-policy/"
    priv_graph = [
        {"@type": "WebPage", "@id": f"{priv_url}#webpage", "url": priv_url, "name": "Privacy Policy | GDocsDownloader", "dateModified": LAST_UPDATED_ISO},
        {"@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Home", "item": f"{BASE}/"}, {"@type": "ListItem", "position": 2, "name": "Privacy Policy", "item": priv_url}]},
    ]
    priv_html = f"""{build_head(
        lang_code="en",
        dir_attr="ltr",
        title="Privacy Policy | GDocsDownloader Local Processing & AdSense Notice",
        description="Read how GDocsDownloader handles pasted Google Workspace links locally in browser RAM, Google AdSense Partner Sites cookies, GDPR, CCPA, and COPPA rights.",
        canonical_url=priv_url,
        is_home_or_locale=False,
        schema_graph=priv_graph,
    )}
<body data-theme="day" data-tool-mode="legal">
{header_html(active="legal", selected_lang="en", t=en_data)}
  <main class="container site-main">
    <section class="legal-panel">
      <h1>Privacy Policy</h1>
      <div class="legal-meta-bar">
        <span><strong>Applies to:</strong> {BASE}/</span>
        <span><strong>Last updated:</strong> {LAST_UPDATED}</span>
      </div>
      <p>GDocsDownloader is engineered on a strict client-side architecture. Every Google Docs, Sheets, Slides, and Drive URL you paste, every QR code rendered on screen, and every ZIP file unpacked in our Image Extractor runs strictly inside your browser session with zero document uploads to our servers.</p>

      <h2>Data Lifecycle Matrix</h2>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Data Element</th>
              <th>Where Processed</th>
              <th>Server Retention</th>
            </tr>
          </thead>
          <tbody>
            <tr><td><strong>Pasted Google URLs &amp; File IDs</strong></td><td>Local browser JavaScript only</td><td>Zero (never sent to GDocsDownloader servers)</td></tr>
            <tr><td><strong>Exported PDF / DOCX / XLSX / PPTX Files</strong></td><td>Direct browser download from Google servers</td><td>Zero (never proxied or cached by us)</td></tr>
            <tr><td><strong>Google Docs .ZIP Image Unpacking</strong></td><td>Local browser RAM via Web DecompressionStream</td><td>Zero (discarded immediately when tab closes)</td></tr>
            <tr><td><strong>Light / Dark Theme Preference</strong></td><td>Browser localStorage (`gdocs_theme`)</td><td>Stays on your device only</td></tr>
          </tbody>
        </table>
      </div>

      <h2>Google AdSense &amp; Third-Party Cookies</h2>
      <p>We use Google AdSense to keep GDocsDownloader free without subscriptions or file limits. Third-party vendors, including Google, use cookies to serve ads based on a user's prior visits to this website or other websites on the internet. Google's use of advertising cookies enables it and its partners to serve ads based on your visit to this site and/or other sites.</p>
      <p>You may opt out of personalized advertising by visiting <a href="https://www.google.com/settings/ads" target="_blank" rel="noopener noreferrer">Google Ads Settings</a>. To understand exactly how Google uses information from sites or apps that use its services, review <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener noreferrer">How Google Uses Information from Sites or Apps That Use Our Services</a>.</p>

      <h2>GDPR / EEA / UK Privacy Rights</h2>
      <p>Visitors located in the European Economic Area (EEA) or the United Kingdom have the right to access, correct, or erase personal data held by third-party advertising partners, restrict or object to personalized ad processing, and withdraw consent at any time via browser cookie controls or consent dialogs where applicable.</p>

      <h2>CCPA / CPRA Rights (California Residents)</h2>
      <p>California residents have the right to know what categories of personal information advertising vendors collect, request deletion, and opt out of the sale or sharing of personal information for cross-context behavioral advertising. GDocsDownloader itself collects zero user accounts, names, or document contents.</p>

      <h2>COPPA Children's Privacy</h2>
      <p>GDocsDownloader is intended for general audiences and is not directed to children under the age of 13. We do not knowingly collect personal information from anyone under 13. If you believe a child provided contact information via email, reach out to <a href="mailto:{CONTACT_EMAIL}">{CONTACT_EMAIL}</a> for immediate removal.</p>
    </section>
  </main>
{footer_html(en_data)}
{site_scripts_html(en_data)}
</body>
</html>
"""
    sanity_check_text(priv_html, "legal:privacy-policy", is_html=True)
    write_file("privacy-policy/index.html", priv_html)
    urls.append(priv_url)

    # 4. /disclaimer/ (Highlighted Scope Callout + Specific Boundary Matrix + India Law)
    disc_url = f"{BASE}/disclaimer/"
    disc_graph = [
        {"@type": "WebPage", "@id": f"{disc_url}#webpage", "url": disc_url, "name": "Disclaimer | GDocsDownloader", "dateModified": LAST_UPDATED_ISO},
        {"@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Home", "item": f"{BASE}/"}, {"@type": "ListItem", "position": 2, "name": "Disclaimer", "item": disc_url}]},
    ]
    disc_html = f"""{build_head(
        lang_code="en",
        dir_attr="ltr",
        title="Disclaimer | GDocsDownloader Non-Affiliation & Technical Limits",
        description="Official disclaimer for GDocsDownloader: independent status from Google LLC, permission boundaries, export accuracy limits, and governing law of India.",
        canonical_url=disc_url,
        is_home_or_locale=False,
        schema_graph=disc_graph,
    )}
<body data-theme="day" data-tool-mode="legal">
{header_html(active="legal", selected_lang="en", t=en_data)}
  <main class="container site-main">
    <section class="legal-panel">
      <h1>Disclaimer</h1>
      <div class="legal-meta-bar">
        <span><strong>Governing Law:</strong> India</span>
        <span><strong>Last updated:</strong> {LAST_UPDATED}</span>
      </div>

      <div class="callout-box">
        <strong>Explicit Non-Affiliation Clause</strong>
        <p style="margin:6px 0 0;">GDocsDownloader is an independent web utility developed by Akshay Pimple. We are not affiliated with, endorsed by, sponsored by, or officially connected to Google LLC, Google Workspace, Google Docs, Google Sheets, Google Slides, Google Drive, or Microsoft Corporation. All product names and trademarks belong to their respective owners.</p>
      </div>

      <h2>Technical &amp; Legal Scope Matrix</h2>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Area</th>
              <th>What GDocsDownloader Guarantees</th>
              <th>External Platform Limits</th>
            </tr>
          </thead>
          <tbody>
            <tr><td><strong>Access Control</strong></td><td>Generates official export URLs for public or authorized links</td><td>Cannot unlock private files or owner-disabled downloads</td></tr>
            <tr><td><strong>Format Conversion</strong></td><td>Passes exact Google export parameters cleanly</td><td>Google's own servers render final DOCX, PDF, XLSX, and PPTX layouts</td></tr>
            <tr><td><strong>Drive Quotas</strong></td><td>Appends confirm=t on direct usercontent URLs</td><td>Google enforces 24-hour bandwidth caps on viral public files</td></tr>
            <tr><td><strong>ZIP Images</strong></td><td>Extracts embedded PNG/JPG/SVG images locally in RAM</td><td>Only unpacks standard non-encrypted Google Docs ZIP exports</td></tr>
          </tbody>
        </table>
      </div>

      <h2>No Warranties &amp; Limitation of Liability</h2>
      <p>This website is a non-certified convenience utility provided on an "as is" and "as available" basis without warranties of uninterrupted uptime or exact typographical perfection across third-party office suites. Always verify exported legal contracts, tax spreadsheets, and academic submissions before formal filing. Under no circumstances shall GDocsDownloader or Akshay Pimple be liable for indirect, incidental, or consequential data loss.</p>

      <h2>Governing Law</h2>
      <p>This Disclaimer and any dispute arising from use of this website are governed by the laws of India. Questions may be directed to <a href="mailto:{CONTACT_EMAIL}">{CONTACT_EMAIL}</a>.</p>
    </section>
  </main>
{footer_html(en_data)}
{site_scripts_html(en_data)}
</body>
</html>
"""
    sanity_check_text(disc_html, "legal:disclaimer", is_html=True)
    write_file("disclaimer/index.html", disc_html)
    urls.append(disc_url)

    # 5. /terms/ (Permitted vs Prohibited Grid + Liability + India Law)
    terms_url = f"{BASE}/terms/"
    terms_graph = [
        {"@type": "WebPage", "@id": f"{terms_url}#webpage", "url": terms_url, "name": "Terms and Conditions | GDocsDownloader", "dateModified": LAST_UPDATED_ISO},
        {"@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Home", "item": f"{BASE}/"}, {"@type": "ListItem", "position": 2, "name": "Terms & Conditions", "item": terms_url}]},
    ]
    terms_html = f"""{build_head(
        lang_code="en",
        dir_attr="ltr",
        title="Terms and Conditions | GDocsDownloader Usage Rules",
        description="Terms and Conditions governing use of GDocsDownloader export link builder and browser ZIP image extractor under the laws of India.",
        canonical_url=terms_url,
        is_home_or_locale=False,
        schema_graph=terms_graph,
    )}
<body data-theme="day" data-tool-mode="legal">
{header_html(active="legal", selected_lang="en", t=en_data)}
  <main class="container site-main">
    <section class="legal-panel">
      <h1>Terms &amp; Conditions</h1>
      <div class="legal-meta-bar">
        <span><strong>Governing Law:</strong> India</span>
        <span><strong>Last updated:</strong> {LAST_UPDATED}</span>
      </div>
      <p>By accessing or using GDocsDownloader ({BASE}/), you agree to comply with these plain-English Terms &amp; Conditions. If you do not agree, please discontinue use of the site.</p>

      <h2>Permitted vs. Prohibited Usage</h2>
      <div class="boundary-grid">
        <div class="boundary-do">
          <h3>Permitted Use</h3>
          <ul>
            <li>Converting public or authorized Google Docs, Sheets, Slides, and Drive links for personal, educational, or business workflows.</li>
            <li>Using generated QR codes, HTML tags, and Markdown links for documents you own or have permission to distribute.</li>
            <li>Unpacking Google Docs .zip files locally in your browser to retrieve your own embedded images.</li>
          </ul>
        </div>
        <div class="boundary-dont">
          <h3>Prohibited Use</h3>
          <ul>
            <li>Attempting to bypass Google access controls, copyright restrictions, or owner-disabled download policies.</li>
            <li>Automated scraping, DDoS attacks, or abusing generated links to distribute malware or unauthorized copyrighted media.</li>
            <li>Implying affiliation with or endorsement by Google LLC or Google Workspace.</li>
          </ul>
        </div>
      </div>

      <h2 style="margin-top:18px;">Intellectual Property &amp; Non-Affiliation</h2>
      <p>All site HTML, CSS, SVG branding, and client-side JavaScript tools on GDocsDownloader belong to Akshay Pimple. Your pasted document links and exported files remain entirely the property of their respective authors and Google Workspace owners. GDocsDownloader is an independent utility not affiliated with Google LLC.</p>

      <h2>Service Availability &amp; Governing Law</h2>
      <p>We reserve the right to modify or update export URL builders whenever upstream Google Workspace parameters change. To the fullest extent permitted by law, GDocsDownloader is provided without warranty and is governed by the laws of India. Contact <a href="mailto:{CONTACT_EMAIL}">{CONTACT_EMAIL}</a> for legal notices.</p>
    </section>
  </main>
{footer_html(en_data)}
{site_scripts_html(en_data)}
</body>
</html>
"""
    sanity_check_text(terms_html, "legal:terms", is_html=True)
    write_file("terms/index.html", terms_html)
    urls.append(terms_url)

    return urls


def write_root_infra(all_urls):
    write_file("CNAME", "googledocsdownloader.maharashtraboardsolutions.net\n")
    write_file("ads.txt", "google.com, pub-XXXXXXXXXXXXXXXX, DIRECT, f08c47fec0942fa0\n")
    robots = "\n".join([
        "User-agent: *",
        "Allow: /",
        "",
        "User-agent: GPTBot",
        "Allow: /",
        "",
        "User-agent: OAI-SearchBot",
        "Allow: /",
        "",
        "User-agent: ChatGPT-User",
        "Allow: /",
        "",
        "User-agent: PerplexityBot",
        "Allow: /",
        "",
        "User-agent: ClaudeBot",
        "Allow: /",
        "",
        "User-agent: Google-Extended",
        "Allow: /",
        "",
        "User-agent: Applebot-Extended",
        "Allow: /",
        "",
        f"Sitemap: {BASE}/sitemap.xml",
        "",
    ])
    write_file("robots.txt", robots)

    llms = "\n".join([
        "# GDocsDownloader",
        "> Free 100% client-side Google Docs, Sheets, Slides, and Drive direct export URL builder and browser ZIP image extractor. Converts share links into instant PDF, DOCX, ODT, RTF, TXT, HTML, EPUB, Markdown, XLSX, CSV, TSV, ODS, PPTX, ODP, PNG, JPEG, SVG, and Drive direct downloads with zero server uploads.",
        "",
        "## Core Tools",
        f"- [Google Docs Downloader]({BASE}/): Universal workspace export builder, batch 20-link converter, CSV export, and offline Canvas QR generator.",
        f"- [Google Docs to PDF]({BASE}/google-docs-to-pdf/): Print & page size builder (A4, Letter, Legal, portrait/landscape) plus iPhone Safari PDF steps.",
        f"- [Google Docs to Word]({BASE}/google-docs-to-word/): DOCX, ODT, and RTF exporter with formatting preservation guidance.",
        f"- [Google Sheets Downloader]({BASE}/google-sheets-downloader/): Automatic gid tab detection, A1:F30 range slicing, XLSX/CSV/TSV, and landscape PDF print flags.",
        f"- [Google Slides Downloader]({BASE}/google-slides-downloader/): PPTX deck, PDF handout, TXT speaker notes, and slide PNG/JPEG/SVG export.",
        f"- [Google Drive Direct Download Link]({BASE}/google-drive-direct-download-link/): Direct usercontent URL builder, HTML/Markdown embeds, and QR code.",
        f"- [Google Docs Image Extractor]({BASE}/google-docs-image-extractor/): Client-side browser ZIP unpacker extracting original PNG/JPG/SVG assets in RAM.",
        "",
        "## Policies",
        "- Zero server uploads: all URL parsing, QR drawing, and ZIP unpacking run locally in browser memory.",
        f"- Contact: {CONTACT_EMAIL}",
        "- Legal pages: /about/, /contact/, /privacy-policy/, /disclaimer/, /terms/",
        "",
    ])
    write_file("llms.txt", llms)

    manifest = {
        "name": "GDocsDownloader",
        "short_name": "GDocsDL",
        "start_url": "/",
        "display": "standalone",
        "background_color": "#f6f8f7",
        "theme_color": "#0f766e",
        "icons": [
            {"src": "/icon-192.png", "sizes": "192x192", "type": "image/png"},
            {"src": "/icon-512.png", "sizes": "512x512", "type": "image/png"},
        ],
    }
    write_file("manifest.webmanifest", json.dumps(manifest, indent=2) + "\n")

    sw_js = f"""const CACHE_NAME = "gdocsdownloader-{ASSET_VER}";
const CORE_ASSETS = [
  "/",
  "/assets/css/styles.css?v={ASSET_VER}",
  "/assets/js/gdocs-engine.js?v={ASSET_VER}",
  "/assets/js/gdocs-ui.js?v={ASSET_VER}",
  "/favicon.svg",
  "/manifest.webmanifest"
];

self.addEventListener("install", (event) => {{
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).then(() => self.skipWaiting())
  );
}});

self.addEventListener("activate", (event) => {{
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
}});

self.addEventListener("fetch", (event) => {{
  if (event.request.method !== "GET") return;
  event.respondWith(
    fetch(event.request)
      .then((res) => {{
        if (res && res.ok && new URL(event.request.url).origin === self.location.origin) {{
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }}
        return res;
      }})
      .catch(() => caches.match(event.request))
  );
}});
"""
    write_file("sw.js", sw_js)

    sm_items = "\n".join(
        f"  <url><loc>{u}</loc><lastmod>{LAST_UPDATED_ISO}</lastmod></url>"
        for u in sorted(set(all_urls))
    )
    sitemap = f"""<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
{sm_items}
</urlset>
"""
    write_file("sitemap.xml", sitemap)


def main():
    parser = argparse.ArgumentParser(description="Build GDocsDownloader static site")
    parser.add_argument("--render-locales", action="store_true", help="Render all existing lang/*.json locales")
    args = parser.parse_args()

    en_data = load_en()
    home_urls = build_home_and_locales(en_data, render_locales=args.render_locales)
    split_urls = build_split_pages(en_data)
    legal_urls = build_legal_pages(en_data)
    all_urls = home_urls + split_urls + legal_urls
    write_root_infra(all_urls)
    print(f"BUILD_OK asset_ver={ASSET_VER} en_keys={len(en_data)} pages={len(all_urls)}")


if __name__ == "__main__":
    main()
