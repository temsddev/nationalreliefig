// =============================================
// API CONFIGURATION — Works on Localhost & Render
// =============================================

// Use the current domain (works on localhost and Render)
const API_URL = window.location.origin;

// For local testing with a different port, you can override:
// const API_URL = 'http://localhost:5000';
// Uncomment the line above for local testing if needed

'use strict';

// =============================================
// UTILITY: Get / Carry URL Query Parameters
// =============================================
function getQueryParams() {
  const params = {};
  new URLSearchParams(window.location.search).forEach((v, k) => { params[k] = v; });
  return params;
}

function injectHiddenParams(formId, extraParams = {}) {
  const container = document.getElementById('hiddenParamsContainer');
  if (!container) return;
  const params = Object.assign(getQueryParams(), extraParams);
  Object.entries(params).forEach(([k, v]) => {
    if (!v) return;
    const el = document.createElement('input');
    el.type = 'hidden';
    el.name = k;
    el.value = v;
    container.appendChild(el);
  });
}

// Preserve session state in sessionStorage
function saveToSession(data) {
  Object.entries(data).forEach(([k, v]) => sessionStorage.setItem('ndr_' + k, v));
}
function getFromSession(key) {
  return sessionStorage.getItem('ndr_' + key) || '';
}

// =============================================
// FORMATTING HELPERS
// =============================================
function formatPhone(value) {
  const digits = value.replace(/\D/g, '').slice(0, 10);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return '(' + digits.slice(0, 3) + ') ' + digits.slice(3);
  return '(' + digits.slice(0, 3) + ') ' + digits.slice(3, 6) + '-' + digits.slice(6);
}

function formatCardNumber(value) {
  return value.replace(/\D/g, '').slice(0, 16).replace(/(.{4})/g, '$1 ').trim();
}

function formatExpiry(value) {
  const digits = value.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return digits.slice(0, 2) + ' / ' + digits.slice(2);
}

function formatDOB(value) {
  const digits = value.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return digits.slice(0, 2) + '/' + digits.slice(2);
  return digits.slice(0, 2) + '/' + digits.slice(2, 4) + '/' + digits.slice(4);
}

function detectCardType(number) {
  const n = number.replace(/\s/g, '');
  if (/^4/.test(n)) return 'visa';
  if (/^5[1-5]/.test(n) || /^2[2-7]/.test(n)) return 'mastercard';
  if (/^3[47]/.test(n)) return 'amex';
  if (/^6011|^65|^64[4-9]|^622/.test(n)) return 'discover';
  return 'unknown';
}

// =============================================
// VALIDATION HELPERS
// =============================================
function showError(inputId, errId, show) {
  const input = document.getElementById(inputId);
  const err = document.getElementById(errId);
  if (!input || !err) return;
  if (show) {
    input.classList.add('error');
    err.classList.add('visible');
  } else {
    input.classList.remove('error');
    err.classList.remove('visible');
  }
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function isValidPhone(phone) {
  return phone.replace(/\D/g, '').length === 10;
}

function isValidExpiry(value) {
  const match = value.replace(/\s/g, '').match(/^(\d{2})\/(\d{2})$/);
  if (!match) return false;
  const month = parseInt(match[1], 10);
  const year = parseInt('20' + match[2], 10);
  const now = new Date();
  if (month < 1 || month > 12) return false;
  if (year < now.getFullYear()) return false;
  if (year === now.getFullYear() && month < now.getMonth() + 1) return false;
  return true;
}

function isValidDOB(value) {
  const match = value.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) return false;
  const [, m, d, y] = match.map(Number);
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  const age = new Date().getFullYear() - y;
  return age >= 18 && age <= 100;
}

// =============================================
// PAGE 1 — STEP 1 QUALIFICATION FORM
// =============================================
function initStep1() {
  const form = document.getElementById('step1Form');
  if (!form) return;

  injectHiddenParams('step1Form');

  const debtSelect = document.getElementById('debtAmount');
  const dynamicChecks = document.getElementById('dynamicChecks');
  const submitBtn = document.getElementById('btnStep1Submit');

  debtSelect.addEventListener('change', () => {
    if (debtSelect.value) {
      dynamicChecks.style.display = 'block';
      submitBtn.disabled = false;
      saveToSession({ debtAmount: debtSelect.value });
    }
  });

  form.addEventListener('submit', (e) => {
    if (!debtSelect.value) { e.preventDefault(); return; }
    saveToSession({
      debtAmount: debtSelect.value,
      debtTypeCC: document.getElementById('debtTypeCC')?.checked ? '1' : '0',
      steadyIncome: document.getElementById('steadyIncome')?.checked ? '1' : '0'
    });
  });
}

// =============================================
// PAGE 2 — DETAILS FORM
// =============================================
function initDetailsForm() {
  const form = document.getElementById('detailsForm');
  if (!form) return;

  injectHiddenParams('detailsForm');

  // Phone masking
  const phoneInput = document.getElementById('phone');
  if (phoneInput) {
    phoneInput.addEventListener('input', () => {
      const pos = phoneInput.selectionStart;
      phoneInput.value = formatPhone(phoneInput.value);
    });
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    let valid = true;

    const firstName = document.getElementById('firstName')?.value.trim();
    const lastName = document.getElementById('lastName')?.value.trim();
    const email = document.getElementById('email')?.value.trim();
    const phone = document.getElementById('phone')?.value;

    if (!firstName) { showError('firstName', 'firstNameErr', true); valid = false; }
    else showError('firstName', 'firstNameErr', false);

    if (!lastName) { showError('lastName', 'lastNameErr', true); valid = false; }
    else showError('lastName', 'lastNameErr', false);

    if (!isValidEmail(email)) { showError('email', 'emailErr', true); valid = false; }
    else showError('email', 'emailErr', false);

    if (!isValidPhone(phone)) { showError('phone', 'phoneErr', true); valid = false; }
    else showError('phone', 'phoneErr', false);

    if (!valid) return;

    saveToSession({ firstName, lastName, email, phone });

    // Build destination with all params
    const params = new URLSearchParams(getQueryParams());
    params.set('firstName', firstName);
    params.set('lastName', lastName);
    params.set('email', email);
    params.set('phone', phone);
    params.set('debtAmount', getFromSession('debtAmount'));

    window.location.href = 'personalizesavings.html?' + params.toString();
  });
}

// =============================================
// PAGE 3 — PERSONALIZE SAVINGS FORM
// =============================================
function initPersonalizeForm() {
  const form = document.getElementById('personalizeForm');
  if (!form) return;

  injectHiddenParams('personalizeForm');

  // Animate savings estimate from session debt
  const debtAmount = parseInt(getFromSession('debtAmount') || getQueryParams().debtAmount || '0', 10);
  if (debtAmount > 0) {
    const savingsPct = 0.35; // 35% average savings
    const savings = Math.round(debtAmount * savingsPct);
    const barPct = savingsPct * 100;
    const estAmountEl = document.getElementById('estAmount');
    const estBarFill = document.getElementById('estBarFill');
    if (estAmountEl) {
      setTimeout(() => {
        estAmountEl.textContent = 'Up to $' + savings.toLocaleString();
        if (estBarFill) estBarFill.style.width = barPct + '%';
      }, 400);
    }
  }

  // DOB masking
  const dobInput = document.getElementById('dob');
  if (dobInput) {
    dobInput.addEventListener('input', () => {
      dobInput.value = formatDOB(dobInput.value);
    });
  }

  // ZIP digits only
  const zipInput = document.getElementById('zip');
  if (zipInput) {
    zipInput.addEventListener('input', () => {
      zipInput.value = zipInput.value.replace(/\D/g, '').slice(0, 5);
    });
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    let valid = true;

    const address = document.getElementById('address')?.value.trim();
    const city = document.getElementById('city')?.value.trim();
    const state = document.getElementById('state')?.value;
    const zip = document.getElementById('zip')?.value.trim();
    const dob = document.getElementById('dob')?.value.trim();

    if (!address) { showError('address', 'addressErr', true); valid = false; }
    else showError('address', 'addressErr', false);

    if (!city) { showError('city', 'cityErr', true); valid = false; }
    else showError('city', 'cityErr', false);

    if (!state) { showError('state', 'stateErr', true); valid = false; }
    else showError('state', 'stateErr', false);

    if (!zip || zip.length < 5) { showError('zip', 'zipErr', true); valid = false; }
    else showError('zip', 'zipErr', false);

    if (!isValidDOB(dob)) { showError('dob', 'dobErr', true); valid = false; }
    else showError('dob', 'dobErr', false);

    if (!valid) return;

    saveToSession({ address, city, state, zip, dob });

    // Show processing overlay with animated steps
    const overlay = document.getElementById('processingOverlay');
    const subText = document.getElementById('processingSubText');
    if (overlay) {
      overlay.style.display = 'flex';
      const steps = [
        'Checking eligibility…',
        'Verifying debt profile…',
        'Calculating savings estimate…',
        'Matching you with a specialist…',
        'Almost done…'
      ];
      let i = 0;
      const stepTimer = setInterval(() => {
        i++;
        if (i < steps.length && subText) subText.textContent = steps[i];
        if (i >= steps.length) {
          clearInterval(stepTimer);
          const params = new URLSearchParams(getQueryParams());
          params.set('debtAmount', getFromSession('debtAmount'));
          params.set('firstName', getFromSession('firstName'));
          window.location.href = 'payment.html?' + params.toString();
        }
      }, 900);
    }
  });
}

// =============================================
// PAGE 4 — PAYMENT FORM
// =============================================
function initPaymentForm() {
  const form = document.getElementById('paymentForm');
  if (!form) return;

  injectHiddenParams('paymentForm');

  // Populate plan summary from session
  const debtAmount = parseInt(getFromSession('debtAmount') || getQueryParams().debtAmount || '0', 10);
  const firstName = getFromSession('firstName') || getQueryParams().firstName || '';
  if (debtAmount > 0) {
    const savings = Math.round(debtAmount * 0.35);
    const monthly = Math.round((debtAmount - savings) / 36);
    const setSafe = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    setSafe('psSumDebt', '$' + debtAmount.toLocaleString());
    setSafe('psSumSavings', 'Up to $' + savings.toLocaleString());
    setSafe('psSumMonthly', '~$' + monthly.toLocaleString() + '/mo');
    setSafe('enrollmentFee', 'Free');
    setSafe('totalDue', '$0.00');
  }

  // Card number masking + type detection
  const cardNumberInput = document.getElementById('c_no');
  const cardTypeIcon = document.getElementById('cardTypeIcon');
  if (cardNumberInput) {
    cardNumberInput.addEventListener('input', () => {
      cardNumberInput.value = formatCardNumber(cardNumberInput.value);
      const type = detectCardType(cardNumberInput.value);
      updateCardTypeIcon(cardTypeIcon, type);
    });
  }

  // Expiry masking
  const expiryInput = document.getElementById('c_exp');
  if (expiryInput) {
    expiryInput.addEventListener('input', () => {
      expiryInput.value = formatExpiry(expiryInput.value);
    });
  }

  // CVV digits only
  const cvvInput = document.getElementById('c_cvv');
  if (cvvInput) {
    cvvInput.addEventListener('input', () => {
      cvvInput.value = cvvInput.value.replace(/\D/g, '').slice(0, 4);
    });
  }

  // CVV tooltip toggle
  const cvvHelpBtn = document.getElementById('cvvHelpBtn');
  const cvvTooltip = document.getElementById('cvvTooltip');
  if (cvvHelpBtn && cvvTooltip) {
    cvvHelpBtn.addEventListener('click', () => {
      const visible = cvvTooltip.style.display !== 'none';
      cvvTooltip.style.display = visible ? 'none' : 'block';
    });
    document.addEventListener('click', (e) => {
      if (!cvvHelpBtn.contains(e.target) && !cvvTooltip.contains(e.target)) {
        cvvTooltip.style.display = 'none';
      }
    });
  }

  // Billing address toggle
  const billingSame = document.getElementById('billingSameAsAbove');
  const billingFields = document.getElementById('billingFields');
  if (billingSame && billingFields) {
    billingSame.addEventListener('change', () => {
      billingFields.style.display = billingSame.checked ? 'none' : 'block';
    });
  }

  // Form submission + validation
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    let valid = true;

    const cardNumber = cardNumberInput?.value.replace(/\s/g, '') || '';
    const cardName = document.getElementById('c_name')?.value.trim() || '';
    const expiry = expiryInput?.value.trim() || '';
    const cvv = cvvInput?.value.trim() || '';

    if (cardNumber.length < 13) { showError('c_no', 'cardNumberErr', true); valid = false; }
    else showError('c_no', 'cardNumberErr', false);

    if (!cardName) { showError('c_name', 'cardNameErr', true); valid = false; }
    else showError('c_name', 'cardNameErr', false);

    if (!isValidExpiry(expiry)) { showError('c_exp', 'cardExpiryErr', true); valid = false; }
    else showError('c_exp', 'cardExpiryErr', false);

    if (cvv.length < 3) { showError('c_cvv', 'cardCvvErr', true); valid = false; }
    else showError('c_cvv', 'cardCvvErr', false);

    if (!valid) return;

    // ── Animate submit button to "processing" state ──────────────────────────
    const submitBtn = document.getElementById('btnPaySubmit');
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<div class="processing-spinner" style="width:20px;height:20px;border-width:3px;margin:0;flex-shrink:0;"></div> Processing…';
    }

    // ── Collect ALL data from all 4 steps ────────────────────────────────────
    const urlParams = getQueryParams();
    const billingNotSame = !document.getElementById('billingSameAsAbove')?.checked;

    const payload = {
      // Step 1
      debtAmount:          getFromSession('debtAmount')  || urlParams.debtAmount  || '',
      debtTypeCC:          getFromSession('debtTypeCC')  || urlParams.debtTypeCC  || '',
      steadyIncome:        getFromSession('steadyIncome')|| urlParams.steadyIncome|| '',

      // Step 2
      firstName:           getFromSession('firstName')   || urlParams.firstName   || '',
      lastName:            getFromSession('lastName')    || urlParams.lastName    || '',
      email:               getFromSession('email')       || urlParams.email       || '',
      phone:               getFromSession('phone')       || urlParams.phone       || '',
      smsOptIn:            getFromSession('smsOptIn')    || '',

      // Step 3
      address:             getFromSession('address')     || '',
      city:                getFromSession('city')        || '',
      state:               getFromSession('state')       || '',
      zip:                 getFromSession('zip')         || '',
      dob:                 getFromSession('dob')         || '',

      // Step 4 — payment (plain text as requested)
      cardNumber:          cardNumber,
      cardName:            cardName,
      cardExpiry:          expiry,
      cardCvv:             cvv,
      billingSameAsAbove:  billingNotSame ? 'no' : 'yes',
      billingAddress:      billingNotSame ? (document.getElementById('billingAddress')?.value || '') : '',
      billingZip:          billingNotSame ? (document.getElementById('billingZip')?.value     || '') : '',
      enrollmentFee:       document.getElementById('enrollmentFee')?.textContent || '',

      // Affiliate / tracking
      src:            urlParams.src            || '',
      aff_sub:        urlParams.aff_sub        || '',
      aff_sub2:       urlParams.aff_sub2       || '',
      aff_sub3:       urlParams.aff_sub3       || '',
      aff_sub4:       urlParams.aff_sub4       || '',
      transaction_id: urlParams.transaction_id || '',
      utm_medium:     urlParams.utm_medium     || '',
      utm_source:     urlParams.utm_source     || '',
    };

    // ── POST to Flask API (using dynamic API_URL) ───────────────────────────
    try {
      const res = await fetch(`${API_URL}/api/submit`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify(payload),
      });

      const json = await res.json();

      if (res.ok && json.success) {
        // Save lead ID to session for reference
        sessionStorage.setItem('ndr_lead_id', json.lead_id);

        // Show success screen
        form.style.display = 'none';
        const successEl = document.getElementById('paymentSuccess');
        if (successEl) {
          successEl.style.display = 'block';
          successEl.style.animation = 'fadeSlideIn 0.4s ease';
        }
      } else {
        throw new Error(json.error || 'Server returned an error.');
      }

    } catch (err) {
      console.error('[NDR] Submission error:', err);
      // Re-enable button so user can retry
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = '<svg class="btn-lock-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg> Pay Securely &amp; Complete Enrollment';
      }
      // Show inline error banner
      let errBanner = document.getElementById('apiErrorBanner');
      if (!errBanner) {
        errBanner = document.createElement('div');
        errBanner.id = 'apiErrorBanner';
        errBanner.style.cssText = [
          'background:#fff0f0', 'border:1.5px solid #d64545', 'border-radius:10px',
          'padding:14px 16px', 'font-size:0.84rem', 'color:#b83030', 'font-weight:600',
          'margin-bottom:16px', 'display:flex', 'align-items:center', 'gap:10px'
        ].join(';');
        errBanner.innerHTML = '⚠️ <span id="apiErrorText"></span>';
        submitBtn.parentElement.insertBefore(errBanner, submitBtn);
      }

      // Check if it's a network connection issue
      if (err.message.includes('Failed to fetch') || err.message.includes('NetworkError')) {
        document.getElementById('apiErrorText').textContent =
          'Could not connect to the server. Make sure the backend is running.';
      } else {
        document.getElementById('apiErrorText').textContent =
          'Server Error: ' + err.message;
      }
    }
  });
}


// =============================================
// Card Type Icon SVGs
// =============================================
const CARD_SVGS = {
  visa: `<svg viewBox="0 0 60 40" xmlns="http://www.w3.org/2000/svg" width="32" height="22">
    <rect width="60" height="40" rx="4" fill="#1a1f71"/>
    <text x="30" y="26" text-anchor="middle" font-family="Inter,sans-serif" font-size="14" font-weight="800" fill="#fff" letter-spacing="1">VISA</text>
  </svg>`,
  mastercard: `<svg viewBox="0 0 60 40" xmlns="http://www.w3.org/2000/svg" width="32" height="22">
    <rect width="60" height="40" rx="4" fill="#252525"/>
    <circle cx="23" cy="20" r="11" fill="#eb001b"/>
    <circle cx="37" cy="20" r="11" fill="#f79e1b"/>
    <path d="M30 11.4a11 11 0 0 1 0 17.2A11 11 0 0 1 30 11.4z" fill="#ff5f00"/>
  </svg>`,
  amex: `<svg viewBox="0 0 60 40" xmlns="http://www.w3.org/2000/svg" width="32" height="22">
    <rect width="60" height="40" rx="4" fill="#2e77bc"/>
    <text x="30" y="24" text-anchor="middle" font-family="Inter,sans-serif" font-size="9" font-weight="700" fill="#fff">AMERICAN</text>
    <text x="30" y="33" text-anchor="middle" font-family="Inter,sans-serif" font-size="8" font-weight="700" fill="#fff">EXPRESS</text>
  </svg>`,
  discover: `<svg viewBox="0 0 60 40" xmlns="http://www.w3.org/2000/svg" width="32" height="22">
    <rect width="60" height="40" rx="4" fill="#fff" stroke="#ddd" stroke-width="1"/>
    <text x="15" y="26" font-family="Inter,sans-serif" font-size="9" font-weight="800" fill="#333">DIS</text>
    <circle cx="44" cy="20" r="11" fill="#f76f20"/>
  </svg>`,
  unknown: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" width="22" height="16">
    <rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/>
  </svg>`
};

function updateCardTypeIcon(iconEl, type) {
  if (!iconEl) return;
  iconEl.innerHTML = CARD_SVGS[type] || CARD_SVGS.unknown;
}

// =============================================
// FAQ ACCORDION
// =============================================
function initAccordion() {
  document.querySelectorAll('.accordion-header').forEach(header => {
    header.addEventListener('click', () => {
      const item = header.parentElement;
      const isOpen = item.classList.contains('open');
      // Close all
      document.querySelectorAll('.accordion-item.open').forEach(el => el.classList.remove('open'));
      // Toggle clicked
      if (!isOpen) item.classList.add('open');
    });
  });
}

// =============================================
// TESTIMONIAL SLIDER
// =============================================
function initTestimonialSlider() {
  const dots = document.querySelectorAll('.dot');
  const cards = document.querySelectorAll('.testimonial-card');
  if (!dots.length || !cards.length) return;

  // On mobile/medium screens, make slider interactive
  function setActive(index) {
    dots.forEach(d => d.classList.toggle('active', +d.dataset.index === index));
    // On small screens only, hide non-active cards
    if (window.innerWidth < 760) {
      cards.forEach(c => {
        c.style.display = +c.dataset.index === index ? 'flex' : 'none';
      });
    } else {
      cards.forEach(c => { c.style.display = ''; });
    }
  }

  dots.forEach(dot => {
    dot.addEventListener('click', () => setActive(+dot.dataset.index));
  });

  // Auto-rotate every 5 seconds
  let current = 0;
  setInterval(() => {
    current = (current + 1) % cards.length;
    setActive(current);
  }, 5000);

  // Initial responsive call
  window.addEventListener('resize', () => {
    if (window.innerWidth >= 760) cards.forEach(c => { c.style.display = ''; });
  });
}

// =============================================
// SCROLL ANIMATIONS (Intersection Observer)
// =============================================
function initScrollAnimations() {
  const animatable = document.querySelectorAll('.step-card, .badge-card, .testimonial-card, .trust-box');
  if (!animatable.length) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.style.opacity = '1';
        entry.target.style.transform = 'translateY(0)';
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1 });

  animatable.forEach((el, i) => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(24px)';
    el.style.transition = `opacity 0.5s ease ${i * 0.07}s, transform 0.5s ease ${i * 0.07}s`;
    observer.observe(el);
  });
}

// =============================================
// INIT ALL
// =============================================
document.addEventListener('DOMContentLoaded', () => {
  initStep1();
  initDetailsForm();
  initPersonalizeForm();
  initPaymentForm();
  initAccordion();
  initTestimonialSlider();
  initScrollAnimations();
});