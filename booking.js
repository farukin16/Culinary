/* =========================================================
   BOOK SEAT — reservation popup
   Steps: Stations -> Guest Details -> Atelier Add-ons
   ========================================================= */

(function () {
  'use strict';

  var PRICE_PER_STATION = 185;

  var modal = document.getElementById('bookingModal');
  if (!modal) return;

  var form = document.getElementById('bookingForm');
  var closeBtn = document.getElementById('bookingClose');
  var backBtn = document.getElementById('bookingBack');
  var nextBtn = document.getElementById('bookingNext');
  var body = modal.querySelector('.booking-body');

  var panels = Array.prototype.slice.call(modal.querySelectorAll('[data-step-panel]'));
  var indicators = Array.prototype.slice.call(modal.querySelectorAll('[data-step-indicator]'));

  var el = {
    title: document.getElementById('bookingTitle'),
    date: document.getElementById('sessionDate'),
    time: document.getElementById('sessionTime'),
    chef: document.getElementById('sessionChef'),
    station: document.getElementById('sessionStation'),
    stationsRow: document.getElementById('summaryStations'),
    tuition: document.getElementById('summaryTuition'),
    addonsRow: document.getElementById('summaryAddonsRow'),
    addons: document.getElementById('summaryAddons'),
    total: document.getElementById('summaryTotal'),
    doneCopy: document.getElementById('doneCopy'),
    doneRef: document.getElementById('doneRef'),
    doneDate: document.getElementById('doneDate'),
    doneTime: document.getElementById('doneTime'),
    doneTotal: document.getElementById('doneTotal'),
    guestName: document.getElementById('guestName'),
    guestEmail: document.getElementById('guestEmail'),
    guestPhone: document.getElementById('guestPhone')
  };

  var state = {
    step: 1,
    trigger: null,
    session: {
      course: 'Atelier session',
      date: '',
      time: '',
      chef: '',
      station: ''
    }
  };

  function money(value) {
    return '$' + value.toLocaleString('en-US');
  }

  function stationCount() {
    var checked = form.querySelector('input[name="stations"]:checked');
    return checked ? Number(checked.value) : 1;
  }

  function chosenAddons() {
    var inputs = Array.prototype.slice.call(
      form.querySelectorAll('input[name="addon"]:checked')
    );
    return inputs.map(function (input) {
      return {
        label: input.getAttribute('data-label') || input.value,
        price: Number(input.getAttribute('data-price')) || 0
      };
    });
  }

  function totals() {
    var stations = stationCount();
    var tuition = PRICE_PER_STATION * stations;
    var addonTotal = chosenAddons().reduce(function (sum, addon) {
      return sum + addon.price;
    }, 0);
    return {
      stations: stations,
      tuition: tuition,
      addonTotal: addonTotal,
      total: tuition + addonTotal
    };
  }

  function renderTotals() {
    var summary = totals();

    el.stationsRow.textContent =
      summary.stations + (summary.stations > 1 ? ' stations' : ' station') +
      ' × ' + money(PRICE_PER_STATION);
    el.tuition.textContent = money(summary.tuition);
    el.addons.textContent = money(summary.addonTotal);
    el.addonsRow.hidden = summary.addonTotal === 0;
    el.total.textContent = money(summary.total);

    return summary;
  }

  function readSession(trigger) {
    var card = trigger.closest('.booking-card');
    var wrapper = trigger.closest('[data-course]');
    var dateLines = card ? Array.prototype.slice.call(card.querySelectorAll('.date-line')) : [];
    var chefLine = card ? card.querySelector('.instructor-name') : null;

    function lineText(index, fallback) {
      var line = dateLines[index];
      var span = line ? line.querySelector('span') : null;
      return span && span.textContent.trim() ? span.textContent.trim() : fallback;
    }

    state.session = {
      course: (wrapper && wrapper.getAttribute('data-course')) || 'Atelier session',
      station:
        (wrapper && wrapper.getAttribute('data-workstation')) || 'Atelier 02 — Copper Range',
      date: lineText(0, 'Monday, Nov 16, 2026'),
      time: lineText(1, '6:00 PM – 9:00 PM'),
      chef: chefLine
        ? chefLine.textContent.replace(/\s+/g, ' ').trim()
        : 'Chef Salvatore Marchetti'
    };

    el.title.textContent = state.session.course;
    el.date.textContent = state.session.date;
    el.time.textContent = state.session.time;
    el.chef.textContent = state.session.chef;
    el.station.textContent = state.session.station;
  }

  function setStep(step) {
    state.step = step;
    var isDone = step === 'done';

    panels.forEach(function (panel) {
      var isActive = panel.getAttribute('data-step-panel') === String(step);
      panel.classList.toggle('is-active', isActive);
      panel.hidden = !isActive;
    });

    indicators.forEach(function (indicator) {
      var number = Number(indicator.getAttribute('data-step-indicator'));
      var isActive = !isDone && number === step;
      indicator.classList.toggle('is-active', isActive);
      indicator.classList.toggle('is-complete', !isDone && number < step);
      if (isActive) indicator.setAttribute('aria-current', 'step');
      else indicator.removeAttribute('aria-current');
    });

    modal.classList.toggle('is-complete', isDone);
    backBtn.hidden = step === 1 || isDone;
    nextBtn.textContent = isDone ? 'Done' : step === 3 ? 'Confirm Reservation' : 'Continue';

    if (body) body.scrollTop = 0;
  }

  /* ---------------- guest details validation ---------------- */

  var FIELDS = [
    {
      input: el.guestName,
      message: 'Enter the name the reservation is held under.'
    },
    {
      input: el.guestEmail,
      message: 'Enter a valid email for the confirmation.',
      test: function (value) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
      }
    },
    {
      input: el.guestPhone,
      message: 'Enter a phone number we can reach on the day.',
      test: function (value) {
        return value.replace(/\D/g, '').length >= 7;
      }
    }
  ];

  function setFieldError(input, message) {
    if (!input) return;
    var field = input.closest('.booking-field');
    var error = field ? field.querySelector('.booking-error') : null;
    if (field) field.classList.toggle('has-error', Boolean(message));
    input.setAttribute('aria-invalid', message ? 'true' : 'false');
    if (error) error.textContent = message || '';
  }

  function validateGuestDetails() {
    var firstInvalid = null;

    FIELDS.forEach(function (field) {
      if (!field.input) return;
      var value = field.input.value.trim();
      var valid = value.length > 0 && (!field.test || field.test(value));
      setFieldError(field.input, valid ? '' : field.message);
      if (!valid && !firstInvalid) firstInvalid = field.input;
    });

    return firstInvalid;
  }

  /* ---------------- confirm ---------------- */

  function confirmReservation() {
    var summary = renderTotals();
    var guest = el.guestName.value.trim().split(' ')[0] || 'guest';
    var reference = 'ATL-' + String(Math.floor(1000 + Math.random() * 9000));

    el.doneRef.textContent = reference;
    el.doneDate.textContent = state.session.date;
    el.doneTime.textContent = state.session.time;
    el.doneTotal.textContent = money(summary.total);
    el.doneCopy.textContent =
      summary.stations + (summary.stations > 1 ? ' stations held' : ' station held') +
      ' for ' + guest + ' at ' + state.session.station + '.';

    setStep('done');
  }

  /* ---------------- open / close ---------------- */

  function openModal(trigger) {
    state.trigger = trigger;

    readSession(trigger);
    form.reset();
    FIELDS.forEach(function (field) {
      setFieldError(field.input, '');
    });
    renderTotals();
    setStep(1);

    modal.classList.add('active');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('booking-open');

    window.setTimeout(function () {
      var firstStation = modal.querySelector('.station-option input');
      if (firstStation) firstStation.focus({ preventScroll: true });
    }, 120);
  }

  function closeModal() {
    modal.classList.remove('active');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('booking-open');

    if (state.trigger && typeof state.trigger.focus === 'function') {
      state.trigger.focus({ preventScroll: true });
    }
  }

  /* ---------------- wiring ---------------- */

  Array.prototype.slice.call(document.querySelectorAll('.book')).forEach(function (button) {
    button.addEventListener('click', function () {
      openModal(button);
    });
  });

  closeBtn.addEventListener('click', closeModal);

  modal.addEventListener('click', function (event) {
    if (event.target === modal) closeModal();
  });

  function focusables() {
    var selector = 'button:not([hidden]), input:not([disabled]), textarea, select, [href]';
    return Array.prototype.slice.call(modal.querySelectorAll(selector)).filter(function (node) {
      return node.offsetParent !== null;
    });
  }

  document.addEventListener('keydown', function (event) {
    if (!modal.classList.contains('active')) return;

    if (event.key === 'Escape') {
      closeModal();
      return;
    }

    if (event.key !== 'Tab') return;

    var nodes = focusables();
    if (!nodes.length) return;

    var first = nodes[0];
    var last = nodes[nodes.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  backBtn.addEventListener('click', function () {
    if (typeof state.step === 'number' && state.step > 1) setStep(state.step - 1);
  });

  form.addEventListener('change', function (event) {
    var name = event.target.name;
    if (name === 'stations' || name === 'addon') renderTotals();
  });

  form.addEventListener('submit', function (event) {
    event.preventDefault();

    if (state.step === 'done') {
      closeModal();
      return;
    }

    if (state.step === 1) {
      setStep(2);
      return;
    }

    if (state.step === 2) {
      var invalid = validateGuestDetails();
      if (invalid) {
        invalid.focus({ preventScroll: true });
        return;
      }
      setStep(3);
      return;
    }

    confirmReservation();
  });
})();
