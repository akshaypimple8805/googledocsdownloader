/*!
 * GDocsDownloader - Pure Vanilla JS Zero-Dependency Engine
 * Universal Google Workspace URL parser, official export URL & snippet builders,
 * standard Byte-mode QR code matrix & Canvas renderer (Versions 1-12, ECC M),
 * and browser-native ZIP image unpacker (DecompressionStream 'deflate-raw') + CRC32 Store ZIP builder.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.GDocsEngine = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var DOC_TYPES = ['docs', 'sheets', 'slides', 'drive'];

  var FORMATS_BY_TYPE = {
    docs: ['pdf', 'docx', 'md', 'epub', 'zip', 'html', 'txt', 'rtf', 'odt'],
    sheets: ['xlsx', 'csv', 'tsv', 'pdf', 'ods', 'zip', 'html'],
    slides: ['pptx', 'pdf', 'odp', 'txt', 'png', 'jpeg', 'svg'],
    drive: ['drive_direct', 'drive_uc']
  };

  var FORMAT_META = {
    pdf: { ext: 'pdf', label: 'PDF', mime: 'application/pdf' },
    docx: { ext: 'docx', label: 'DOCX (Word)', mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' },
    md: { ext: 'md', label: 'Markdown (.md)', mime: 'text/markdown' },
    epub: { ext: 'epub', label: 'EPUB', mime: 'application/epub+zip' },
    zip: { ext: 'zip', label: 'HTML + Images (.zip)', mime: 'application/zip' },
    html: { ext: 'html', label: 'HTML', mime: 'text/html' },
    txt: { ext: 'txt', label: 'Plain Text (.txt)', mime: 'text/plain' },
    rtf: { ext: 'rtf', label: 'RTF', mime: 'application/rtf' },
    odt: { ext: 'odt', label: 'ODT', mime: 'application/vnd.oasis.opendocument.text' },
    xlsx: { ext: 'xlsx', label: 'XLSX (Excel)', mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' },
    csv: { ext: 'csv', label: 'CSV', mime: 'text/csv' },
    tsv: { ext: 'tsv', label: 'TSV', mime: 'text/tab-separated-values' },
    ods: { ext: 'ods', label: 'ODS', mime: 'application/vnd.oasis.opendocument.spreadsheet' },
    pptx: { ext: 'pptx', label: 'PPTX (PowerPoint)', mime: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' },
    odp: { ext: 'odp', label: 'ODP', mime: 'application/vnd.oasis.opendocument.presentation' },
    png: { ext: 'png', label: 'PNG Image', mime: 'image/png' },
    jpeg: { ext: 'jpg', label: 'JPEG Image', mime: 'image/jpeg' },
    svg: { ext: 'svg', label: 'SVG Vector', mime: 'image/svg+xml' },
    drive_direct: { ext: 'bin', label: 'Direct Download', mime: 'application/octet-stream' },
    drive_uc: { ext: 'bin', label: 'Classic UC Download', mime: 'application/octet-stream' }
  };

  var DEMO_URLS = {
    docs: 'https://docs.google.com/document/d/1F8kfSE9pz5R6Chfz6MI_saHNfOdiWT0UY88S8YRl1IE/edit',
    sheets: 'https://docs.google.com/spreadsheets/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms/edit#gid=0',
    slides: 'https://docs.google.com/presentation/d/1u2hcbi7N7M1fjXfrZPSyfP3ZZM3Y3F_1roHTq5PtKNU/edit#slide=id.p',
    drive: 'https://drive.google.com/file/d/1F8kfSE9pz5R6Chfz6MI_saHNfOdiWT0UY88S8YRl1IE/view?usp=sharing'
  };

  function normalizeDocType(t) {
    var s = String(t || '').toLowerCase().trim();
    if (s === 'doc' || s === 'docs' || s === 'document' || s === 'word' || s === 'pdf' || s === 'images') return 'docs';
    if (s === 'sheet' || s === 'sheets' || s === 'spreadsheet' || s === 'spreadsheets') return 'sheets';
    if (s === 'slide' || s === 'slides' || s === 'presentation') return 'slides';
    if (s === 'drive' || s === 'file') return 'drive';
    return 'docs';
  }

  function decodeParam(val) {
    try {
      return decodeURIComponent(String(val || '').replace(/\+/g, ' '));
    } catch (e) {
      return String(val || '');
    }
  }

  function parseQueryAndHash(urlObj) {
    var params = Object.create(null);
    var search = String(urlObj.search || '').replace(/^\?/, '');
    if (search) {
      search.split('&').forEach(function (pair) {
        if (!pair) return;
        var eq = pair.indexOf('=');
        var k = eq >= 0 ? decodeParam(pair.slice(0, eq)) : decodeParam(pair);
        var v = eq >= 0 ? decodeParam(pair.slice(eq + 1)) : '';
        params[k] = v;
      });
    }
    var hash = String(urlObj.hash || '').replace(/^#/, '');
    var hashParams = Object.create(null);
    if (hash) {
      hash.split('&').forEach(function (pair) {
        if (!pair) return;
        var eq = pair.indexOf('=');
        if (eq >= 0) {
          hashParams[decodeParam(pair.slice(0, eq))] = decodeParam(pair.slice(eq + 1));
        }
      });
    }
    return { query: params, hash: hashParams, rawHash: hash };
  }

  function isLikelyGoogleFileId(raw) {
    if (!/^[A-Za-z0-9_-]{25,160}$/.test(raw)) return false;
    var hasUpper = /[A-Z]/.test(raw);
    var hasLower = /[a-z]/.test(raw);
    var hasDigit = /[0-9]/.test(raw);
    if (!hasUpper || !hasLower || !hasDigit) return false;
    var hyphens = (raw.match(/-/g) || []).length;
    if (hyphens >= 3) {
      var parts = raw.split('-');
      var allWordOrNum = parts.every(function (p) {
        return /^[A-Za-z]+$/.test(p) || /^[0-9]+$/.test(p);
      });
      if (allWordOrNum || hyphens >= 4) return false;
    }
    return true;
  }

  function parseGoogleUrl(rawInput, preferredType) {
    var raw = String(rawInput || '').trim();
    var fallbackType = normalizeDocType(preferredType || 'docs');

    if (!raw) {
      return {
        valid: false,
        raw: '',
        errorCode: 'emptyInput',
        errorKey: 'statusWaiting',
        error: 'Paste a Google Docs, Sheets, Slides, or Drive URL, or enter a 25+ character File ID.'
      };
    }

    // Bare File ID check: high-entropy [A-Za-z0-9_-]{25,}
    if (isLikelyGoogleFileId(raw)) {
      return {
        valid: true,
        raw: raw,
        type: fallbackType,
        id: raw,
        pubId: null,
        isPublished: false,
        isBareId: true,
        gid: null,
        range: null,
        pageId: null,
        resourceKey: null,
        host: ''
      };
    }

    var candidate = raw;
    if (/^(docs\.google\.com|drive\.google\.com|drive\.usercontent\.google\.com|forms\.gle)\//i.test(candidate)) {
      candidate = 'https://' + candidate;
    }

    var urlObj;
    try {
      urlObj = new URL(candidate);
    } catch (e) {
      return {
        valid: false,
        raw: raw,
        errorCode: 'invalidUrl',
        errorKey: 'invalidUrlError',
        error: 'Enter a valid Google Docs, Sheets, Slides, Drive link, or File ID (25+ characters).'
      };
    }

    var host = String(urlObj.hostname || '').toLowerCase();
    var path = String(urlObj.pathname || '');
    var parsedParts = parseQueryAndHash(urlObj);
    var q = parsedParts.query;
    var h = parsedParts.hash;
    var resourceKey = q.resourcekey || q.resourceKey || null;

    var isGoogleHost = (
      host === 'docs.google.com' ||
      host === 'drive.google.com' ||
      host === 'drive.usercontent.google.com' ||
      host === 'forms.gle'
    );

    if (!isGoogleHost) {
      return {
        valid: false,
        raw: raw,
        errorCode: 'invalidUrl',
        errorKey: 'invalidUrlError',
        error: 'Only official Google Docs, Sheets, Slides, or Google Drive URLs are supported.'
      };
    }

    // Reject Google Forms
    if (host === 'forms.gle' || /^\/forms(?:\/u\/\d+)?\/d\//i.test(path)) {
      return {
        valid: false,
        raw: raw,
        type: 'forms',
        errorCode: 'formsUnsupported',
        errorKey: 'formsUnsupportedError',
        error: 'Google Forms cannot be downloaded as documents via export URLs. Open the form owner menu to export responses as CSV.'
      };
    }

    // Reject Google Drive Folders cleanly
    var folderMatch = path.match(/^\/drive(?:\/u\/\d+)?\/folders\/([A-Za-z0-9_-]{10,})/i);
    if (folderMatch || /\/folderview/i.test(path)) {
      return {
        valid: false,
        raw: raw,
        type: 'folder',
        id: folderMatch ? folderMatch[1] : (q.id || ''),
        errorCode: 'foldersUnsupported',
        errorKey: 'foldersNoteError',
        error: 'Google Drive folders do not expose a single direct download URL. Open the folder in Google Drive to download as ZIP, or paste individual file links.'
      };
    }

    // Published /d/e/<PUB_ID>/... links for Docs, Sheets, Slides
    var pubMatch = path.match(/^\/(document|spreadsheets|presentation)(?:\/u\/\d+)?\/d\/e\/([A-Za-z0-9_-]{15,})/i);
    if (pubMatch) {
      var pubSection = pubMatch[1].toLowerCase();
      var pubType = pubSection === 'document' ? 'docs' : (pubSection === 'spreadsheets' ? 'sheets' : 'slides');
      var pubId = pubMatch[2];
      var pubGid = q.gid != null && q.gid !== '' ? String(q.gid) : (h.gid != null && h.gid !== '' ? String(h.gid) : null);
      return {
        valid: true,
        raw: raw,
        type: pubType,
        id: pubId,
        pubId: pubId,
        isPublished: true,
        isBareId: false,
        gid: pubGid,
        range: q.range || null,
        pageId: null,
        resourceKey: resourceKey,
        host: host
      };
    }

    // Google Docs: /document/d/<ID>/... or /document/u/0/d/<ID>/...
    var docsMatch = path.match(/^\/document(?:\/u\/\d+)?\/d\/([A-Za-z0-9_-]{15,})/i);
    if (host === 'docs.google.com' && docsMatch) {
      return {
        valid: true,
        raw: raw,
        type: 'docs',
        id: docsMatch[1],
        pubId: null,
        isPublished: false,
        isBareId: false,
        gid: null,
        range: null,
        pageId: null,
        resourceKey: resourceKey,
        host: host
      };
    }

    // Google Sheets: /spreadsheets/d/<ID>/...
    var sheetsMatch = path.match(/^\/spreadsheets(?:\/u\/\d+)?\/d\/([A-Za-z0-9_-]{15,})/i);
    if (host === 'docs.google.com' && sheetsMatch) {
      var gid = null;
      if (q.gid != null && q.gid !== '' && /^\d+$/.test(String(q.gid))) {
        gid = String(q.gid);
      } else if (h.gid != null && h.gid !== '' && /^\d+$/.test(String(h.gid))) {
        gid = String(h.gid);
      }
      return {
        valid: true,
        raw: raw,
        type: 'sheets',
        id: sheetsMatch[1],
        pubId: null,
        isPublished: false,
        isBareId: false,
        gid: gid,
        range: q.range ? String(q.range) : null,
        pageId: null,
        resourceKey: resourceKey,
        host: host
      };
    }

    // Google Slides: /presentation/d/<ID>/...
    var slidesMatch = path.match(/^\/presentation(?:\/u\/\d+)?\/d\/([A-Za-z0-9_-]{15,})/i);
    if (host === 'docs.google.com' && slidesMatch) {
      var pageId = null;
      var slideParam = h.slide || q.slide || q.pageid || '';
      if (slideParam) {
        var pidMatch = String(slideParam).match(/^(?:id\.)?([A-Za-z0-9_:-]+)$/);
        if (pidMatch) {
          pageId = pidMatch[1];
        }
      }
      return {
        valid: true,
        raw: raw,
        type: 'slides',
        id: slidesMatch[1],
        pubId: null,
        isPublished: false,
        isBareId: false,
        gid: null,
        range: null,
        pageId: pageId,
        resourceKey: resourceKey,
        host: host
      };
    }

    // Google Drive: /file/d/<ID>/..., /open?id=<ID>, /uc?id=<ID>, drive.usercontent.google.com/download?id=<ID>
    var driveFileMatch = path.match(/^\/file(?:\/u\/\d+)?\/d\/([A-Za-z0-9_-]{15,})/i);
    if (driveFileMatch) {
      return {
        valid: true,
        raw: raw,
        type: 'drive',
        id: driveFileMatch[1],
        pubId: null,
        isPublished: false,
        isBareId: false,
        gid: null,
        range: null,
        pageId: null,
        resourceKey: resourceKey,
        host: host
      };
    }

    if (
      (host === 'drive.google.com' && (/^\/open$/i.test(path) || /^\/uc$/i.test(path) || /^\/thumbnail$/i.test(path))) ||
      (host === 'drive.usercontent.google.com' && /^\/download$/i.test(path)) ||
      (host === 'docs.google.com' && /^\/uc$/i.test(path))
    ) {
      var qId = String(q.id || '').trim();
      if (/^[A-Za-z0-9_-]{15,160}$/.test(qId)) {
        return {
          valid: true,
          raw: raw,
          type: 'drive',
          id: qId,
          pubId: null,
          isPublished: false,
          isBareId: false,
          gid: null,
          range: null,
          pageId: null,
          resourceKey: resourceKey,
          host: host
        };
      }
    }

    return {
      valid: false,
      raw: raw,
      errorCode: 'invalidUrl',
      errorKey: 'invalidUrlError',
      error: 'Could not find a Google Docs, Sheets, Slides, or Drive File ID in that URL.'
    };
  }

  function parseBatchUrls(text, max) {
    var limit = typeof max === 'number' && max > 0 ? max : 20;
    var lines = String(text || '').split(/\r?\n/);
    var tokens = [];
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i].trim();
      if (!line) continue;
      // Split multiple space-separated URLs if pasted on one line
      if (/^https?:\/\//i.test(line) && /\s+https?:\/\//i.test(line)) {
        var parts = line.split(/\s+(?=https?:\/\/)/i);
        for (var p = 0; p < parts.length; p++) {
          if (parts[p].trim()) tokens.push(parts[p].trim());
        }
      } else {
        tokens.push(line);
      }
    }

    var seen = Object.create(null);
    var rows = [];
    var uniqueItems = [];
    var validCount = 0;
    var duplicateCount = 0;
    var errorCount = 0;
    var truncatedCount = 0;

    for (var idx = 0; idx < tokens.length; idx++) {
      var rawToken = tokens[idx];
      var parsed = parseGoogleUrl(rawToken);
      if (!parsed.valid) {
        errorCount++;
        rows.push({
          rowIndex: idx + 1,
          raw: rawToken,
          valid: false,
          duplicate: false,
          status: 'error',
          parsed: parsed,
          error: parsed.error,
          errorKey: parsed.errorKey
        });
        continue;
      }

      var key = parsed.type + ':' + parsed.id;
      if (seen[key]) {
        duplicateCount++;
        rows.push({
          rowIndex: idx + 1,
          raw: rawToken,
          valid: true,
          duplicate: true,
          status: 'duplicate',
          parsed: parsed,
          error: '',
          errorKey: ''
        });
        continue;
      }

      if (uniqueItems.length >= limit) {
        truncatedCount++;
        rows.push({
          rowIndex: idx + 1,
          raw: rawToken,
          valid: false,
          duplicate: false,
          status: 'limit_exceeded',
          parsed: parsed,
          error: 'Batch limit of ' + limit + ' unique links reached.',
          errorKey: 'batchLimitError'
        });
        continue;
      }

      seen[key] = true;
      validCount++;
      uniqueItems.push(parsed);
      rows.push({
        rowIndex: idx + 1,
        raw: rawToken,
        valid: true,
        duplicate: false,
        status: 'ready',
        parsed: parsed,
        error: '',
        errorKey: ''
      });
    }

    return {
      rows: rows,
      uniqueItems: uniqueItems,
      totalLines: tokens.length,
      validCount: validCount,
      duplicateCount: duplicateCount,
      errorCount: errorCount,
      truncatedCount: truncatedCount,
      max: limit
    };
  }

  function appendParam(url, key, value) {
    if (value == null || value === '') return url;
    var sep = url.indexOf('?') >= 0 ? '&' : '?';
    return url + sep + encodeURIComponent(key) + '=' + encodeURIComponent(String(value));
  }

  function buildFormatUrlForType(parsed, fmt, opts) {
    var type = normalizeDocType(opts && opts.type ? opts.type : parsed.type);
    var id = parsed.id;
    var rk = parsed.resourceKey;

    if (parsed.isPublished) {
      var pubBase = type === 'sheets'
        ? 'https://docs.google.com/spreadsheets/d/e/' + encodeURIComponent(id) + '/pubhtml'
        : (type === 'slides'
          ? 'https://docs.google.com/presentation/d/e/' + encodeURIComponent(id) + '/pub'
          : 'https://docs.google.com/document/d/e/' + encodeURIComponent(id) + '/pub');
      return pubBase;
    }

    if (type === 'docs') {
      var docFmt = FORMATS_BY_TYPE.docs.indexOf(fmt) >= 0 ? fmt : 'pdf';
      var docUrl = 'https://docs.google.com/document/d/' + encodeURIComponent(id) + '/export?format=' + encodeURIComponent(docFmt);
      if (rk) docUrl = appendParam(docUrl, 'resourcekey', rk);
      return docUrl;
    }

    if (type === 'sheets') {
      var sheetFmt = FORMATS_BY_TYPE.sheets.indexOf(fmt) >= 0 ? fmt : 'xlsx';
      var sheetUrl = 'https://docs.google.com/spreadsheets/d/' + encodeURIComponent(id) + '/export?format=' + encodeURIComponent(sheetFmt);
      var gid = opts && opts.gid != null && String(opts.gid).trim() !== ''
        ? String(opts.gid).trim()
        : parsed.gid;
      var range = opts && opts.range != null && String(opts.range).trim() !== ''
        ? String(opts.range).trim()
        : parsed.range;

      if (gid != null && gid !== '') {
        sheetUrl = appendParam(sheetUrl, 'gid', gid);
      }
      if (range) {
        sheetUrl = appendParam(sheetUrl, 'range', range);
      }
      if (sheetFmt === 'pdf') {
        var size = opts && opts.pdfSize ? String(opts.pdfSize).toLowerCase() : 'a4';
        if (size !== 'a4' && size !== 'letter' && size !== 'legal') size = 'a4';
        var portrait = opts && opts.pdfOrientation === 'landscape' ? 'false'
          : (opts && opts.portrait === false || opts && opts.portrait === 'false' ? 'false' : 'true');
        var fitw = opts && (opts.fitw === false || opts.fitw === 'false') ? 'false' : 'true';
        var gridlines = opts && (opts.gridlines === false || opts.gridlines === 'false') ? 'false' : 'true';
        var fzr = opts && (opts.fzr === false || opts.fzr === 'false') ? 'false' : 'true';
        sheetUrl = appendParam(sheetUrl, 'size', size);
        sheetUrl = appendParam(sheetUrl, 'portrait', portrait);
        sheetUrl = appendParam(sheetUrl, 'fitw', fitw);
        sheetUrl = appendParam(sheetUrl, 'gridlines', gridlines);
        sheetUrl = appendParam(sheetUrl, 'fzr', fzr);
      }
      if (rk) sheetUrl = appendParam(sheetUrl, 'resourcekey', rk);
      return sheetUrl;
    }

    if (type === 'slides') {
      var slideFmt = FORMATS_BY_TYPE.slides.indexOf(fmt) >= 0 ? fmt : 'pptx';
      var slideUrl = 'https://docs.google.com/presentation/d/' + encodeURIComponent(id) + '/export?format=' + encodeURIComponent(slideFmt);
      var pageId = opts && opts.pageId != null && String(opts.pageId).trim() !== ''
        ? String(opts.pageId).trim().replace(/^id\./, '')
        : parsed.pageId;
      if (pageId && (slideFmt === 'png' || slideFmt === 'jpeg' || slideFmt === 'svg')) {
        slideUrl = appendParam(slideUrl, 'pageid', pageId);
      }
      if (rk) slideUrl = appendParam(slideUrl, 'resourcekey', rk);
      return slideUrl;
    }

    // Drive
    if (fmt === 'drive_uc') {
      var ucUrl = 'https://drive.google.com/uc?export=download&id=' + encodeURIComponent(id);
      if (rk) ucUrl = appendParam(ucUrl, 'resourcekey', rk);
      return ucUrl;
    }
    var directUrl = 'https://drive.usercontent.google.com/download?id=' + encodeURIComponent(id) + '&export=download&confirm=t';
    if (rk) directUrl = appendParam(directUrl, 'resourcekey', rk);
    return directUrl;
  }

  function buildExportUrls(parsed, options) {
    if (!parsed || !parsed.valid) {
      return null;
    }
    var opts = options || {};
    var type = normalizeDocType(opts.type || parsed.type);
    var allowed = FORMATS_BY_TYPE[type] || FORMATS_BY_TYPE.docs;
    var fmt = opts.format && allowed.indexOf(opts.format) >= 0 ? opts.format : allowed[0];
    var id = parsed.id;
    var rk = parsed.resourceKey;

    var directUrl = buildFormatUrlForType(parsed, fmt, Object.assign({}, opts, { type: type }));
    var altExportUrl = null;
    if (!parsed.isPublished && type === 'slides') {
      altExportUrl = 'https://docs.google.com/presentation/d/' + encodeURIComponent(id) + '/export?exportFormat=' + encodeURIComponent(fmt);
      var pid = opts.pageId != null && String(opts.pageId).trim() !== ''
        ? String(opts.pageId).trim().replace(/^id\./, '')
        : parsed.pageId;
      if (pid && (fmt === 'png' || fmt === 'jpeg' || fmt === 'svg')) {
        altExportUrl = appendParam(altExportUrl, 'pageid', pid);
      }
    }

    var previewUrl = '';
    var mobileBasicUrl = '';
    var copyUrl = '';

    if (parsed.isPublished) {
      previewUrl = directUrl;
      mobileBasicUrl = appendParam(directUrl, 'embedded', 'true');
      copyUrl = directUrl;
    } else if (type === 'docs') {
      previewUrl = 'https://docs.google.com/document/d/' + encodeURIComponent(id) + '/preview';
      mobileBasicUrl = 'https://docs.google.com/document/d/' + encodeURIComponent(id) + '/mobilebasic';
      copyUrl = 'https://docs.google.com/document/d/' + encodeURIComponent(id) + '/copy';
    } else if (type === 'sheets') {
      previewUrl = 'https://docs.google.com/spreadsheets/d/' + encodeURIComponent(id) + '/preview';
      mobileBasicUrl = 'https://docs.google.com/spreadsheets/d/' + encodeURIComponent(id) + '/htmlview';
      copyUrl = 'https://docs.google.com/spreadsheets/d/' + encodeURIComponent(id) + '/copy';
    } else if (type === 'slides') {
      previewUrl = 'https://docs.google.com/presentation/d/' + encodeURIComponent(id) + '/preview';
      mobileBasicUrl = 'https://docs.google.com/presentation/d/' + encodeURIComponent(id) + '/present';
      copyUrl = 'https://docs.google.com/presentation/d/' + encodeURIComponent(id) + '/copy';
    } else {
      previewUrl = 'https://drive.google.com/file/d/' + encodeURIComponent(id) + '/preview';
      mobileBasicUrl = 'https://drive.google.com/file/d/' + encodeURIComponent(id) + '/view';
      copyUrl = 'https://drive.google.com/uc?export=download&id=' + encodeURIComponent(id);
    }

    if (rk && !parsed.isPublished) {
      previewUrl = appendParam(previewUrl, 'resourcekey', rk);
    }

    var allFormats = allowed.map(function (f) {
      var meta = FORMAT_META[f] || { ext: f, label: f.toUpperCase(), mime: 'application/octet-stream' };
      return {
        format: f,
        label: meta.label,
        ext: meta.ext,
        mime: meta.mime,
        url: buildFormatUrlForType(parsed, f, Object.assign({}, opts, { type: type }))
      };
    });

    var meta = FORMAT_META[fmt] || { ext: fmt, label: fmt.toUpperCase() };
    var shortId = id.length > 10 ? id.slice(0, 8) : id;
    var suggestedFilename = 'google-' + type + '-' + shortId + '.' + meta.ext;

    return {
      type: type,
      id: id,
      format: fmt,
      formatLabel: meta.label,
      ext: meta.ext,
      isPublished: Boolean(parsed.isPublished),
      isBareId: Boolean(parsed.isBareId),
      directUrl: directUrl,
      altExportUrl: altExportUrl,
      previewUrl: previewUrl,
      mobileBasicUrl: mobileBasicUrl,
      copyUrl: copyUrl,
      driveClassicUrl: type === 'drive' ? buildFormatUrlForType(parsed, 'drive_uc', opts) : null,
      driveThumbnailUrl: type === 'drive' ? ('https://drive.google.com/thumbnail?id=' + encodeURIComponent(id) + '&sz=w1000') : null,
      suggestedFilename: suggestedFilename,
      allFormats: allFormats
    };
  }

  function escAttr(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function buildSnippets(parsed, exportResult, customLabel) {
    if (!parsed || !parsed.valid || !exportResult) {
      return {
        html_link: '',
        html_img: '',
        markdown: '',
        curl: '',
        iframe_preview: ''
      };
    }
    var url = exportResult.directUrl;
    var preview = exportResult.previewUrl || url;
    var label = customLabel || ('Download ' + exportResult.type.toUpperCase() + ' (' + exportResult.formatLabel + ')');
    var imgSrc = url;
    if (exportResult.type === 'drive') {
      imgSrc = 'https://drive.google.com/uc?export=view&id=' + encodeURIComponent(exportResult.id);
    } else if (exportResult.type === 'docs' || exportResult.type === 'sheets' || (exportResult.type === 'slides' && exportResult.format !== 'png' && exportResult.format !== 'jpeg' && exportResult.format !== 'svg')) {
      imgSrc = 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(exportResult.id) + '&sz=w1000';
    }

    return {
      html_link: '<a href="' + escAttr(url) + '" target="_blank" rel="noopener noreferrer">' + escAttr(label) + '</a>',
      html_img: '<img src="' + escAttr(imgSrc) + '" alt="' + escAttr(label) + '" loading="lazy" />',
      markdown: '[' + label + '](' + url + ')',
      curl: 'curl -L "' + url + '" -o "' + exportResult.suggestedFilename + '"',
      iframe_preview: '<iframe src="' + escAttr(preview) + '" width="100%" height="600" style="border:0;" loading="lazy" title="Google Document Preview"></iframe>'
    };
  }

  /* ========================================================================
     Pure-JS Standard Byte-Mode QR Code Encoder (Versions 1-12, ECC Level M)
     Supports up to 287 UTF-8 bytes with Reed-Solomon ECC & 8-Mask Evaluation
     ======================================================================== */
  var QR_EXP = new Uint8Array(512);
  var QR_LOG = new Uint8Array(256);
  (function initGf256() {
    var x = 1;
    for (var i = 0; i < 255; i++) {
      QR_EXP[i] = x;
      QR_LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (var j = 255; j < 512; j++) {
      QR_EXP[j] = QR_EXP[j - 255];
    }
  })();

  function gfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return QR_EXP[QR_LOG[a] + QR_LOG[b]];
  }

  function rsGeneratorPoly(degree) {
    var poly = [1];
    for (var i = 0; i < degree; i++) {
      var next = new Array(poly.length + 1);
      for (var z = 0; z < next.length; z++) next[z] = 0;
      var rootVal = QR_EXP[i];
      for (var j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], rootVal);
      }
      poly = next;
    }
    return poly;
  }

  function rsComputeEcc(data, ecCount) {
    var gen = rsGeneratorPoly(ecCount);
    var res = new Uint8Array(data.length + ecCount);
    res.set(data, 0);
    for (var i = 0; i < data.length; i++) {
      var factor = res[i];
      if (factor !== 0) {
        for (var j = 0; j < gen.length; j++) {
          res[i + j] ^= gfMul(gen[j], factor);
        }
      }
    }
    return res.slice(data.length);
  }

  // ISO/IEC 18004 Versions 1-12, Error Correction Level M
  // [version, dataCapBytes, ecPerBlock, [[blockCount, dataPerBlock], ...], alignCenters]
  var QR_VERSIONS_M = [
    null,
    [1, 14, 10, [[1, 16]], []],
    [2, 26, 16, [[1, 28]], [6, 18]],
    [3, 42, 26, [[1, 44]], [6, 22]],
    [4, 62, 18, [[2, 32]], [6, 26]],
    [5, 84, 24, [[2, 43]], [6, 30]],
    [6, 106, 16, [[4, 27]], [6, 34]],
    [7, 122, 18, [[4, 31]], [6, 22, 38]],
    [8, 152, 22, [[2, 38], [2, 39]], [6, 24, 42]],
    [9, 180, 22, [[3, 36], [2, 37]], [6, 26, 46]],
    [10, 213, 26, [[4, 43], [1, 44]], [6, 28, 50]],
    [11, 251, 30, [[1, 50], [4, 51]], [6, 30, 54]],
    [12, 287, 22, [[6, 36], [2, 37]], [6, 32, 58]]
  ];

  function encodeUtf8(str) {
    if (typeof TextEncoder !== 'undefined') {
      return new TextEncoder().encode(String(str));
    }
    var s = unescape(encodeURIComponent(String(str)));
    var arr = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) arr[i] = s.charCodeAt(i);
    return arr;
  }

  function decodeUtf8(bytes) {
    if (typeof TextDecoder !== 'undefined') {
      return new TextDecoder('utf-8', { fatal: false }).decode(bytes);
    }
    var out = '';
    for (var i = 0; i < bytes.length; i++) out += String.fromCharCode(bytes[i]);
    try {
      return decodeURIComponent(escape(out));
    } catch (e) {
      return out;
    }
  }

  function bchFormatInfo(ecBits2, mask3) {
    var data = ((ecBits2 & 3) << 3) | (mask3 & 7);
    var d = data << 10;
    var g = 0x537;
    for (var i = 14; i >= 10; i--) {
      if ((d >>> i) & 1) d ^= g << (i - 10);
    }
    return ((data << 10) | d) ^ 0x5412;
  }

  function bchVersionInfo(version) {
    var d = version << 12;
    var g = 0x1f25;
    for (var i = 17; i >= 12; i--) {
      if ((d >>> i) & 1) d ^= g << (i - 12);
    }
    return (version << 12) | d;
  }

  function applyQrMask(maskId, r, c) {
    switch (maskId) {
      case 0: return ((r + c) % 2) === 0;
      case 1: return (r % 2) === 0;
      case 2: return (c % 3) === 0;
      case 3: return ((r + c) % 3) === 0;
      case 4: return ((Math.floor(r / 2) + Math.floor(c / 3)) % 2) === 0;
      case 5: return (((r * c) % 2) + ((r * c) % 3)) === 0;
      case 6: return ((((r * c) % 2) + ((r * c) % 3)) % 2) === 0;
      default: return ((((r + c) % 2) + ((r * c) % 3)) % 2) === 0;
    }
  }

  function qrPenaltyScore(mat) {
    var n = mat.length;
    var score = 0;
    var r, c, runLen, last;

    // N1: 5+ consecutive same color in rows and cols
    for (r = 0; r < n; r++) {
      runLen = 1;
      last = mat[r][0];
      for (c = 1; c < n; c++) {
        if (mat[r][c] === last) {
          runLen++;
        } else {
          if (runLen >= 5) score += 3 + (runLen - 5);
          runLen = 1;
          last = mat[r][c];
        }
      }
      if (runLen >= 5) score += 3 + (runLen - 5);
    }
    for (c = 0; c < n; c++) {
      runLen = 1;
      last = mat[0][c];
      for (r = 1; r < n; r++) {
        if (mat[r][c] === last) {
          runLen++;
        } else {
          if (runLen >= 5) score += 3 + (runLen - 5);
          runLen = 1;
          last = mat[r][c];
        }
      }
      if (runLen >= 5) score += 3 + (runLen - 5);
    }

    // N2: 2x2 blocks
    for (r = 0; r < n - 1; r++) {
      for (c = 0; c < n - 1; c++) {
        var v = mat[r][c];
        if (v === mat[r][c + 1] && v === mat[r + 1][c] && v === mat[r + 1][c + 1]) {
          score += 3;
        }
      }
    }

    // N3: finder-like 1:1:3:1:1 patterns
    var p1 = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0];
    var p2 = [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1];
    for (r = 0; r < n; r++) {
      for (c = 0; c <= n - 11; c++) {
        var m1 = true;
        var m2 = true;
        var k;
        for (k = 0; k < 11; k++) {
          if (mat[r][c + k] !== p1[k]) m1 = false;
          if (mat[r][c + k] !== p2[k]) m2 = false;
        }
        if (m1 || m2) score += 40;
      }
    }
    for (c = 0; c < n; c++) {
      for (r = 0; r <= n - 11; r++) {
        var cm1 = true;
        var cm2 = true;
        var ck;
        for (ck = 0; ck < 11; ck++) {
          if (mat[r + ck][c] !== p1[ck]) cm1 = false;
          if (mat[r + ck][c] !== p2[ck]) cm2 = false;
        }
        if (cm1 || cm2) score += 40;
      }
    }

    // N4: dark ratio
    var dark = 0;
    for (r = 0; r < n; r++) {
      for (c = 0; c < n; c++) {
        if (mat[r][c]) dark++;
      }
    }
    var pct = (dark * 100) / (n * n);
    var k5 = Math.floor(Math.abs(pct - 50) / 5);
    score += k5 * 10;
    return score;
  }

  function generateQrMatrix(text) {
    var payload = encodeUtf8(text);
    var spec = null;
    for (var v = 1; v < QR_VERSIONS_M.length; v++) {
      if (payload.length <= QR_VERSIONS_M[v][1]) {
        spec = QR_VERSIONS_M[v];
        break;
      }
    }
    if (!spec) {
      return {
        ok: false,
        error: 'URL exceeds 287-byte QR capacity (' + payload.length + ' bytes).'
      };
    }

    var version = spec[0];
    var ecPerBlock = spec[2];
    var blockGroups = spec[3];
    var alignCenters = spec[4];

    var totalDataCw = 0;
    for (var g = 0; g < blockGroups.length; g++) {
      totalDataCw += blockGroups[g][0] * blockGroups[g][1];
    }

    // Build bit stream: Byte mode (0100) + length (8 or 16 bits) + payload + terminator + pad
    var bits = [];
    function pushBits(val, len) {
      for (var b = len - 1; b >= 0; b--) {
        bits.push((val >>> b) & 1);
      }
    }
    pushBits(4, 4);
    pushBits(payload.length, version >= 10 ? 16 : 8);
    for (var i = 0; i < payload.length; i++) {
      pushBits(payload[i], 8);
    }
    var maxDataBits = totalDataCw * 8;
    var termLen = Math.min(4, maxDataBits - bits.length);
    pushBits(0, termLen);
    while (bits.length % 8 !== 0) bits.push(0);
    var padBytes = [0xec, 0x11];
    var padIdx = 0;
    while (bits.length < maxDataBits) {
      pushBits(padBytes[padIdx & 1], 8);
      padIdx++;
    }

    var dataCw = new Uint8Array(totalDataCw);
    for (var cwIdx = 0; cwIdx < totalDataCw; cwIdx++) {
      var byteVal = 0;
      for (var bit = 0; bit < 8; bit++) {
        byteVal = (byteVal << 1) | bits[cwIdx * 8 + bit];
      }
      dataCw[cwIdx] = byteVal;
    }

    // Split into blocks and compute Reed-Solomon ECC
    var dataBlocks = [];
    var ecBlocks = [];
    var offset = 0;
    for (var bg = 0; bg < blockGroups.length; bg++) {
      var count = blockGroups[bg][0];
      var len = blockGroups[bg][1];
      for (var bc = 0; bc < count; bc++) {
        var blk = dataCw.slice(offset, offset + len);
        offset += len;
        dataBlocks.push(blk);
        ecBlocks.push(rsComputeEcc(blk, ecPerBlock));
      }
    }

    // Interleave data + ECC codewords
    var interleaved = [];
    var maxBlkLen = 0;
    for (var db = 0; db < dataBlocks.length; db++) {
      if (dataBlocks[db].length > maxBlkLen) maxBlkLen = dataBlocks[db].length;
    }
    for (var col = 0; col < maxBlkLen; col++) {
      for (var r1 = 0; r1 < dataBlocks.length; r1++) {
        if (col < dataBlocks[r1].length) interleaved.push(dataBlocks[r1][col]);
      }
    }
    for (var ecol = 0; ecol < ecPerBlock; ecol++) {
      for (var r2 = 0; r2 < ecBlocks.length; r2++) {
        interleaved.push(ecBlocks[r2][ecol]);
      }
    }

    var size = version * 4 + 17;
    var base = new Array(size);
    var isFunc = new Array(size);
    for (var row = 0; row < size; row++) {
      base[row] = new Uint8Array(size);
      isFunc[row] = new Uint8Array(size);
    }

    function setFunc(r, c, dark) {
      if (r < 0 || r >= size || c < 0 || c >= size) return;
      base[r][c] = dark ? 1 : 0;
      isFunc[r][c] = 1;
    }

    function drawFinder(top, left) {
      for (var dr = -1; dr <= 7; dr++) {
        for (var dc = -1; dc <= 7; dc++) {
          var rr = top + dr;
          var cc = left + dc;
          if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
          var inBox = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
          var dark = inBox && (
            dr === 0 || dr === 6 || dc === 0 || dc === 6 ||
            (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4)
          );
          setFunc(rr, cc, dark);
        }
      }
    }

    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    // Timing patterns
    for (var t = 8; t < size - 8; t++) {
      setFunc(6, t, t % 2 === 0);
      setFunc(t, 6, t % 2 === 0);
    }

    // Alignment patterns
    for (var ar = 0; ar < alignCenters.length; ar++) {
      for (var ac = 0; ac < alignCenters.length; ac++) {
        var cy = alignCenters[ar];
        var cx = alignCenters[ac];
        if ((cy <= 8 && cx <= 8) || (cy <= 8 && cx >= size - 8) || (cy >= size - 8 && cx <= 8)) {
          continue;
        }
        for (var dy = -2; dy <= 2; dy++) {
          for (var dx = -2; dx <= 2; dx++) {
            var aDark = Math.abs(dy) === 2 || Math.abs(dx) === 2 || (dy === 0 && dx === 0);
            setFunc(cy + dy, cx + dx, aDark);
          }
        }
      }
    }

    // Reserve format info + dark module
    for (var fi = 0; fi < 9; fi++) {
      if (fi !== 6) {
        setFunc(8, fi, false);
        setFunc(fi, 8, false);
      }
    }
    for (var fj = 0; fj < 8; fj++) {
      setFunc(8, size - 1 - fj, false);
      if (fj < 7) setFunc(size - 1 - fj, 8, false);
    }
    setFunc(4 * version + 9, 8, true);

    // Version info for >= 7
    if (version >= 7) {
      var verBits = bchVersionInfo(version);
      for (var vi = 0; vi < 18; vi++) {
        var vDark = ((verBits >>> vi) & 1) === 1;
        var vr = Math.floor(vi / 3);
        var vc = size - 11 + (vi % 3);
        setFunc(vr, vc, vDark);
        setFunc(vc, vr, vDark);
      }
    }

    // Place data bits zig-zag upward/downward right-to-left
    var allBits = [];
    for (var ib = 0; ib < interleaved.length; ib++) {
      var val = interleaved[ib];
      for (var bk = 7; bk >= 0; bk--) {
        allBits.push((val >>> bk) & 1);
      }
    }

    var bitPos = 0;
    var upward = true;
    for (var rightCol = size - 1; rightCol > 0; rightCol -= 2) {
      if (rightCol === 6) rightCol--;
      for (var step = 0; step < size; step++) {
        var rPos = upward ? (size - 1 - step) : step;
        for (var cOff = 0; cOff < 2; cOff++) {
          var cPos = rightCol - cOff;
          if (!isFunc[rPos][cPos]) {
            base[rPos][cPos] = bitPos < allBits.length ? allBits[bitPos++] : 0;
          }
        }
      }
      upward = !upward;
    }

    // Try all 8 masks and pick lowest penalty
    var bestMask = 0;
    var bestScore = Infinity;
    var bestMat = null;

    for (var maskId = 0; maskId < 8; maskId++) {
      var cand = new Array(size);
      for (var mr = 0; mr < size; mr++) {
        cand[mr] = new Uint8Array(base[mr]);
        for (var mc = 0; mc < size; mc++) {
          if (!isFunc[mr][mc] && applyQrMask(maskId, mr, mc)) {
            cand[mr][mc] ^= 1;
          }
        }
      }
      // Write format info (ECC M = 00)
      var fmtBits = bchFormatInfo(0, maskId);
      for (var k = 0; k < 15; k++) {
        var fDark = ((fmtBits >>> k) & 1) === 1 ? 1 : 0;
        if (k < 6) cand[k][8] = fDark;
        else if (k < 8) cand[k + 1][8] = fDark;
        else cand[size - 15 + k][8] = fDark;

        if (k < 8) cand[8][size - 1 - k] = fDark;
        else if (k < 9) cand[8][7] = fDark;
        else cand[8][14 - k] = fDark;
      }

      var penalty = qrPenaltyScore(cand);
      if (penalty < bestScore) {
        bestScore = penalty;
        bestMask = maskId;
        bestMat = cand;
      }
    }

    return {
      ok: true,
      version: version,
      size: size,
      mask: bestMask,
      matrix: bestMat,
      byteLength: payload.length
    };
  }

  function renderQrToCanvas(canvas, text, options) {
    if (!canvas || !canvas.getContext) {
      return { ok: false, error: 'Canvas element not available.' };
    }
    var qr = generateQrMatrix(text);
    var opts = options || {};
    var bg = opts.background || '#ffffff';
    var fg = opts.foreground || '#0f1f1c';
    var targetPx = opts.sizePx || 184;

    var ctx = canvas.getContext('2d');
    if (!qr.ok) {
      canvas.width = targetPx;
      canvas.height = targetPx;
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, targetPx, targetPx);
      return qr;
    }

    var quiet = 4;
    var totalModules = qr.size + quiet * 2;
    var scale = Math.max(2, Math.floor(targetPx / totalModules));
    var pxSize = totalModules * scale;

    canvas.width = pxSize;
    canvas.height = pxSize;
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, pxSize, pxSize);
    ctx.fillStyle = fg;

    for (var r = 0; r < qr.size; r++) {
      for (var c = 0; c < qr.size; c++) {
        if (qr.matrix[r][c]) {
          ctx.fillRect((c + quiet) * scale, (r + quiet) * scale, scale, scale);
        }
      }
    }

    return {
      ok: true,
      version: qr.version,
      size: qr.size,
      pixelSize: pxSize
    };
  }

  /* ========================================================================
     Pure-JS CRC32 + ZIP Unpacker (DecompressionStream 'deflate-raw') + Store ZIP
     ======================================================================== */
  var CRC_TABLE = (function () {
    var t = new Uint32Array(256);
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) {
        c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      }
      t[n] = c >>> 0;
    }
    return t;
  })();

  function crc32(bytes) {
    var u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes || 0);
    var crc = 0xffffffff;
    for (var i = 0; i < u8.length; i++) {
      crc = CRC_TABLE[(crc ^ u8[i]) & 0xff] ^ (crc >>> 8);
    }
    return (crc ^ 0xffffffff) >>> 0;
  }

  function readU16LE(buf, off) {
    return buf[off] | (buf[off + 1] << 8);
  }

  function readU32LE(buf, off) {
    return (buf[off] | (buf[off + 1] << 8) | (buf[off + 2] << 16) | (buf[off + 3] << 24)) >>> 0;
  }

  function writeU16LE(buf, off, val) {
    buf[off] = val & 0xff;
    buf[off + 1] = (val >>> 8) & 0xff;
  }

  function writeU32LE(buf, off, val) {
    buf[off] = val & 0xff;
    buf[off + 1] = (val >>> 8) & 0xff;
    buf[off + 2] = (val >>> 16) & 0xff;
    buf[off + 3] = (val >>> 24) & 0xff;
  }

  function concatBytes(chunks) {
    var total = 0;
    for (var i = 0; i < chunks.length; i++) total += chunks[i].length;
    var out = new Uint8Array(total);
    var off = 0;
    for (var j = 0; j < chunks.length; j++) {
      out.set(chunks[j], off);
      off += chunks[j].length;
    }
    return out;
  }

  async function inflateRawBytes(compressedBytes) {
    if (typeof DecompressionStream === 'undefined') {
      throw new Error('DecompressionStream is not supported in this browser.');
    }
    var stream = new DecompressionStream('deflate-raw');
    var writer = stream.writable.getWriter();
    writer.write(compressedBytes);
    writer.close();

    var reader = stream.readable.getReader();
    var chunks = [];
    while (true) {
      var res = await reader.read();
      if (res.done) break;
      if (res.value) chunks.push(res.value);
    }
    return concatBytes(chunks);
  }

  async function parseZipEntries(zipInput) {
    var u8 = zipInput instanceof Uint8Array
      ? zipInput
      : new Uint8Array(zipInput || 0);

    if (u8.length < 22) {
      throw new Error('File is too small to be a valid ZIP archive.');
    }

    // Locate End of Central Directory (0x06054b50)
    var minOff = Math.max(0, u8.length - 65557);
    var eocdOff = -1;
    for (var pos = u8.length - 22; pos >= minOff; pos--) {
      if (u8[pos] === 0x50 && u8[pos + 1] === 0x4b && u8[pos + 2] === 0x05 && u8[pos + 3] === 0x06) {
        var commentLen = readU16LE(u8, pos + 20);
        if (pos + 22 + commentLen <= u8.length) {
          eocdOff = pos;
          break;
        }
      }
    }
    if (eocdOff < 0) {
      throw new Error('Invalid ZIP archive: End of Central Directory signature not found.');
    }

    var totalEntries = readU16LE(u8, eocdOff + 10);
    var cdSize = readU32LE(u8, eocdOff + 12);
    var cdOffset = readU32LE(u8, eocdOff + 16);

    if (cdOffset + cdSize > eocdOff) {
      throw new Error('Corrupt ZIP archive: Central Directory exceeds archive bounds.');
    }

    var entries = [];
    var cursor = cdOffset;
    for (var i = 0; i < totalEntries && cursor + 46 <= eocdOff; i++) {
      if (readU32LE(u8, cursor) !== 0x02014b50) {
        throw new Error('Corrupt ZIP archive: invalid Central Directory entry header.');
      }
      var method = readU16LE(u8, cursor + 10);
      var expectedCrc = readU32LE(u8, cursor + 16);
      var compSize = readU32LE(u8, cursor + 20);
      var uncompSize = readU32LE(u8, cursor + 24);
      var nameLen = readU16LE(u8, cursor + 28);
      var extraLen = readU16LE(u8, cursor + 30);
      var cmtLen = readU16LE(u8, cursor + 32);
      var lfhOffset = readU32LE(u8, cursor + 42);

      var nameBytes = u8.slice(cursor + 46, cursor + 46 + nameLen);
      var name = decodeUtf8(nameBytes);
      cursor += 46 + nameLen + extraLen + cmtLen;

      if (!name || name.slice(-1) === '/') continue;

      if (lfhOffset + 30 > u8.length || readU32LE(u8, lfhOffset) !== 0x04034b50) {
        throw new Error('Corrupt ZIP archive: missing Local File Header for ' + name);
      }
      var lfhNameLen = readU16LE(u8, lfhOffset + 26);
      var lfhExtraLen = readU16LE(u8, lfhOffset + 28);
      var dataStart = lfhOffset + 30 + lfhNameLen + lfhExtraLen;
      var dataEnd = dataStart + compSize;
      if (dataEnd > u8.length) {
        throw new Error('Corrupt ZIP archive: entry exceeds file length for ' + name);
      }

      var slice = u8.slice(dataStart, dataEnd);
      var outBytes;
      if (method === 0) {
        outBytes = slice;
      } else if (method === 8) {
        outBytes = await inflateRawBytes(slice);
      } else {
        throw new Error('Unsupported ZIP compression method (' + method + ') for ' + name);
      }

      var actualCrc = crc32(outBytes);
      entries.push({
        name: name,
        method: method,
        compressedSize: compSize,
        size: outBytes.length,
        expectedSize: uncompSize,
        crcValid: actualCrc === expectedCrc,
        bytes: outBytes
      });
    }

    return entries;
  }

  function detectImageMime(name, bytes) {
    var lower = String(name || '').toLowerCase();
    if (/\.png$/.test(lower)) return { ext: 'png', mime: 'image/png' };
    if (/\.jpe?g$/.test(lower)) return { ext: 'jpg', mime: 'image/jpeg' };
    if (/\.gif$/.test(lower)) return { ext: 'gif', mime: 'image/gif' };
    if (/\.webp$/.test(lower)) return { ext: 'webp', mime: 'image/webp' };
    if (/\.svg$/.test(lower)) return { ext: 'svg', mime: 'image/svg+xml' };
    if (/\.bmp$/.test(lower)) return { ext: 'bmp', mime: 'image/bmp' };

    if (bytes && bytes.length >= 8) {
      if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
        return { ext: 'png', mime: 'image/png' };
      }
      if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
        return { ext: 'jpg', mime: 'image/jpeg' };
      }
      if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46) {
        return { ext: 'gif', mime: 'image/gif' };
      }
    }
    return null;
  }

  function readImageDimensions(ext, bytes) {
    if (!bytes || bytes.length < 10) return { width: 0, height: 0 };
    if (ext === 'png' && bytes.length >= 24 && bytes[0] === 0x89 && bytes[1] === 0x50) {
      var pw = ((bytes[16] << 24) | (bytes[17] << 16) | (bytes[18] << 8) | bytes[19]) >>> 0;
      var ph = ((bytes[20] << 24) | (bytes[21] << 16) | (bytes[22] << 8) | bytes[23]) >>> 0;
      return { width: pw, height: ph };
    }
    if (ext === 'gif' && bytes.length >= 10) {
      return { width: bytes[6] | (bytes[7] << 8), height: bytes[8] | (bytes[9] << 8) };
    }
    if (ext === 'jpg' && bytes[0] === 0xff && bytes[1] === 0xd8) {
      var pos = 2;
      while (pos + 9 < bytes.length) {
        if (bytes[pos] !== 0xff) break;
        var marker = bytes[pos + 1];
        if (marker === 0xd8 || marker === 0xd9) {
          pos += 2;
          continue;
        }
        var segLen = (bytes[pos + 2] << 8) | bytes[pos + 3];
        if (marker >= 0xc0 && marker <= 0xc3) {
          var jh = (bytes[pos + 5] << 8) | bytes[pos + 6];
          var jw = (bytes[pos + 7] << 8) | bytes[pos + 8];
          return { width: jw, height: jh };
        }
        if (segLen < 2) break;
        pos += 2 + segLen;
      }
    }
    if (ext === 'webp' && bytes.length >= 30 && bytes[0] === 0x52 && bytes[1] === 0x49) {
      if (bytes[12] === 0x56 && bytes[13] === 0x50 && bytes[14] === 0x38 && bytes[15] === 0x20) {
        return {
          width: ((bytes[26] | (bytes[27] << 8)) & 0x3fff),
          height: ((bytes[28] | (bytes[29] << 8)) & 0x3fff)
        };
      }
    }
    if (ext === 'svg') {
      var txt = decodeUtf8(bytes.slice(0, Math.min(bytes.length, 2048)));
      var vb = txt.match(/viewBox=["']\s*[\d.-]+\s+[\d.-]+\s+([\d.]+)\s+([\d.]+)/i);
      if (vb) {
        return { width: Math.round(parseFloat(vb[1]) || 0), height: Math.round(parseFloat(vb[2]) || 0) };
      }
    }
    return { width: 0, height: 0 };
  }

  async function unpackDocsZipImages(zipInput) {
    var entries = await parseZipEntries(zipInput);
    var images = [];
    var nonImageCount = 0;

    for (var i = 0; i < entries.length; i++) {
      var entry = entries[i];
      var info = detectImageMime(entry.name, entry.bytes);
      if (!info) {
        nonImageCount++;
        continue;
      }
      var slash = entry.name.lastIndexOf('/');
      var basename = slash >= 0 ? entry.name.slice(slash + 1) : entry.name;
      var dims = readImageDimensions(info.ext, entry.bytes);
      images.push({
        name: entry.name,
        basename: basename || ('image-' + (images.length + 1) + '.' + info.ext),
        ext: info.ext,
        mime: info.mime,
        size: entry.bytes.length,
        width: dims.width,
        height: dims.height,
        bytes: entry.bytes
      });
    }

    return {
      totalEntries: entries.length,
      imageCount: images.length,
      nonImageCount: nonImageCount,
      images: images
    };
  }

  function dosDateTime(date) {
    var d = date instanceof Date ? date : new Date();
    var year = Math.max(1980, d.getFullYear());
    var dosTime = ((d.getHours() & 0x1f) << 11) | ((d.getMinutes() & 0x3f) << 5) | ((d.getSeconds() >> 1) & 0x1f);
    var dosDate = (((year - 1980) & 0x7f) << 9) | (((d.getMonth() + 1) & 0x0f) << 5) | (d.getDate() & 0x1f);
    return { time: dosTime, date: dosDate };
  }

  function buildZipBytes(entries) {
    var list = Array.isArray(entries) ? entries : [];
    var dt = dosDateTime(new Date());
    var localParts = [];
    var cdParts = [];
    var offset = 0;
    var usedNames = Object.create(null);

    for (var i = 0; i < list.length; i++) {
      var item = list[i] || {};
      var rawName = String(item.name || ('image-' + (i + 1) + '.png'));
      if (usedNames[rawName]) {
        var dot = rawName.lastIndexOf('.');
        rawName = dot > 0
          ? rawName.slice(0, dot) + '-' + (i + 1) + rawName.slice(dot)
          : rawName + '-' + (i + 1);
      }
      usedNames[rawName] = true;

      var nameBytes = encodeUtf8(rawName);
      var data = item.bytes instanceof Uint8Array ? item.bytes : new Uint8Array(item.bytes || 0);
      var crc = crc32(data);
      var size = data.length >>> 0;

      var lfh = new Uint8Array(30 + nameBytes.length);
      writeU32LE(lfh, 0, 0x04034b50);
      writeU16LE(lfh, 4, 20);
      writeU16LE(lfh, 6, 0x0800);
      writeU16LE(lfh, 8, 0);
      writeU16LE(lfh, 10, dt.time);
      writeU16LE(lfh, 12, dt.date);
      writeU32LE(lfh, 14, crc);
      writeU32LE(lfh, 18, size);
      writeU32LE(lfh, 22, size);
      writeU16LE(lfh, 26, nameBytes.length);
      writeU16LE(lfh, 28, 0);
      lfh.set(nameBytes, 30);

      localParts.push(lfh, data);

      var cdh = new Uint8Array(46 + nameBytes.length);
      writeU32LE(cdh, 0, 0x02014b50);
      writeU16LE(cdh, 4, 20);
      writeU16LE(cdh, 6, 20);
      writeU16LE(cdh, 8, 0x0800);
      writeU16LE(cdh, 10, 0);
      writeU16LE(cdh, 12, dt.time);
      writeU16LE(cdh, 14, dt.date);
      writeU32LE(cdh, 16, crc);
      writeU32LE(cdh, 20, size);
      writeU32LE(cdh, 24, size);
      writeU16LE(cdh, 28, nameBytes.length);
      writeU16LE(cdh, 30, 0);
      writeU16LE(cdh, 32, 0);
      writeU16LE(cdh, 34, 0);
      writeU16LE(cdh, 36, 0);
      writeU32LE(cdh, 38, 0);
      writeU32LE(cdh, 42, offset >>> 0);
      cdh.set(nameBytes, 46);

      cdParts.push(cdh);
      offset += lfh.length + data.length;
    }

    var cdSize = 0;
    for (var j = 0; j < cdParts.length; j++) cdSize += cdParts[j].length;

    var eocd = new Uint8Array(22);
    writeU32LE(eocd, 0, 0x06054b50);
    writeU16LE(eocd, 4, 0);
    writeU16LE(eocd, 6, 0);
    writeU16LE(eocd, 8, list.length);
    writeU16LE(eocd, 10, list.length);
    writeU32LE(eocd, 12, cdSize >>> 0);
    writeU32LE(eocd, 16, offset >>> 0);
    writeU16LE(eocd, 20, 0);

    return concatBytes(localParts.concat(cdParts, [eocd]));
  }

  function buildZipBlob(entries) {
    var bytes = buildZipBytes(entries);
    if (typeof Blob !== 'undefined') {
      return new Blob([bytes], { type: 'application/zip' });
    }
    return bytes;
  }

  return {
    DOC_TYPES: DOC_TYPES,
    FORMATS_BY_TYPE: FORMATS_BY_TYPE,
    FORMAT_META: FORMAT_META,
    DEMO_URLS: DEMO_URLS,
    normalizeDocType: normalizeDocType,
    parseGoogleUrl: parseGoogleUrl,
    parseBatchUrls: parseBatchUrls,
    buildExportUrls: buildExportUrls,
    buildSnippets: buildSnippets,
    generateQrMatrix: generateQrMatrix,
    renderQrToCanvas: renderQrToCanvas,
    crc32: crc32,
    parseZipEntries: parseZipEntries,
    unpackDocsZipImages: unpackDocsZipImages,
    buildZipBytes: buildZipBytes,
    buildZipBlob: buildZipBlob
  };
});
