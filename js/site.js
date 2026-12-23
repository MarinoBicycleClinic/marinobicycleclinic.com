(function () {
  'use strict';

  document.documentElement.classList.add('js');

  var PHONE_SMS = 'sms:+14026775957';

  /* ------------------------------------------------------------------------
     1. Theme Toggle (System-Aware + localStorage persistence)
     ------------------------------------------------------------------------ */
  function initThemeToggle() {
    var storageKey = 'marino-theme';
    var systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
    var buttons = document.querySelectorAll('.theme-toggle');
    if (!buttons.length) return;

    var preference = null;
    try {
      var saved = localStorage.getItem(storageKey);
      if (saved === 'light' || saved === 'dark') preference = saved;
    } catch (e) {
      // Storage unavailable; toggle still works for the session.
    }

    function sync() {
      var dark = preference ? preference === 'dark' : systemTheme.matches;
      document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
      for (var i = 0; i < buttons.length; i += 1) {
        var btn = buttons[i];
        btn.hidden = false;
        btn.setAttribute('aria-pressed', String(dark));
        btn.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
        btn.title = dark ? 'Switch to light theme' : 'Switch to dark theme';
        var label = btn.querySelector('.theme-toggle-label');
        if (label) label.textContent = dark ? 'Light' : 'Dark';
      }
    }

    sync();
    if (typeof systemTheme.addEventListener === 'function') {
      systemTheme.addEventListener('change', function () {
        if (!preference) sync();
      });
    }

    for (var i = 0; i < buttons.length; i += 1) {
      buttons[i].addEventListener('click', function () {
        preference = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        try {
          localStorage.setItem(storageKey, preference);
        } catch (e) {
          // Keep choice in memory.
        }
        sync();
        document.dispatchEvent(new CustomEvent('marino:theme', { detail: { theme: preference } }));
      });
    }
  }

  /* ------------------------------------------------------------------------
     2. Sticky Header & Full-Height Mobile Drawer
     ------------------------------------------------------------------------ */
  function initNavigation() {
    var header = document.querySelector('[data-header]');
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
      document.body.classList.toggle('nav-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      document.dispatchEvent(new CustomEvent('marino:overlay', { detail: { open: open } }));
    }

    toggle.hidden = false;
    header.classList.add('nav-ready');

    toggle.addEventListener('click', function () {
      setOpen(toggle.getAttribute('aria-expanded') !== 'true');
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && header.classList.contains('menu-open')) {
        setOpen(false);
        toggle.focus();
      }
    });

    var links = nav.querySelectorAll('a');
    for (var i = 0; i < links.length; i += 1) {
      links[i].addEventListener('click', function () {
        if (header.classList.contains('menu-open')) setOpen(false);
      });
    }

    var desktopMQ = window.matchMedia('(min-width: 960px)');
    if (typeof desktopMQ.addEventListener === 'function') {
      desktopMQ.addEventListener('change', function (event) {
        if (event.matches && header.classList.contains('menu-open')) setOpen(false);
      });
    }
  }

  /* ------------------------------------------------------------------------
     3. Ride-Ready Check (3-Question Interactive Wizard)
     ------------------------------------------------------------------------ */
  function initRideCheck() {
    var root = document.querySelector('[data-ride-check]');
    if (!root) return;

    var steps = {
      1: root.querySelector('[data-step="1"]'),
      2: root.querySelector('[data-step="2"]'),
      3: root.querySelector('[data-step="3"]'),
      result: root.querySelector('[data-step="result"]')
    };
    var stepLabel = root.querySelector('[data-wizard-step-label]');
    var progressBar = root.querySelector('[data-wizard-progress]');
    var progressFill = root.querySelector('[data-wizard-progress-fill]');
    var topReset = root.querySelector('.wizard-top [data-wizard-reset]');

    var resAnswers = root.querySelector('[data-result-answers]');
    var resTitle = root.querySelector('[data-result-title]');
    var resReason = root.querySelector('[data-result-reason]');
    var resPrice = root.querySelector('[data-result-price]');
    var resSms = root.querySelector('[data-result-sms]');

    var state = { q1: null, q2: null, q3: null };
    var labels = { q1: '', q2: '', q3: '' };
    var currentStep = 1;

    var issueRates = {
      flat: {
        title: 'Tire / Tube Install',
        price: '$8',
        reason: 'Since it was tuned this season, a straightforward tire or tube install (tube/tire extra) should get you rolling again.'
      },
      brakes: {
        title: 'Brake Adjustment',
        price: '$8',
        reason: 'On a recently tuned bike, squeaky or soft brakes usually start with an adjustment ($5 extra labor if new pads are needed).'
      },
      gears: {
        title: 'Derailleur Adjustment',
        price: '$20',
        reason: 'A recently tuned bike with skipping gears usually needs a derailleur adjustment ($35 if a new derailleur is installed).'
      },
      wheel: {
        title: 'Wheel True on Stand',
        price: '$15/wheel',
        reason: 'Since the rest of the bike is fresh, truing the wheel on the stand is the place to start (spoke install is $12, or $18–$25 with rear removal).'
      },
      clicks: {
        title: 'Bottom Bracket / Crank Check',
        price: '$20–$25',
        reason: 'Clicking or creaking while pedaling often points to bottom bracket ($20–$25) or crank service ($30–$50 install; $15 straighten).'
      }
    };

    function recommend() {
      if (state.q3 === 'boxed') {
        return {
          title: 'Bike Assembly',
          price: '$50–$70',
          reason: 'I’ll assemble it properly, tune the brakes and gears, tighten every bolt, and test-ride it before it leaves the bench.'
        };
      }
      if (state.q1 === 'this-season' && issueRates[state.q3]) {
        return issueRates[state.q3];
      }
      if (state.q1 === 'never') {
        return {
          title: 'Complete Overhaul',
          price: '$190',
          reason: 'A bike that’s never been serviced benefits most from a full teardown, deep clean, and repacked bearings throughout (parts/bearings extra; $20 small-parts estimate).'
        };
      }
      if (state.q1 === '2-plus' || state.q2 === 'commute' || state.q2 === 'long-rides') {
        return {
          title: 'Deluxe Tune-up',
          price: '$85',
          reason: 'With two or more years off or regular commuting and long miles, the off-bike drivetrain wash and full polish pay off fast ($20 small-parts estimate included).'
        };
      }
      if (state.q1 === 'this-season' && state.q3 === 'nothing') {
        return {
          title: 'Basic Tune-up',
          price: '$60',
          reason: 'Sounds like your bike is already in good shape — a Basic Tune-up keeps everything tight, quiet, and safety-checked if you want a quick refresh.'
        };
      }
      return {
        title: 'Basic Tune-up',
        price: '$60',
        reason: 'Covers all core adjustments, drivetrain degrease, lube, wheel true, bolt check, and a test ride to get you ready for the season.'
      };
    }

    function showStep(step, focusHeading) {
      currentStep = step;
      root.setAttribute('data-current-step', String(step));
      Object.keys(steps).forEach(function (k) {
        if (steps[k]) steps[k].hidden = String(step) !== k;
      });

      var pct = step === 'result' ? 100 : (step / 3) * 100;
      var valNow = step === 'result' ? 3 : step;
      if (progressFill) progressFill.style.transform = 'scaleX(' + (pct / 100) + ')';
      if (progressBar) progressBar.setAttribute('aria-valuenow', String(valNow));
      if (stepLabel) {
        stepLabel.textContent = step === 'result' ? 'Diagnosis / Rx' : 'Step ' + step + ' of 3';
      }
      if (topReset) {
        topReset.hidden = step === 1 && !state.q1;
      }

      if (step === 'result') {
        var rec = recommend();
        resAnswers.textContent = labels.q1 + ' · ' + labels.q2 + ' · ' + labels.q3;
        resTitle.textContent = rec.title;
        resReason.textContent = rec.reason;
        resPrice.textContent = rec.price;

        var msg = 'Hi Ross, I tried the Ride-Ready Check on your site. '
          + 'Last tune-up: ' + labels.q1 + '. '
          + 'Riding style: ' + labels.q2 + '. '
          + 'Issue: ' + labels.q3 + '. '
          + 'It suggested ' + rec.title + ' (' + rec.price + ').';
        resSms.setAttribute('href', PHONE_SMS + '?body=' + encodeURIComponent(msg));
      }

      if (focusHeading) {
        var active = steps[step];
        var heading = active ? active.querySelector('[tabindex="-1"]') : null;
        if (heading) heading.focus({ preventScroll: true });
      }
    }

    function syncChips() {
      var chips = root.querySelectorAll('.choice-chip');
      for (var i = 0; i < chips.length; i += 1) {
        var c = chips[i];
        var q = c.getAttribute('data-answer');
        var v = c.getAttribute('data-value');
        c.setAttribute('aria-pressed', String(state[q] === v));
      }
    }

    root.addEventListener('click', function (event) {
      var chip = event.target.closest('.choice-chip');
      if (chip) {
        var q = chip.getAttribute('data-answer');
        var v = chip.getAttribute('data-value');
        var lbl = chip.getAttribute('data-label') || chip.textContent.trim();
        state[q] = v;
        labels[q] = lbl;
        syncChips();

        if (q === 'q1') showStep(2, true);
        else if (q === 'q2') showStep(3, true);
        else if (q === 'q3') showStep('result', true);
        return;
      }

      if (event.target.closest('[data-wizard-back]')) {
        if (currentStep === 'result') showStep(3, true);
        else if (currentStep === 3) showStep(2, true);
        else if (currentStep === 2) showStep(1, true);
        return;
      }

      if (event.target.closest('[data-wizard-reset]')) {
        state.q1 = state.q2 = state.q3 = null;
        labels.q1 = labels.q2 = labels.q3 = '';
        syncChips();
        showStep(1, true);
      }
    });

    var openPricesLinks = document.querySelectorAll('[data-open-prices]');
    for (var i = 0; i < openPricesLinks.length; i += 1) {
      openPricesLinks[i].addEventListener('click', function () {
        var disc = document.getElementById('all-prices');
        if (disc && disc.tagName === 'DETAILS') disc.open = true;
      });
    }

    syncChips();
    showStep(1, false);
  }

  /* ------------------------------------------------------------------------
     4. Price List Search & Responsive Accordion Groups
     ------------------------------------------------------------------------ */
  function initPriceList() {
    var app = document.querySelector('[data-prices-app]');
    if (!app) return;

    var searchWrap = app.querySelector('[data-price-search-wrap]');
    var searchInput = app.querySelector('[data-price-search]');
    var groups = Array.prototype.slice.call(app.querySelectorAll('[data-price-group]'));
    var empty = app.querySelector('[data-price-empty]');
    var desktopMQ = window.matchMedia('(min-width: 760px)');

    if (searchWrap) searchWrap.hidden = false;

    function applyAccordionMode() {
      var isDesktop = desktopMQ.matches;
      for (var i = 0; i < groups.length; i += 1) {
        groups[i].open = isDesktop || i === 0;
      }
    }

    applyAccordionMode();
    if (typeof desktopMQ.addEventListener === 'function') {
      desktopMQ.addEventListener('change', function () {
        if (!searchInput || searchInput.value.trim() === '') {
          applyAccordionMode();
        }
      });
    }

    if (searchInput) {
      searchInput.addEventListener('input', function () {
        var query = searchInput.value.trim().toLowerCase();
        var visibleGroups = 0;

        for (var g = 0; g < groups.length; g += 1) {
          var group = groups[g];
          var rows = group.querySelectorAll('.rate-row');
          var visibleRows = 0;

          for (var r = 0; r < rows.length; r += 1) {
            var match = !query || rows[r].textContent.toLowerCase().indexOf(query) !== -1;
            rows[r].hidden = !match;
            if (match) visibleRows += 1;
          }

          group.hidden = visibleRows === 0;
          if (visibleRows > 0) {
            visibleGroups += 1;
            if (query) group.open = true;
          }
        }

        if (!query) applyAccordionMode();
        if (empty) empty.hidden = visibleGroups > 0;
      });
    }
  }

  /* ------------------------------------------------------------------------
     5. Showcase Collage Toggle & Swipeable Native Lightbox
     ------------------------------------------------------------------------ */
  function initShowcaseGallery() {
    var extras = Array.prototype.slice.call(document.querySelectorAll('[data-gallery-extra]'));
    var mobileExtras = Array.prototype.slice.call(document.querySelectorAll('[data-gallery-mobile-extra]'));
    var toggleBtn = document.querySelector('[data-gallery-toggle]');

    if ((extras.length || mobileExtras.length) && toggleBtn) {
      var desktopMQ = window.matchMedia('(min-width: 760px)');
      var expanded = false;
      function syncExtras() {
        var isMobile = !desktopMQ.matches;
        for (var i = 0; i < extras.length; i += 1) {
          extras[i].hidden = !expanded;
        }
        for (var j = 0; j < mobileExtras.length; j += 1) {
          mobileExtras[j].hidden = !expanded && isMobile;
        }
        var hiddenCount = extras.length + (isMobile ? mobileExtras.length : 0);
        toggleBtn.hidden = hiddenCount === 0;
        toggleBtn.setAttribute('aria-expanded', String(expanded));
        toggleBtn.textContent = expanded ? 'Show fewer photos' : 'See ' + hiddenCount + ' more';
      }
      toggleBtn.hidden = false;
      syncExtras();
      if (typeof desktopMQ.addEventListener === 'function') {
        desktopMQ.addEventListener('change', syncExtras);
      }
      toggleBtn.addEventListener('click', function () {
        expanded = !expanded;
        syncExtras();
      });
    }

    var links = Array.prototype.slice.call(document.querySelectorAll('.gallery-link'));
    var dialog = document.getElementById('photo-lightbox');
    if (!links.length || !dialog || typeof dialog.showModal !== 'function') return;

    var imgEl = dialog.querySelector('[data-lightbox-img]');
    var capEl = dialog.querySelector('[data-lightbox-caption]');
    var countEl = dialog.querySelector('[data-lightbox-count]');
    var prevBtn = dialog.querySelector('[data-lightbox-prev]');
    var nextBtn = dialog.querySelector('[data-lightbox-next]');
    var closeBtn = dialog.querySelector('[data-lightbox-close]');
    var stage = dialog.querySelector('[data-lightbox-stage]');

    var index = 0;
    var triggerEl = null;

    function show(i) {
      index = (i + links.length) % links.length;
      var link = links[index];
      var thumb = link.querySelector('img');
      var caption = link.getAttribute('data-caption') || (thumb ? thumb.alt : '');
      imgEl.src = link.getAttribute('href');
      imgEl.alt = thumb ? thumb.alt : caption;
      capEl.textContent = caption;
      countEl.textContent = 'Photo ' + (index + 1) + ' of ' + links.length;
    }

    for (var l = 0; l < links.length; l += 1) {
      links[l].addEventListener('click', function (event) {
        event.preventDefault();
        triggerEl = this;
        show(links.indexOf(this));
        dialog.showModal();
        document.dispatchEvent(new CustomEvent('marino:overlay', { detail: { open: true } }));
        closeBtn.focus();
      });
    }

    prevBtn.addEventListener('click', function () { show(index - 1); });
    nextBtn.addEventListener('click', function () { show(index + 1); });
    closeBtn.addEventListener('click', function () { dialog.close(); });

    dialog.addEventListener('click', function (event) {
      if (event.target === dialog) dialog.close();
    });

    dialog.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        show(index - 1);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        show(index + 1);
      }
    });

    dialog.addEventListener('close', function () {
      document.dispatchEvent(new CustomEvent('marino:overlay', { detail: { open: false } }));
      if (triggerEl && typeof triggerEl.focus === 'function') triggerEl.focus();
    });

    // Touch swipe left / right
    if (stage) {
      var startX = 0;
      var startY = 0;
      stage.addEventListener('touchstart', function (event) {
        if (!event.changedTouches.length) return;
        startX = event.changedTouches[0].clientX;
        startY = event.changedTouches[0].clientY;
      }, { passive: true });
      stage.addEventListener('touchend', function (event) {
        if (!event.changedTouches.length) return;
        var dx = event.changedTouches[0].clientX - startX;
        var dy = event.changedTouches[0].clientY - startY;
        if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
          show(dx < 0 ? index + 1 : index - 1);
        }
      }, { passive: true });
    }
  }

  /* ------------------------------------------------------------------------
     6. Reviews Notes Wall Toggle (2 Mobile + Pull Quote / 4 Tablet / 6 Desktop)
     ------------------------------------------------------------------------ */
  function initReviewExpansion() {
    var grid = document.querySelector('[data-reviews-grid]');
    var toggleBtn = document.querySelector('[data-reviews-toggle]');
    if (!grid || !toggleBtn) return;

    var cards = Array.prototype.slice.call(grid.querySelectorAll('.review-card'));
    if (!cards.length) return;

    var tabletMQ = window.matchMedia('(min-width: 760px)');
    var desktopMQ = window.matchMedia('(min-width: 960px)');
    var expanded = false;

    function sync() {
      var initialCount = desktopMQ.matches ? 6 : (tabletMQ.matches ? 4 : 2);
      var hiddenCount = Math.max(0, cards.length - initialCount);

      for (var i = 0; i < cards.length; i += 1) {
        cards[i].hidden = !expanded && i >= initialCount;
      }

      toggleBtn.hidden = hiddenCount === 0;
      toggleBtn.setAttribute('aria-expanded', String(expanded));
      toggleBtn.textContent = expanded
        ? 'Show fewer reviews'
        : 'Read ' + hiddenCount + ' more reviews';
    }

    sync();
    if (typeof tabletMQ.addEventListener === 'function') {
      tabletMQ.addEventListener('change', sync);
    }
    if (typeof desktopMQ.addEventListener === 'function') {
      desktopMQ.addEventListener('change', sync);
    }
    toggleBtn.addEventListener('click', function () {
      expanded = !expanded;
      sync();
    });
  }

  /* ------------------------------------------------------------------------
     7. Native Cloudflare Worker Contact Form (Inline Success / Error)
     ------------------------------------------------------------------------ */
  function initContactForm() {
    var form = document.querySelector('[data-contact-form]');
    if (!form) return;

    var SUCCESS_MESSAGE = 'Got it — I received your request and will get back to you to set a drop-off time.';
    var cardEl = form.closest('#contact-form-card') || form.parentElement;
    var introEl = cardEl ? cardEl.querySelector('[data-form-intro]') : null;
    var successEl = cardEl ? cardEl.querySelector('[data-form-success]') : null;
    var successMsgEl = successEl ? successEl.querySelector('[data-form-success-msg]') : null;
    var anotherBtn = successEl ? successEl.querySelector('[data-form-another]') : null;
    var submitBtn = form.querySelector('[data-form-submit]');
    var statusEl = form.querySelector('[data-form-status]');
    var turnstileEl = form.querySelector('[data-turnstile-widget]');
    var sitekey = turnstileEl ? turnstileEl.getAttribute('data-sitekey') : '';
    var widgetId = null;
    var turnstileToken = '';
    var isSubmitted = false;

    function getTurnstileTheme() {
      return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    }

    function removeTurnstile() {
      if (widgetId !== null && window.turnstile && typeof window.turnstile.remove === 'function') {
        window.turnstile.remove(widgetId);
      }
      widgetId = null;
      turnstileToken = '';
    }

    function renderTurnstile() {
      if (isSubmitted || !turnstileEl || !sitekey || widgetId !== null) return;
      if (!window.turnstile || typeof window.turnstile.render !== 'function') return;
      widgetId = window.turnstile.render(turnstileEl, {
        sitekey: sitekey,
        action: 'contact',
        theme: getTurnstileTheme(),
        size: 'flexible',
        callback: function (token) {
          turnstileToken = token || '';
        },
        'expired-callback': function () {
          turnstileToken = '';
        },
        'error-callback': function () {
          turnstileToken = '';
        }
      });
    }

    function showStatus(type, message) {
      if (!statusEl) return;
      statusEl.className = 'form-status ' + (type === 'success' ? 'is-success' : 'is-error');
      statusEl.textContent = message;
      statusEl.hidden = false;
    }

    function showSuccess(shouldFocusAndScroll) {
      if (!successEl) {
        showStatus('success', SUCCESS_MESSAGE);
        return;
      }
      isSubmitted = true;
      if (statusEl) statusEl.hidden = true;
      if (introEl) introEl.hidden = true;
      form.hidden = true;
      removeTurnstile();
      if (successMsgEl) successMsgEl.textContent = SUCCESS_MESSAGE;
      successEl.hidden = false;

      if (shouldFocusAndScroll) {
        successEl.focus({ preventScroll: true });
        if (cardEl && typeof cardEl.getBoundingClientRect === 'function') {
          var rect = cardEl.getBoundingClientRect();
          if (rect.top < 72 || rect.top > window.innerHeight * 0.75) {
            var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            cardEl.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
          }
        }
      }
    }

    function showForm() {
      isSubmitted = false;
      if (successEl) successEl.hidden = true;
      if (statusEl) statusEl.hidden = true;
      if (introEl) introEl.hidden = false;
      form.hidden = false;
      renderTurnstile();
      var firstInput = form.querySelector('input, select, textarea');
      if (firstInput && typeof firstInput.focus === 'function') {
        firstInput.focus();
      }
    }

    if (anotherBtn) {
      anotherBtn.addEventListener('click', showForm);
    }

    try {
      if (new URLSearchParams(window.location.search).get('sent') === '1') {
        showSuccess(false);
      }
    } catch (e) {
      // Ignore query parsing errors in restricted environments.
    }

    window.onMarinoTurnstileLoad = renderTurnstile;
    renderTurnstile();
    window.addEventListener('load', renderTurnstile);

    document.addEventListener('marino:theme', function () {
      if (widgetId !== null && window.turnstile && typeof window.turnstile.remove === 'function') {
        window.turnstile.remove(widgetId);
        widgetId = null;
        turnstileToken = '';
        if (!isSubmitted) renderTurnstile();
      }
    });

    if (typeof window.fetch !== 'function') return;

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (typeof form.reportValidity === 'function' && !form.reportValidity()) return;

      var token = turnstileToken;
      if (!token && widgetId !== null && window.turnstile && typeof window.turnstile.getResponse === 'function') {
        token = window.turnstile.getResponse(widgetId) || '';
      }
      if (!token) {
        var tokenInput = form.querySelector('input[name="cf-turnstile-response"]');
        if (tokenInput && tokenInput.value) token = tokenInput.value;
      }

      if (turnstileEl && !token) {
        showStatus('error', 'Please complete the verification check above before sending. If it did not load, please text or call (402) 677-5957.');
        return;
      }

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Sending...';
      }
      if (statusEl) statusEl.hidden = true;

      var formData = new FormData(form);
      var body = {};
      formData.forEach(function (value, key) {
        body[key] = value;
      });
      if (turnstileEl) {
        body['cf-turnstile-response'] = token;
      }

      fetch(form.action, {
        method: 'POST',
        body: JSON.stringify(body),
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json'
        }
      })
        .then(function (response) {
          return response.json().catch(function () { return {}; }).then(function (data) {
            if (response.ok && data.ok !== false) {
              form.reset();
              showSuccess(true);
            } else {
              var msg = (data && data.error) || 'Something went wrong sending the form. Please text or call (402) 677-5957 instead.';
              showStatus('error', msg);
            }
          });
        })
        .catch(function () {
          showStatus('error', 'Could not reach the shop form right now. Please text or call (402) 677-5957 instead.');
        })
        .finally(function () {
          turnstileToken = '';
          if (!isSubmitted && widgetId !== null && window.turnstile && typeof window.turnstile.reset === 'function') {
            window.turnstile.reset(widgetId);
          }
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Request drop-off time';
          }
        });
    });
  }

  /* ------------------------------------------------------------------------
     8. Live Google Review Metrics (Silent Hydration from /api/reviews)
     ------------------------------------------------------------------------ */
  function initLiveReviewMetrics() {
    var ratingEls = document.querySelectorAll('[data-google-rating]');
    var countEls = document.querySelectorAll('[data-google-count]');
    if (!ratingEls.length && !countEls.length) return;
    if (typeof window.fetch !== 'function') return;

    fetch('/api/reviews', { headers: { Accept: 'application/json' } })
      .then(function (response) {
        if (!response.ok) return null;
        return response.json().catch(function () { return null; });
      })
      .then(function (data) {
        if (!data || data.ok === false) return;
        var rating = Number(data.rating);
        var count = Number(data.reviewCount);
        if (!Number.isFinite(rating) || rating < 1 || rating > 5) return;
        if (!Number.isInteger(count) || count <= 0) return;

        var ratingText = rating.toFixed(1);
        var countText = count.toLocaleString('en-US');

        for (var i = 0; i < ratingEls.length; i += 1) {
          ratingEls[i].textContent = ratingText;
        }
        for (var j = 0; j < countEls.length; j += 1) {
          countEls[j].textContent = countText;
        }

        var badge = document.querySelector('[data-google-badge]');
        if (badge) {
          badge.setAttribute('aria-label', ratingText + ' out of 5 stars from ' + countText + ' Google reviews');
        }

        var ldScript = document.querySelector('script[type="application/ld+json"]');
        if (ldScript && ldScript.textContent) {
          try {
            var ld = JSON.parse(ldScript.textContent);
            if (ld && ld.aggregateRating && typeof ld.aggregateRating === 'object') {
              ld.aggregateRating.ratingValue = Number(ratingText);
              ld.aggregateRating.reviewCount = count;
              ldScript.textContent = JSON.stringify(ld);
            }
          } catch (e) {
            // Keep existing structured data unchanged.
          }
        }
      })
      .catch(function () {
        // Silently retain static HTML metrics when /api/reviews is unavailable.
      });
  }

  /* ------------------------------------------------------------------------
     9. Live Shop Status (America/Chicago)
     ------------------------------------------------------------------------ */
  function initShopStatus() {
    var badges = document.querySelectorAll('[data-shop-status]');
    if (!badges.length) return;

    try {
      var fmt = new Intl.DateTimeFormat('en-US', {
        timeZone: 'America/Chicago',
        weekday: 'short',
        hour: 'numeric',
        minute: 'numeric',
        hour12: false
      });
      var parts = fmt.formatToParts(new Date());
      var map = {};
      for (var i = 0; i < parts.length; i += 1) map[parts[i].type] = parts[i].value;

      var days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      var d = days.indexOf(map.weekday);
      var h = parseInt(map.hour, 10);
      var m = parseInt(map.minute, 10);
      if (h === 24) h = 0;
      if (d === -1 || isNaN(h) || isNaN(m)) return;

      var sched = [
        null,
        { open: 10, close: 20, label: '10am' },
        { open: 10, close: 20, label: '10am' },
        { open: 10, close: 20, label: '10am' },
        { open: 10, close: 20, label: '10am' },
        { open: 10, close: 20, label: '10am' },
        { open: 12, close: 17, label: '12pm' }
      ];

      var now = h * 60 + m;
      var today = sched[d];
      var isOpen = false;
      var text = '';

      if (today && now >= today.open * 60 && now < today.close * 60) {
        isOpen = true;
        var closeLbl = today.close > 12 ? (today.close - 12) + 'pm' : today.close + 'am';
        text = 'Open now \u00b7 Until ' + closeLbl;
      } else if (today && now < today.open * 60) {
        text = 'Closed \u00b7 Opens ' + today.label;
      } else {
        for (var o = 1; o <= 7; o += 1) {
          var next = (d + o) % 7;
          if (sched[next]) {
            text = 'Closed \u00b7 Opens ' + days[next] + ' ' + sched[next].label;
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
    } catch (e) {
      // Leave badges hidden.
    }
  }

  /* ------------------------------------------------------------------------
     10. Mobile Floating "Book now" Button (Hides on Form & Overlays)
     ------------------------------------------------------------------------ */
  function initMobileFab() {
    var fab = document.querySelector('[data-mobile-fab]');
    var formCard = document.getElementById('contact-form-card');
    var contact = document.getElementById('contact');
    var footer = document.querySelector('.site-footer');
    if (!fab || (!formCard && !contact)) return;

    var formVisible = false;
    var contactVisible = false;
    var footerVisible = false;
    var overlayOpen = false;

    function sync() {
      fab.classList.toggle('is-hidden', formVisible || contactVisible || footerVisible || overlayOpen);
    }

    if (typeof IntersectionObserver === 'function') {
      var observer = new IntersectionObserver(
        function (entries) {
          for (var i = 0; i < entries.length; i += 1) {
            if (entries[i].target === formCard) formVisible = entries[i].isIntersecting;
            if (entries[i].target === contact) contactVisible = entries[i].isIntersecting;
            if (entries[i].target === footer) footerVisible = entries[i].isIntersecting;
          }
          sync();
        },
        { threshold: 0 }
      );
      if (formCard) observer.observe(formCard);
      if (contact) observer.observe(contact);
      if (footer) observer.observe(footer);
    }

    document.addEventListener('marino:overlay', function (event) {
      overlayOpen = Boolean(event.detail && event.detail.open);
      sync();
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initThemeToggle();
    initNavigation();
    initRideCheck();
    initPriceList();
    initShowcaseGallery();
    initReviewExpansion();
    initContactForm();
    initLiveReviewMetrics();
    initShopStatus();
    initMobileFab();
  });
}());
