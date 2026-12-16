/*!
 * GDocsDownloader - Pure Vanilla JS UI Controller
 * Wires global shell (#theme-toggle, #nav-toggle, #nav-start-btn, #lang-switcher,
 * #mobile-sticky-bar, #contact-form, #btn-copy-email), 100% #i18n-data localized strings,
 * instant Google Workspace URL parser, batch exporter, live QR Canvas renderer,
 * and client-side Google Docs .zip image unpacker.
 */
(function () {
  'use strict';

  var THEME_KEY = 'gdocs_theme_v1';
  var MAX_BATCH_URLS = 20;

  var I18N = {};
  try {
    var i18nEl = document.getElementById('i18n-data');
    if (i18nEl && i18nEl.textContent) {
      var parsedJson = JSON.parse(i18nEl.textContent);
      if (parsedJson && typeof parsedJson === 'object') {
        I18N = parsedJson;
      }
    }
  } catch (e) {
    I18N = {};
  }

  function tx(key, fallback) {
    if (I18N && typeof I18N[key] === 'string' && I18N[key]) {
      return I18N[key];
    }
    if (I18N && I18N.ui && typeof I18N.ui[key] === 'string' && I18N.ui[key]) {
      return I18N.ui[key];
    }
    return fallback != null ? String(fallback) : '';
  }

  function txFmt(key, fallback, vars) {
    var str = tx(key, fallback);
    if (!vars) return str;
    Object.keys(vars).forEach(function (k) {
      str = str.split('{' + k + '}').join(String(vars[k]));
    });
    return str;
  }

  function $(id) {
    return document.getElementById(id);
  }

  function qs(root, sel) {
    return root ? root.querySelector(sel) : null;
  }

  function qsa(root, sel) {
    return root ? Array.prototype.slice.call(root.querySelectorAll(sel)) : [];
  }

  function escHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatSize(bytes) {
    var b = Math.max(0, Number(bytes) || 0);
    var kb = b / 1024;
    if (kb >= 1024) {
      return (kb / 1024).toFixed(2) + ' MB';
    }
    if (kb >= 10) {
      return Math.round(kb) + ' KB';
    }
    return kb.toFixed(1) + ' KB';
  }

  function setStatusToast(msg, isError, restoreFn) {
    var box = $('export-status');
    if (!box) return;
    box.textContent = msg;
    box.hidden = false;
    box.classList.toggle('is-error', Boolean(isError));
    clearTimeout(box._hideTimer);
    box._hideTimer = setTimeout(function () {
      if (typeof restoreFn === 'function') {
        restoreFn();
      } else if ($('tool-shell')) {
        box.classList.remove('is-error');
      } else {
        box.hidden = true;
      }
    }, 3800);
  }

  function triggerDownload(blob, filename) {
    if (!blob) return;
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1800);
  }

  function openExternalUrl(url) {
    if (!url) return;
    var a = document.createElement('a');
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  function copyTextToClipboard(text) {
    var str = String(text || '');
    if (!str) return Promise.reject(new Error('Empty'));
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(str);
    }
    return new Promise(function (resolve, reject) {
      try {
        var ta = document.createElement('textarea');
        ta.value = str;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        var ok = document.execCommand('copy');
        document.body.removeChild(ta);
        if (ok) resolve();
        else reject(new Error('Copy failed'));
      } catch (err) {
        reject(err);
      }
    });
  }

  function setElementValue(el, val) {
    if (!el) return;
    var tag = el.tagName ? el.tagName.toUpperCase() : '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
      el.value = val;
    } else {
      el.textContent = val;
    }
  }

  function getElementValue(el) {
    if (!el) return '';
    var tag = el.tagName ? el.tagName.toUpperCase() : '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
      return String(el.value || '');
    }
    return String(el.textContent || '');
  }

  function setActionTarget(el, url, disabled) {
    if (!el) return;
    var tag = el.tagName ? el.tagName.toUpperCase() : '';
    if (tag === 'A') {
      if (disabled || !url) {
        el.removeAttribute('href');
        el.setAttribute('aria-disabled', 'true');
        el.classList.add('is-disabled');
      } else {
        el.setAttribute('href', url);
        el.setAttribute('target', '_blank');
        el.setAttribute('rel', 'noopener noreferrer');
        el.removeAttribute('aria-disabled');
        el.classList.remove('is-disabled');
      }
    } else {
      el.disabled = Boolean(disabled || !url);
      if (url) {
        el.setAttribute('data-target-url', url);
      } else {
        el.removeAttribute('data-target-url');
      }
    }
  }

  /* ========================================================================
     Global Shell Controls: Theme, Nav Drawer, Start CTA, Lang, Email, Form
     ======================================================================== */
  function initThemeToggle() {
    var html = document.documentElement;
    var body = document.body;
    var btn = $('theme-toggle');
    var saved = '';
    try {
      saved = localStorage.getItem(THEME_KEY) || '';
    } catch (e) {
      saved = '';
    }
    var initial = (saved === 'dark' || saved === 'day')
      ? saved
      : (html.getAttribute('data-theme') || (body && body.getAttribute('data-theme')) || 'day');

    function applyTheme(mode) {
      var theme = mode === 'dark' ? 'dark' : 'day';
      html.setAttribute('data-theme', theme);
      if (body) body.setAttribute('data-theme', theme);
      try {
        localStorage.setItem(THEME_KEY, theme);
      } catch (e) {}

      var sun = $('icon-sun');
      var moon = $('icon-moon');
      if (sun) sun.toggleAttribute('hidden', theme !== 'dark');
      if (moon) moon.toggleAttribute('hidden', theme === 'dark');

      if (btn) {
        btn.setAttribute('aria-pressed', theme === 'dark' ? 'true' : 'false');
        btn.setAttribute(
          'aria-label',
          theme === 'dark'
            ? tx('themeLight', 'Switch to light mode')
            : tx('themeDark', 'Switch to dark mode')
        );
      }
    }

    applyTheme(initial);

    if (btn) {
      btn.addEventListener('click', function () {
        var cur = html.getAttribute('data-theme');
        applyTheme(cur === 'dark' ? 'day' : 'dark');
      });
    }
  }

  function initNavDrawer() {
    var toggle = $('nav-toggle');
    var nav = $('main-nav');
    var setOpen = function () {};
    if (toggle && nav) {
      setOpen = function (open) {
        nav.classList.toggle('open', open);
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      };
      toggle.addEventListener('click', function () {
        setOpen(!nav.classList.contains('open'));
      });
      qsa(nav, 'a').forEach(function (link) {
        link.addEventListener('click', function () {
          setOpen(false);
        });
      });
      document.addEventListener('keydown', function (ev) {
        if (ev.key === 'Escape' && nav.classList.contains('open')) {
          setOpen(false);
        }
      });
    }

    function focusWorkbench(ev) {
      var target = $('tool-shell') || $('calculator');
      if (!target) return false;
      if (ev && ev.preventDefault) ev.preventDefault();
      setOpen(false);

      var header = $('site-header');
      var offset = (header ? header.getBoundingClientRect().height : 64) + 12;
      var top = Math.max(0, Math.round(target.getBoundingClientRect().top + window.pageYOffset - offset));
      window.scrollTo({ top: top, behavior: 'smooth' });

      var urlInput = $('url-input');
      var batchInput = $('batch-input');
      var zipZone = $('zip-drop-zone');
      var spot = (urlInput && !urlInput.closest('[hidden]'))
        ? urlInput
        : ((batchInput && !batchInput.closest('[hidden]')) ? batchInput : (zipZone || target));

      spot.classList.remove('is-spotlight');
      void spot.offsetWidth;
      spot.classList.add('is-spotlight');
      clearTimeout(spot._spotTimer);
      spot._spotTimer = setTimeout(function () {
        spot.classList.remove('is-spotlight');
      }, 1500);

      if (spot.focus) {
        try {
          spot.focus({ preventScroll: true });
        } catch (err) {}
      }
      return true;
    }

    var startBtn = $('nav-start-btn');
    if (startBtn) {
      startBtn.addEventListener('click', function (ev) {
        focusWorkbench(ev);
      });
    }

    if (window.location.hash === '#tool-shell' || window.location.hash === '#calculator') {
      setTimeout(function () {
        focusWorkbench();
      }, 90);
    }
  }

  function initLangSwitcher() {
    var sel = $('lang-switcher');
    if (!sel) return;
    sel.addEventListener('change', function () {
      var code = String(sel.value || 'en').trim();
      var target = code.charAt(0) === '/' ? code : (code === 'en' ? '/' : '/' + code + '/');
      if (window.location.pathname !== target) {
        window.location.href = target;
      }
    });
  }

  function initSupportControls() {
    var copyBtn = $('btn-copy-email');
    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        var email = copyBtn.getAttribute('data-email') || 'kpimple234+gdocs@gmail.com';
        var doneLabel = tx('copiedEmail', 'Copied');
        copyTextToClipboard(email).then(function () {
          setStatusToast(doneLabel + ': ' + email, false);
        }).catch(function () {
          setStatusToast(email, false);
        });
      });
    }

    var contactForm = $('contact-form');
    if (contactForm) {
      contactForm.addEventListener('submit', function (ev) {
        ev.preventDefault();
        var emailInput = qs(contactForm, 'input[type="email"]');
        var msgInput = qs(contactForm, 'textarea');
        var statusEl = $('contact-status') || $('export-status');
        var emailVal = emailInput ? String(emailInput.value || '').trim() : '';
        var msgVal = msgInput ? String(msgInput.value || '').trim() : '';
        var valid = emailVal.indexOf('@') > 0 && msgVal.length >= 6;
        var text = valid
          ? tx('contactSuccess', 'Message prepared for kpimple234+gdocs@gmail.com.')
          : tx('contactError', 'Please enter a valid email and message.');
        if (statusEl) {
          statusEl.textContent = text;
          statusEl.hidden = false;
          statusEl.classList.toggle('is-error', !valid);
        }
        if (valid) {
          contactForm.reset();
        }
      });
    }
  }

  /* ========================================================================
     Google Docs .ZIP Image Unpacker (Pure Client-Side)
     ======================================================================== */
  function initZipUnpacker(engine) {
    var dropZone = $('zip-drop-zone');
    var fileInput = $('zip-file-input');
    var selectBtn = $('btn-select-zip');
    var grid = $('zip-image-grid');
    var dlAllBtn = $('btn-download-images-zip');
    var statusBar = $('zip-status-bar');

    if (!dropZone && !fileInput && !grid) return null;

    var extractedImages = [];
    var objectUrls = [];

    function revokeAllUrls() {
      for (var i = 0; i < objectUrls.length; i++) {
        try {
          URL.revokeObjectURL(objectUrls[i]);
        } catch (e) {}
      }
      objectUrls = [];
    }

    function setZipStatus(msg, stateClass) {
      if (!statusBar) return;
      statusBar.textContent = msg;
      statusBar.classList.remove('is-error', 'is-valid', 'is-working');
      if (stateClass) statusBar.classList.add(stateClass);
    }

    function renderGrid() {
      if (!grid) return;
      grid.innerHTML = '';
      if (dlAllBtn) {
        dlAllBtn.disabled = extractedImages.length === 0;
      }
      if (extractedImages.length === 0) return;

      var countSuffix = tx('imagesCountLabel', 'images');
      extractedImages.forEach(function (img, idx) {
        var blob = new Blob([img.bytes], { type: img.mime });
        var blobUrl = URL.createObjectURL(blob);
        objectUrls.push(blobUrl);

        var card = document.createElement('article');
        card.className = 'zip-image-card';

        var thumbWrap = document.createElement('div');
        thumbWrap.className = 'zip-thumb-wrap';

        var imgEl = document.createElement('img');
        imgEl.src = blobUrl;
        imgEl.alt = img.basename || ('Image ' + (idx + 1));
        imgEl.loading = 'lazy';
        thumbWrap.appendChild(imgEl);

        var meta = document.createElement('div');
        meta.className = 'zip-image-meta';

        var nameEl = document.createElement('div');
        nameEl.className = 'zip-image-name';
        nameEl.title = img.name;
        nameEl.textContent = img.basename;

        var infoEl = document.createElement('div');
        infoEl.className = 'zip-image-dims';
        var dimText = img.width > 0 && img.height > 0 ? (img.width + 'x' + img.height + ' px, ') : '';
        infoEl.textContent = dimText + formatSize(img.size) + ' (' + img.ext.toUpperCase() + ')';

        imgEl.addEventListener('load', function () {
          if ((!img.width || !img.height) && imgEl.naturalWidth > 0) {
            img.width = imgEl.naturalWidth;
            img.height = imgEl.naturalHeight;
            infoEl.textContent = img.width + 'x' + img.height + ' px, ' + formatSize(img.size) + ' (' + img.ext.toUpperCase() + ')';
          }
        });

        var dlBtn = document.createElement('button');
        dlBtn.type = 'button';
        dlBtn.className = 'btn btn-sm btn-secondary zip-dl-btn';
        dlBtn.textContent = tx('btnDownload', 'Download');
        dlBtn.addEventListener('click', function () {
          triggerDownload(blob, img.basename);
        });

        meta.appendChild(nameEl);
        meta.appendChild(infoEl);
        card.appendChild(thumbWrap);
        card.appendChild(meta);
        card.appendChild(dlBtn);
        grid.appendChild(card);
      });

      var stickyText = $('sticky-savings-text');
      if (stickyText && document.body && document.body.getAttribute('data-tool-mode') === 'images') {
        stickyText.textContent = extractedImages.length + ' ' + countSuffix;
      }
    }

    async function handleZipFile(file) {
      if (!file) return;
      revokeAllUrls();
      extractedImages = [];
      renderGrid();
      setZipStatus(tx('zipReading', 'Unpacking ZIP images locally...'), 'is-working');

      try {
        var buf = await file.arrayBuffer();
        var result = await engine.unpackDocsZipImages(new Uint8Array(buf));
        if (!result || result.imageCount === 0) {
          setZipStatus(
            tx('zipEmptyError', 'No images were found in this ZIP file. Export your Google Doc as Web Page (.html, zipped).'),
            'is-error'
          );
          return;
        }
        extractedImages = result.images;
        setZipStatus(
          txFmt('zipReady', '{count} images unpacked locally in your browser.', { count: result.imageCount }),
          'is-valid'
        );
        renderGrid();
      } catch (err) {
        setZipStatus(
          tx('zipBadError', 'Could not read that ZIP archive. Export a fresh .zip from Google Docs and try again.'),
          'is-error'
        );
      }
    }

    if (selectBtn && fileInput) {
      selectBtn.addEventListener('click', function () {
        fileInput.click();
      });
    }

    if (fileInput) {
      fileInput.addEventListener('change', function () {
        if (fileInput.files && fileInput.files[0]) {
          handleZipFile(fileInput.files[0]);
          fileInput.value = '';
        }
      });
    }

    if (dropZone) {
      dropZone.addEventListener('click', function (ev) {
        if (ev.target && ev.target.closest && ev.target.closest('button')) return;
        if (fileInput) fileInput.click();
      });
      dropZone.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          if (fileInput) fileInput.click();
        }
      });
      ['dragenter', 'dragover'].forEach(function (evtName) {
        dropZone.addEventListener(evtName, function (ev) {
          ev.preventDefault();
          ev.stopPropagation();
          dropZone.classList.add('is-dragover');
        });
      });
      ['dragleave', 'drop'].forEach(function (evtName) {
        dropZone.addEventListener(evtName, function (ev) {
          ev.preventDefault();
          ev.stopPropagation();
          dropZone.classList.remove('is-dragover');
        });
      });
      dropZone.addEventListener('drop', function (ev) {
        if (ev.dataTransfer && ev.dataTransfer.files && ev.dataTransfer.files[0]) {
          handleZipFile(ev.dataTransfer.files[0]);
        }
      });
    }

    if (dlAllBtn) {
      dlAllBtn.disabled = true;
      dlAllBtn.addEventListener('click', function () {
        if (extractedImages.length === 0) return;
        var entries = extractedImages.map(function (img) {
          return { name: img.basename, bytes: img.bytes };
        });
        var zipBlob = engine.buildZipBlob(entries);
        triggerDownload(zipBlob, 'google-docs-images.zip');
        setStatusToast(tx('zipReady', 'Images ZIP archive ready.'), false);
      });
    }

    if (statusBar && !statusBar.textContent.trim()) {
      setZipStatus(tx('zipHint', 'Drop a Google Docs .zip export here to extract all embedded images locally.'), '');
    }

    return {
      getImageCount: function () { return extractedImages.length; }
    };
  }

  /* ========================================================================
     Main Google Docs / Sheets / Slides / Drive Workbench
     ======================================================================== */
  function initGDocsWorkbench() {
    var engine = window.GDocsEngine;
    if (!engine) return;

    var zipApi = initZipUnpacker(engine);

    var toolShell = $('tool-shell');
    if (!toolShell) return;

    var defaultType = engine.normalizeDocType(toolShell.getAttribute('data-default-type') || 'docs');
    var defaultFormat = String(toolShell.getAttribute('data-default-format') || '').trim();
    var defaultModeAttr = String(toolShell.getAttribute('data-default-mode') || 'single').trim();
    var bodyToolMode = String((document.body && document.body.getAttribute('data-tool-mode')) || 'docs').toLowerCase();
    var isHomepageWorkbench = bodyToolMode === 'home' || bodyToolMode === 'docs';
    var initialMode = defaultModeAttr === 'batch' ? 'batch' : 'single';

    var state = {
      mode: initialMode,
      docType: defaultType,
      format: defaultFormat && engine.FORMATS_BY_TYPE[defaultType].indexOf(defaultFormat) >= 0
        ? defaultFormat
        : engine.FORMATS_BY_TYPE[defaultType][0],
      parsed: null,
      exportResult: null,
      batchResult: null
    };

    var modeTabs = $('mode-tabs');
    var singleWrap = $('single-input-wrap');
    var batchWrap = $('batch-input-wrap');
    var urlInput = $('url-input');
    var batchInput = $('batch-input');
    var pasteBtn = $('btn-paste-url');
    var clearBtn = $('btn-clear-url');
    var detectBar = $('detect-status-bar');
    var docTypeTabs = $('doc-type-tabs');
    var formatGrid = $('format-grid');

    var proToggle = $('pro-options-toggle');
    var proPanel = $('pro-options-panel');
    var optPdfSize = $('opt-pdf-size');
    var optPdfOrientation = $('opt-pdf-orientation');
    var optPdfFitw = $('opt-pdf-fitw');
    var optPdfGridlines = $('opt-pdf-gridlines');
    var optSheetGid = $('opt-sheet-gid');
    var optSheetRange = $('opt-sheet-range');
    var optSlidePageId = $('opt-slide-pageid');

    var generateBtn = $('btn-generate');
    var resultCard = $('result-card');
    var primaryBadge = $('primary-file-badge');
    var directOut = $('direct-url-output');
    var dlDirectBtn = $('btn-download-direct');
    var copyLinkBtn = $('btn-copy-link');
    var previewBtn = $('btn-open-preview');
    var mobileBasicBtn = $('btn-open-mobilebasic');
    var snippetSelect = $('snippet-format-select');
    var snippetOut = $('snippet-output');
    var copySnippetBtn = $('btn-copy-snippet');
    var qrWrap = $('qr-wrap');
    var qrCanvas = $('qr-canvas');
    var dlQrBtn = $('btn-download-qr');
    var allFormatsList = $('all-formats-list');

    var batchResultsWrap = $('batch-results-wrap');
    var batchResultsBody = $('batch-results-body');
    var copyAllBtn = $('btn-copy-all-links');
    var exportCsvBtn = $('btn-export-batch-csv');

    var stickyText = $('sticky-savings-text');
    var stickyCta = $('sticky-cta-btn');

    var TYPE_LABELS = {
      docs: 'Google Docs',
      sheets: 'Google Sheets',
      slides: 'Google Slides',
      drive: 'Google Drive'
    };

    function getExportOptions() {
      var orientation = optPdfOrientation ? String(optPdfOrientation.value || 'portrait').toLowerCase() : 'portrait';
      var fitwVal = optPdfFitw
        ? (optPdfFitw.type === 'checkbox' ? optPdfFitw.checked : String(optPdfFitw.value) !== 'false')
        : true;
      var gridVal = optPdfGridlines
        ? (optPdfGridlines.type === 'checkbox' ? optPdfGridlines.checked : String(optPdfGridlines.value) !== 'false')
        : true;

      return {
        type: state.docType,
        format: state.format,
        pdfSize: optPdfSize ? String(optPdfSize.value || 'a4').toLowerCase() : 'a4',
        pdfOrientation: orientation === 'landscape' ? 'landscape' : 'portrait',
        fitw: fitwVal,
        gridlines: gridVal,
        fzr: true,
        gid: optSheetGid ? String(optSheetGid.value || '').trim() : '',
        range: optSheetRange ? String(optSheetRange.value || '').trim() : '',
        pageId: optSlidePageId ? String(optSlidePageId.value || '').trim() : ''
      };
    }

    function setDetectStatus(kind, msg) {
      if (!detectBar) return;
      detectBar.textContent = msg;
      detectBar.setAttribute('data-state', kind === 'idle' ? 'waiting' : kind);
      detectBar.classList.remove('is-idle', 'is-valid', 'is-warning', 'is-error');
      detectBar.classList.add('is-' + kind);
    }

    function syncExportStatusInline() {
      var box = $('export-status');
      if (!box) return;
      clearTimeout(box._hideTimer);
      box.hidden = false;
      if (state.parsed && state.parsed.valid && state.exportResult) {
        box.classList.remove('is-error');
        box.textContent = txFmt('statusReady', '{type} ({format}) link ready.', {
          type: TYPE_LABELS[state.exportResult.type],
          format: state.exportResult.formatLabel
        });
      } else if (state.parsed && !state.parsed.valid) {
        box.classList.add('is-error');
        box.textContent = tx(state.parsed.errorKey, state.parsed.error);
      } else {
        box.classList.remove('is-error');
        box.textContent = tx('statusWaiting', 'Waiting for a Google Docs, Sheets, Slides, or Drive link.');
      }
    }

    function switchDocType(nextType) {
      var normalized = engine.normalizeDocType(nextType);
      var changed = normalized !== state.docType;
      state.docType = normalized;
      var allowed = engine.FORMATS_BY_TYPE[state.docType] || engine.FORMATS_BY_TYPE.docs;
      if (changed) {
        if (isHomepageWorkbench) {
          state.format = allowed[0];
        } else if (defaultFormat && allowed.indexOf(defaultFormat) >= 0) {
          state.format = defaultFormat;
        } else if (allowed.indexOf(state.format) < 0) {
          state.format = allowed[0];
        }
      } else if (allowed.indexOf(state.format) < 0) {
        state.format = allowed[0];
      }
    }

    function syncDocTypeAndFormatUI() {
      if (docTypeTabs) {
        qsa(docTypeTabs, '[data-doc-type]').forEach(function (btn) {
          var t = engine.normalizeDocType(btn.getAttribute('data-doc-type'));
          var active = t === state.docType;
          btn.setAttribute('aria-pressed', active ? 'true' : 'false');
          btn.classList.toggle('active', active);
          btn.classList.toggle('is-active', active);
        });
      }

      var allowed = engine.FORMATS_BY_TYPE[state.docType] || engine.FORMATS_BY_TYPE.docs;
      if (allowed.indexOf(state.format) < 0) {
        state.format = (!isHomepageWorkbench && defaultFormat && allowed.indexOf(defaultFormat) >= 0)
          ? defaultFormat
          : allowed[0];
      }

      if (formatGrid) {
        qsa(formatGrid, '[data-format]').forEach(function (btn) {
          var fmt = String(btn.getAttribute('data-format') || '').trim();
          var attrType = btn.getAttribute('data-app') ||
            btn.getAttribute('data-owner-type') ||
            btn.getAttribute('data-doc-type') ||
            btn.getAttribute('data-type') ||
            btn.getAttribute('data-for-type');
          var visible = attrType
            ? attrType.split(',').map(function (s) { return engine.normalizeDocType(s); }).indexOf(state.docType) >= 0
            : allowed.indexOf(fmt) >= 0;

          btn.toggleAttribute('hidden', !visible);
          var active = visible && fmt === state.format;
          btn.setAttribute('aria-pressed', active ? 'true' : 'false');
          btn.classList.toggle('active', active);
          btn.classList.toggle('is-active', active);
        });
      }

      // Contextual Pro Options visibility if data-field-for attributes exist
      if (proPanel) {
        qsa(proPanel, '[data-field-for]').forEach(function (el) {
          var targets = String(el.getAttribute('data-field-for') || '').split(',').map(function (s) {
            return engine.normalizeDocType(s);
          });
          el.toggleAttribute('hidden', targets.indexOf(state.docType) < 0);
        });
      }
    }

    function syncModeUI() {
      if (modeTabs) {
        qsa(modeTabs, '[data-mode]').forEach(function (btn) {
          var m = String(btn.getAttribute('data-mode') || 'single');
          var active = m === state.mode;
          btn.setAttribute('aria-pressed', active ? 'true' : 'false');
          btn.classList.toggle('active', active);
          btn.classList.toggle('is-active', active);
        });
      }
      if (singleWrap) singleWrap.toggleAttribute('hidden', state.mode === 'batch');
      if (batchWrap) batchWrap.toggleAttribute('hidden', state.mode !== 'batch');
      if (resultCard) resultCard.toggleAttribute('hidden', state.mode === 'batch');
      if (batchResultsWrap) batchResultsWrap.toggleAttribute('hidden', state.mode !== 'batch');
    }

    function updateSnippetOutput() {
      if (!snippetOut) return;
      if (!state.parsed || !state.parsed.valid || !state.exportResult) {
        setElementValue(snippetOut, '');
        if (copySnippetBtn) copySnippetBtn.disabled = true;
        return;
      }
      var snippets = engine.buildSnippets(state.parsed, state.exportResult);
      var key = snippetSelect ? String(snippetSelect.value || 'html_link') : 'html_link';
      setElementValue(snippetOut, snippets[key] || snippets.html_link || '');
      if (copySnippetBtn) copySnippetBtn.disabled = false;
    }

    function renderAllFormatsList(exportRes) {
      if (!allFormatsList) return;
      allFormatsList.innerHTML = '';

      if (!exportRes || !exportRes.allFormats) {
        var allowed = engine.FORMATS_BY_TYPE[state.docType] || engine.FORMATS_BY_TYPE.docs;
        allowed.forEach(function (fmt) {
          var meta = engine.FORMAT_META[fmt] || { label: fmt.toUpperCase() };
          var row = document.createElement('div');
          row.className = 'format-row is-placeholder';
          row.innerHTML = '<span class="format-row-badge">' + escHtml(meta.label) + '</span>' +
            '<span class="format-row-url">' + escHtml(tx('statusWaiting', 'Paste a Google link to unlock export URL')) + '</span>';
          allFormatsList.appendChild(row);
        });
        return;
      }

      exportRes.allFormats.forEach(function (item) {
        var row = document.createElement('div');
        row.className = 'format-row' + (item.format === state.format ? ' is-active' : '');

        var badge = document.createElement('span');
        badge.className = 'format-row-badge';
        badge.textContent = item.label;

        var urlSpan = document.createElement('code');
        urlSpan.className = 'format-row-url';
        urlSpan.textContent = item.url;

        var actions = document.createElement('div');
        actions.className = 'format-row-actions';

        var dlLink = document.createElement('a');
        dlLink.className = 'btn btn-xs btn-primary';
        dlLink.href = item.url;
        dlLink.target = '_blank';
        dlLink.rel = 'noopener noreferrer';
        dlLink.textContent = tx('btnDownload', 'Download');

        var cpBtn = document.createElement('button');
        cpBtn.type = 'button';
        cpBtn.className = 'btn btn-xs btn-secondary';
        cpBtn.textContent = tx('btnCopy', 'Copy');
        cpBtn.addEventListener('click', function () {
          copyTextToClipboard(item.url).then(function () {
            setStatusToast(tx('copiedLink', 'Copied') + ': ' + item.label, false);
          }).catch(function () {
            setStatusToast(tx('clipboardDenied', 'Copy blocked by browser.'), true);
          });
        });

        actions.appendChild(dlLink);
        actions.appendChild(cpBtn);
        row.appendChild(badge);
        row.appendChild(urlSpan);
        row.appendChild(actions);
        allFormatsList.appendChild(row);
      });
    }

    function renderResultCard() {
      var res = state.exportResult;
      var hasValid = Boolean(state.parsed && state.parsed.valid && res);
      var meta = engine.FORMAT_META[state.format] || { label: state.format.toUpperCase() };

      if (primaryBadge) {
        if (hasValid) {
          primaryBadge.textContent = TYPE_LABELS[res.type] + ' · ' + res.formatLabel;
          primaryBadge.classList.add('is-ready');
        } else {
          primaryBadge.textContent = TYPE_LABELS[state.docType] + ' · ' + meta.label;
          primaryBadge.classList.remove('is-ready');
        }
      }

      if (directOut) {
        setElementValue(directOut, hasValid ? res.directUrl : '');
      }

      setActionTarget(dlDirectBtn, hasValid ? res.directUrl : '', !hasValid);
      if (copyLinkBtn) copyLinkBtn.disabled = !hasValid;
      setActionTarget(previewBtn, hasValid ? res.previewUrl : '', !hasValid);
      setActionTarget(mobileBasicBtn, hasValid ? res.mobileBasicUrl : '', !hasValid);

      updateSnippetOutput();
      renderAllFormatsList(res);
      syncExportStatusInline();

      if (qrCanvas) {
        if (hasValid) {
          var qrRes = engine.renderQrToCanvas(qrCanvas, res.directUrl, { sizePx: 180 });
          if (qrWrap) qrWrap.classList.toggle('is-ready', Boolean(qrRes && qrRes.ok));
          if (dlQrBtn) dlQrBtn.disabled = !(qrRes && qrRes.ok);
          if (qrRes && qrRes.ok) {
            qrCanvas.setAttribute('aria-label', tx('qrReady', 'QR code ready for direct export link'));
          }
        } else {
          var ctx = qrCanvas.getContext && qrCanvas.getContext('2d');
          if (ctx) {
            qrCanvas.width = 160;
            qrCanvas.height = 160;
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, 160, 160);
          }
          if (qrWrap) qrWrap.classList.remove('is-ready');
          if (dlQrBtn) dlQrBtn.disabled = true;
        }
      }

      if (stickyText) {
        if (hasValid) {
          stickyText.textContent = txFmt('stickyReady', '{type} ({format}) ready', {
            type: TYPE_LABELS[res.type],
            format: res.formatLabel
          });
        } else if (!(zipApi && zipApi.getImageCount() > 0 && document.body && document.body.getAttribute('data-tool-mode') === 'images')) {
          stickyText.textContent = tx('stickyDefault', 'Paste any Google link to generate export URLs');
        }
      }
    }

    function regenerateExportOnly() {
      if (!state.parsed || !state.parsed.valid) {
        state.exportResult = null;
        renderResultCard();
        return;
      }
      state.exportResult = engine.buildExportUrls(state.parsed, getExportOptions());
      renderResultCard();
    }

    function processSingleInput(highlightOnSuccess) {
      var raw = urlInput ? String(urlInput.value || '').trim() : '';
      if (!raw) {
        state.parsed = null;
        state.exportResult = null;
        if (highlightOnSuccess) {
          setDetectStatus('warning', tx('detectNeedId', 'Paste a Google Docs, Sheets, Slides, or Drive link or File ID first.'));
          if (urlInput) urlInput.focus();
        } else {
          setDetectStatus('idle', tx('statusWaiting', 'Paste a Google Docs, Sheets, Slides, or Drive link, or click a sample chip above.'));
        }
        syncDocTypeAndFormatUI();
        renderResultCard();
        return;
      }

      var parsed = engine.parseGoogleUrl(raw, state.docType);
      state.parsed = parsed;

      if (!parsed.valid) {
        state.exportResult = null;
        setDetectStatus('error', tx(parsed.errorKey, parsed.error));
        syncDocTypeAndFormatUI();
        renderResultCard();
        return;
      }

      if (!parsed.isBareId) {
        switchDocType(parsed.type);
      }

      // Sync extracted Sheet gid/range or Slide pageId into Pro Options inputs
      if (parsed.type === 'sheets') {
        if (optSheetGid && parsed.gid != null) optSheetGid.value = parsed.gid;
        if (optSheetRange && parsed.range != null) optSheetRange.value = parsed.range;
      } else if (parsed.type === 'slides') {
        if (optSlidePageId && parsed.pageId != null) optSlidePageId.value = parsed.pageId;
      }

      syncDocTypeAndFormatUI();
      state.exportResult = engine.buildExportUrls(parsed, getExportOptions());

      var shortId = parsed.id.length > 14 ? (parsed.id.slice(0, 12) + '...') : parsed.id;
      var fmtCount = (engine.FORMATS_BY_TYPE[state.docType] || []).length;
      if (parsed.isPublished) {
        setDetectStatus(
          'warning',
          tx('statusWarning', 'Notice') + ': ' + tx('pubIdNote', 'Published /d/e/ link detected. Google restricts /export?format= on published links; standard /d/ID/ links unlock all formats.')
        );
      } else {
        var msg = txFmt('detectValid', '{type} ready (ID: {id}, {count} formats)', {
          type: TYPE_LABELS[state.docType],
          id: shortId,
          count: fmtCount
        });
        if (parsed.isBareId) {
          msg += ' · ' + tx('bareIdHint', 'Bare File ID detected; switch workspace type tabs if needed.');
        }
        setDetectStatus('valid', msg);
      }

      renderResultCard();

      if (highlightOnSuccess && resultCard) {
        resultCard.classList.remove('is-spotlight');
        void resultCard.offsetWidth;
        resultCard.classList.add('is-spotlight');
      }
    }

    function processBatchInput() {
      var raw = batchInput ? String(batchInput.value || '') : '';
      var batch = engine.parseBatchUrls(raw, MAX_BATCH_URLS);
      state.batchResult = batch;

      if (batchResultsBody) {
        batchResultsBody.innerHTML = '';
        var opts = getExportOptions();
        batch.rows.forEach(function (row) {
          var tr = document.createElement('tr');
          tr.className = 'batch-row is-' + row.status;

          var tdNum = document.createElement('td');
          tdNum.textContent = String(row.rowIndex);

          var tdInput = document.createElement('td');
          tdInput.className = 'batch-cell-input';
          tdInput.textContent = row.parsed && row.parsed.valid
            ? (TYPE_LABELS[row.parsed.type] + ': ' + row.parsed.id.slice(0, 14) + '...')
            : row.raw.slice(0, 36);

          var tdStatus = document.createElement('td');
          var statusText = row.status === 'ready'
            ? tx('statusReady', 'Ready')
            : (row.status === 'duplicate' ? 'Duplicate' : tx(row.errorKey || 'statusError', row.error || 'Invalid'));
          tdStatus.textContent = statusText;

          var tdLink = document.createElement('td');
          var tdAction = document.createElement('td');

          if (row.status === 'ready') {
            var rowType = row.parsed.isBareId ? state.docType : row.parsed.type;
            var rowAllowed = engine.FORMATS_BY_TYPE[rowType] || engine.FORMATS_BY_TYPE.docs;
            var rowFmt = rowAllowed.indexOf(state.format) >= 0 ? state.format : rowAllowed[0];
            var exp = engine.buildExportUrls(row.parsed, Object.assign({}, opts, { type: rowType, format: rowFmt }));
            row.exportUrl = exp.directUrl;
            row.exportFormat = exp.format;

            var codeEl = document.createElement('code');
            codeEl.textContent = exp.directUrl;
            tdLink.appendChild(codeEl);

            var dlA = document.createElement('a');
            dlA.className = 'btn btn-xs btn-primary';
            dlA.href = exp.directUrl;
            dlA.target = '_blank';
            dlA.rel = 'noopener noreferrer';
            dlA.textContent = tx('btnDownload', 'Download');
            tdAction.appendChild(dlA);
          } else {
            tdLink.textContent = '-';
            tdAction.textContent = '-';
          }

          tr.appendChild(tdNum);
          tr.appendChild(tdInput);
          tr.appendChild(tdStatus);
          tr.appendChild(tdLink);
          tr.appendChild(tdAction);
          batchResultsBody.appendChild(tr);
        });
      }

      if (batch.totalLines === 0) {
        setDetectStatus('idle', tx('statusWaiting', 'Paste up to 20 Google Docs, Sheets, Slides, or Drive URLs (one per line).'));
      } else {
        var summary = txFmt('batchSummary', '{valid} ready, {dup} duplicates, {err} invalid', {
          valid: batch.validCount,
          dup: batch.duplicateCount,
          err: batch.errorCount + batch.truncatedCount
        });
        setDetectStatus(batch.validCount > 0 ? 'valid' : 'error', summary);
        if (stickyText) stickyText.textContent = summary;
      }

      var hasBatchLinks = Boolean(batch.validCount > 0);
      if (copyAllBtn) copyAllBtn.disabled = !hasBatchLinks;
      if (exportCsvBtn) exportCsvBtn.disabled = !hasBatchLinks;
    }

    // Mode tab clicks
    if (modeTabs) {
      qsa(modeTabs, '[data-mode]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var nextMode = btn.getAttribute('data-mode') === 'batch' ? 'batch' : 'single';
          state.mode = nextMode;
          syncModeUI();
          if (state.mode === 'batch') processBatchInput();
          else processSingleInput(false);
        });
      });
    }

    // URL Input events + Enter reload guard
    if (urlInput) {
      var parentForm = urlInput.closest('form');
      if (parentForm) {
        parentForm.addEventListener('submit', function (ev) {
          ev.preventDefault();
          processSingleInput(true);
        });
      }
      urlInput.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter') {
          ev.preventDefault();
          processSingleInput(true);
        }
      });
      var inputTimer = null;
      urlInput.addEventListener('input', function () {
        clearTimeout(inputTimer);
        inputTimer = setTimeout(function () {
          processSingleInput(false);
        }, 70);
      });
      urlInput.addEventListener('paste', function () {
        setTimeout(function () {
          processSingleInput(false);
        }, 10);
      });
    }

    if (batchInput) {
      var batchTimer = null;
      batchInput.addEventListener('input', function () {
        clearTimeout(batchTimer);
        batchTimer = setTimeout(function () {
          processBatchInput();
        }, 120);
      });
    }

    // Paste & Clear buttons
    if (pasteBtn && urlInput) {
      pasteBtn.addEventListener('click', function () {
        if (navigator.clipboard && navigator.clipboard.readText) {
          navigator.clipboard.readText().then(function (txt) {
            if (txt && txt.trim()) {
              urlInput.value = txt.trim();
              if (state.mode === 'batch') {
                state.mode = 'single';
                syncModeUI();
              }
              processSingleInput(true);
            } else {
              urlInput.focus();
            }
          }).catch(function () {
            setStatusToast(tx('clipboardDenied', 'Clipboard access blocked. Press Ctrl+V in the link box.'), true);
            urlInput.focus();
          });
        } else {
          setStatusToast(tx('clipboardDenied', 'Press Ctrl+V in the link box to paste.'), false);
          urlInput.focus();
        }
      });
    }

    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        if (urlInput) urlInput.value = '';
        if (batchInput) batchInput.value = '';
        if (optSheetGid) optSheetGid.value = '';
        if (optSheetRange) optSheetRange.value = '';
        if (optSlidePageId) optSlidePageId.value = '';
        state.parsed = null;
        state.exportResult = null;
        state.batchResult = null;
        if (state.mode === 'batch') {
          processBatchInput();
          if (batchInput) batchInput.focus();
        } else {
          processSingleInput(false);
          if (urlInput) urlInput.focus();
        }
      });
    }

    // Demo chips (handles full URLs or bare IDs + data-demo-type)
    qsa(toolShell, '.demo-chip[data-demo-url]').forEach(function (chip) {
      chip.addEventListener('click', function () {
        var demoVal = String(chip.getAttribute('data-demo-url') || '').trim();
        var demoType = chip.getAttribute('data-demo-type')
          ? engine.normalizeDocType(chip.getAttribute('data-demo-type'))
          : null;

        if (demoVal && /^[A-Za-z0-9_-]{25,160}$/.test(demoVal)) {
          if (!demoType) {
            if (demoVal.indexOf('1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms') >= 0) demoType = 'sheets';
            else if (demoVal.indexOf('1u2hcbi7N7M1fjXfrZPSyfP3ZZM3Y3F_1roHTq5PtKNU') >= 0) demoType = 'slides';
            else demoType = 'docs';
          }
          demoVal = engine.DEMO_URLS[demoType] || demoVal;
        }

        if (state.mode === 'batch') {
          state.mode = 'single';
          syncModeUI();
        }
        if (urlInput && demoVal) {
          urlInput.value = demoVal;
          processSingleInput(true);
        }
      });
    });

    // Workspace type tabs
    if (docTypeTabs) {
      qsa(docTypeTabs, '[data-doc-type]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          switchDocType(btn.getAttribute('data-doc-type'));
          syncDocTypeAndFormatUI();
          if (state.mode === 'batch') processBatchInput();
          else regenerateExportOnly();
        });
      });
    }

    // Format grid buttons
    if (formatGrid) {
      qsa(formatGrid, '[data-format]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          if (btn.hidden) return;
          var attrApp = btn.getAttribute('data-app') || btn.getAttribute('data-owner-type');
          if (attrApp && engine.normalizeDocType(attrApp) !== state.docType) return;
          var fmt = String(btn.getAttribute('data-format') || '').trim();
          if (!fmt) return;
          state.format = fmt;
          syncDocTypeAndFormatUI();
          if (state.mode === 'batch') processBatchInput();
          else regenerateExportOnly();
        });
      });
    }

    // Pro options drawer toggle & live inputs
    if (proToggle && proPanel) {
      proToggle.addEventListener('click', function () {
        var willOpen = proPanel.hidden;
        proPanel.hidden = !willOpen;
        proToggle.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
      });
    }

    [optPdfSize, optPdfOrientation, optPdfFitw, optPdfGridlines, optSheetGid, optSheetRange, optSlidePageId].forEach(function (el) {
      if (!el) return;
      var evt = (el.tagName === 'INPUT' && el.type === 'text') ? 'input' : 'change';
      el.addEventListener(evt, function () {
        if (state.mode === 'batch') processBatchInput();
        else regenerateExportOnly();
      });
    });

    if (generateBtn) {
      generateBtn.addEventListener('click', function () {
        if (state.mode === 'batch') {
          processBatchInput();
          if (batchResultsWrap) batchResultsWrap.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        } else {
          processSingleInput(true);
        }
      });
    }

    // Output action buttons (also block clicks on disabled <a> buttons)
    [dlDirectBtn, previewBtn, mobileBasicBtn].forEach(function (el) {
      if (!el || el.tagName !== 'A') return;
      el.addEventListener('click', function (ev) {
        if (el.getAttribute('aria-disabled') === 'true' || el.classList.contains('is-disabled')) {
          ev.preventDefault();
        }
      });
    });

    if (dlDirectBtn && dlDirectBtn.tagName !== 'A') {
      dlDirectBtn.addEventListener('click', function () {
        var targetUrl = dlDirectBtn.getAttribute('data-target-url');
        if (targetUrl) openExternalUrl(targetUrl);
      });
    }

    if (previewBtn && previewBtn.tagName !== 'A') {
      previewBtn.addEventListener('click', function () {
        var targetUrl = previewBtn.getAttribute('data-target-url');
        if (targetUrl) openExternalUrl(targetUrl);
      });
    }

    if (mobileBasicBtn && mobileBasicBtn.tagName !== 'A') {
      mobileBasicBtn.addEventListener('click', function () {
        var targetUrl = mobileBasicBtn.getAttribute('data-target-url');
        if (targetUrl) openExternalUrl(targetUrl);
      });
    }

    if (copyLinkBtn) {
      copyLinkBtn.addEventListener('click', function () {
        var val = getElementValue(directOut);
        if (!val) return;
        copyTextToClipboard(val).then(function () {
          setStatusToast(tx('copiedLink', 'Direct export link copied to clipboard.'), false, syncExportStatusInline);
        }).catch(function () {
          setStatusToast(tx('clipboardDenied', 'Could not access clipboard.'), true, syncExportStatusInline);
        });
      });
    }

    if (snippetSelect) {
      snippetSelect.addEventListener('change', updateSnippetOutput);
    }

    if (copySnippetBtn) {
      copySnippetBtn.addEventListener('click', function () {
        var val = getElementValue(snippetOut);
        if (!val) return;
        copyTextToClipboard(val).then(function () {
          setStatusToast(tx('copiedSnippet', 'Code snippet copied to clipboard.'), false, syncExportStatusInline);
        }).catch(function () {
          setStatusToast(tx('clipboardDenied', 'Could not access clipboard.'), true, syncExportStatusInline);
        });
      });
    }

    if (dlQrBtn && qrCanvas) {
      dlQrBtn.addEventListener('click', function () {
        if (!state.exportResult) return;
        var fname = 'gdocs-qr-' + state.exportResult.id.slice(0, 8) + '.png';
        if (qrCanvas.toBlob) {
          qrCanvas.toBlob(function (blob) {
            if (blob) triggerDownload(blob, fname);
          }, 'image/png');
        } else {
          var dataUrl = qrCanvas.toDataURL('image/png');
          var a = document.createElement('a');
          a.href = dataUrl;
          a.download = fname;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
        }
      });
    }

    // Batch actions
    if (copyAllBtn) {
      copyAllBtn.addEventListener('click', function () {
        if (!state.batchResult) return;
        var links = state.batchResult.rows
          .filter(function (r) { return r.status === 'ready' && r.exportUrl; })
          .map(function (r) { return r.exportUrl; });
        if (links.length === 0) return;
        copyTextToClipboard(links.join('\n')).then(function () {
          setStatusToast(tx('copiedAll', 'All export links copied.'), false);
        }).catch(function () {
          setStatusToast(tx('clipboardDenied', 'Clipboard access blocked.'), true);
        });
      });
    }

    if (exportCsvBtn) {
      exportCsvBtn.addEventListener('click', function () {
        if (!state.batchResult) return;
        function csvCell(v) {
          return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
        }
        var lines = ['Row,Input,Type,FileID,Format,ExportURL,Status'];
        state.batchResult.rows.forEach(function (r) {
          lines.push([
            csvCell(r.rowIndex),
            csvCell(r.raw),
            csvCell(r.parsed && r.parsed.type ? r.parsed.type : ''),
            csvCell(r.parsed && r.parsed.id ? r.parsed.id : ''),
            csvCell(r.exportFormat || ''),
            csvCell(r.exportUrl || ''),
            csvCell(r.status)
          ].join(','));
        });
        var blob = new Blob([lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
        triggerDownload(blob, 'gdocs-batch-export-links.csv');
      });
    }

    // Mobile sticky CTA scroll
    if (stickyCta) {
      stickyCta.addEventListener('click', function (ev) {
        ev.preventDefault();
        var target = state.mode === 'batch'
          ? (batchResultsWrap || resultCard || toolShell)
          : ((document.body && document.body.getAttribute('data-tool-mode') === 'images' && $('zip-image-grid'))
            ? $('zip-image-grid')
            : (resultCard || toolShell));
        if (!target) return;
        var header = $('site-header');
        var offset = (header ? header.getBoundingClientRect().height : 64) + 12;
        var top = Math.max(0, Math.round(target.getBoundingClientRect().top + window.pageYOffset - offset));
        window.scrollTo({ top: top, behavior: 'smooth' });
      });
    }

    // Initial sync
    syncModeUI();
    syncDocTypeAndFormatUI();
    if (urlInput && String(urlInput.value || '').trim()) {
      processSingleInput(false);
    } else {
      setDetectStatus('idle', tx('statusWaiting', 'Paste a Google Docs, Sheets, Slides, or Drive link, or click a sample chip above.'));
      renderResultCard();
    }
  }

  function initAll() {
    initThemeToggle();
    initNavDrawer();
    initLangSwitcher();
    initSupportControls();
    initGDocsWorkbench();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAll);
  } else {
    initAll();
  }
})();
