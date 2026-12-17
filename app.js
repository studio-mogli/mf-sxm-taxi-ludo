/* ==========================================================================
   LUDO TAXI SERVICES SXM — app.js
   Core UI, Root-Level Portal Pickers, WhatsApp Pre-Fill Compiler &
   Modular Auto-Detect / Auto-Hide Language Loader.
   ========================================================================== */

window.StudioMogli = (function () {
  'use strict';

  /* ========================================================================
     BLOCK 1: CONFIGURATION, FALLBACKS & STATE
     ======================================================================== */
  var CONFIG = {
    whatsappBase: 'https://wa.me/590690611312',
    defaultLang: 'en',
    storageKey: 'ludo_sxm_lang'
  };

  function buildCalendarFromLocale(locale, placeholder, dateFormat) {
    var fmtLong = new Intl.DateTimeFormat(locale, { month: 'long' });
    var fmtShort = new Intl.DateTimeFormat(locale, { month: 'short' });
    var fmtWeek = new Intl.DateTimeFormat(locale, { weekday: 'short' });
    var cap = function (s) {
      var clean = s.replace(/\.$/, '');
      return clean.charAt(0).toUpperCase() + clean.slice(1);
    };

    var months = [];
    var shortMonths = [];
    for (var m = 0; m < 12; m++) {
      var dt = new Date(2026, m, 15);
      months.push(cap(fmtLong.format(dt)));
      shortMonths.push(fmtShort.format(dt).replace(/\.$/, ''));
    }

    var weekdays = [];
    for (var d = 0; d < 7; d++) {
      weekdays.push(cap(fmtWeek.format(new Date(2026, 1, 1 + d))).slice(0, 2));
    }

    return {
      months: months,
      shortMonths: shortMonths,
      weekdays: weekdays,
      placeholder: placeholder || 'Select date',
      dateFormat: dateFormat || 'mdy'
    };
  }

  var DEFAULT_PICKERS = {
    routes: [
      {
        id: 'airport',
        code: 'SXM',
        label: 'SXM Airport ↔ Grand-Case / Resorts',
        meta: 'Princess Juliana arrivals & departures',
        full: 'SXM Airport (Princess Juliana) ↔ Grand-Case / Resorts'
      },
      {
        id: 'beach',
        code: 'GC',
        label: 'Grand-Case / Anse Marcel / Pinel',
        meta: 'Local pickups & Cul-de-Sac ferry returns',
        full: 'Grand-Case / Anse Marcel / Pinel Island (Cul-de-Sac)'
      },
      {
        id: 'tour',
        code: 'TOUR',
        label: 'Private Island / Cruise Stop Tour',
        meta: 'Custom scenic & wildlife stops at your pace',
        full: 'Private Island Day Tour / Cruise Stop'
      },
      {
        id: 'evening',
        code: 'DINE',
        label: 'Evening Dining Pickup',
        meta: 'Boulevard de Grand Case + return option',
        full: 'Grand-Case Evening / Dinner Pickup'
      }
    ],
    pax: [
      {
        id: '1-2',
        badge: '1–2',
        label: '1–2 Guests',
        meta: 'Solo traveler or couple · Private A/C van'
      },
      {
        id: '3-4',
        badge: '3–4',
        label: '3–4 Guests',
        meta: 'Small group or family with luggage'
      },
      {
        id: '5-7',
        badge: '5–7',
        label: '5–7 Guests (Family / Group)',
        meta: 'Spacious group seating & cargo room'
      }
    ],
    calendar: buildCalendarFromLocale('en-US', 'Select date', 'mdy')
  };

  var DEFAULT_WA = {
    general:
      "Hello Ludo! I'd like to check availability for a private ride with Ludo Taxi Services SXM.",
    routes: {
      airport:
        "Hello Ludo! I need an SXM Airport transfer.\n• Flight / Date & Time:\n• Hotel / Villa:\n• Passengers:",
      beach:
        "Hello Ludo! I'd like to book a local or beach transfer (Grand-Case, Anse Marcel, or Cul-de-Sac / Pinel Island).",
      tour:
        "Hello Ludo! I'd like to plan a private island tour or cruise stop ride in St. Martin."
    },
    van: {
      van_day:
        "Hello Ludo! I'd like to book a daytime transfer in your private A/C van.",
      van_evening:
        "Hello Ludo! I'd like to reserve an evening / dinner pickup in Grand-Case (with return pickup option).",
      chauffeur:
        "Hello Ludo! I saw your 5-star reviews and would love to arrange a ride during our stay in St. Martin."
    },
    localTemplate:
      "Hello Ludo! I'd like to schedule a pickup to/from {dest} in St. Martin.",
    quote: {
      intro: "Hello Ludo! I'd like to check availability for a private ride:",
      routeLabel: 'Route',
      paxLabel: 'Passengers',
      dateLabel: 'Date'
    }
  };

  var registry = (window.SITE_LANGS = window.SITE_LANGS || {});
  var fallbackMeta = { title: document.title, description: '' };
  var fallbackStrings = {};
  var availableLangs = [];

  var currentLang = CONFIG.defaultLang;
  var activePicker = null;
  var selectedRoute = 'airport';
  var selectedPax = '1-2';
  var selectedDate = null;

  var todayLocal = (function () {
    var now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  })();
  var calViewYear = todayLocal.getFullYear();
  var calViewMonth = todayLocal.getMonth();

  try {
    console.log(
      '%c STUDIO MOGLI %c Engineered for Ludo Taxi Services SXM — https://studiomogli.com ',
      'background:#0D1117;color:#C99A3B;font-weight:700;padding:4px 8px;border-radius:4px 0 0 4px;',
      'background:#F8F6F1;color:#0D1117;padding:4px 8px;border:1px solid #E4DFD4;border-radius:0 4px 4px 0;'
    );
  } catch (_) {}

  /* ========================================================================
     BLOCK 2: HELPERS, STORAGE & PACK ACCESSORS
     ======================================================================== */
  function hasOwn(obj, key) {
    return Boolean(obj) && Object.prototype.hasOwnProperty.call(obj, key);
  }

  function isLoadedPack(code) {
    return Boolean(code && registry[code] && typeof registry[code] === 'object');
  }

  function getActivePack() {
    return isLoadedPack(currentLang) ? registry[currentLang] : null;
  }

  function getPickerData() {
    var pack = getActivePack();
    var p = (pack && pack.pickers) || {};
    var cal = DEFAULT_PICKERS.calendar;

    if (p.calendar) {
      if (Array.isArray(p.calendar.months) && p.calendar.months.length === 12) {
        cal = p.calendar;
      } else if (p.calendar.locale) {
        cal = buildCalendarFromLocale(
          p.calendar.locale,
          p.calendar.placeholder,
          p.calendar.dateFormat
        );
      }
    }

    return {
      routes: Array.isArray(p.routes) && p.routes.length ? p.routes : DEFAULT_PICKERS.routes,
      pax: Array.isArray(p.pax) && p.pax.length ? p.pax : DEFAULT_PICKERS.pax,
      calendar: cal
    };
  }

  function getWaData() {
    var pack = getActivePack();
    return (pack && pack.wa) ? pack.wa : DEFAULT_WA;
  }

  function readStoredLang() {
    try {
      return window.localStorage.getItem(CONFIG.storageKey) || '';
    } catch (_) {
      return '';
    }
  }

  function saveStoredLang(code) {
    try {
      window.localStorage.setItem(CONFIG.storageKey, code);
    } catch (_) {}
  }

  function getQueryLang() {
    try {
      var params = new URLSearchParams(window.location.search);
      return (params.get('lang') || '').trim().toLowerCase();
    } catch (_) {
      return '';
    }
  }

  function snapshotFallbacks() {
    var descEl = document.querySelector('meta[name="description"]');
    if (descEl) {
      fallbackMeta.description = descEl.getAttribute('content') || '';
    }

    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      var key = el.getAttribute('data-i18n');
      if (key && !hasOwn(fallbackStrings, key)) {
        fallbackStrings[key] = el.innerHTML;
      }
    });
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* ========================================================================
     BLOCK 3: WHATSAPP PRE-FILL COMPILER
     ======================================================================== */
  function buildWaUrl(message) {
    var text = (message || DEFAULT_WA.general).trim();
    return CONFIG.whatsappBase + '?text=' + encodeURIComponent(text);
  }

  function updateAllWhatsAppLinks() {
    var wa = getWaData();
    var waRoutes = wa.routes || DEFAULT_WA.routes;
    var waVan = wa.van || DEFAULT_WA.van;
    var localTpl = wa.localTemplate || DEFAULT_WA.localTemplate;

    document.querySelectorAll('[data-wa-type]').forEach(function (el) {
      var type = el.getAttribute('data-wa-type');
      var key = el.getAttribute('data-wa-key');
      var message = wa.general || DEFAULT_WA.general;

      if (type === 'route' && key) {
        message = waRoutes[key] || DEFAULT_WA.routes[key] || message;
      } else if (type === 'van' && key) {
        message = waVan[key] || DEFAULT_WA.van[key] || message;
      } else if (type === 'local') {
        var dest = el.getAttribute('data-wa-dest') || 'St. Martin';
        message = localTpl.replace('{dest}', dest);
      }

      el.setAttribute('href', buildWaUrl(message));
    });
  }

  /* ========================================================================
     BLOCK 4: DATE FORMATTING & CUSTOM PORTAL PICKER RENDERERS
     ======================================================================== */
  function formatLocalizedDate(dateObj) {
    var cal = getPickerData().calendar;
    var m = cal.shortMonths[dateObj.getMonth()];
    var d = dateObj.getDate();
    var y = dateObj.getFullYear();
    return cal.dateFormat === 'dmy' ? d + ' ' + m + ' ' + y : m + ' ' + d + ', ' + y;
  }

  function formatLocalKey(dateObj) {
    var y = dateObj.getFullYear();
    var m = String(dateObj.getMonth() + 1).padStart(2, '0');
    var d = String(dateObj.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + d;
  }

  function renderRoutePicker() {
    var routes = getPickerData().routes;
    var container = document.getElementById('route-options');
    var codeEl = document.getElementById('route-display-code');
    var textEl = document.getElementById('route-display-text');
    var current = routes.find(function (o) { return o.id === selectedRoute; }) || routes[0];

    selectedRoute = current.id;
    if (codeEl) codeEl.textContent = current.code;
    if (textEl) textEl.textContent = current.label;
    if (!container) return;

    container.innerHTML = routes.map(function (opt) {
      var isSelected = opt.id === selectedRoute;
      return (
        '<button type="button" role="option" data-route-id="' + escapeHtml(opt.id) + '" aria-selected="' + isSelected + '" class="w-full flex items-center justify-between gap-3 px-4 py-3.5 rounded-[14px] border text-left transition focus:outline-none focus-visible:ring-2 focus-visible:ring-gold ' +
        (isSelected ? 'bg-limestone border-gold' : 'border-hairline hover:bg-limestone hover:border-gold/60') + '">' +
          '<span class="flex items-center gap-3 min-w-0">' +
            '<span class="min-w-[48px] text-center px-2 py-1 rounded-lg bg-obsidian text-gold text-[11px] font-bold tracking-wider shrink-0">' + escapeHtml(opt.code) + '</span>' +
            '<span class="flex flex-col min-w-0">' +
              '<span class="text-sm font-semibold text-obsidian-ink leading-tight">' + escapeHtml(opt.label) + '</span>' +
              '<span class="text-xs text-slate mt-0.5">' + escapeHtml(opt.meta) + '</span>' +
            '</span>' +
          '</span>' +
          '<span class="w-5 h-5 rounded-full inline-flex items-center justify-center bg-gold text-obsidian shrink-0 transition ' + (isSelected ? 'opacity-100 scale-100' : 'opacity-0 scale-75') + '" aria-hidden="true">' +
            '<svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path stroke-linecap="round" stroke-linejoin="round" d="M4.5 12.75l6 6 9-13.5"/></svg>' +
          '</span>' +
        '</button>'
      );
    }).join('');
  }

  function renderPaxPicker() {
    var paxList = getPickerData().pax;
    var container = document.getElementById('pax-options');
    var textEl = document.getElementById('pax-display-text');
    var current = paxList.find(function (o) { return o.id === selectedPax; }) || paxList[0];

    selectedPax = current.id;
    if (textEl) textEl.textContent = current.label;
    if (!container) return;

    container.innerHTML = paxList.map(function (opt) {
      var isSelected = opt.id === selectedPax;
      return (
        '<button type="button" role="option" data-pax-id="' + escapeHtml(opt.id) + '" aria-selected="' + isSelected + '" class="w-full flex items-center justify-between gap-3 px-4 py-3.5 rounded-[14px] border text-left transition focus:outline-none focus-visible:ring-2 focus-visible:ring-gold ' +
        (isSelected ? 'bg-limestone border-gold' : 'border-hairline hover:bg-limestone hover:border-gold/60') + '">' +
          '<span class="flex items-center gap-3 min-w-0">' +
            '<span class="min-w-[48px] text-center px-2 py-1 rounded-lg bg-obsidian text-gold text-[11px] font-bold tracking-wider shrink-0">' + escapeHtml(opt.badge) + '</span>' +
            '<span class="flex flex-col min-w-0">' +
              '<span class="text-sm font-semibold text-obsidian-ink leading-tight">' + escapeHtml(opt.label) + '</span>' +
              '<span class="text-xs text-slate mt-0.5">' + escapeHtml(opt.meta) + '</span>' +
            '</span>' +
          '</span>' +
          '<span class="w-5 h-5 rounded-full inline-flex items-center justify-center bg-gold text-obsidian shrink-0 transition ' + (isSelected ? 'opacity-100 scale-100' : 'opacity-0 scale-75') + '" aria-hidden="true">' +
            '<svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path stroke-linecap="round" stroke-linejoin="round" d="M4.5 12.75l6 6 9-13.5"/></svg>' +
          '</span>' +
        '</button>'
      );
    }).join('');
  }

  function renderDateDisplay() {
    var el = document.getElementById('date-display-text');
    if (!el) return;

    if (selectedDate) {
      el.textContent = formatLocalizedDate(selectedDate);
      el.classList.remove('text-slate', 'font-medium');
      el.classList.add('text-obsidian-ink', 'font-semibold');
    } else {
      el.textContent = getPickerData().calendar.placeholder;
      el.classList.remove('text-obsidian-ink', 'font-semibold');
      el.classList.add('text-slate', 'font-medium');
    }
  }

  function renderCalendar() {
    var cal = getPickerData().calendar;
    var labelEl = document.getElementById('cal-month-label');
    var prevBtn = document.getElementById('cal-prev');
    var weekdaysEl = document.getElementById('cal-weekdays');
    var daysEl = document.getElementById('cal-days');
    if (!labelEl || !weekdaysEl || !daysEl) return;

    labelEl.textContent = cal.months[calViewMonth] + ' ' + calViewYear;

    if (prevBtn) {
      prevBtn.disabled =
        calViewYear === todayLocal.getFullYear() &&
        calViewMonth === todayLocal.getMonth();
    }

    weekdaysEl.innerHTML = cal.weekdays.map(function (w) {
      return '<span class="text-center text-[11px] font-bold uppercase tracking-wider text-gold-dark py-1">' + escapeHtml(w) + '</span>';
    }).join('');

    var firstDay = new Date(calViewYear, calViewMonth, 1).getDay();
    var daysInMonth = new Date(calViewYear, calViewMonth + 1, 0).getDate();
    var selectedKey = selectedDate ? formatLocalKey(selectedDate) : null;
    var todayKey = formatLocalKey(todayLocal);

    var html = '';
    for (var i = 0; i < firstDay; i++) {
      html += '<span class="aspect-square"></span>';
    }

    for (var day = 1; day <= daysInMonth; day++) {
      var cellDate = new Date(calViewYear, calViewMonth, day);
      var cellKey = formatLocalKey(cellDate);
      var isPast = cellDate < todayLocal;
      var isToday = cellKey === todayKey;
      var isSelected = cellKey === selectedKey;

      var cls = 'aspect-square rounded-xl text-sm font-semibold flex items-center justify-center border transition focus:outline-none focus-visible:ring-2 focus-visible:ring-gold ';
      if (isPast) {
        cls += 'border-transparent text-obsidian-ink/25 cursor-not-allowed';
      } else if (isSelected) {
        cls += 'bg-obsidian text-gold border-obsidian shadow-md';
      } else if (isToday) {
        cls += 'border-gold bg-gold/15 text-gold-dark hover:bg-limestone';
      } else {
        cls += 'border-transparent text-obsidian-ink hover:bg-limestone hover:border-gold';
      }

      html +=
        '<button type="button" class="' + cls + '"' +
        (isPast ? ' disabled' : ' data-cal-day="' + day + '"') +
        ' aria-pressed="' + isSelected + '">' + day + '</button>';
    }

    daysEl.innerHTML = html;
  }

  /* ========================================================================
     BLOCK 5: ROOT-LEVEL PORTAL LIFECYCLE
     ======================================================================== */
  function closeAllPickers(restoreFocus) {
    var previous = activePicker;

    ['route', 'pax', 'date'].forEach(function (name) {
      var sheet = document.getElementById('sm-' + name + '-sheet');
      var trigger = document.getElementById('trigger-' + name);
      if (sheet) sheet.classList.remove('is-open');
      if (trigger) trigger.setAttribute('aria-expanded', 'false');
    });

    var backdrop = document.getElementById('sm-overlay-backdrop');
    if (backdrop) backdrop.classList.remove('is-open');

    document.body.classList.remove('overflow-hidden');
    activePicker = null;

    if (restoreFocus && previous) {
      var prevTrigger = document.getElementById('trigger-' + previous);
      if (prevTrigger) prevTrigger.focus();
    }
  }

  function openPicker(name) {
    if (activePicker === name) {
      closeAllPickers(true);
      return;
    }

    closeAllPickers(false);

    var sheet = document.getElementById('sm-' + name + '-sheet');
    var trigger = document.getElementById('trigger-' + name);
    var backdrop = document.getElementById('sm-overlay-backdrop');
    if (!sheet || !trigger || !backdrop) return;

    if (name === 'date') {
      if (selectedDate) {
        calViewYear = selectedDate.getFullYear();
        calViewMonth = selectedDate.getMonth();
      } else {
        calViewYear = todayLocal.getFullYear();
        calViewMonth = todayLocal.getMonth();
      }
      renderCalendar();
    }

    backdrop.classList.add('is-open');
    sheet.classList.add('is-open');
    trigger.setAttribute('aria-expanded', 'true');
    document.body.classList.add('overflow-hidden');
    activePicker = name;

    window.requestAnimationFrame(function () {
      var focusTarget =
        sheet.querySelector('[aria-selected="true"]') ||
        sheet.querySelector('button:not([disabled])');
      if (focusTarget) focusTarget.focus({ preventScroll: true });
    });
  }

  function selectRoute(id) {
    selectedRoute = id;
    renderRoutePicker();
    closeAllPickers(true);
  }

  function selectPax(id) {
    selectedPax = id;
    renderPaxPicker();
    closeAllPickers(true);
  }

  function changeCalendarMonth(delta) {
    var nextDate = new Date(calViewYear, calViewMonth + delta, 1);
    var minMonth = new Date(todayLocal.getFullYear(), todayLocal.getMonth(), 1);
    if (nextDate < minMonth) return;
    calViewYear = nextDate.getFullYear();
    calViewMonth = nextDate.getMonth();
    renderCalendar();
  }

  function selectCalendarDate(y, m, d) {
    selectedDate = new Date(y, m, d);
    renderDateDisplay();
    renderCalendar();
    closeAllPickers(true);
  }

  function selectTodayDate() {
    selectedDate = new Date(
      todayLocal.getFullYear(),
      todayLocal.getMonth(),
      todayLocal.getDate()
    );
    calViewYear = todayLocal.getFullYear();
    calViewMonth = todayLocal.getMonth();
    renderDateDisplay();
    renderCalendar();
    closeAllPickers(true);
  }

  function clearSelectedDate() {
    selectedDate = null;
    renderDateDisplay();
    renderCalendar();
    closeAllPickers(true);
  }

  /* ========================================================================
     BLOCK 6: MODULAR LANGUAGE AUTO-DETECT, AUTO-HIDE & APPLY
     ======================================================================== */
  function setupLanguageSwitcher() {
    var switcher = document.getElementById('lang-switcher');
    var buttons = document.querySelectorAll('.lang-btn[data-lang]');
    availableLangs = [];

    buttons.forEach(function (btn) {
      var code = (btn.getAttribute('data-lang') || '').trim().toLowerCase();

      if (isLoadedPack(code)) {
        btn.hidden = false;
        btn.classList.remove('hidden');
        btn.removeAttribute('aria-hidden');

        if (availableLangs.indexOf(code) === -1) {
          availableLangs.push(code);
        }

        btn.addEventListener('click', function () {
          if (code !== currentLang) {
            setLanguage(code, true);
          }
        });
      } else {
        btn.hidden = true;
        btn.classList.add('hidden');
        btn.setAttribute('aria-hidden', 'true');
      }
    });

    if (switcher) {
      var hideBar = availableLangs.length <= 1;
      switcher.hidden = hideBar;
      switcher.classList.toggle('hidden', hideBar);
    }
  }

  function detectInitialLanguage() {
    var qLang = getQueryLang();
    if (qLang && availableLangs.indexOf(qLang) !== -1) return qLang;

    var saved = readStoredLang().trim().toLowerCase();
    if (saved && availableLangs.indexOf(saved) !== -1) return saved;

    try {
      var primary = (
        (Array.isArray(navigator.languages) && navigator.languages[0]) ||
        navigator.language ||
        ''
      ).trim().slice(0, 2).toLowerCase();

      if (primary && availableLangs.indexOf(primary) !== -1) {
        return primary;
      }
    } catch (_) {}

    if (availableLangs.indexOf(CONFIG.defaultLang) !== -1) {
      return CONFIG.defaultLang;
    }

    return availableLangs[0] || CONFIG.defaultLang;
  }

  function syncLangButtons(code) {
    var activeCls =
      'lang-btn px-2.5 sm:px-3 py-1.5 rounded-full text-xs font-bold tracking-wider transition-colors bg-gold text-obsidian';
    var inactiveCls =
      'lang-btn px-2.5 sm:px-3 py-1.5 rounded-full text-xs font-bold tracking-wider transition-colors text-white/80 hover:text-white';

    document.querySelectorAll('.lang-btn[data-lang]').forEach(function (btn) {
      if (btn.hidden) return;
      var isCurrent = (btn.getAttribute('data-lang') || '').trim().toLowerCase() === code;
      btn.className = isCurrent ? activeCls : inactiveCls;
      btn.setAttribute('aria-pressed', String(isCurrent));
    });
  }

  function setLanguage(code, persist) {
    var pack = isLoadedPack(code) ? registry[code] : null;
    var strings = (pack && pack.strings) || {};
    var meta = (pack && pack.meta) || {};

    currentLang = code;
    document.documentElement.lang = code;
    if (persist) saveStoredLang(code);

    document.title = meta.title || fallbackMeta.title;
    var descEl = document.querySelector('meta[name="description"]');
    if (descEl) {
      descEl.setAttribute('content', meta.description || fallbackMeta.description);
    }

    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      var key = el.getAttribute('data-i18n');
      if (!key) return;

      var val = hasOwn(strings, key)
        ? strings[key]
        : hasOwn(fallbackStrings, key)
          ? fallbackStrings[key]
          : '';

      el.innerHTML = val;

      if (key === 'review_note_meta') {
        var isEmpty = val.trim().length === 0;
        el.hidden = isEmpty;
        el.classList.toggle('hidden', isEmpty);
      }
    });

    syncLangButtons(code);
    renderRoutePicker();
    renderPaxPicker();
    renderDateDisplay();
    renderCalendar();
    updateAllWhatsAppLinks();
  }

  /* ========================================================================
     BLOCK 7: EVENT BINDINGS, MEDIA GUARD & SCROLL REVEAL
     ======================================================================== */
  function bindQuickQuoteForm() {
    var form = document.getElementById('quick-quote-form');
    if (!form) return;

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      closeAllPickers(false);

      try {
        var pickers = getPickerData();
        var wa = getWaData();
        var q = wa.quote || DEFAULT_WA.quote;

        var routeObj = pickers.routes.find(function (o) { return o.id === selectedRoute; }) || pickers.routes[0];
        var paxObj = pickers.pax.find(function (o) { return o.id === selectedPax; }) || pickers.pax[0];

        var lines = [
          q.intro,
          '• ' + q.routeLabel + ': ' + (routeObj.full || routeObj.label),
          '• ' + q.paxLabel + ': ' + paxObj.label
        ];

        if (selectedDate) {
          lines.push('• ' + q.dateLabel + ': ' + formatLocalizedDate(selectedDate));
        }

        window.open(buildWaUrl(lines.join('\n')), '_blank', 'noopener,noreferrer');
      } catch (_) {
        window.open(buildWaUrl(getWaData().general || DEFAULT_WA.general), '_blank', 'noopener,noreferrer');
      }
    });
  }

  function bindPortalControls() {
    document.querySelectorAll('[data-picker-open]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        openPicker(btn.getAttribute('data-picker-open'));
      });
    });

    document.querySelectorAll('[data-picker-close]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        closeAllPickers(true);
      });
    });

    var backdrop = document.getElementById('sm-overlay-backdrop');
    if (backdrop) {
      backdrop.addEventListener('click', function () {
        closeAllPickers(true);
      });
    }

    var routeList = document.getElementById('route-options');
    if (routeList) {
      routeList.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-route-id]');
        if (btn) selectRoute(btn.getAttribute('data-route-id'));
      });
    }

    var paxList = document.getElementById('pax-options');
    if (paxList) {
      paxList.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-pax-id]');
        if (btn) selectPax(btn.getAttribute('data-pax-id'));
      });
    }

    document.querySelectorAll('[data-cal-nav]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        changeCalendarMonth(parseInt(btn.getAttribute('data-cal-nav'), 10) || 0);
      });
    });

    document.querySelectorAll('[data-cal-action]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var action = btn.getAttribute('data-cal-action');
        if (action === 'clear') clearSelectedDate();
        if (action === 'today') selectTodayDate();
      });
    });

    var calDays = document.getElementById('cal-days');
    if (calDays) {
      calDays.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-cal-day]');
        if (!btn || btn.disabled) return;
        var day = parseInt(btn.getAttribute('data-cal-day'), 10);
        if (!isNaN(day)) {
          selectCalendarDate(calViewYear, calViewMonth, day);
        }
      });
    }

    document.addEventListener('keydown', function (e) {
      if (!activePicker) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        closeAllPickers(true);
        return;
      }

      if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && (activePicker === 'route' || activePicker === 'pax')) {
        var list = document.getElementById(activePicker + '-options');
        if (!list) return;
        var opts = Array.prototype.slice.call(list.querySelectorAll('[role="option"]'));
        if (!opts.length) return;
        e.preventDefault();
        var idx = opts.indexOf(document.activeElement);
        var nextIdx = e.key === 'ArrowDown'
          ? (idx + 1) % opts.length
          : (idx - 1 + opts.length) % opts.length;
        opts[nextIdx].focus();
      }
    });
  }

  function setupMediaGuardAndReveal() {
    document.querySelectorAll('[data-media-guard]').forEach(function (el) {
      el.addEventListener('contextmenu', function (e) { e.preventDefault(); });
      el.addEventListener('dragstart', function (e) { e.preventDefault(); });
    });

    var revealEls = document.querySelectorAll('.reveal');
    if ('IntersectionObserver' in window) {
      var observer = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              observer.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.08, rootMargin: '0px 0px -20px 0px' }
      );
      revealEls.forEach(function (el) { observer.observe(el); });
    } else {
      revealEls.forEach(function (el) { el.classList.add('is-visible'); });
    }
  }

  /* ========================================================================
     BLOCK 8: BOOTSTRAP
     ======================================================================== */
  function init() {
    var yearEl = document.getElementById('year');
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());

    snapshotFallbacks();
    bindQuickQuoteForm();
    bindPortalControls();
    setupMediaGuardAndReveal();
    setupLanguageSwitcher();

    if (availableLangs.length > 0) {
      setLanguage(detectInitialLanguage(), false);
    } else {
      renderRoutePicker();
      renderPaxPicker();
      renderDateDisplay();
      renderCalendar();
      updateAllWhatsAppLinks();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  return {
    setLanguage: setLanguage,
    openPicker: openPicker,
    closeAllPickers: function () { closeAllPickers(true); },
    selectRoute: selectRoute,
    selectPax: selectPax,
    changeCalendarMonth: changeCalendarMonth,
    selectCalendarDate: selectCalendarDate,
    selectTodayDate: selectTodayDate,
    clearSelectedDate: clearSelectedDate
  };
})();