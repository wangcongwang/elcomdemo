
(function () {
  'use strict';

  /* =====================================================================
     1. SETTINGS (edit here)
     Each preset is a set of on/off switches. A page uses the preset named
     in pagePresets; every other page uses defaultPreset.
       country / language / promotions / search / account / cart : show (true) or hide (false)
       pending : show internal placeholders and draft copy (true) or hide them (false)
       featurePanels : show the picture panel on the right of a product menu (only FMCG has one set up). Off since 18 Nov.
       singleProductMenus : 'link' = Hydromi and Home Appliance go straight to their product page
                            'dropdown' = they open a small dropdown with their one product
     ===================================================================== */
  var SETTINGS = {
    defaultPreset: 'phase1',
    pagePresets: {
      'nav-preview-full': 'full',
      'nav-preview-phase-1': 'phase1'
    },
    presets: {
      full:   { country: true,  language: true,  promotions: true,  search: true,  account: true,  cart: true,  pending: true,  featurePanels: false, singleProductMenus: 'link' },
      phase1: { country: false, language: false, promotions: false, search: false, account: false, cart: false, pending: false, featurePanels: false, singleProductMenus: 'link' }
    }
  };

  /* =====================================================================
     2. MENU CONTENT (edit here)
     url: null means the page is not ready (shown greyed out, no link).
     ===================================================================== */
  /* Site address (added 7 Dec 2026). Menu addresses below are written from the site root.
     SITE turns them into full addresses, so the header keeps working when the site moves
     (for example to www.elken.com/my-en/). A site migration rewrites this line automatically. */
  // Integration: configure both destinations on the mount. Never resolve WP links against the shop route.
  var mount = document.getElementById('ekn-mount');
  if (!mount || mount.hasAttribute('data-done')) return;
  var SITE = new URL(mount.dataset.wpRoot || './', document.baseURI).href.replace(/\/$/, '');
  var STORE = new URL(mount.dataset.shopUrl || 'shop/', SITE + '/').href;
  var BASE_PATH = new URL(SITE + '/').pathname.replace(/\/$/, '');
  function full(u) {if (typeof u!=='string'||!/^\/(?!\/)/.test(u)) return u; return SITE+u+(location.protocol==='file:' && u.endsWith('/') ? 'index.html':'');}
  var IMG = SITE + '/wp-content/uploads/2026/06/';
  var MENU = {
    logo: { src: IMG + 'elken_logo.webp', alt: 'Elken', url: '/' },
    countries: [ { label: 'Malaysia', current: true }, { label: 'Singapore' } ],
    languages: [ { label: 'English', current: true }, { label: 'Bahasa Malaysia' }, { label: '中文' } ],
    about: {
      label: 'About Elken',
      intro: 'Discover our company, expertise and achievements.',
      columns: [
        [ { title: 'Our Company', items: [
            ['About Us', '/about-us/'],
            ['Our Facilities', '/our-facilities/'],
            ['Leadership & Management', '/leadership-management/'],
            ['Community Social Responsibility', '/community-social/'] ] } ],
        [ { title: 'Our Expertise', items: [ ['Science & Technology', '/science-technology/'] ] },
          { title: 'Our Recognition', items: [ ['Achievements', '/achievements-milestones/'] ] } ]
      ]
    },
    utilLinks: [ ['Contact Us', '/contact-us/'], ['Blog', '/blog/category/all/', '/blog/'] ],
    main: [
      { id: 'promotions', label: 'Promotions', url: null, setting: 'promotions', promo: true },
      { id: 'hydromi', label: 'Hydromi', single: true, url: '/hydromi-family/hydromi-nh500-nh101/', match: '/hydromi-family/',
        columns: [ [ { title: 'Hydration & Purification', items: [ ['Hydromi NH500 & NH101', '/hydromi-family/hydromi-nh500-nh101/'] ] } ] ] },
      { id: 'genqi', label: 'GenQi', url: '/genqi/',
        columns: [
          [ { title: 'Therapeutic Wellness', items: [ ['GenQi BES Massage Device', '/genqi/bes-massage-device/'], ['Elysyle Ginseng Essence Massage Cream', '/genqi/ginseng-essence-massage-cream/'] ] } ],
          [ { title: 'Hydrogen Wellness', items: [ ['GenQi Hydrogen Inhaler', '/genqi/genqi-hydrogen-inhaler/'] ] } ]
        ] },
      { id: 'health-wellness', label: 'Health & Wellness', url: '/health-wellness/',
        columns: [
          [ { title: 'Balanced Nutrition', items: [
              ['Cyanor Spiru', '/health-wellness/cyanor-spiru/'],
              ['Elken Spirulina', '/health-wellness/spirulina/'],
              ['Kington Isotonic', '/health-wellness/kington-isotonic/'],
              ['Kington Minérale', '/health-wellness/kington-minerale/'],
              ['Ormega', '/health-wellness/ormega/'],
              ['Calmag', '/health-wellness/calmag/'],
              ['Velox C+', '/health-wellness/velox-c/'] ] } ],
          [ { title: 'Increased Oxygen Intake', items: [
              ['Elysyle Arosa Essential Oils & Massage Cream', '/health-wellness/arosa-essential-oil-blend-massage-cream/'],
              ['Guasa Board', '/health-wellness/guasa-board/'] ] },
            /* Heading restored 18 Nov by Elken BC until the copywriter objects (it was on hold over the copy rules). */
            { title: 'Detoxification', items: [
              ['Laktoze-S', '/health-wellness/laktoze-s/'],
              ['Win Tea', '/health-wellness/win-tea/'] ] } ],
          [ { title: 'Health Regulation', items: [
              ['LivXtra Yang', '/health-wellness/livxtra-yang/'],
              ['Xeniji Sora', '/health-wellness/xeniji-sora/'],
              ['ElfaHex', '/health-wellness/elfahex/'],
              ['ELG6 Colostrum', '/health-wellness/elg6-colostrum/'],
              ['C-Joie Flex', '/health-wellness/c-joie-flex/'] ] } ]
        ] },
      { id: 'elysyle', label: 'ELYSYLE', url: '/beauty/',
        columns: [
          [ { title: 'Beauty Cosmo Food', items: [ ['El Marino Yang™', '/beauty/el-marino-yang/'], ['LD Venus Gold', '/beauty/ld-venus-gold/'] ] },
            { title: 'Skin Health', items: [ ['Elysyle Specialist', '/beauty/elysyle-specialist/'], ['Elysyle HATSU™', '/beauty/elysyle-hatsu/'], ['Naru Hydra', '/beauty/elysyle-naru-hydra/'], ['Elysyle Advanced Age Recovery', '/beauty/advanced-age-recovery/'] ] } ],
          [ { title: 'Beauty Device', items: [ ['Eternal Beauty Plus', '/beauty/eternal-beauty-plus/'] ] },
            { title: 'Body Shaping', items: [ ['Siltera', '/beauty/siltera/'], ['Elysyle Charms Lingerie', '/beauty/elysyle-charms-lingerie/'], ['DX Verve Lingerie', '/beauty/elysyle-dx-verve-lingerie/'] ] } ],
          [ { title: 'Weight Management', items: [ ['Trigen-S', '/beauty/trigen-s/'] ] } ]
        ] },
      { id: 'home-appliance', label: 'Home Appliance', single: true, url: '/home-appliances/bio-pure-n-series/', match: '/home-appliances/bio-pure-n-series/',
        columns: [ [ { title: 'Smart Purification', items: [ ['Bio Pure N-Series', '/home-appliances/bio-pure-n-series/'] ] } ] ] },
      { id: 'fmcg', label: 'FMCG', url: '/fmcg/',
        columns: [
          [ { title: 'Food & Beverage', items: [ ['Elcafé Series', '/fmcg/elcafe/'], ['Elken Pu-Erh Tea', '/fmcg/pu-erh-tea/'] ] },
            { title: 'Hair & Body Care', items: [ ['Tricho Pro', '/fmcg/tricho-pro/'], ['Elysyle Body Basics', '/fmcg/elysyle-body-basics/'] ] },
            { title: 'Hygiene Care', items: [ ['Intimo Pro', '/fmcg/intimo-pro/'], ['Feminine Hygiene Wash', '/fmcg/elysyle-feminine-hygiene-wash/'] ] } ],
          [ { title: 'Oral Care', items: [ ['OX White Toothpaste', '/fmcg/ox-oral-care/'] ] },
            { title: 'Household & Houseware', items: [ ['SmartKleen', '/fmcg/smartkleen/'] ] } ]
        ],
        /* Draft placeholder copy for visual review only. Not approved. Hidden when pending is off. */
        feature: { pending: true, label: 'EVERYDAY ESSENTIALS', title: 'Everyday Essentials for Modern Living',
          text: 'Explore everyday products across food and beverages, personal care, hygiene and household essentials.',
          cta: ['Explore FMCG', '/fmcg/'], bg: IMG + 'megamenu_daily_lifestyle_coffee_background.webp',
          product: { name: 'Elcafé Series', url: '/fmcg/elcafe/', img: IMG + 'elcafe_coffee_products.webp' } } }
    ]
  };

  MENU.main.push({ id: 'shop', label: 'SHOP', url: STORE, promo: true });
  (function fix(o) {
    if (Array.isArray(o)) { if (o.length >= 2 && typeof o[0] === 'string') o[1] = full(o[1]); o.forEach(fix); return; }
    if (o && typeof o === 'object') for (var k in o) { if (k === 'url' || k === 'src' || k === 'img' || k === 'bg') o[k] = full(o[k]); else fix(o[k]); }
  })(MENU);

  /* =====================================================================
     3. ENGINE (no need to edit below)
     ===================================================================== */
  var libraryAfter = MENU.main.findIndex(function (m) { return m.id === 'fmcg'; });
  if (libraryAfter !== -1) MENU.main.splice(libraryAfter + 1, 0, { id: 'e-library', label: 'e-Library', url: new URL('e-library/', STORE).href });

  mount.setAttribute('data-done', '1');

  var path = location.pathname.replace(BASE_PATH, '').replace(/index\.html$/, '');
  var slug = path.replace(/^\/|\/$/g, '').split('/').pop();
  var isPreviewPage = Object.prototype.hasOwnProperty.call(SETTINGS.pagePresets, slug);
  var presetName = isPreviewPage ? SETTINGS.pagePresets[slug] : SETTINGS.defaultPreset;
  var cfg = clone(SETTINGS.presets[presetName] || SETTINGS.presets[SETTINGS.defaultPreset]);
  var q = new URLSearchParams(location.search);
  if (isPreviewPage && /^(link|dropdown)$/.test(q.get('single') || '')) cfg.singleProductMenus = q.get('single');

  function clone(o) { var r = {}; for (var k in o) r[k] = o[k]; return r; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function on(name) { return cfg[name] !== false; }
  function norm(u) { return (u || '').replace(/\/+$/, '/') ; }
  function isCurrent(u) { if (!u) return false; if (u.indexOf(SITE) === 0) u = BASE_PATH + u.slice(SITE.length); return norm(path) === norm(u); }
  var uid = 0; function id(p) { uid += 1; return 'ekn-' + p + '-' + uid; }

  var ICON = {
    chev: '<svg class="ekn-chev" viewBox="0 0 10 10" aria-hidden="true"><path d="M2 3.5l3 3 3-3" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>',
    globe: '<svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M3 12h18M12 3c2.6 3 2.6 15 0 18M12 3c-2.6 3-2.6 15 0 18" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',
    search: '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M15.5 15.5L21 21" stroke="currentColor" stroke-width="1.7"/></svg>',
    account: '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M4 21c1.2-4 4.3-6 8-6s6.8 2 8 6" fill="none" stroke="currentColor" stroke-width="1.7"/></svg>',
    cart: '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h2.5l2.2 11h11l2-8H6.6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><circle cx="9.5" cy="19.5" r="1.4" fill="currentColor"/><circle cx="17" cy="19.5" r="1.4" fill="currentColor"/></svg>',
    burger: '<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18" stroke="currentColor" stroke-width="1.8"/></svg>',
    close: '<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" stroke="currentColor" stroke-width="1.8"/></svg>',
    check: '<svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12.5l5 5L20 6.5" fill="none" stroke="currentColor" stroke-width="2.2"/></svg>'
  };

  /* --- which main items show, and how --- */
  function visibleMain() {
    return MENU.main.filter(function (m) { return !m.setting || on(m.setting); });
  }
  function hasDropdown(m) { return !!m.columns && !(m.single && cfg.singleProductMenus === 'link'); }
  function isStoreSection(id) { return id === 'shop' || id === 'e-library'; }
  function itemIsCurrent(m) {
    if (isStoreSection(m.id)) return mount.dataset.section === m.id;
    if (location.origin !== new URL(SITE).origin) return false;
    if (m.match && path.indexOf(m.match) === 0) return true;
    if (isCurrent(m.url)) return true;
    return (m.columns || []).some(function (col) { return col.some(function (g) { return g.items.some(function (it) { return isCurrent(it[1]); }); }); });
  }

  /* --- builders --- */
  function linkHTML(it) {
    if (!it[1]) return '<span class="is-unavailable" aria-disabled="true">' + esc(it[0]) + '<small>Page not available yet</small></span>';
    return '<a href="' + esc(it[1]) + '"' + (isCurrent(it[1]) ? ' class="is-current" aria-current="page"' : '') + '>' + esc(it[0]) + '</a>';
  }
  function groupHTML(g) {
    if (g.pending && !on('pending')) return '';
    var title = g.pending ? '<p class="ekn-group__title"><span class="ekn-pending">Heading pending approval</span></p>'
                          : '<p class="ekn-group__title">' + esc(g.title) + '</p>';
    return '<div class="ekn-group">' + title + '<ul class="ekn-group__list">' +
      g.items.map(function (it) { return '<li>' + linkHTML(it) + '</li>'; }).join('') + '</ul></div>';
  }
  function columnsHTML(cols) {
    return cols.map(function (col) {
      var inner = col.map(groupHTML).join('');
      return inner ? '<div class="ekn-col">' + inner + '</div>' : '';
    }).join('');
  }
  function featureHTML(f) {
    if (!f || !on('featurePanels') || (f.pending && !on('pending'))) return '';
    return '<aside class="ekn-feature" style="background-image:url(\'' + esc(f.bg) + '\')">' +
      (f.pending ? '<span class="ekn-pending ekn-feature__flag">Draft copy, pending approval</span>' : '') +
      '<span class="ekn-feature__label">' + esc(f.label) + '</span>' +
      '<p class="ekn-feature__title">' + esc(f.title) + '</p>' +
      '<p class="ekn-feature__text">' + esc(f.text) + '</p>' +
      '<a class="ekn-feature__cta" href="' + esc(f.cta[1]) + '">' + esc(f.cta[0]) + '</a>' +
      '<a class="ekn-feature__card" href="' + esc(f.product.url) + '"><span><small>FEATURED PRODUCT</small><strong>' + esc(f.product.name) + '</strong></span>' +
      '<img loading="lazy" src="' + esc(f.product.img) + '" alt="' + esc(f.product.name) + '" loading="lazy" width="84" height="84"></a></aside>';
  }
  function footLink(m) {
    return (m.url && !m.single) ? '<a class="ekn-panel__foot" href="' + esc(m.url) + '">View all ' + esc(m.label) + '</a>' : '';
  }
  function miniHTML(list, kind, panelId) {
    return '<div class="ekn-panel ekn-panel--util ekn-mini" id="' + panelId + '" role="menu">' +
      list.map(function (o) {
        if (o.current) return '<button type="button" class="ekn-mini__opt is-current" role="menuitemradio" aria-checked="true" data-close>' + esc(o.label) + ICON.check + '</button>';
        return '<button type="button" class="ekn-mini__opt" role="menuitemradio" aria-checked="false" aria-disabled="true" data-soon>' + esc(o.label) + '<span class="ekn-tag">Coming soon</span></button>';
      }).join('') +
      '<p class="ekn-mini__note">Preview only. ' + (kind === 'country' ? 'Country' : 'Language') + ' switching is not active yet.</p></div>';
  }

  function buildDesktop() {
    var h = '';
    /* Row 1 */
    var left = '';
    if (on('country')) { var cp = id('country'); left += '<div class="ekn-util__item" data-dd><button type="button" class="ekn-util__btn" aria-expanded="false" aria-controls="' + cp + '" aria-label="Country: Malaysia">' + ICON.globe + '<span>' + esc(MENU.countries[0].label) + '</span>' + ICON.chev + '</button>' + miniHTML(MENU.countries, 'country', cp) + '</div>'; }
    if (on('language')) { var lp = id('lang'); left += '<div class="ekn-util__item" data-dd><button type="button" class="ekn-util__btn" aria-expanded="false" aria-controls="' + lp + '" aria-label="Language: English"><span>' + esc(MENU.languages[0].label) + '</span>' + ICON.chev + '</button>' + miniHTML(MENU.languages, 'language', lp) + '</div>'; }
    var ap = id('about');
    var aboutCurrent = MENU.about.columns.some(function (c) { return c.some(function (g) { return g.items.some(function (it) { return isCurrent(it[1]); }); }); });
    var right = '<div class="ekn-util__item" data-dd><button type="button" class="ekn-util__btn' + (aboutCurrent ? ' is-current' : '') + '" aria-expanded="false" aria-controls="' + ap + '">' + esc(MENU.about.label) + ICON.chev + '</button>' +
      '<div class="ekn-panel ekn-panel--util" id="' + ap + '"><div class="ekn-panel__body"><p class="ekn-panel__intro">' + esc(MENU.about.intro) + '</p><div class="ekn-panel__cols">' + columnsHTML(MENU.about.columns) + '</div></div></div></div>' +
      MENU.utilLinks.map(function (l) { var cur = isCurrent(l[1]) || (l[2] && path.indexOf(BASE_PATH + l[2]) === 0); return '<a class="ekn-util__link' + (cur ? ' is-current' : '') + '" href="' + esc(l[1]) + '">' + esc(l[0]) + '</a>'; }).join('');
    var showUtilLeft = !!left;
    h += '<div class="ekn-util"><div class="ekn-wrap"><div class="ekn-util__group ekn-util__group--left">' + left + '</div><nav class="ekn-util__group ekn-util__group--right" aria-label="Company">' + right + '</nav></div></div>';

    /* Row 2 */
    var items = visibleMain().map(function (m) {
      var cls = 'ekn-nav__item' + (m.promo ? ' ekn-nav__item--promo' : '') + (itemIsCurrent(m) ? ' is-current' : '');
      if (!m.columns) {
        var lab = m.url ? '<a class="ekn-nav__link"' + (isStoreSection(m.id) ? ' data-ek-store-link' : '') + (itemIsCurrent(m) ? ' aria-current="page"' : '') + ' href="' + esc(m.url) + '">' + esc(m.label) + '</a>'
                        : '<button type="button" class="ekn-nav__link" data-soon aria-describedby="ekn-soon">' + esc(m.label) + '</button>';
        return '<li class="' + cls + '"><div class="ekn-nav__row">' + lab + '</div></li>';
      }
      if (!hasDropdown(m)) {
        return '<li class="' + cls + '"><div class="ekn-nav__row"><a class="ekn-nav__link" href="' + esc(m.url) + '">' + esc(m.label) + '</a></div></li>';
      }
      var pid = id('menu');
      var label = (m.url && !m.single)
        ? '<a class="ekn-nav__link" href="' + esc(m.url) + '">' + esc(m.label) + '</a><button type="button" class="ekn-nav__chevbtn" aria-expanded="false" aria-controls="' + pid + '" aria-label="Show ' + esc(m.label) + ' products">' + ICON.chev + '</button>'
        : '<button type="button" class="ekn-nav__link ekn-nav__trigger" aria-expanded="false" aria-controls="' + pid + '">' + esc(m.label) + '</button><span class="ekn-nav__chevbtn" aria-hidden="true">' + ICON.chev + '</span>';
      return '<li class="' + cls + '" data-dd data-mega><div class="ekn-nav__row">' + label + '</div>' +
        '<div class="ekn-panel ekn-panel--main" id="' + pid + '"><div class="ekn-panel__body"><div style="display:flex;flex-direction:column;gap:22px"><div style="display:flex;gap:56px">' + columnsHTML(m.columns) + '</div>' + footLink(m) + '</div></div>' + featureHTML(m.feature) + '</div></li>';
    }).join('');

    var icons = '';
    if (on('search')) icons += '<button type="button" class="ekn-icon" data-soon aria-label="Search (coming soon)">' + ICON.search + '</button>';
    if (on('account')) icons += '<button type="button" class="ekn-icon" data-soon aria-label="Account (coming soon)">' + ICON.account + '</button>';
    // The corporate header has no cart; ordinary Shop provides its own floating cart.
    icons += '<button type="button" class="ekn-icon ekn-burger" aria-label="Open menu" aria-expanded="false" aria-controls="ekn-drawer">' + ICON.burger + '</button>';

    h += '<div class="ekn-main"><div class="ekn-wrap"><a class="ekn-logo" href="' + esc(MENU.logo.url) + '"><img src="' + esc(MENU.logo.src) + '" alt="' + esc(MENU.logo.alt) + '" width="181" height="35"></a>' +
      '<nav class="ekn-nav" aria-label="Products"><ul>' + items + '</ul></nav><div class="ekn-icons">' + icons + '</div></div></div>';
    return h;
  }

  function buildDrawer() {
    var b = '';
    visibleMain().forEach(function (m) {
      if (!m.columns) {
        b += '<div class="ekn-acc ekn-acc--plain"><div class="ekn-acc__head">' + (m.url ? '<a' + (isStoreSection(m.id) ? ' data-ek-store-link' : '') + (itemIsCurrent(m) ? ' aria-current="page"' : '') + ' href="' + esc(m.url) + '">' + esc(m.label) + '</a>' : '<button type="button" class="ekn-acc__label" data-soon>' + esc(m.label) + '</button>') + '</div></div>';
        return;
      }
      if (!hasDropdown(m)) {
        b += '<div class="ekn-acc"><div class="ekn-acc__head"><a href="' + esc(m.url) + '">' + esc(m.label) + '</a></div></div>';
        return;
      }
      var bid = id('acc');
      var head = (m.url && !m.single) ? '<a href="' + esc(m.url) + '">' + esc(m.label) + '</a>' : '<button type="button" class="ekn-acc__label" data-acc aria-expanded="false" aria-controls="' + bid + '">' + esc(m.label) + '</button>';
      b += '<div class="ekn-acc"><div class="ekn-acc__head">' + head + '<button type="button" class="ekn-acc__toggle" data-acc aria-expanded="false" aria-controls="' + bid + '" aria-label="Show ' + esc(m.label) + ' products">' + ICON.chev + '</button></div>' +
        '<div class="ekn-acc__body" id="' + bid + '">' + m.columns.map(function (c) { return c.map(groupHTML).join(''); }).join('') + footLink(m) + '</div></div>';
    });
    var aid = id('acc');
    b += '<p class="ekn-drawer__label">Company</p>';
    b += '<div class="ekn-acc"><div class="ekn-acc__head"><button type="button" class="ekn-acc__label" data-acc aria-expanded="false" aria-controls="' + aid + '">' + esc(MENU.about.label) + '</button><button type="button" class="ekn-acc__toggle" data-acc aria-expanded="false" aria-controls="' + aid + '" aria-label="Show About Elken pages">' + ICON.chev + '</button></div>' +
      '<div class="ekn-acc__body" id="' + aid + '">' + MENU.about.columns.map(function (c) { return c.map(groupHTML).join(''); }).join('') + '</div></div>';
    MENU.utilLinks.forEach(function (l) { b += '<div class="ekn-acc ekn-acc--plain"><div class="ekn-acc__head"><a href="' + esc(l[1]) + '">' + esc(l[0]) + '</a></div></div>'; });

    var settings = '';
    if (on('country')) settings += '<button type="button" class="ekn-setting" data-mini="ekn-dmini-country" aria-expanded="false"><small>Country</small><span>' + esc(MENU.countries[0].label) + ICON.chev + '</span></button>';
    if (on('language')) settings += '<button type="button" class="ekn-setting" data-mini="ekn-dmini-lang" aria-expanded="false"><small>Language</small><span>' + esc(MENU.languages[0].label) + ICON.chev + '</span></button>';
    if (settings) {
      b += '<div class="ekn-drawer__settings">' + settings + '</div>';
      if (on('country')) b += miniHTML(MENU.countries, 'country', 'ekn-dmini-country');
      if (on('language')) b += miniHTML(MENU.languages, 'language', 'ekn-dmini-lang');
    }
    return '<div class="ekn-drawer" id="ekn-drawer" aria-hidden="true"><div class="ekn-drawer__shade" data-drawer-close></div>' +
      '<div class="ekn-drawer__panel" role="dialog" aria-modal="true" aria-label="Menu"><div class="ekn-drawer__top"><img src="' + esc(MENU.logo.src) + '" alt="Elken"><button type="button" class="ekn-icon" data-drawer-close aria-label="Close menu">' + ICON.close + '</button></div>' +
      '<div class="ekn-drawer__scroll">' + b + '</div></div></div>';
  }

  function buildPreviewBar() {
    if (!isPreviewPage) return '';
    var other = presetName === 'full' ? ['Phase 1 preview', '/nav-preview-phase-1/'] : ['Full navigation preview', '/nav-preview-full/'];
    return '<div class="ekn-preview" role="region" aria-label="Preview controls"><button type="button" class="ekn-preview__hide" aria-label="Hide preview controls">✕</button>' +
      '<b>' + (presetName === 'full' ? 'FULL NAVIGATION PREVIEW' : 'PHASE 1 PREVIEW') + '</b>' +
      '<p>Internal test page. Not for customers.</p>' +
      '<div class="ekn-preview__row">Hydromi &amp; Home Appliance:</div><div class="ekn-preview__row">' +
      '<button type="button" data-single="link" class="' + (cfg.singleProductMenus === 'link' ? 'is-on' : '') + '">A: Direct link</button>' +
      '<button type="button" data-single="dropdown" class="' + (cfg.singleProductMenus === 'dropdown' ? 'is-on' : '') + '">B: Dropdown</button></div>' +
      '<div class="ekn-preview__row"><a href="' + SITE + other[1] + '">Go to ' + other[0] + '</a></div></div>';
  }

  // Shop and e-Library are both store destinations; only WP content opens in a new tab.
  var storeSurface = isStoreSection(mount.dataset.section);
  function newTab(a){a.target='_blank';a.rel='noopener noreferrer';}
  function routeContent(container){if(!storeSurface)return;container.querySelectorAll('a[href]:not([data-ek-store-link])').forEach(newTab);}
  // Read the actual WP footer menu, not a second business-maintained list. Only text and HTTP(S) links are copied.
  async function mountStoreFooter(){
    var foot=document.querySelector('[data-store-footer]');if(!storeSurface||!foot||foot.dataset.ready)return;
    var homepage=SITE+'/';var fallback=foot.querySelector('a');if(fallback){fallback.href=homepage+'#menu-footer-products';newTab(fallback);}
    var crumb=document.querySelector('.crumb [data-store-copy="home"]');if(crumb){crumb.href=homepage;newTab(crumb);}
    try{
      var resp=await fetch(mount.dataset.wpFooterSource||homepage,{credentials:'omit',referrerPolicy:'no-referrer'});if(!resp.ok)return;
      var inert=document.createElement('template');inert.innerHTML=await resp.text();var source=inert.content.querySelector('footer[data-elementor-type="footer"],footer');if(!source)return;
      var cols=document.createElement('div');cols.className='store-footer__cols';var used=new Set();
      function group(title,nodes){var links=[];nodes.forEach(function(node){var raw=node.getAttribute('href'),label=(node.textContent.trim()||node.getAttribute('aria-label')||'').trim();if(!raw||!label)return;var url;try{url=new URL(raw,resp.url||homepage);}catch(e){return;}if(!/^https?:$/.test(url.protocol)||used.has(url.href))return;used.add(url.href);var a=document.createElement('a');a.href=url.href;a.textContent=label;newTab(a);links.push(a);});if(!links.length)return;var nav=document.createElement('nav'),h=document.createElement('h2'),ul=document.createElement('ul');nav.setAttribute('aria-label',title);h.textContent=title;links.forEach(function(a){var li=document.createElement('li');li.append(a);ul.append(li);});nav.append(h,ul);cols.append(nav);}
      source.querySelectorAll('nav').forEach(function(n){var parent=n.parentElement,h=null;while(parent&&parent!==source){h=parent.querySelector('h2,h3');if(h)break;parent=parent.parentElement;}group(h?h.textContent.trim():'Explore',n.querySelectorAll('a[href]'));});
      group('Information',source.querySelectorAll('.elementor-widget-text-editor a[href]'));group('Follow Elken',source.querySelectorAll('.ek-social a[href]'));group('Explore',source.querySelectorAll('a[href]'));if(!cols.children.length)return;
      var brand=document.createElement('a'),img=document.createElement('img');brand.href=homepage;newTab(brand);img.src=full('/wp-content/uploads/2026/06/logo_elken_white.webp');img.alt='Elken';img.width=130;brand.append(img);foot.replaceChildren(brand,cols);foot.dataset.ready='1';
    }catch(e){/* The link to the original WP footer remains available if the source is offline. */}
  }
  if(storeSurface){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mountStoreFooter,{once:true});else mountStoreFooter();}
  /* --- render --- */
  var root, drawer, soonEl, preview;
  function render() {
    if (root) root.remove(); if (drawer) drawer.remove(); if (preview) preview.remove();
    uid = 0;
    root = document.createElement('header');
    root.className = 'ekn' + (on('country') || on('language') ? '' : ' ekn--util-right-only');
    root.id = 'ekn';
    root.innerHTML = buildDesktop();
    document.body.insertBefore(root, document.body.firstChild);
    var tmp = document.createElement('div');
    tmp.innerHTML = buildDrawer() + buildPreviewBar();
    drawer = tmp.querySelector('.ekn-drawer');
    preview = tmp.querySelector('.ekn-preview');
    document.body.appendChild(drawer);
    routeContent(root);routeContent(drawer);
    if (preview) document.body.appendChild(preview);
    if (!soonEl) { soonEl = document.createElement('div'); soonEl.className = 'ekn-soon'; soonEl.id = 'ekn-soon'; soonEl.setAttribute('role', 'status'); soonEl.setAttribute('aria-live', 'polite'); document.body.appendChild(soonEl); }
    wire();
    fit();
    if (typeof SCROLL_FOLD === 'number') onScroll();
  }

  /* --- open / close dropdowns --- */
  var openEl = null, closeTimer = null, openTimer = null;
  function setOpen(el, yes) {
    if (!el) return;
    el.classList.toggle('is-open', yes);
    el.querySelectorAll(':scope > .ekn-util__btn, :scope > .ekn-nav__row [aria-expanded]').forEach(function (b) { b.setAttribute('aria-expanded', yes ? 'true' : 'false'); });
    if (yes) place(el);
  }
  function open(el) { clearTimeout(closeTimer); var swap = openEl && openEl !== el; if (swap) { root.classList.add('ekn--swap'); setOpen(openEl, false); } openEl = el; setOpen(el, true); if (swap) setTimeout(function () { root.classList.remove('ekn--swap'); }, 60); }
  function closeAll() { clearTimeout(closeTimer); clearTimeout(openTimer); if (openEl) setOpen(openEl, false); openEl = null; }
  function place(el) {
    var panel = el.querySelector(':scope > .ekn-panel'); if (!panel) return;
    panel.style.left = '0px';
    var hr = (panel.offsetParent || root).getBoundingClientRect(), ir = el.getBoundingClientRect(), pw = panel.offsetWidth, vw = document.documentElement.clientWidth;
    var isRight = !!el.closest('.ekn-util__group--right');
    var left = isRight ? ir.right - pw + 10 : (el.hasAttribute('data-mega') ? ir.left - 44 : ir.left - 8);
    left = Math.max(24, Math.min(left, vw - pw - 24));
    panel.style.left = Math.round(left - hr.left) + 'px';
  }

  function showSoon(target) {
    var r = target.getBoundingClientRect();
    soonEl.textContent = 'Coming soon';
    soonEl.style.left = Math.max(8, Math.min(r.left + r.width / 2 - 45, document.documentElement.clientWidth - 110)) + 'px';
    soonEl.style.top = (r.bottom + 8) + 'px';
    soonEl.classList.add('is-on');
    clearTimeout(showSoon.t); showSoon.t = setTimeout(function () { soonEl.classList.remove('is-on'); }, 2000);
  }

  function wire() {
    var canHover = window.matchMedia('(hover: hover)').matches;
    root.querySelectorAll('[data-dd]').forEach(function (el) {
      var trig = el.querySelector('.ekn-util__btn, .ekn-nav__chevbtn[aria-controls], .ekn-nav__trigger');
      if (trig) trig.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); if (el.classList.contains('is-open')) closeAll(); else open(el); });
      if (canHover && el.hasAttribute('data-mega') || canHover && el.querySelector('.ekn-panel--util:not(.ekn-mini)')) {
        el.addEventListener('mouseenter', function () { clearTimeout(closeTimer); clearTimeout(openTimer); openTimer = setTimeout(function () { open(el); }, openEl ? 0 : 90); });
        el.addEventListener('mouseleave', function () { clearTimeout(openTimer); closeTimer = setTimeout(function () { if (openEl === el) closeAll(); }, 220); });
      }
    });
    root.querySelectorAll('[data-close]').forEach(function (b) { b.addEventListener('click', function () { var o = openEl; closeAll(); if (o) { var t = o.querySelector('.ekn-util__btn'); if (t) t.focus(); } }); });
    document.querySelectorAll('.ekn [data-soon], .ekn-drawer [data-soon]').forEach(function (b) { b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); showSoon(b); }); });

    /* drawer */
    var burger = root.querySelector('.ekn-burger');
    burger.addEventListener('click', function () { toggleDrawer(true); });
    drawer.querySelectorAll('[data-drawer-close]').forEach(function (b) { b.addEventListener('click', function () { toggleDrawer(false); }); });
    drawer.querySelectorAll('[data-acc]').forEach(function (b) {
      b.addEventListener('click', function () {
        var acc = b.closest('.ekn-acc'), yes = !acc.classList.contains('is-open');
        acc.classList.toggle('is-open', yes);
        acc.querySelectorAll(':scope > .ekn-acc__head [data-acc]').forEach(function (x) { x.setAttribute('aria-expanded', yes ? 'true' : 'false'); });
      });
    });
    drawer.querySelectorAll('[data-mini]').forEach(function (b) {
      b.addEventListener('click', function () {
        var m = document.getElementById(b.getAttribute('data-mini')), yes = !m.classList.contains('is-shown');
        drawer.querySelectorAll('.ekn-mini').forEach(function (x) { x.classList.remove('is-shown'); });
        drawer.querySelectorAll('[data-mini]').forEach(function (x) { x.setAttribute('aria-expanded', 'false'); });
        m.classList.toggle('is-shown', yes); b.setAttribute('aria-expanded', yes ? 'true' : 'false');
      });
    });
    drawer.querySelectorAll('[data-close]').forEach(function (b) { b.addEventListener('click', function () { drawer.querySelectorAll('.ekn-mini').forEach(function (x) { x.classList.remove('is-shown'); }); }); });

    /* preview bar */
    if (preview) {
      preview.querySelectorAll('[data-single]').forEach(function (b) {
        b.addEventListener('click', function () {
          cfg.singleProductMenus = b.getAttribute('data-single');
          var u = new URL(location.href); u.searchParams.set('single', cfg.singleProductMenus); history.replaceState(null, '', u);
          closeAll(); render();
        });
      });
      preview.querySelector('.ekn-preview__hide').addEventListener('click', function () { preview.remove(); preview = null; });
    }
  }

  var lastFocus = null;
  function toggleDrawer(yes) {
    drawer.classList.toggle('is-open', yes);
    drawer.setAttribute('aria-hidden', yes ? 'false' : 'true');
    document.documentElement.classList.toggle('ekn-lock', yes);
    var burger = root.querySelector('.ekn-burger');
    burger.setAttribute('aria-expanded', yes ? 'true' : 'false');
    if (yes) { lastFocus = document.activeElement; setTimeout(function () { var c = drawer.querySelector('[data-drawer-close].ekn-icon'); if (c) c.focus(); }, 50); }
    else if (lastFocus) lastFocus.focus();
  }

  /* global listeners (added once) */
  document.addEventListener('click', function (e) { if (openEl && !openEl.contains(e.target)) closeAll(); });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (drawer && drawer.classList.contains('is-open')) { toggleDrawer(false); return; }
    if (openEl) { var t = openEl.querySelector('.ekn-util__btn, .ekn-nav__chevbtn[aria-controls], .ekn-nav__trigger'); closeAll(); if (t) t.focus(); }
  });
  document.addEventListener('focusin', function (e) { if (openEl && !openEl.contains(e.target) && root.contains(e.target)) closeAll(); });

  /* --- compact mode: switch to the phone/tablet menu when the row no longer fits --- */
  function fit() {
    if (!root) return;
    root.classList.remove('ekn--compact');
    var vw = document.documentElement.clientWidth;
    var compact = vw < 768;
    if (!compact) {
      var nav = root.querySelector('.ekn-nav ul'), wrap = root.querySelector('.ekn-main .ekn-wrap');
      var used = root.querySelector('.ekn-logo').offsetWidth + nav.scrollWidth + root.querySelector('.ekn-icons').offsetWidth;
      var gaps = parseFloat(getComputedStyle(wrap).columnGap || 0) * 2;
      var avail = wrap.clientWidth - parseFloat(getComputedStyle(wrap).paddingLeft) - parseFloat(getComputedStyle(wrap).paddingRight);
      compact = used + gaps > avail;
    }
    root.classList.toggle('ekn--compact', compact);
    if (!compact && drawer && drawer.classList.contains('is-open')) toggleDrawer(false);
    if (compact) closeAll();
    document.documentElement.style.setProperty('--ekn-h', root.offsetHeight + 'px');
  }
  var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { fit(); if (openEl) place(openEl); }, 120); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);

  /* --- scrolled state: fold the top bar after the visitor scrolls down a little --- */
  var SCROLL_FOLD = 40, SCROLL_UNFOLD = 10, ticking = false;
  function onScroll() {
    ticking = false;
    if (!root) return;
    var y = window.pageYOffset || document.documentElement.scrollTop;
    var was = root.classList.contains('ekn--scrolled');
    var now = was ? y > SCROLL_UNFOLD : y > SCROLL_FOLD;
    if (now !== was) {
      root.classList.toggle('ekn--scrolled', now);
      if (now && openEl && openEl.closest('.ekn-util')) closeAll();
    }
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });

  render();
  onScroll();
  window.addEventListener('load', fit);
  if (window.ResizeObserver) new ResizeObserver(fit).observe(root.querySelector('.ekn-icons'));
  window.addEventListener('pageshow', function(e){if(e.persisted){closeAll(); if(drawer.classList.contains('is-open'))toggleDrawer(false);fit();}});
})();
