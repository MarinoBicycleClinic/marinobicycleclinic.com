(function () {
  'use strict';

  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ------------------------------------------------------------------------
     1. Accessible Mobile Navigation & Scroll-Aware Frosted Header
     ------------------------------------------------------------------------ */
  function initNavigation() {
    var header = document.querySelector('.site-header');
    if (!header) return;
    var toggle = header.querySelector('.menu-toggle');
    var nav = header.querySelector('.site-nav');

    function updateScrolled() {
      header.classList.toggle('is-scrolled', window.scrollY > 24);
    }
    updateScrolled();
    window.addEventListener('scroll', updateScrolled, { passive: true });

    if (!toggle || !nav) return;

    function setOpen(open) {
      header.classList.toggle('menu-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      var label = toggle.querySelector('.menu-toggle-label');
      if (label) label.textContent = open ? 'Close' : 'Menu';
    }

    toggle.hidden = false;
    header.classList.add('nav-ready');

    toggle.addEventListener('click', function () {
      setOpen(toggle.getAttribute('aria-expanded') !== 'true');
    });

    header.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && header.classList.contains('menu-open')) {
        setOpen(false);
        toggle.focus();
      }
    });

    document.addEventListener('click', function (event) {
      if (header.classList.contains('menu-open') && !header.contains(event.target)) {
        setOpen(false);
      }
    });

    var navLinks = nav.querySelectorAll('a');
    for (var i = 0; i < navLinks.length; i += 1) {
      navLinks[i].addEventListener('click', function () {
        if (header.classList.contains('menu-open')) setOpen(false);
      });
    }

    var mq = window.matchMedia('(min-width: 860px)');
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', function () {
        setOpen(false);
      });
    }
  }

  /* ------------------------------------------------------------------------
     2. Interactive Visual Repair Finder (SVG Draw-In + Cross-Fade)
     ------------------------------------------------------------------------ */
  function initRepairFinder() {
    var finder = document.querySelector('[data-repair-finder]');
    if (!finder) return;

    var radios = finder.querySelectorAll('.finder-radio');
    var pins = finder.querySelectorAll('.bike-pin');
    var zones = finder.querySelectorAll('.bike-zone');
    var liveNote = finder.querySelector('[data-finder-live]');
    var activeZoneReadout = finder.querySelector('[data-active-zone-label]');

    var zoneLabels = {
      flat: 'Tires & tubes',
      wheel: 'Wheels, spokes & hubs',
      brakes: 'Brakes & cables',
      gears: 'Chain, gears & shifting',
      cranks: 'Pedals, cranks & bottom bracket',
      steering: 'Steering, headset & front fork',
      assembly: 'Full bike checkup or assembly'
    };

    for (var i = 0; i < pins.length; i += 1) {
      pins[i].hidden = false;
    }

    function animateZone(value) {
      if (reducedMotion.matches) return;
      for (var z = 0; z < zones.length; z += 1) {
        zones[z].classList.remove('is-drawing');
        if (zones[z].getAttribute('data-zone') === value) {
          void zones[z].getBoundingClientRect();
          zones[z].classList.add('is-drawing');
        }
      }
    }

    function syncState(announce) {
      var checked = finder.querySelector('.finder-radio:checked');
      if (!checked) return;
      var value = checked.value;

      for (var p = 0; p < pins.length; p += 1) {
        var isMatch = pins[p].getAttribute('data-select-symptom') === value;
        pins[p].setAttribute('aria-pressed', String(isMatch));
      }

      if (activeZoneReadout && zoneLabels[value]) {
        activeZoneReadout.textContent = 'Highlighted: ' + zoneLabels[value];
      }

      if (announce) {
        animateZone(value);
        if (liveNote) {
          var activePanel = finder.querySelector('.finder-panel[data-panel="' + value + '"] h3');
          if (activePanel) {
            liveNote.textContent = 'Showing reference services for: ' + activePanel.textContent;
          }
        }
      }
    }

    for (var r = 0; r < radios.length; r += 1) {
      radios[r].addEventListener('change', function () {
        syncState(true);
      });
    }

    for (var k = 0; k < pins.length; k += 1) {
      pins[k].addEventListener('click', function () {
        var target = this.getAttribute('data-select-symptom');
        var radio = finder.querySelector('#sym-' + target);
        if (radio) {
          radio.checked = true;
          syncState(true);
        }
      });
    }

    var jumpButtons = document.querySelectorAll('[data-jump-symptom]');
    for (var j = 0; j < jumpButtons.length; j += 1) {
      jumpButtons[j].addEventListener('click', function () {
        var target = this.getAttribute('data-jump-symptom');
        var radio = finder.querySelector('#sym-' + target);
        if (radio) {
          radio.checked = true;
          syncState(true);
        }
      });
    }

    syncState(false);
  }

  /* ------------------------------------------------------------------------
     3. Services Category Filter & Quick Search (services.html)
     ------------------------------------------------------------------------ */
  function initServicesFilter() {
    var container = document.querySelector('[data-services-filter]');
    if (!container) return;

    var toolbar = container.querySelector('.filter-toolbar');
    if (toolbar) toolbar.hidden = false;

    var pills = container.querySelectorAll('.filter-pill');
    var searchInput = container.querySelector('[data-services-search]');
    var groups = container.querySelectorAll('.service-group');
    var emptyState = container.querySelector('[data-services-empty]');
    var activeCategory = 'all';

    function updateFilter() {
      var query = searchInput ? searchInput.value.trim().toLowerCase() : '';
      var visibleGroups = 0;

      for (var g = 0; g < groups.length; g += 1) {
        var group = groups[g];
        var cat = group.getAttribute('data-category');
        var catMatch = activeCategory === 'all' || cat === activeCategory;
        var rows = group.querySelectorAll('.rate-row');
        var visibleRows = 0;

        for (var r = 0; r < rows.length; r += 1) {
          var rowText = rows[r].textContent.toLowerCase();
          var showRow = catMatch && (!query || rowText.indexOf(query) !== -1);
          rows[r].hidden = !showRow;
          if (showRow) visibleRows += 1;
        }

        group.hidden = visibleRows === 0;
        if (visibleRows > 0) visibleGroups += 1;
      }

      if (emptyState) {
        emptyState.hidden = visibleGroups > 0;
      }
    }

    for (var i = 0; i < pills.length; i += 1) {
      pills[i].addEventListener('click', function () {
        activeCategory = this.getAttribute('data-filter');
        for (var j = 0; j < pills.length; j += 1) {
          pills[j].setAttribute('aria-pressed', String(pills[j] === this));
        }
        updateFilter();
      });
    }

    if (searchInput) {
      searchInput.addEventListener('input', updateFilter);
    }
  }

  /* ------------------------------------------------------------------------
     4. Photo Gallery Lightbox (Featured Strip + Expandable Full Gallery)
     ------------------------------------------------------------------------ */
  function initGallery() {
    var allLinks = Array.prototype.slice.call(document.querySelectorAll('.gallery-link'));
    if (!allLinks.length) return;

    var dialog = document.getElementById('photo-lightbox');
    if (!dialog || typeof dialog.showModal !== 'function') return;

    var imgEl = dialog.querySelector('[data-lightbox-img]');
    var capEl = dialog.querySelector('[data-lightbox-caption]');
    var countEl = dialog.querySelector('[data-lightbox-count]');
    var prevBtn = dialog.querySelector('[data-lightbox-prev]');
    var nextBtn = dialog.querySelector('[data-lightbox-next]');
    var closeBtn = dialog.querySelector('[data-lightbox-close]');
    var currentIndex = 0;
    var triggerEl = null;

    function showIndex(idx) {
      currentIndex = (idx + allLinks.length) % allLinks.length;
      var link = allLinks[currentIndex];
      var thumb = link.querySelector('img');
      var caption = link.getAttribute('data-caption') || (thumb ? thumb.alt : '');
      imgEl.src = link.getAttribute('href');
      imgEl.alt = thumb ? thumb.alt : caption;
      capEl.textContent = caption;
      countEl.textContent = 'Photo ' + (currentIndex + 1) + ' of ' + allLinks.length;
    }

    for (var l = 0; l < allLinks.length; l += 1) {
      allLinks[l].addEventListener('click', function (event) {
        event.preventDefault();
        triggerEl = this;
        var startIdx = allLinks.indexOf(this);
        showIndex(startIdx >= 0 ? startIdx : 0);
        dialog.showModal();
        closeBtn.focus();
      });
    }

    prevBtn.addEventListener('click', function () {
      showIndex(currentIndex - 1);
    });

    nextBtn.addEventListener('click', function () {
      showIndex(currentIndex + 1);
    });

    closeBtn.addEventListener('click', function () {
      dialog.close();
      if (triggerEl && typeof triggerEl.focus === 'function') {
        triggerEl.focus();
      }
    });

    dialog.addEventListener('click', function (event) {
      if (event.target === dialog) dialog.close();
    });

    dialog.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        showIndex(currentIndex - 1);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        showIndex(currentIndex + 1);
      }
    });

    dialog.addEventListener('close', function () {
      if (triggerEl && typeof triggerEl.focus === 'function') {
        triggerEl.focus();
      }
    });
  }

  /* ------------------------------------------------------------------------
     5. Contact Form Topic Pre-fill (Same-Page Links + ?topic=... Support)
     ------------------------------------------------------------------------ */
  function initContactPrefill() {
    var messageField = document.getElementById('home-message') || document.getElementById('contact-message');
    if (!messageField) return;

    var prompts = {
      'flat-tire': 'Hi, I need help with a flat tire / tube install.\nBike type: \nPreferred day/time to coordinate drop-off: ',
      'wheel-wobble': 'Hi, my wheel is wobbling or rubbing and I would like advice on truing or spoke repair.\nBike type: \nPreferred day/time to coordinate drop-off: ',
      'brakes': 'Hi, I have a question about brake service.\nBike type: \nWhat I am noticing: ',
      'gears': 'Hi, my gears are skipping or not shifting right.\nBike type: \nWhat I am noticing: ',
      'cranks': 'Hi, my pedals or cranks feel loose or are making noise.\nBike type: \nWhat I am noticing: ',
      'steering': 'Hi, I need help with steering, headset, or fork service.\nBike type: \nWhat I am noticing: ',
      'assembly': 'Hi, I would like to ask about bike assembly.\nBike brand/model: \nPreferred day/time to coordinate drop-off: ',
      'basic-tune-up': 'Hi, I am interested in the Basic Bicycle Tune-up ($60).\nBike type: \nPreferred day/time to coordinate drop-off: ',
      'deluxe-tune-up': 'Hi, I am interested in the Deluxe Tune-up ($85).\nBike type: \nPreferred day/time to coordinate drop-off: ',
      'complete-overhaul': 'Hi, I am interested in the Complete Overhaul ($190).\nBike type: \nPreferred day/time to coordinate drop-off: '
    };

    function applyTopic(topic, force) {
      if (!prompts[topic]) return;
      var canReplace = messageField.value.trim() === '' || messageField.getAttribute('data-autofilled') === 'true';
      if (force || canReplace) {
        messageField.value = prompts[topic];
        messageField.setAttribute('data-autofilled', 'true');
      }
    }

    messageField.addEventListener('input', function () {
      messageField.removeAttribute('data-autofilled');
    });

    try {
      var params = new URLSearchParams(window.location.search);
      var urlTopic = params.get('topic');
      if (urlTopic) applyTopic(urlTopic, false);
    } catch (error) {
      // Ignore query parsing errors in restricted contexts.
    }

    var prefillLinks = document.querySelectorAll('[data-prefill-topic]');
    for (var i = 0; i < prefillLinks.length; i += 1) {
      prefillLinks[i].addEventListener('click', function () {
        var topic = this.getAttribute('data-prefill-topic');
        applyTopic(topic, false);
      });
    }
  }

  /* ------------------------------------------------------------------------
     6. Auto-open Expandable <details> Disclosures from In-Page Jump Links
     ------------------------------------------------------------------------ */
  function initDetailsJumpLinks() {
    var triggers = document.querySelectorAll('[data-open-details]');
    for (var i = 0; i < triggers.length; i += 1) {
      triggers[i].addEventListener('click', function () {
        var targetId = this.getAttribute('data-open-details');
        var detailsEl = document.getElementById(targetId);
        if (detailsEl && detailsEl.tagName === 'DETAILS') {
          detailsEl.open = true;
        }
      });
    }
  }

  /* ------------------------------------------------------------------------
     6. Embed Fallback Awareness
     ------------------------------------------------------------------------ */
  function initEmbedObserver() {
    var shells = document.querySelectorAll('[data-embed-shell]');
    if (!shells.length) return;

    for (var i = 0; i < shells.length; i += 1) {
      (function (shell) {
        var target = shell.querySelector('[data-embed-target]');
        var fallback = shell.querySelector('[data-embed-fallback]');
        if (!target || !fallback) return;

        function hasRenderedContent() {
          var children = target.children;
          for (var c = 0; c < children.length; c += 1) {
            var child = children[c];
            var tag = child.tagName;
            if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT') continue;
            if (child.offsetHeight > 24 || child.textContent.trim().length > 24) {
              return true;
            }
          }
          return false;
        }

        function checkLoaded() {
          if (hasRenderedContent()) {
            fallback.hidden = true;
          }
        }

        checkLoaded();
        if (typeof MutationObserver === 'function') {
          var observer = new MutationObserver(checkLoaded);
          observer.observe(target, { childList: true, subtree: true });
        }
      }(shells[i]));
    }
  }

  /* ------------------------------------------------------------------------
     7. Reviews: Desktop Smooth Marquee, Mobile Native Swipe-and-Snap
     ------------------------------------------------------------------------ */
  function initReviewMarquee() {
    var marquee = document.querySelector('[data-review-marquee]');
    if (!marquee) return;

    var track = marquee.querySelector('.marquee-track');
    var group = marquee.querySelector('.marquee-group');
    if (!track || !group) return;

    var desktopMQ = window.matchMedia('(min-width: 768px)');
    var clone = null;

    function syncMarqueeMode() {
      var shouldAnimate = desktopMQ.matches && !reducedMotion.matches;

      if (!shouldAnimate) {
        marquee.classList.remove('is-animated');
        if (clone && clone.parentNode) {
          clone.parentNode.removeChild(clone);
          clone = null;
        }
        return;
      }

      if (!clone) {
        clone = group.cloneNode(true);
        clone.setAttribute('aria-hidden', 'true');
        var cloneLinks = clone.querySelectorAll('a, button');
        for (var i = 0; i < cloneLinks.length; i += 1) {
          cloneLinks[i].setAttribute('tabindex', '-1');
        }
        track.appendChild(clone);
      }

      marquee.classList.add('is-animated');
    }

    syncMarqueeMode();
    if (typeof reducedMotion.addEventListener === 'function') {
      reducedMotion.addEventListener('change', syncMarqueeMode);
    }
    if (typeof desktopMQ.addEventListener === 'function') {
      desktopMQ.addEventListener('change', syncMarqueeMode);
    }
  }

  /* ------------------------------------------------------------------------
     8. Restrained Progressive Scroll Reveals (Reduced-Motion & No-JS Safe)
     ------------------------------------------------------------------------ */
  function initScrollReveals() {
    if (reducedMotion.matches || typeof IntersectionObserver !== 'function') return;
    var targets = Array.prototype.slice.call(document.querySelectorAll('[data-reveal], [data-stagger]'));
    if (!targets.length) return;

    document.documentElement.classList.add('reveal-ready');

    function revealEl(el) {
      if (!el.classList.contains('is-visible')) {
        el.classList.add('is-visible');
      }
      if (observer) observer.unobserve(el);
    }

    var observer = new IntersectionObserver(
      function (entries) {
        for (var i = 0; i < entries.length; i += 1) {
          if (entries[i].isIntersecting) {
            revealEl(entries[i].target);
          }
        }
      },
      { rootMargin: '0px 0px -2% 0px', threshold: 0.01 }
    );

    function sweepViewport() {
      var atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 24;
      for (var t = 0; t < targets.length; t += 1) {
        var el = targets[t];
        if (el.classList.contains('is-visible')) continue;
        var rect = el.getBoundingClientRect();
        if (atBottom || rect.top < window.innerHeight * 0.99) {
          revealEl(el);
        }
      }
    }

    for (var t = 0; t < targets.length; t += 1) {
      var rect = targets[t].getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.98) {
        targets[t].classList.add('is-visible');
      } else {
        observer.observe(targets[t]);
      }
    }

    window.addEventListener('scroll', sweepViewport, { passive: true });
    sweepViewport();
  }

  /* ------------------------------------------------------------------------
     9. Scroll-Spy Active Nav Indicator & Header Scroll-Progress Bar
     ------------------------------------------------------------------------ */
  function initScrollSpy() {
    var header = document.querySelector('.site-header');
    if (!header) return;

    var ids = ['repair-finder', 'packages', 'workshop', 'reviews', 'visit'];
    var sections = [];
    var linksById = {};

    for (var i = 0; i < ids.length; i += 1) {
      var section = document.getElementById(ids[i]);
      var link = header.querySelector('.site-nav ul a[href="#' + ids[i] + '"]');
      if (section && link) {
        sections.push({ id: ids[i], el: section, link: link });
        linksById[ids[i]] = link;
      }
    }

    var ticking = false;

    function update() {
      ticking = false;
      var scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
      var maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      var pct = maxScroll > 0 ? Math.min(1, Math.max(0, scrollTop / maxScroll)) : 0;
      header.style.setProperty('--scroll-pct', pct.toFixed(4));

      if (!sections.length) return;

      var headerH = header.getBoundingClientRect().height;
      var threshold = headerH + window.innerHeight * 0.26;
      var activeId = null;

      if (maxScroll > 0 && scrollTop >= maxScroll - 24) {
        activeId = sections[sections.length - 1].id;
      } else {
        for (var s = 0; s < sections.length; s += 1) {
          var rect = sections[s].el.getBoundingClientRect();
          if (rect.top <= threshold) {
            activeId = sections[s].id;
          }
        }
      }

      for (var k = 0; k < sections.length; k += 1) {
        var item = sections[k];
        if (item.id === activeId) {
          item.link.setAttribute('aria-current', 'location');
        } else if (item.link.getAttribute('aria-current') === 'location') {
          item.link.removeAttribute('aria-current');
        }
      }
    }

    function scheduleUpdate() {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    }

    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });
    update();
  }

  /* ------------------------------------------------------------------------
     10. Live Shop Open/Closed Status Badge (Gretna, NE — America/Chicago)
     ------------------------------------------------------------------------ */
  function initShopStatus() {
    var badges = document.querySelectorAll('[data-shop-status]');
    if (!badges.length) return;

    try {
      var formatter = new Intl.DateTimeFormat('en-US', {
        timeZone: 'America/Chicago',
        weekday: 'short',
        hour: 'numeric',
        minute: 'numeric',
        hour12: false
      });

      var parts = formatter.formatToParts(new Date());
      var map = {};
      for (var i = 0; i < parts.length; i += 1) {
        map[parts[i].type] = parts[i].value;
      }

      var days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      var dayIdx = days.indexOf(map.weekday);
      var hour = parseInt(map.hour, 10);
      var minute = parseInt(map.minute, 10);
      if (hour === 24) hour = 0;
      if (dayIdx === -1 || isNaN(hour) || isNaN(minute)) return;

      // Verified hours: Mon–Fri 10am–8pm, Sat 12pm–5pm, Sun Closed
      var schedule = [
        null,                                     // Sun
        { open: 10, close: 20, label: '10am' },   // Mon
        { open: 10, close: 20, label: '10am' },   // Tue
        { open: 10, close: 20, label: '10am' },   // Wed
        { open: 10, close: 20, label: '10am' },   // Thu
        { open: 10, close: 20, label: '10am' },   // Fri
        { open: 12, close: 17, label: '12pm' }    // Sat
      ];

      var nowMins = hour * 60 + minute;
      var today = schedule[dayIdx];
      var isOpen = false;
      var text = '';

      if (today && nowMins >= today.open * 60 && nowMins < today.close * 60) {
        isOpen = true;
        var closeLabel = today.close > 12 ? (today.close - 12) + 'pm' : today.close + 'am';
        text = 'Open now \u00b7 Closes ' + closeLabel;
      } else if (today && nowMins < today.open * 60) {
        text = 'Closed \u00b7 Opens today ' + today.label;
      } else {
        for (var offset = 1; offset <= 7; offset += 1) {
          var nextIdx = (dayIdx + offset) % 7;
          if (schedule[nextIdx]) {
            text = 'Closed \u00b7 Opens ' + days[nextIdx] + ' ' + schedule[nextIdx].label;
            break;
          }
        }
      }

      if (!text) return;

      for (var b = 0; b < badges.length; b += 1) {
        badges[b].textContent = text;
        badges[b].classList.toggle('is-open', isOpen);
        badges[b].classList.toggle('is-closed', !isOpen);
        badges[b].hidden = false;
      }
    } catch (error) {
      // Leave badges safely hidden if Intl timeZone support is unavailable.
    }
  }

  /* ------------------------------------------------------------------------
     11. One-Click Copy-to-Clipboard Buttons for Phone & Email
     ------------------------------------------------------------------------ */
  function initCopyButtons() {
    var buttons = document.querySelectorAll('[data-copy]');
    if (!buttons.length) return;
    var liveRegion = document.querySelector('[data-copy-live]');

    function fallbackCopy(value) {
      try {
        var ta = document.createElement('textarea');
        ta.value = value;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.top = '-9999px';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        ta.setSelectionRange(0, value.length);
        var ok = document.execCommand('copy');
        document.body.removeChild(ta);
        return ok;
      } catch (error) {
        return false;
      }
    }

    function markCopied(btn, value) {
      var label = btn.querySelector('.copy-btn-label');
      var defaultLabel = btn.getAttribute('data-copy-default') || 'Copy';
      if (!btn.getAttribute('data-copy-default') && label) {
        btn.setAttribute('data-copy-default', label.textContent);
      }

      if (btn._copyTimer) {
        window.clearTimeout(btn._copyTimer);
      }

      btn.classList.add('is-copied');
      if (label) label.textContent = 'Copied';
      if (liveRegion) liveRegion.textContent = 'Copied ' + value + ' to clipboard';

      btn._copyTimer = window.setTimeout(function () {
        btn.classList.remove('is-copied');
        if (label) label.textContent = defaultLabel;
        btn._copyTimer = null;
      }, 1800);
    }

    for (var i = 0; i < buttons.length; i += 1) {
      buttons[i].hidden = false;
      buttons[i].addEventListener('click', function () {
        var btn = this;
        var value = btn.getAttribute('data-copy');
        if (!value) return;

        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          navigator.clipboard.writeText(value).then(
            function () {
              markCopied(btn, value);
            },
            function () {
              if (fallbackCopy(value)) markCopied(btn, value);
            }
          );
        } else if (fallbackCopy(value)) {
          markCopied(btn, value);
        }
      });
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    initNavigation();
    initRepairFinder();
    initServicesFilter();
    initGallery();
    initContactPrefill();
    initDetailsJumpLinks();
    initEmbedObserver();
    initReviewMarquee();
    initScrollReveals();
    initScrollSpy();
    initShopStatus();
    initCopyButtons();
  });
}());
