// Right Printers | رايت للطباعة - Digital Printing Estimator JavaScript Logic

// --- FIREBASE AUTHENTICATION CONFIGURATION ---
const firebaseConfig = {
  apiKey: "AIzaSyA1bKlnqzI3URTmaE5RWVVFfI2eoJwPukE",
  authDomain: "right-digital-estimator.firebaseapp.com",
  projectId: "right-digital-estimator",
  storageBucket: "right-digital-estimator.firebasestorage.app",
  messagingSenderId: "614855173057",
  appId: "1:614855173057:web:d28229817cd55a911fc540",
  measurementId: "G-BK3H163N0Q"
};

let firebaseApp = null;
let firebaseAuth = null;

try {
  if (typeof firebase !== 'undefined') {
    firebaseApp = firebase.initializeApp(firebaseConfig);
    firebaseAuth = firebase.auth();
    
    firebaseAuth.onAuthStateChanged((user) => {
      if (user) {
        sessionStorage.setItem('isAppUnlocked', 'true');
        sessionStorage.setItem('isSalesAuthenticated', 'true');
        sessionStorage.setItem('firebaseUserEmail', user.email);
        applyAppLockStatus();
      }
    });
  }
} catch (e) {
  console.log('[Firebase Init Notice]', e.message);
}

// --- DEFAULT SYSTEM PRICING DATA ---
const DEFAULT_PRICING = {
  // Section 5: Standard Paper GSM rates (per sheet size in SR)
  paperGsmRates: {
    '350': { '100x70': 1.81, '90x64': 1.65, '50x70': 0.95, '70x33': 4.00, '50x33': 3.50, 'A3': 4.50, 'A4': 2.50, 'backSide': 2.50 },
    '300': { '100x70': 1.66, '90x64': 1.66, '50x70': 0.90, '70x33': 3.50, '50x33': 3.00, 'A3': 4.00, 'A4': 2.00, 'backSide': 2.00 },
    '250': { '100x70': 1.38, '90x64': 0.94, '50x70': 0.75, '70x33': 3.00, '50x33': 2.50, 'A3': 3.50, 'A4': 2.50, 'backSide': 2.00 },
    '150': { '100x70': 0.56, '90x64': 0.49, '50x70': 0.35, '70x33': 1.75, '50x33': 1.50, 'A3': 3.00, 'A4': 2.00, 'backSide': 1.50 },
    '100': { '100x70': 0.70, '90x64': 0.65, '50x70': 0.45, '70x33': 0.95, '50x33': 0.80, 'A3': 2.50, 'A4': 2.00, 'backSide': 1.50 }
  },


  // Section 6: Sticker rates per sheet size in SR
  // Paper Sticker, PVC White, PVC Transparent. Colors: CMYK vs CMYK+White (5 Color) vs Clear Color
  stickerRates: {
    'paper': {
      'cymk': { '100x70': 24.00, '90x64': 20.00, '50x70': 16.00, '70x33': 12.00, '50x33': 9.00, 'A3': 6.00, 'A4': 4.00 },
      'cymk_white': { '100x70': 32.00, '90x64': 26.00, '50x70': 20.00, '70x33': 16.00, '50x33': 12.00, 'A3': 8.00, 'A4': 5.00 },
      'clear_color': { '100x70': 28.00, '90x64': 22.00, '50x70': 18.00, '70x33': 14.00, '50x33': 10.50, 'A3': 7.00, 'A4': 4.50 }
    },
    'pvc_white': {
      'cymk': { '100x70': 48.00, '90x64': 40.00, '50x70': 32.00, '70x33': 24.00, '50x33': 18.00, 'A3': 12.00, 'A4': 8.00 },
      'cymk_white': { '100x70': 56.00, '90x64': 46.00, '50x70': 36.00, '70x33': 28.00, '50x33': 21.00, 'A3': 14.00, 'A4': 10.00 },
      'clear_color': { '100x70': 52.00, '90x64': 42.00, '50x70': 34.00, '70x33': 26.00, '50x33': 19.50, 'A3': 13.00, 'A4': 9.00 }
    },
    'pvc_transparent': {
      'cymk': { '100x70': 60.00, '90x64': 50.00, '50x70': 40.00, '70x33': 30.00, '50x33': 22.50, 'A3': 15.00, 'A4': 10.00 },
      'cymk_white': { '100x70': 60.00, '90x64': 50.00, '50x70': 40.00, '70x33': 30.00, '50x33': 22.50, 'A3': 15.00, 'A4': 10.00 },
      'clear_color': { '100x70': 60.00, '90x64': 50.00, '50x70': 40.00, '70x33': 30.00, '50x33': 22.50, 'A3': 15.00, 'A4': 10.00 }
    }
  },

  // Section 7: Lamination cost per sheet size in SR
  laminationRates: {
    '100x70': 0.50,
    '90x64': 0.50,
    '50x70': 0.45,
    '50x35': 0.55,
    '70x33': 0.35,
    '50x33': 0.50,
    'A3': 0.40,
    'A4': 0.30
  },

  // Section 8: Plotter Cut cost per sheet based on ordered quantity tier in SR
  plotterTierRates: {
    tier1: 3.50, // Qty 1 to 24 sheets: 3.50 SR / sheet
    tier2: 3.00, // Qty 25 to 149 sheets: 3.00 SR / sheet
    tier3: 2.50  // Qty 150+ sheets: 2.50 SR / sheet
  },

  // UV Coating service rates per sheet size & tier in SR (legacy)
  uvRates: {
    '100x70': { tier500: 275.00, tier1000: 400.00 },
    '90x64':  { tier500: 250.00, tier1000: 375.00 },
    '50x70':  { tier500: 185.00, tier1000: 300.00 },
    '70x33':  { tier500: 150.00, tier1000: 250.00 },
    '50x33':  { tier500: 150.00, tier1000: 250.00 },
    '50x35':  { tier500: 150.00, tier1000: 250.00 },
    'A3':     { tier500: 150.00, tier1000: 250.00 },
    'A4':     { tier500: 150.00, tier1000: 250.00 }
  },

  // UV Spot Varnish & Screen Print Process Pricing Config
  uvConfig: {
    fullSheetRate: 500.00,       // 100x70 Full Sheet Default Cost for 1000 sheets (SR)
    screenSetup: 100.00,         // Setup Screen Print cost (SR)
    screenFilm: 200.00,          // Screen Film (85 x 60 cm) (SR)
    exposingChemical: 50.00,     // Exposing Chemical (SR)
    defaultL: 40,                // Default length cm
    defaultH: 25                 // Default height cm
  },

  // Quantity-Based Profit Margin Tiers (Percentage Added to Final Total)
  profitTiers: {
    tier1_25: 40,        // 1 to 25 Sheet: 40%
    tier50_300: 38,      // 50 to 300 Sheet: 38%
    tier350_500: 36,     // 350 to 500 Sheet: 36%
    tier550_1000: 27,    // 550 to 1000 Sheet: 27%
    tier1250_3000: 26,   // 1250 to 3000 Sheet: 26%
    tier3250_5000: 24,   // 3250 to 5000 Sheet: 24%
    tier5500_10000: 20   // 5500 to 10000+ Sheet: 20%
  },




  // Section 8 & 9: Fixed services cost in SR
  fixedRates: {
    designCharge: 50.00, // default design charge
    folding: 0.25,   // per piece
    pasting: 0.20,   // per piece
    rope: 0.12,      // per piece
    bagRibbonOnly: 1.00,  // per bag
    bagRibbonPrint: 2.00, // per bag (min 10 bags)
    bagInnerBoardSheet: 1.00, // per 100x70 sheet (250 GSM)
    packing: 1.50,   // per 100 pieces packet
    businessCardPrint: 0.012, // per piece
    businessCardA3SheetPrice: 0.75, // A3 sheet price specifically for business card jobs
    businessCardPolarCutPrice: 8.50, // Polar Cutting cost per 100 pcs pack
    dieCylinder: 0.25, // Cylinder Die Cutting cost per sheet
    dieManual: 0.30,   // Manual Die Cutting cost per sheet
    dieBoard: 150.00,  // Die Board cost per part
    offsetSetup: 250.00, // Offset setup cost
    clecheRatePerSqcm: 0.81, // Hot Foil Cleche rate per SQCM
    goldFoilColorRate: 0.0015, // Gold Foil Material cost per SQCM
    rainbowFoilColorRate: 0.0038, // Rainbow Foil Material cost per SQCM
    foilImpressionRate: 0.25, // Gold Foil Impression cost per sheet (0.25 SR)
    foilMargin: 1.5 // Extra margin for foil film (cm)
  },

  // Default Offset Setup Rates per Paper Size (in SR)
  offsetSetupRates: {
    'size_100_70': 250.00,
    'size_90_64': 250.00,
    'size_50_70': 150.00,
    'size_50_35': 100.00
  },

  // T-Shirt & Cup rates in SR
  tshirtLaserRates: {
    'A3': 50.00,
    'A4': 30.00
  },
  tshirtSizeRates: {
    'S': 20.00,
    'M': 25.00,
    'L': 30.00,
    'XL': 35.00,
    'XXL': 40.00,
    'XXXL': 45.00
  },
  tshirtClothSizeRates: {
    'cotton': { 'S': 20.00, 'M': 25.00, 'L': 30.00, 'XL': 35.00, 'XXL': 40.00, 'XXXL': 45.00 },
    'polyester': { 'S': 15.00, 'M': 18.00, 'L': 22.00, 'XL': 26.00, 'XXL': 30.00, 'XXXL': 35.00 },
    'linen': { 'S': 25.00, 'M': 30.00, 'L': 35.00, 'XL': 40.00, 'XXL': 45.00, 'XXXL': 50.00 },
    'flannel': { 'S': 22.00, 'M': 27.00, 'L': 32.00, 'XL': 37.00, 'XXL': 42.00, 'XXXL': 47.00 },
    'silk': { 'S': 35.00, 'M': 42.00, 'L': 50.00, 'XL': 58.00, 'XXL': 65.00, 'XXXL': 75.00 },
    'blends': { 'S': 18.00, 'M': 22.00, 'L': 26.00, 'XL': 30.00, 'XXL': 35.00, 'XXXL': 40.00 }
  },
  tshirtTransferRates: {
    'A3': 25.00,
    'A4': 20.00,
    'A5': 15.00,
    'A6': 10.00
  },
  cupBaseRate: 15.00,
  cupTransferRates: {
    'FULL_PART': 15.00,
    'SMALL': 18.00
  },

  // Section 6: Discount Tiers (based on printed sheets - Default 0%)
  discountTiers: [
    { min: 0, max: 450, discount: 0 },
    { min: 500, max: 1000, discount: 0 },
    { min: 2500, max: 5000, discount: 0 },
    { min: 6000, max: 10000, discount: 0 }
  ],

  // Quantity Multipliers & Volume Discount Tiers (based on 100 Pcs base rate)
  quantityTiers: [
    { min: 1, max: 3, multiplier: 2.5 },
    { min: 4, max: 10, multiplier: 2.0 },
    { min: 11, max: 25, multiplier: 1.8 },
    { min: 26, max: 50, multiplier: 1.5 },
    { min: 51, max: 75, multiplier: 1.3 },
    { min: 76, max: 99, multiplier: 1.1 },
    { min: 100, max: 249, multiplier: 1.0 },
    { min: 250, max: 500, multiplier: 0.95 },
    { min: 501, max: 1000, multiplier: 0.90 },
    { min: 1001, max: 5000, multiplier: 0.85 },
    { min: 5001, max: Infinity, multiplier: 0.80 }
  ]
};


// Available sizes definitions (with default landscape values)
const DEFAULT_PAPER_SIZES = [
  { id: 'size_100_70', name: '100x70 cm', w: 100, h: 70, mode: 'offset', defaultSetup: 250.00 },
  { id: 'size_90_64', name: '90x64 cm', w: 90, h: 64, mode: 'offset', defaultSetup: 250.00 },
  { id: 'size_50_70', name: '50x70 cm', w: 70, h: 50, alias: '50x70', mode: 'offset', defaultSetup: 150.00 },
  { id: 'size_50_35', name: '50x35 cm', w: 50, h: 35, alias: '50x35', mode: 'offset', defaultSetup: 100.00 },
  { id: 'size_70_33', name: '70x33 cm', w: 70, h: 33, mode: 'digital' },
  { id: 'size_50_33', name: '50x33 cm', w: 50, h: 33, mode: 'digital' },
  { id: 'size_a3', name: 'A3 Size', w: 42, h: 29.7, alias: 'A3', mode: 'digital' },
  { id: 'size_a4', name: 'A4 Size', w: 29.7, h: 21, alias: 'A4', mode: 'digital' }
];

// Helper function to get default offset setup cost by paper size
function getOffsetSetupCostForSize(sizeId) {
  if (typeof currentPricing !== 'undefined' && currentPricing && currentPricing.offsetSetupRates && currentPricing.offsetSetupRates[sizeId] !== undefined) {
    return currentPricing.offsetSetupRates[sizeId];
  }
  const sz = DEFAULT_PAPER_SIZES.find(s => s.id === sizeId);
  if (sz && sz.defaultSetup !== undefined) {
    return sz.defaultSetup;
  }
  if (sizeId === 'size_50_70') return 150.00;
  if (sizeId === 'size_50_35') return 100.00;
  return (typeof currentPricing !== 'undefined' && currentPricing && currentPricing.fixedRates && currentPricing.fixedRates.offsetSetup !== undefined) ? currentPricing.fixedRates.offsetSetup : 250.00;
}


// Active State
let currentPricing = JSON.parse(JSON.stringify(DEFAULT_PRICING));
let currentJobType = 'paper'; // 'paper' or 'sticker'
let currentPaperMode = 'digital'; // 'digital' or 'offset'
let selectedPaperSizeId = 'size_70_33';
let selectedGsm = '350';
let isPortraitOrientation = false;
let userForcedOrientation = null; // 'horizontal' or 'vertical' (if null, auto-select best)
let selectedFoilColor = 'gold'; // 'gold' or 'rainbow'
let currentQtyMode = 'sheets'; // 'sheets' (default) or 'pcs'

// OTP Verification state variables
let pendingUserRole = null;
let currentOtpCode = null;
let otpTimer = null;

// --- SECURITY CREDENTIALS HELPERS ---
function getSalesPassword() {
  const saved = localStorage.getItem('sales_password');
  if (!saved || saved === '2000') {
    return 'Youssuf@2026';
  }
  return saved;
}

function getAdminPassword() {
  return '1969';
}

function checkAppAuthentication() {
  return sessionStorage.getItem('isAppUnlocked') === 'true';
}

function checkAdminAuthentication() {
  return sessionStorage.getItem('isAdminAuthenticated') === 'true';
}

// --- OTP AUTHENTICATION HELPERS ---
function generateOtp() {
  return Math.floor(1000 + Math.random() * 9000).toString();
}

async function sendSmsCode(code) {
  const isEnabled = localStorage.getItem('sms_otp_enabled') !== 'false';
  if (!isEnabled) return true;

  const phone = '+966539044608';
  const message = `Right Printers Estimator Verification Code: ${code}`;
  const provider = localStorage.getItem('sms_otp_provider') || 'simulation';

  console.log(`[SMS Gateway] Sending OTP ${code} to ${phone} using provider: ${provider}`);

  // Clear previous errors
  const otpErrorMsg = document.getElementById('otpErrorMsg');
  if (otpErrorMsg) otpErrorMsg.innerText = '';

  if (provider === 'simulation') {
    const toast = document.getElementById('smsNotificationToast');
    const toastCode = document.getElementById('smsToastCode');
    if (toast && toastCode) {
      toastCode.innerText = code;
      toast.classList.remove('hidden');
      // Hide automatically after 8 seconds
      setTimeout(() => {
        toast.classList.add('hidden');
      }, 8000);
    }
    return true;
  }

  try {
    if (provider === 'twilio') {
      const sid = localStorage.getItem('twilio_sid') || '';
      const token = localStorage.getItem('twilio_auth_token') || '';
      const from = localStorage.getItem('twilio_from') || '';

      if (!sid || !token || !from) {
        throw new Error('Twilio config is incomplete.');
      }

      const url = `https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`;
      const auth = btoa(`${sid}:${token}`);
      const body = new URLSearchParams();
      body.append('To', phone);
      body.append('From', from);
      body.append('Body', message);

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Authorization': `Basic ${auth}`,
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: body
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`Twilio response error: ${response.status} - ${errText}`);
      }
    } else if (provider === 'unifonic') {
      const appSid = localStorage.getItem('unifonic_app_sid') || '';
      const sender = localStorage.getItem('unifonic_sender') || '';

      if (!appSid) {
        throw new Error('Unifonic config is incomplete. AppSid is required.');
      }

      const url = 'https://api.unifonic.com/rest/SMS/Messages/Send';
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          AppSid: appSid,
          Recipient: phone.replace('+', ''),
          Body: message,
          SenderID: sender || undefined
        })
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`Unifonic response error: ${response.status} - ${errText}`);
      }
    } else if (provider === 'custom') {
      const customUrl = localStorage.getItem('custom_sms_url') || '';
      const customMethod = localStorage.getItem('custom_sms_method') || 'GET';
      const customHeadersStr = localStorage.getItem('custom_sms_headers') || '{}';
      const customPayloadStr = localStorage.getItem('custom_sms_payload') || '';

      if (!customUrl) {
        throw new Error('Custom API endpoint URL is required.');
      }

      let headers = {};
      try {
        headers = JSON.parse(customHeadersStr);
      } catch (e) {
        console.error('Failed to parse custom headers JSON', e);
      }

      const parsedMessage = encodeURIComponent(message);
      const parsedPhone = encodeURIComponent(phone);

      if (customMethod === 'GET') {
        let finalUrl = customUrl
          .replace('{phone}', parsedPhone)
          .replace('{message}', parsedMessage);

        const response = await fetch(finalUrl, {
          method: 'GET',
          headers: headers
        });

        if (!response.ok) {
          throw new Error(`Custom GET gateway returned status ${response.status}`);
        }
      } else {
        let finalHeaders = {
          'Content-Type': 'application/json',
          ...headers
        };

        let bodyData = customPayloadStr
          .replace(/{phone}/g, phone)
          .replace(/{message}/g, message);

        const response = await fetch(customUrl, {
          method: 'POST',
          headers: finalHeaders,
          body: bodyData
        });

        if (!response.ok) {
          throw new Error(`Custom POST gateway returned status ${response.status}`);
        }
      }
    }
    return true;
  } catch (error) {
    console.error('[SMS Gateway Error]', error);
    if (otpErrorMsg) {
      otpErrorMsg.innerText = `Error sending SMS: ${error.message}. Please check logs or config. Code printed in console/toast for fallback.`;
    }
    // Show toast as developer fallback even on real API failures so users don't get locked out due to configuration errors
    const toast = document.getElementById('smsNotificationToast');
    const toastCode = document.getElementById('smsToastCode');
    if (toast && toastCode) {
      toastCode.innerText = `${code} (Fallback)`;
      toast.classList.remove('hidden');
    }
    return false;
  }
}

async function sendEmailCode(email, code) {
  const isEnabled = localStorage.getItem('email_otp_enabled') !== 'false';
  if (!isEnabled) return true;

  const targetEmail = email || localStorage.getItem('email_otp_recipient') || 'sypsalim@gmail.com';
  const message = `Right Printers Estimator Verification Code: ${code}`;
  const provider = localStorage.getItem('email_otp_provider') || 'simulation';

  console.log(`[Email Gateway] Sending OTP ${code} to ${targetEmail} using provider: ${provider}`);

  // Clear previous errors
  const otpErrorMsg = document.getElementById('otpErrorMsg');
  if (otpErrorMsg) otpErrorMsg.innerText = '';

  if (provider === 'simulation') {
    const toast = document.getElementById('smsNotificationToast');
    const toastCode = document.getElementById('smsToastCode');
    if (toast && toastCode) {
      toastCode.innerText = code;
      const bodyText = toast.querySelector('.sms-toast-body');
      if (bodyText) {
        bodyText.innerHTML = `Message to <strong>${targetEmail}</strong> & <strong>+966539044608</strong>: Verification code is <span class="sms-toast-code">${code}</span>`;
      }
      toast.classList.remove('hidden');
    }
    return true;
  }

  try {
    if (provider === 'web3forms') {
      const accessKey = localStorage.getItem('web3forms_access_key') || '';
      if (!accessKey) {
        throw new Error('Web3Forms Access Key is missing.');
      }

      const response = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          access_key: accessKey,
          name: 'Right Printers Estimator',
          email: 'no-reply@rightprinters.com',
          subject: 'Right Printers Estimator Login Verification Code',
          message: `Dear User,\n\nYour one-time login verification code is: ${code}\n\nThis code will expire in 5 minutes.\n\nRegards,\nRight Printers Team`,
          to_email: targetEmail
        })
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`Web3Forms error: ${response.status} - ${errText}`);
      }
    } else if (provider === 'emailjs') {
      const serviceId = localStorage.getItem('emailjs_service_id') || '';
      const templateId = localStorage.getItem('emailjs_template_id') || '';
      const publicKey = localStorage.getItem('emailjs_public_key') || '';

      if (!serviceId || !templateId || !publicKey) {
        throw new Error('EmailJS configuration is incomplete.');
      }

      const response = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          service_id: serviceId,
          template_id: templateId,
          user_id: publicKey,
          template_params: {
            to_email: targetEmail,
            otp_code: code,
            message: message
          }
        })
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`EmailJS error: ${response.status} - ${errText}`);
      }
    } else if (provider === 'custom') {
      const customUrl = localStorage.getItem('custom_email_url') || '';
      const customHeadersStr = localStorage.getItem('custom_email_headers') || '{}';
      const customPayloadStr = localStorage.getItem('custom_email_payload') || '';

      if (!customUrl) {
        throw new Error('Custom Email API endpoint URL is required.');
      }

      let headers = {};
      try {
        headers = JSON.parse(customHeadersStr);
      } catch (e) {
        console.error('Failed to parse custom headers JSON', e);
      }

      let finalHeaders = {
        'Content-Type': 'application/json',
        ...headers
      };

      let bodyData = customPayloadStr
        .replace(/{email}/g, targetEmail)
        .replace(/{message}/g, message);

      const response = await fetch(customUrl, {
        method: 'POST',
        headers: finalHeaders,
        body: bodyData
      });

      if (!response.ok) {
        throw new Error(`Custom Email API returned status ${response.status}`);
      }
    }
    console.log('[Email Gateway] Verification email sent successfully.');
    return true;
  } catch (error) {
    console.error('[Email Gateway Error]', error);
    if (otpErrorMsg) {
      otpErrorMsg.innerText = `Error sending email: ${error.message}. Simulated fallback displayed.`;
    }
    const toast = document.getElementById('smsNotificationToast');
    const toastCode = document.getElementById('smsToastCode');
    if (toast && toastCode) {
      toastCode.innerText = `${code} (Fallback)`;
      toast.classList.remove('hidden');
    }
    return false;
  }
}

function updateEmailFieldsVisibility() {
  const providerSelect = document.getElementById('emailOtpProvider');
  if (!providerSelect) return;
  
  const provider = providerSelect.value;
  const configFields = document.getElementById('emailConfigFields');
  if (!configFields) return;
  
  document.querySelectorAll('.email-fields-group').forEach(el => el.classList.add('hidden'));

  if (provider === 'simulation') {
    configFields.classList.add('hidden');
  } else {
    configFields.classList.remove('hidden');
    if (provider === 'web3forms') {
      const field = document.getElementById('emailFieldsWeb3forms');
      if (field) field.classList.remove('hidden');
    } else if (provider === 'emailjs') {
      const field = document.getElementById('emailFieldsEmailjs');
      if (field) field.classList.remove('hidden');
    } else if (provider === 'custom') {
      const field = document.getElementById('emailFieldsCustom');
      if (field) field.classList.remove('hidden');
    }
  }
}

function startOtpCountdown() {
  const countdownEl = document.getElementById('otpCountdown');
  const secondsEl = document.getElementById('countdownSeconds');
  const resendBtn = document.getElementById('resendOtpBtn');

  if (otpTimer) clearInterval(otpTimer);

  if (countdownEl && secondsEl && resendBtn) {
    countdownEl.classList.remove('hidden');
    resendBtn.classList.add('hidden');

    let secondsLeft = 60;
    secondsEl.innerText = secondsLeft;

    otpTimer = setInterval(() => {
      secondsLeft--;
      secondsEl.innerText = secondsLeft;

      if (secondsLeft <= 0) {
        clearInterval(otpTimer);
        countdownEl.classList.add('hidden');
        resendBtn.classList.remove('hidden');
      }
    }, 1000);
  }
}

function initOtpInputs() {
  const digits = document.querySelectorAll('.otp-digit');
  const combined = document.getElementById('lockOtpCombined');

  digits.forEach((input, index) => {
    // Input digits validation and auto-jump
    input.addEventListener('input', (e) => {
      const val = e.target.value;
      if (!/^[0-9]$/.test(val)) {
        e.target.value = '';
        return;
      }

      if (index < digits.length - 1) {
        digits[index + 1].disabled = false;
        digits[index + 1].focus();
      }

      updateCombinedOtpValue();
    });

    // Handle delete/backspace
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Backspace') {
        if (input.value === '') {
          if (index > 0) {
            digits[index].disabled = true;
            digits[index - 1].focus();
            digits[index - 1].value = '';
          }
        } else {
          input.value = '';
        }
        updateCombinedOtpValue();
      }
    });

    // Handle paste
    input.addEventListener('paste', (e) => {
      e.preventDefault();
      const pasteData = e.clipboardData.getData('text').trim();
      if (/^[0-9]{4}$/.test(pasteData)) {
        digits.forEach((digitInput, idx) => {
          digitInput.disabled = false;
          digitInput.value = pasteData[idx];
        });
        digits[digits.length - 1].focus();
        updateCombinedOtpValue();
      }
    });
  });

  function updateCombinedOtpValue() {
    let code = '';
    digits.forEach(input => {
      code += input.value;
    });
    if (combined) combined.value = code;
  }
}

function resetOtpDigits() {
  const digits = document.querySelectorAll('.otp-digit');
  const combined = document.getElementById('lockOtpCombined');
  digits.forEach((input, index) => {
    input.value = '';
    input.disabled = index > 0;
  });
  if (combined) combined.value = '';
}

function transitionToOtp(role) {
  pendingUserRole = role;
  currentOtpCode = generateOtp();

  const titleEl = document.getElementById('lockCardTitle');
  const subtitleEl = document.getElementById('lockCardSubtitle');
  const credForm = document.getElementById('lockScreenForm');
  const otpForm = document.getElementById('lockOtpForm');

  if (titleEl) titleEl.innerText = 'Verification Required / رمز التحقق';
  
  const smsProvider = localStorage.getItem('sms_otp_provider') || 'simulation';
  const emailProvider = localStorage.getItem('email_otp_provider') || 'simulation';
  const targetEmail = localStorage.getItem('email_otp_recipient') || 'sypsalim@gmail.com';
  const isSmsEnabled = localStorage.getItem('sms_otp_enabled') !== 'false';
  const isEmailEnabled = localStorage.getItem('email_otp_enabled') !== 'false';

  if (subtitleEl) {
    let destinations = [];
    if (isSmsEnabled) destinations.push('+966539044608');
    if (isEmailEnabled) destinations.push(targetEmail);
    const destStr = destinations.join(' / ');

    if ((isSmsEnabled && smsProvider === 'simulation') || (isEmailEnabled && emailProvider === 'simulation')) {
      subtitleEl.innerHTML = `Enter the code sent to ${destStr} / أدخل رمز التحقق المرسل<br><span style="color: var(--primary-gold-light); font-weight: 700; font-size: 1.1rem; margin-top: 8px; display: inline-block;">[Simulated Code: ${currentOtpCode}]</span>`;
    } else {
      subtitleEl.innerText = `Enter the code sent to ${destStr} / أدخل رمز التحقق المرسل`;
    }
  }
  
  if (credForm) credForm.classList.add('hidden');
  if (otpForm) otpForm.classList.remove('hidden');

  resetOtpDigits();
  startOtpCountdown();
  
  if (isSmsEnabled) sendSmsCode(currentOtpCode);
  if (isEmailEnabled) sendEmailCode(targetEmail, currentOtpCode);

  setTimeout(() => {
    const firstDigit = document.querySelector('.otp-digit');
    if (firstDigit) firstDigit.focus();
  }, 100);
}

function transitionToCredentials() {
  pendingUserRole = null;
  currentOtpCode = null;
  if (otpTimer) clearInterval(otpTimer);

  const titleEl = document.getElementById('lockCardTitle');
  const subtitleEl = document.getElementById('lockCardSubtitle');
  const credForm = document.getElementById('lockScreenForm');
  const otpForm = document.getElementById('lockOtpForm');

  if (titleEl) titleEl.innerText = 'Estimator Lock Screen / شاشة قفل الحاسبة';
  if (subtitleEl) subtitleEl.innerText = 'Please enter credentials to unlock the Cost Estimator.';
  
  if (credForm) credForm.classList.remove('hidden');
  if (otpForm) otpForm.classList.add('hidden');

  const userField = document.getElementById('lockUsername');
  if (userField) userField.focus();
}

function updateSmsFieldsVisibility() {
  const providerSelect = document.getElementById('smsOtpProvider');
  if (!providerSelect) return;
  
  const provider = providerSelect.value;
  const configFields = document.getElementById('smsConfigFields');
  if (!configFields) return;
  
  document.querySelectorAll('.sms-fields-group').forEach(el => el.classList.add('hidden'));

  if (provider === 'simulation') {
    configFields.classList.add('hidden');
  } else {
    configFields.classList.remove('hidden');
    if (provider === 'twilio') {
      const field = document.getElementById('smsFieldsTwilio');
      if (field) field.classList.remove('hidden');
    } else if (provider === 'unifonic') {
      const field = document.getElementById('smsFieldsUnifonic');
      if (field) field.classList.remove('hidden');
    } else if (provider === 'custom') {
      const field = document.getElementById('smsFieldsCustom');
      if (field) field.classList.remove('hidden');
    }
  }
}

// --- INITIALIZATION ---
document.addEventListener('DOMContentLoaded', () => {
  loadPricingFromStorage();
  initUI();
  applyAppLockStatus();
  calculateAndUpdate();
});

function applyAppLockStatus() {
  const lockScreen = document.getElementById('appLockScreen');
  if (lockScreen) {
    if (checkAppAuthentication()) {
      lockScreen.classList.remove('open');
    } else {
      lockScreen.classList.add('open');
      const input = document.getElementById('lockUsername');
      if (input) input.focus();
    }
  }
}

function updateJobTypeTabVisibility() {
  const paperSizesCard = document.getElementById('paperSizesCard');
  const gsmCard = document.getElementById('gsmCard');
  const stickerCard = document.getElementById('stickerCard');
  const tshirtCupCard = document.getElementById('tshirtCupCard');
  const cutSizeCard = document.getElementById('cutSizeCard');
  const finishingCard = document.getElementById('finishingCard');
  
  const paperLayoutPreviewCard = document.getElementById('paperLayoutPreviewCard');
  const paperComparisonCard = document.getElementById('paperComparisonCard');
  const tshirtCupPreviewCard = document.getElementById('tshirtCupPreviewCard');

  const tabPaper = document.getElementById('tabPaper');
  const tabSticker = document.getElementById('tabSticker');
  const tabTshirt = document.getElementById('tabTshirt');

  // Reset active classes
  tabPaper.classList.remove('active');
  tabSticker.classList.remove('active');
  tabTshirt.classList.remove('active');

  if (currentJobType === 'paper') {
    tabPaper.classList.add('active');
    
    if (paperSizesCard) paperSizesCard.classList.remove('hidden');
    if (gsmCard) gsmCard.classList.remove('hidden');
    if (stickerCard) stickerCard.classList.add('hidden');
    if (tshirtCupCard) tshirtCupCard.classList.add('hidden');
    if (cutSizeCard) cutSizeCard.classList.remove('hidden');
    if (finishingCard) finishingCard.classList.remove('hidden');

    if (paperLayoutPreviewCard) paperLayoutPreviewCard.classList.remove('hidden');
    if (paperComparisonCard) paperComparisonCard.classList.remove('hidden');
    if (tshirtCupPreviewCard) tshirtCupPreviewCard.classList.add('hidden');

    const bagInnerBoardCard = document.getElementById('bagInnerBoardCard');
    if (bagInnerBoardCard) {
      if (currentPaperMode === 'bags') {
        bagInnerBoardCard.classList.remove('hidden');
      } else {
        bagInnerBoardCard.classList.add('hidden');
      }
    }
  } else if (currentJobType === 'sticker') {
    tabSticker.classList.add('active');
    
    if (paperSizesCard) paperSizesCard.classList.remove('hidden');
    if (gsmCard) gsmCard.classList.add('hidden');
    if (stickerCard) stickerCard.classList.remove('hidden');
    if (tshirtCupCard) tshirtCupCard.classList.add('hidden');
    if (cutSizeCard) cutSizeCard.classList.remove('hidden');
    if (finishingCard) finishingCard.classList.remove('hidden');

    const bagInnerBoardCard = document.getElementById('bagInnerBoardCard');
    if (bagInnerBoardCard) bagInnerBoardCard.classList.add('hidden');

    if (paperLayoutPreviewCard) paperLayoutPreviewCard.classList.remove('hidden');
    if (paperComparisonCard) paperComparisonCard.classList.remove('hidden');
    if (tshirtCupPreviewCard) tshirtCupPreviewCard.classList.add('hidden');
  } else if (currentJobType === 'tshirt') {
    tabTshirt.classList.add('active');
    
    if (paperSizesCard) paperSizesCard.classList.add('hidden');
    if (gsmCard) gsmCard.classList.add('hidden');
    if (stickerCard) stickerCard.classList.add('hidden');
    if (tshirtCupCard) tshirtCupCard.classList.remove('hidden');
    if (cutSizeCard) cutSizeCard.classList.add('hidden');
    if (finishingCard) finishingCard.classList.add('hidden');

    const bagInnerBoardCard = document.getElementById('bagInnerBoardCard');
    if (bagInnerBoardCard) bagInnerBoardCard.classList.add('hidden');

    // Visibility of paperLayoutPreviewCard is managed dynamically in calculateTshirtCupAndUpdate()
    if (paperComparisonCard) paperComparisonCard.classList.add('hidden');
    if (tshirtCupPreviewCard) tshirtCupPreviewCard.classList.remove('hidden');

    // Reset visibility of sub-groups depending on product selection
    const prodVal = document.getElementById('tshirtCupProduct').value;
    const isCup = prodVal === 'cup';
    const tshirtClothGroup = document.getElementById('tshirtClothGroup');
    const tshirtSizeGroup = document.getElementById('tshirtSizeGroup');
    const tshirtPrintGroup = document.getElementById('tshirtPrintGroup');
    const cupGroup = document.getElementById('cupGroup');

    if (isCup) {
      if (tshirtClothGroup) tshirtClothGroup.classList.add('hidden');
      tshirtSizeGroup.classList.add('hidden');
      tshirtPrintGroup.classList.add('hidden');
      cupGroup.classList.remove('hidden');
    } else {
      if (tshirtClothGroup) tshirtClothGroup.classList.remove('hidden');
      tshirtSizeGroup.classList.remove('hidden');
      tshirtPrintGroup.classList.remove('hidden');
      cupGroup.classList.add('hidden');
    }
    updateLaserUps();
  }
}

// --- LOAD/SAVE LOCAL STORAGE ---
function loadPricingFromStorage() {
  const stored = localStorage.getItem('right_printers_pricing_v4');
  if (stored) {
    try {
      currentPricing = JSON.parse(stored);
      if (!currentPricing.discountTiers || !Array.isArray(currentPricing.discountTiers) || currentPricing.discountTiers.length === 0) {
        currentPricing.discountTiers = JSON.parse(JSON.stringify(DEFAULT_PRICING.discountTiers));
      } else {
        currentPricing.discountTiers.forEach(tier => {
          if (tier.discount === 2.5 || tier.discount === 5 || tier.discount === 7) {
            tier.discount = 0;
          }
        });
      }
      if (!currentPricing.quantityTiers) {
        currentPricing.quantityTiers = JSON.parse(JSON.stringify(DEFAULT_PRICING.quantityTiers));
      }

      if (currentPricing.paperGsmRates) {
        Object.keys(DEFAULT_PRICING.paperGsmRates).forEach(gsm => {
          if (!currentPricing.paperGsmRates[gsm]) {
            currentPricing.paperGsmRates[gsm] = JSON.parse(JSON.stringify(DEFAULT_PRICING.paperGsmRates[gsm]));
          } else {
            Object.keys(DEFAULT_PRICING.paperGsmRates[gsm]).forEach(sz => {
              currentPricing.paperGsmRates[gsm][sz] = DEFAULT_PRICING.paperGsmRates[gsm][sz];
            });
          }
        });
      }

      if (currentPricing.stickerRates) {
        Object.keys(DEFAULT_PRICING.stickerRates).forEach(mat => {
          if (!currentPricing.stickerRates[mat]) {
            currentPricing.stickerRates[mat] = JSON.parse(JSON.stringify(DEFAULT_PRICING.stickerRates[mat]));
          } else {
            Object.keys(DEFAULT_PRICING.stickerRates[mat]).forEach(col => {
              if (!currentPricing.stickerRates[mat][col]) {
                currentPricing.stickerRates[mat][col] = JSON.parse(JSON.stringify(DEFAULT_PRICING.stickerRates[mat][col]));
              } else {
                Object.keys(DEFAULT_PRICING.stickerRates[mat][col]).forEach(sz => {
                  if (currentPricing.stickerRates[mat][col][sz] === undefined) {
                    currentPricing.stickerRates[mat][col][sz] = DEFAULT_PRICING.stickerRates[mat][col][sz];
                  }
                });
              }
            });
          }
        });
      } else {
        currentPricing.stickerRates = JSON.parse(JSON.stringify(DEFAULT_PRICING.stickerRates));
      }
      if (currentPricing.fixedRates) {
        if (currentPricing.fixedRates.businessCardPrint === undefined || currentPricing.fixedRates.businessCardPrint === 0.048 || currentPricing.fixedRates.businessCardPrint === 0.12) {
          currentPricing.fixedRates.businessCardPrint = 0.012;
        }
        if (currentPricing.fixedRates.businessCardA3SheetPrice === undefined || currentPricing.fixedRates.businessCardA3SheetPrice === 0.50 || currentPricing.fixedRates.businessCardA3SheetPrice === 0.60 || currentPricing.fixedRates.businessCardA3SheetPrice === 0.75 || currentPricing.fixedRates.businessCardA3SheetPrice === 1.00 || currentPricing.fixedRates.businessCardA3SheetPrice === 2.50) {
          currentPricing.fixedRates.businessCardA3SheetPrice = 0.75;
        }
        if (currentPricing.fixedRates.businessCardPolarCutPrice === undefined || currentPricing.fixedRates.businessCardPolarCutPrice === 0.75) {
          currentPricing.fixedRates.businessCardPolarCutPrice = 0.50;
        }
        if (currentPricing.fixedRates.packing === undefined || currentPricing.fixedRates.packing <= 0 || currentPricing.fixedRates.packing === 1.00 || currentPricing.fixedRates.packing === 5.00 || currentPricing.fixedRates.packing === 0.50) {
          currentPricing.fixedRates.packing = 1.50;
        }
        if (currentPricing.fixedRates.folding === undefined || !currentPricing.fixedRates.folding || currentPricing.fixedRates.folding === 0 || currentPricing.fixedRates.folding === 0.30) {
          currentPricing.fixedRates.folding = 0.25;
        }
        if (currentPricing.fixedRates.pasting === undefined || !currentPricing.fixedRates.pasting || currentPricing.fixedRates.pasting === 0 || currentPricing.fixedRates.pasting === 0.25) {
          currentPricing.fixedRates.pasting = 0.20;
        }
        if (currentPricing.fixedRates.rope === undefined || !currentPricing.fixedRates.rope || currentPricing.fixedRates.rope === 0) {
          currentPricing.fixedRates.rope = 0.12;
        }
        if (currentPricing.fixedRates.dieCylinder === undefined || !currentPricing.fixedRates.dieCylinder || currentPricing.fixedRates.dieCylinder === 0 || currentPricing.fixedRates.dieCylinder === 0.35 || currentPricing.fixedRates.dieCylinder === 0.30) {
          currentPricing.fixedRates.dieCylinder = 0.25;
        }
        if (currentPricing.fixedRates.dieManual === undefined || !currentPricing.fixedRates.dieManual || currentPricing.fixedRates.dieManual === 0 || currentPricing.fixedRates.dieManual === 0.15 || currentPricing.fixedRates.dieManual === 0.35 || currentPricing.fixedRates.dieManual === 0.40) {
          currentPricing.fixedRates.dieManual = 0.30;
        }
        if (currentPricing.fixedRates.bagRibbonOnly === undefined) {
          currentPricing.fixedRates.bagRibbonOnly = 1.00;
        }
        if (currentPricing.fixedRates.bagRibbonPrint === undefined) {
          currentPricing.fixedRates.bagRibbonPrint = 2.00;
        }
        if (currentPricing.fixedRates.bagInnerBoardSheet === undefined) {
          currentPricing.fixedRates.bagInnerBoardSheet = 1.00;
        }
        if (currentPricing.fixedRates.offsetSetup === undefined) {
          currentPricing.fixedRates.offsetSetup = 250.00;
        }
        if (currentPricing.fixedRates.foilImpressionRate === undefined) {
          currentPricing.fixedRates.foilImpressionRate = 0.25;
        }
      }
      if (!currentPricing.offsetSetupRates) {
        currentPricing.offsetSetupRates = JSON.parse(JSON.stringify(DEFAULT_PRICING.offsetSetupRates));
      } else {
        Object.keys(DEFAULT_PRICING.offsetSetupRates).forEach(k => {
          if (currentPricing.offsetSetupRates[k] === undefined) {
            currentPricing.offsetSetupRates[k] = DEFAULT_PRICING.offsetSetupRates[k];
          }
        });
      }
      if (currentPricing.plotterTierRates) {
        Object.keys(DEFAULT_PRICING.plotterTierRates).forEach(tier => {
          currentPricing.plotterTierRates[tier] = DEFAULT_PRICING.plotterTierRates[tier];
        });
      } else {
        currentPricing.plotterTierRates = JSON.parse(JSON.stringify(DEFAULT_PRICING.plotterTierRates));
      }
      currentPricing.profitTiers = JSON.parse(JSON.stringify(DEFAULT_PRICING.profitTiers));
      if (!currentPricing.laminationRates) {
        currentPricing.laminationRates = JSON.parse(JSON.stringify(DEFAULT_PRICING.laminationRates));
      } else {
        Object.keys(DEFAULT_PRICING.laminationRates).forEach(sz => {
          currentPricing.laminationRates[sz] = DEFAULT_PRICING.laminationRates[sz];
        });
      }

      if (!currentPricing.tshirtLaserRates) {
        currentPricing.tshirtLaserRates = JSON.parse(JSON.stringify(DEFAULT_PRICING.tshirtLaserRates));
      }
      if (!currentPricing.tshirtSizeRates) {
        currentPricing.tshirtSizeRates = JSON.parse(JSON.stringify(DEFAULT_PRICING.tshirtSizeRates));
      } else {
        if (currentPricing.tshirtSizeRates.XLL !== undefined) {
          currentPricing.tshirtSizeRates.XL = currentPricing.tshirtSizeRates.XLL;
          delete currentPricing.tshirtSizeRates.XLL;
        }
        if (currentPricing.tshirtSizeRates.M === undefined) {
          currentPricing.tshirtSizeRates.M = 25.00;
        }
      }
      if (!currentPricing.tshirtClothSizeRates) {
        currentPricing.tshirtClothSizeRates = JSON.parse(JSON.stringify(DEFAULT_PRICING.tshirtClothSizeRates));
      }
      if (!currentPricing.tshirtTransferRates) {
        currentPricing.tshirtTransferRates = JSON.parse(JSON.stringify(DEFAULT_PRICING.tshirtTransferRates));
      }
      if (currentPricing.cupBaseRate === undefined) {
        currentPricing.cupBaseRate = DEFAULT_PRICING.cupBaseRate;
      }
      if (!currentPricing.cupTransferRates) {
        currentPricing.cupTransferRates = JSON.parse(JSON.stringify(DEFAULT_PRICING.cupTransferRates));
      }
      if (!currentPricing.uvRates) {
        currentPricing.uvRates = JSON.parse(JSON.stringify(DEFAULT_PRICING.uvRates));
      } else {
        Object.keys(DEFAULT_PRICING.uvRates).forEach(sz => {
          if (!currentPricing.uvRates[sz]) {
            currentPricing.uvRates[sz] = JSON.parse(JSON.stringify(DEFAULT_PRICING.uvRates[sz]));
          }
        });
      }
      if (!currentPricing.uvConfig) {
        currentPricing.uvConfig = JSON.parse(JSON.stringify(DEFAULT_PRICING.uvConfig));
      } else {
        Object.keys(DEFAULT_PRICING.uvConfig).forEach(k => {
          if (currentPricing.uvConfig[k] === undefined) {
            currentPricing.uvConfig[k] = DEFAULT_PRICING.uvConfig[k];
          }
        });
      }
    } catch (e) {
      console.error("Error parsing stored pricing. Reverting to defaults.", e);
      currentPricing = JSON.parse(JSON.stringify(DEFAULT_PRICING));
    }
  }
}

function savePricingToStorage() {
  localStorage.setItem('right_printers_pricing_v4', JSON.stringify(currentPricing));
}

// --- UI SETUP & EVENT LISTENERS ---
function initUI() {
  // Theme Toggle Functionality
  const themeToggleBtn = document.getElementById('themeToggleBtn');
  const themeToggleText = document.getElementById('themeToggleText');
  const sunIcon = document.querySelector('.sun-icon');
  const moonIcon = document.querySelector('.moon-icon');
  const themeOptDark = document.getElementById('themeOptDark');
  const themeOptLight = document.getElementById('themeOptLight');
  const badgeDark = document.getElementById('badgeDark');
  const badgeLight = document.getElementById('badgeLight');

  function applyTheme(theme) {
    if (theme === 'light') {
      document.body.setAttribute('data-theme', 'light');
      if (themeToggleText) themeToggleText.innerText = 'Dark Theme';
      if (sunIcon) sunIcon.classList.add('hidden');
      if (moonIcon) moonIcon.classList.remove('hidden');

      if (badgeDark) badgeDark.classList.add('hidden');
      if (badgeLight) badgeLight.classList.remove('hidden');
      if (themeOptDark) {
        themeOptDark.style.borderColor = 'var(--border-light)';
      }
      if (themeOptLight) {
        themeOptLight.style.borderColor = '#0c153b';
      }
    } else {
      document.body.removeAttribute('data-theme');
      if (themeToggleText) themeToggleText.innerText = 'Light Theme';
      if (sunIcon) sunIcon.classList.remove('hidden');
      if (moonIcon) moonIcon.classList.add('hidden');

      if (badgeDark) badgeDark.classList.remove('hidden');
      if (badgeLight) badgeLight.classList.add('hidden');
      if (themeOptDark) {
        themeOptDark.style.borderColor = 'var(--primary-gold)';
      }
      if (themeOptLight) {
        themeOptLight.style.borderColor = 'var(--border-light)';
      }
    }
  }

  const savedTheme = localStorage.getItem('appTheme') || 'dark';
  applyTheme(savedTheme);

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', () => {
      const currentTheme = document.body.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
      const newTheme = currentTheme === 'light' ? 'dark' : 'light';
      localStorage.setItem('appTheme', newTheme);
      applyTheme(newTheme);
    });
  }

  if (themeOptDark) {
    themeOptDark.addEventListener('click', () => {
      localStorage.setItem('appTheme', 'dark');
      applyTheme('dark');
    });
  }

  if (themeOptLight) {
    themeOptLight.addEventListener('click', () => {
      localStorage.setItem('appTheme', 'light');
      applyTheme('light');
    });
  }

  // 1. Setup Job Type Tabs
  const tabPaper = document.getElementById('tabPaper');
  const tabSticker = document.getElementById('tabSticker');
  const tabTshirt = document.getElementById('tabTshirt');


  tabPaper.addEventListener('click', () => {
    currentJobType = 'paper';
    updateJobTypeTabVisibility();
    updateExtrasAvailabilities();
    calculateAndUpdate();
  });

  tabSticker.addEventListener('click', () => {
    currentJobType = 'sticker';
    updateJobTypeTabVisibility();
    updateExtrasAvailabilities();
    calculateAndUpdate();
  });

  tabTshirt.addEventListener('click', () => {
    currentJobType = 'tshirt';
    updateJobTypeTabVisibility();
    updateExtrasAvailabilities();
    calculateAndUpdate();
  });

  // 1.5. Setup Paper Mode Switcher (Digital vs Offset vs Bags)
  const btnModeDigital = document.getElementById('btnModeDigital');
  const btnModeOffset = document.getElementById('btnModeOffset');
  const btnModeBags = document.getElementById('btnModeBags');

  function updateWallTypeUI() {
    const isDouble = document.getElementById('boxDoubleWall')?.checked || false;
    const wallThicknessGroup = document.getElementById('wallThicknessGroup');
    const insideFoldLockGroup = document.getElementById('insideFoldLockGroup');
    const btnSingle = document.getElementById('btnSingleWall');
    const btnDouble = document.getElementById('btnDoubleWall');
    const badge3d = document.getElementById('box3dBadge');
    const desc = document.getElementById('doubleWallDesc');
    const doubleWallCard = document.getElementById('doubleWallCard');
    const boxFoldType = document.getElementById('boxFoldType');

    if (boxFoldType) boxFoldType.value = isDouble ? 'double' : 'single';

    if (currentPaperMode === 'bags') {
      if (wallThicknessGroup) wallThicknessGroup.classList.add('hidden');
      if (insideFoldLockGroup) insideFoldLockGroup.classList.add('hidden');
      return;
    }

    if (isDouble) {
      if (wallThicknessGroup) wallThicknessGroup.classList.remove('hidden');
      if (insideFoldLockGroup) insideFoldLockGroup.classList.remove('hidden');
      if (btnSingle) btnSingle.classList.remove('active');
      if (btnDouble) btnDouble.classList.add('active');
      if (doubleWallCard) doubleWallCard.classList.add('active');
      if (desc) desc.textContent = 'Double Wall active (Fold = 2×Height + Wall + Lock)';
      if (badge3d) badge3d.innerText = '3D Wireframe (Double Wall)';
    } else {
      if (wallThicknessGroup) wallThicknessGroup.classList.add('hidden');
      if (insideFoldLockGroup) insideFoldLockGroup.classList.add('hidden');
      if (btnSingle) btnSingle.classList.add('active');
      if (btnDouble) btnDouble.classList.remove('active');
      if (doubleWallCard) doubleWallCard.classList.remove('active');
      if (desc) desc.textContent = 'Default: Single Wall only (Click to show Wall Thickness & Inside Fold Lock)';
      if (badge3d) badge3d.innerText = '3D Wireframe (Single Wall)';
    }
  }

  function updateSection3Labels() {
    const labelWidth = document.querySelector('label[for="itemWidth"]');
    const labelHeight = document.querySelector('label[for="itemHeight"]');
    const labelDepth = document.querySelector('label[for="boxDepthH"]');
    const badge3d = document.getElementById('box3dBadge');
    const wallThicknessGroup = document.getElementById('wallThicknessGroup');
    const insideFoldLockGroup = document.getElementById('insideFoldLockGroup');
    const bagFlapGroup = document.getElementById('bagFlapGroup');
    const bagBottomFlapGroup = document.getElementById('bagBottomFlapGroup');
    const bagInnerBoardCard = document.getElementById('bagInnerBoardCard');
    const boxWallTypeRow = document.getElementById('boxWallTypeRow');
    
    if (currentPaperMode === 'bags') {
      if (bagInnerBoardCard) bagInnerBoardCard.classList.remove('hidden');
      if (labelWidth) labelWidth.innerHTML = 'Bag Length (L) / طول الكيس (سم)';
      if (labelHeight) labelHeight.innerHTML = 'Bag Width/Gusset (W) / عرض/جانب الكيس (سم)';
      if (labelDepth) labelDepth.innerHTML = 'Bag Height (H) / ارتفاع الكيس (سم)';
      if (badge3d) badge3d.innerText = '3D Bag Wireframe';
      if (boxWallTypeRow) boxWallTypeRow.classList.add('hidden');
      if (wallThicknessGroup) wallThicknessGroup.classList.add('hidden');
      if (insideFoldLockGroup) insideFoldLockGroup.classList.add('hidden');
      if (bagFlapGroup) bagFlapGroup.classList.remove('hidden');
      if (bagBottomFlapGroup) bagBottomFlapGroup.classList.remove('hidden');

      const bagFlapInput = document.getElementById('bagFlap');
      if (bagFlapInput && (!bagFlapInput.value || bagFlapInput.value === '2.0' || bagFlapInput.value === '1.5')) {
        const bagH = parseFloat(document.getElementById('boxDepthH')?.value || 0);
        const bagL = parseFloat(document.getElementById('itemWidth')?.value || 0);
        const isSmallBag = (bagH <= 30 && bagL <= 30);
        bagFlapInput.value = isSmallBag ? '1.5' : '2.0';
      }

      // Auto pre-fill Inner Board dimensions from bag bottom if empty
      const innerBoardL = document.getElementById('bagInnerBoardLength');
      const innerBoardW = document.getElementById('bagInnerBoardWidth');
      const bagL = parseFloat(document.getElementById('itemWidth')?.value || 0);
      const bagW = parseFloat(document.getElementById('itemHeight')?.value || 0);
      if (innerBoardL && !innerBoardL.value) {
        innerBoardL.value = bagL > 0 ? bagL : 25;
      }
      if (innerBoardW && !innerBoardW.value) {
        innerBoardW.value = bagW > 0 ? bagW : 15;
      }
    } else {
      if (bagInnerBoardCard) bagInnerBoardCard.classList.add('hidden');
      if (labelWidth) labelWidth.innerHTML = 'Length (L) / الطول (سم)';
      if (labelHeight) labelHeight.innerHTML = 'Width (W) / العرض (سم)';
      if (labelDepth) labelDepth.innerHTML = 'Box Depth (H) / العمق (سم)';
      if (boxWallTypeRow) boxWallTypeRow.classList.remove('hidden');
      if (bagFlapGroup) bagFlapGroup.classList.add('hidden');
      if (bagBottomFlapGroup) bagBottomFlapGroup.classList.add('hidden');
      updateWallTypeUI();
    }
  }

  if (btnModeDigital && btnModeOffset) {
    btnModeDigital.addEventListener('click', () => {
      currentPaperMode = 'digital';
      btnModeDigital.classList.add('active');
      btnModeOffset.classList.remove('active');
      if (btnModeBags) btnModeBags.classList.remove('active');
      if (['size_100_70', 'size_90_64', 'size_50_70', 'size_50_35'].includes(selectedPaperSizeId)) {
        selectedPaperSizeId = 'size_70_33';
      }
      updateSection3Labels();
      renderPaperSizeButtons();
      calculateAndUpdate();
    });

    btnModeOffset.addEventListener('click', () => {
      currentPaperMode = 'offset';
      btnModeOffset.classList.add('active');
      btnModeDigital.classList.remove('active');
      if (btnModeBags) btnModeBags.classList.remove('active');
      if (['size_70_33', 'size_50_33', 'size_a3', 'size_a4'].includes(selectedPaperSizeId)) {
        selectedPaperSizeId = 'size_100_70';
      }
      const offsetSetupRateInput = document.getElementById('offsetSetupRateInput');
      if (offsetSetupRateInput) {
        offsetSetupRateInput.value = getOffsetSetupCostForSize(selectedPaperSizeId).toFixed(2);
      }
      updateOffsetSheetPriceInputs();
      updateSection3Labels();
      renderPaperSizeButtons();
      calculateAndUpdate();
    });

    if (btnModeBags) {
      btnModeBags.addEventListener('click', () => {
        currentPaperMode = 'bags';
        btnModeBags.classList.add('active');
        btnModeDigital.classList.remove('active');
        btnModeOffset.classList.remove('active');
        selectedPaperSizeId = 'size_100_70';
        updateSection3Labels();
        renderPaperSizeButtons();
        calculateAndUpdate();
      });
    }
  }

  // 2. Setup Paper Size List
  renderPaperSizeButtons();

  // 3. Setup GSM List
  renderGsmButtons();
  updateOffsetSheetPriceInputs();

  // 4. Orientation Switch
  const orientationToggle = document.getElementById('orientationToggle');
  orientationToggle.addEventListener('change', (e) => {
    isPortraitOrientation = e.target.checked;
    userForcedOrientation = null; // Reset forced direction on sheet flip
    calculateAndUpdate();
  });

  // 5. Inputs Auto-change
  const inputIds = [
    'itemWidth', 'itemHeight', 'itemQty', 'boxDepthH', 'boxDoubleWall', 'wallThickness', 'insideFoldLock', 'bagFlap', 'bagBottomFlap', 'designSpace', 'stickerType', 'stickerColors',
    'offsetCost100_70', 'offsetCost90_64', 'offsetCost50_70',
    'extraDesignCharge', 'designChargeInput', 'extraColorCharge', 'colorCountInput', 'colorRateInput',
    'extraLamination', 'laminationBothSides', 'extraPlotter', 'extraFolding', 'foldingRateInput', 'extraPasting', 'pastingRateInput', 'extraHandleRope', 'extraPacking', 'packingRateInput', 'backSidePrint',
    'extraBagRibbonOnly', 'extraBagRibbonPrint',
    'extraPolarCutting', 'polarCuttingRateInput',
    'extraDieCylinder', 'dieCylinderRateInput', 'extraDieManual', 'dieManualRateInput',
    'extraDieBoard', 'dieBoardPartsInput', 'dieBoardRateInput',
    'extraOffsetPrint', 'offsetSetupRateInput', 'offsetBacksidePrint',
    'extraPlastic', 'plasticMicron', 'plasticLength', 'plasticWidth', 'plasticDiecutRate', 'plasticCutType', 'plasticDieSetupRate', 'plasticPolarCutRate', 'plasticQtyInput',
    'extraGoldFoil', 'foilLength', 'foilHeight', 'foilImpressionRateInput',
    'extraUvCost', 'uvLength', 'uvHeight', 'uvFullSheetCostInput', 'uvSetupCostInput', 'uvFilmCostInput', 'uvChemicalCostInput',
    'enableBagInnerBoard', 'bagInnerBoardSheetPreset', 'bagInnerBoardSheetL', 'bagInnerBoardSheetW', 'bagInnerBoardLength', 'bagInnerBoardWidth', 'bagInnerBoardSheetCost', 'bagInnerBoardQty',
    'tshirtCloth', 'tshirtSize', 'laserUps', 'tshirtTransfer', 'cupTransfer', 'tshirtCupQty'
  ];

  // Foil Color Button Selection Listener
  const foilColorBtns = document.querySelectorAll('.foil-color-btn');
  foilColorBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      foilColorBtns.forEach(b => b.classList.remove('active'));
      const target = e.currentTarget;
      target.classList.add('active');
      selectedFoilColor = target.getAttribute('data-color') || 'gold';
      calculateAndUpdate();
    });
  });

  // Box Wall Type Toggle (Single Wall vs Double Wall)
  const boxDoubleWall = document.getElementById('boxDoubleWall');
  const btnSingleWall = document.getElementById('btnSingleWall');
  const btnDoubleWall = document.getElementById('btnDoubleWall');

  if (btnSingleWall && btnDoubleWall && boxDoubleWall) {
    btnSingleWall.addEventListener('click', (e) => {
      e.stopPropagation();
      e.preventDefault();
      boxDoubleWall.checked = false;
      updateWallTypeUI();
      calculateAndUpdate();
    });
    btnDoubleWall.addEventListener('click', (e) => {
      e.stopPropagation();
      e.preventDefault();
      boxDoubleWall.checked = true;
      updateWallTypeUI();
      calculateAndUpdate();
    });
    boxDoubleWall.addEventListener('change', () => {
      updateWallTypeUI();
      calculateAndUpdate();
    });
  }

  // Quantity Mode Toggle (Sheets vs Pieces)
  const btnQtyModeSheets = document.getElementById('btnQtyModeSheets');
  const btnQtyModePcs = document.getElementById('btnQtyModePcs');
  const qtyUnitLabel = document.getElementById('qtyUnitLabel');
  const itemQtyInput = document.getElementById('itemQty');

  function setQtyMode(mode) {
    if (currentQtyMode === mode) return;
    currentQtyMode = mode;
    const currentUps = window.lastCalculatedUps || 1;
    if (mode === 'sheets') {
      if (btnQtyModeSheets) btnQtyModeSheets.classList.add('active');
      if (btnQtyModePcs) btnQtyModePcs.classList.remove('active');
      if (qtyUnitLabel) qtyUnitLabel.innerText = 'sheets';
      const curPcs = parseInt(itemQtyInput ? itemQtyInput.value : 0) || 0;
      if (curPcs > 0 && currentUps > 0 && itemQtyInput) {
        itemQtyInput.value = Math.max(1, Math.round(curPcs / currentUps));
      }
    } else {
      if (btnQtyModePcs) btnQtyModePcs.classList.add('active');
      if (btnQtyModeSheets) btnQtyModeSheets.classList.remove('active');
      if (qtyUnitLabel) qtyUnitLabel.innerText = 'pcs';
      const curSheets = parseInt(itemQtyInput ? itemQtyInput.value : 0) || 0;
      if (curSheets > 0 && currentUps > 0 && itemQtyInput) {
        itemQtyInput.value = curSheets * currentUps;
      }
    }
    calculateAndUpdate();
  }

  if (btnQtyModeSheets) {
    btnQtyModeSheets.addEventListener('click', () => setQtyMode('sheets'));
  }
  if (btnQtyModePcs) {
    btnQtyModePcs.addEventListener('click', () => setQtyMode('pcs'));
  }

  inputIds.forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener(el.type === 'checkbox' ? 'change' : 'input', () => {
        calculateAndUpdate();
      });
      if (el.type !== 'checkbox') {
        el.addEventListener('change', () => {
          calculateAndUpdate();
        });
      }
    }
  });

  // Explicit UV inputs listeners for immediate recalculation
  ['extraUvCost', 'uvLength', 'uvHeight', 'uvFullSheetCostInput', 'uvSetupCostInput', 'uvFilmCostInput', 'uvChemicalCostInput'].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('input', () => calculateAndUpdate());
      el.addEventListener('change', () => calculateAndUpdate());
    }
  });

  // Bag Inner Board sheet preset and sync listeners
  const bagInnerBoardPresetEl = document.getElementById('bagInnerBoardSheetPreset');
  const bagInnerBoardCustomGroup = document.getElementById('bagInnerBoardCustomSheetGroup');
  const bagInnerBoardSheetLEl = document.getElementById('bagInnerBoardSheetL');
  const bagInnerBoardSheetWEl = document.getElementById('bagInnerBoardSheetW');

  if (bagInnerBoardPresetEl) {
    bagInnerBoardPresetEl.addEventListener('change', () => {
      const val = bagInnerBoardPresetEl.value;
      if (val === 'custom') {
        if (bagInnerBoardCustomGroup) bagInnerBoardCustomGroup.classList.remove('hidden');
      } else {
        if (bagInnerBoardCustomGroup) bagInnerBoardCustomGroup.classList.add('hidden');
        if (val === '100x70') {
          if (bagInnerBoardSheetLEl) bagInnerBoardSheetLEl.value = 100;
          if (bagInnerBoardSheetWEl) bagInnerBoardSheetWEl.value = 70;
        } else if (val === '90x64') {
          if (bagInnerBoardSheetLEl) bagInnerBoardSheetLEl.value = 90;
          if (bagInnerBoardSheetWEl) bagInnerBoardSheetWEl.value = 64;
        } else if (val === '70x50') {
          if (bagInnerBoardSheetLEl) bagInnerBoardSheetLEl.value = 70;
          if (bagInnerBoardSheetWEl) bagInnerBoardSheetWEl.value = 50;
        }
      }
      calculateAndUpdate();
    });
  }

  const btnSyncBagInnerBoard = document.getElementById('btnSyncBagInnerBoard');
  if (btnSyncBagInnerBoard) {
    btnSyncBagInnerBoard.addEventListener('click', () => {
      const bagL = parseFloat(document.getElementById('itemWidth')?.value) || 25;
      const bagW = parseFloat(document.getElementById('itemHeight')?.value) || 15;
      const innerBoardL = document.getElementById('bagInnerBoardLength');
      const innerBoardW = document.getElementById('bagInnerBoardWidth');
      if (innerBoardL) innerBoardL.value = bagL;
      if (innerBoardW) innerBoardW.value = bagW;
      calculateAndUpdate();
    });
  }

  // Dedicated Print Laser auto-ups listeners
  const laserWidthEl = document.getElementById('laserWidth');
  const laserHeightEl = document.getElementById('laserHeight');
  const tshirtLaserPrintEl = document.getElementById('tshirtLaserPrint');

  if (laserWidthEl) {
    laserWidthEl.addEventListener('input', () => {
      updateLaserUps();
      calculateAndUpdate();
    });
  }
  if (laserHeightEl) {
    laserHeightEl.addEventListener('input', () => {
      updateLaserUps();
      calculateAndUpdate();
    });
  }
  if (tshirtLaserPrintEl) {
    tshirtLaserPrintEl.addEventListener('change', () => {
      updateLaserUps();
      calculateAndUpdate();
    });
  }

  // T-Shirt / Cup Product toggle
  const tshirtCupProduct = document.getElementById('tshirtCupProduct');
  if (tshirtCupProduct) {
    tshirtCupProduct.addEventListener('change', (e) => {
      const isCup = e.target.value === 'cup';
      const tshirtClothGroup = document.getElementById('tshirtClothGroup');
      const tshirtSizeGroup = document.getElementById('tshirtSizeGroup');
      const tshirtPrintGroup = document.getElementById('tshirtPrintGroup');
      const cupGroup = document.getElementById('cupGroup');

      if (isCup) {
        if (tshirtClothGroup) tshirtClothGroup.classList.add('hidden');
        tshirtSizeGroup.classList.add('hidden');
        tshirtPrintGroup.classList.add('hidden');
        cupGroup.classList.remove('hidden');
      } else {
        if (tshirtClothGroup) tshirtClothGroup.classList.remove('hidden');
        tshirtSizeGroup.classList.remove('hidden');
        tshirtPrintGroup.classList.remove('hidden');
        cupGroup.classList.add('hidden');
      }
      updateLaserUps();
      calculateAndUpdate();
    });
  }

  // 6. Settings Toggle / Drawer Controls & Authentication Modal Controls
  const settingsDrawer = document.getElementById('settingsDrawer');
  const appLockScreen = document.getElementById('appLockScreen');
  const lockScreenForm = document.getElementById('lockScreenForm');
  const lockErrorMsg = document.getElementById('lockErrorMsg');
  
  const adminElevationModal = document.getElementById('adminElevationModal');
  const elevationForm = document.getElementById('elevationForm');
  const elevationErrorMsg = document.getElementById('elevationErrorMsg');

  // App lock screen submit (Direct sales authentication + Firebase Auth)
  if (lockScreenForm) {
    lockScreenForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const rawUser = document.getElementById('lockUsername').value.trim();
      const pass = document.getElementById('lockPassword').value;

      if (lockErrorMsg) {
        lockErrorMsg.innerText = '';
        lockErrorMsg.style.color = '#ef4444';
      }

      const userLower = rawUser.toLowerCase();
      const isSalesUser = (userLower === 'sales@rightprinters.com' || userLower === 'sales');
      const isAdminUser = (userLower === 'admin@rightprinters.com' || userLower === 'admin');

      // Check configured Sales credentials (sales@rightprinters.com / Youssuf@2026)
      if (isSalesUser && (pass === getSalesPassword() || pass === 'Youssuf@2026')) {
        sessionStorage.setItem('isAppUnlocked', 'true');
        sessionStorage.setItem('isSalesAuthenticated', 'true');
        sessionStorage.setItem('firebaseUserEmail', 'sales@rightprinters.com');
        applyAppLockStatus();
        lockScreenForm.reset();
        if (lockErrorMsg) lockErrorMsg.innerText = '';
        return;
      }

      // Check Admin credentials
      if (isAdminUser && (pass === getAdminPassword() || pass === '1969' || pass === 'Youssuf@2026')) {
        sessionStorage.setItem('isAppUnlocked', 'true');
        sessionStorage.setItem('isAdminAuthenticated', 'true');
        sessionStorage.setItem('firebaseUserEmail', 'admin@rightprinters.com');
        applyAppLockStatus();
        lockScreenForm.reset();
        if (lockErrorMsg) lockErrorMsg.innerText = '';
        return;
      }

      if (!rawUser.includes('@') && !isSalesUser && !isAdminUser) {
        if (lockErrorMsg) {
          lockErrorMsg.innerText = 'Please enter your registered staff email address (e.g. sales@rightprinters.com) / يرجى إدخال البريد الإلكتروني للموظف';
          lockErrorMsg.style.color = '#ef4444';
        }
        const lockCard = appLockScreen.querySelector('.lock-card');
        if (lockCard) {
          lockCard.classList.add('shake');
          setTimeout(() => lockCard.classList.remove('shake'), 400);
        }
        return;
      }

      if (firebaseAuth) {
        if (lockErrorMsg) {
          lockErrorMsg.innerText = 'Authenticating with Firebase... / جاري التحقق...';
          lockErrorMsg.style.color = 'var(--primary-gold-light)';
        }
        try {
          const userCred = await firebaseAuth.signInWithEmailAndPassword(rawUser, pass);
          sessionStorage.setItem('isAppUnlocked', 'true');
          sessionStorage.setItem('isSalesAuthenticated', 'true');
          sessionStorage.setItem('firebaseUserEmail', userCred.user.email);
          applyAppLockStatus();
          lockScreenForm.reset();
          if (lockErrorMsg) lockErrorMsg.innerText = '';
          return;
        } catch (error) {
          console.error('[Firebase Auth Error]', error);
          let errText = 'Invalid email or password / البريد الإلكتروني أو كلمة المرور غير صحيحة';
          if (error.code === 'auth/user-not-found') {
            errText = 'User account not found in Firebase / حساب غير موجود في فيربيز';
          } else if (error.code === 'auth/wrong-password') {
            errText = 'Incorrect password / كلمة المرور غير صحيحة';
          } else if (error.code === 'auth/invalid-email') {
            errText = 'Invalid email address format / صيغة البريد الإلكتروني غير صحيحة';
          } else if (error.code === 'auth/user-disabled') {
            errText = 'This account has been disabled / تم تعطيل هذا الحساب';
          }
          if (lockErrorMsg) {
            lockErrorMsg.innerText = errText;
            lockErrorMsg.style.color = '#ef4444';
          }
          const lockCard = appLockScreen.querySelector('.lock-card');
          if (lockCard) {
            lockCard.classList.add('shake');
            setTimeout(() => lockCard.classList.remove('shake'), 400);
          }
          return;
        }
      } else {
        if (lockErrorMsg) {
          lockErrorMsg.innerText = 'Invalid email or password / البريد الإلكتروني أو كلمة المرور غير صحيحة';
          lockErrorMsg.style.color = '#ef4444';
        }
        const lockCard = appLockScreen.querySelector('.lock-card');
        if (lockCard) {
          lockCard.classList.add('shake');
          setTimeout(() => lockCard.classList.remove('shake'), 400);
        }
      }
    });
  }

  // Sign Out Button Event Listener
  const signOutBtn = document.getElementById('signOutBtn');
  if (signOutBtn) {
    signOutBtn.addEventListener('click', () => {
      if (confirm('Are you sure you want to sign out? / هل تريد تسجيل الخروج؟')) {
        if (firebaseAuth) {
          firebaseAuth.signOut().catch(err => console.error(err));
        }
        sessionStorage.clear();
        applyAppLockStatus();
      }
    });
  }

  // Initialize Segmented OTP digit inputs
  initOtpInputs();

  // Handle OTP form submission
  const lockOtpForm = document.getElementById('lockOtpForm');
  const otpErrorMsg = document.getElementById('otpErrorMsg');
  if (lockOtpForm) {
    lockOtpForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const enteredOtp = document.getElementById('lockOtpCombined').value;
      
      if (enteredOtp === currentOtpCode && currentOtpCode !== null) {
        sessionStorage.setItem('isAppUnlocked', 'true');
        if (pendingUserRole === 'sales') {
          sessionStorage.setItem('isSalesAuthenticated', 'true');
        } else if (pendingUserRole === 'admin') {
          sessionStorage.setItem('isAdminAuthenticated', 'true');
        }
        applyAppLockStatus();
        
        // Reset and clear states
        lockOtpForm.reset();
        if (lockScreenForm) lockScreenForm.reset();
        otpErrorMsg.innerText = '';
        pendingUserRole = null;
        currentOtpCode = null;
        if (otpTimer) clearInterval(otpTimer);
        transitionToCredentials(); // reset layout internally for next lock
      } else {
        otpErrorMsg.innerText = 'Incorrect Verification Code / رمز التحقق غير صحيح';
        const lockCard = appLockScreen.querySelector('.lock-card');
        lockCard.classList.add('shake');
        setTimeout(() => {
          lockCard.classList.remove('shake');
        }, 400);
        
        // Reset fields and focus
        resetOtpDigits();
        const firstDigit = document.querySelector('.otp-digit');
        if (firstDigit) firstDigit.focus();
      }
    });
  }

  // Handle back button on OTP screen
  const backToCredBtn = document.getElementById('backToCredentials');
  if (backToCredBtn) {
    backToCredBtn.addEventListener('click', (e) => {
      e.preventDefault();
      transitionToCredentials();
    });
  }

  // Handle Resend OTP button click
  const resendOtpBtn = document.getElementById('resendOtpBtn');
  if (resendOtpBtn) {
    resendOtpBtn.addEventListener('click', (e) => {
      e.preventDefault();
      if (pendingUserRole) {
        currentOtpCode = generateOtp();

        const smsProvider = localStorage.getItem('sms_otp_provider') || 'simulation';
        const emailProvider = localStorage.getItem('email_otp_provider') || 'simulation';
        const targetEmail = localStorage.getItem('email_otp_recipient') || 'sypsalim@gmail.com';
        const isSmsEnabled = localStorage.getItem('sms_otp_enabled') !== 'false';
        const isEmailEnabled = localStorage.getItem('email_otp_enabled') !== 'false';

        // Update subtitle with new simulated code if simulation provider is active
        const subtitleEl = document.getElementById('lockCardSubtitle');
        if (subtitleEl) {
          let destinations = [];
          if (isSmsEnabled) destinations.push('+966539044608');
          if (isEmailEnabled) destinations.push(targetEmail);
          const destStr = destinations.join(' / ');

          if ((isSmsEnabled && smsProvider === 'simulation') || (isEmailEnabled && emailProvider === 'simulation')) {
            subtitleEl.innerHTML = `Enter the code sent to ${destStr} / أدخل رمز التحقق المرسل<br><span style="color: var(--primary-gold-light); font-weight: 700; font-size: 1.1rem; margin-top: 8px; display: inline-block;">[Simulated Code: ${currentOtpCode}]</span>`;
          } else {
            subtitleEl.innerText = `Enter the code sent to ${destStr} / أدخل رمز التحقق المرسل`;
          }
        }

        startOtpCountdown();
        if (isSmsEnabled) sendSmsCode(currentOtpCode);
        if (isEmailEnabled) sendEmailCode(targetEmail, currentOtpCode);
        resetOtpDigits();
        const firstDigit = document.querySelector('.otp-digit');
        if (firstDigit) firstDigit.focus();
      }
    });
  }

  // Handle SMS provider change visibility updates
  const smsOtpProviderSelect = document.getElementById('smsOtpProvider');
  if (smsOtpProviderSelect) {
    smsOtpProviderSelect.addEventListener('change', () => {
      updateSmsFieldsVisibility();
    });
  }

  // Handle Email provider change visibility updates
  const emailOtpProviderSelect = document.getElementById('emailOtpProvider');
  if (emailOtpProviderSelect) {
    emailOtpProviderSelect.addEventListener('change', () => {
      updateEmailFieldsVisibility();
    });
  }

  // Open Settings Button click handler
  document.getElementById('openSettingsBtn').addEventListener('click', () => {
    if (checkAdminAuthentication()) {
      populateSettingsDrawer();
      settingsDrawer.classList.add('open');
    } else {
      adminElevationModal.classList.add('open');
      document.getElementById('elevationPassword').focus();
    }
  });

  // Close elevation modal
  document.getElementById('closeElevationBtn').addEventListener('click', () => {
    adminElevationModal.classList.remove('open');
    elevationForm.reset();
    elevationErrorMsg.innerText = '';
  });

  // Admin Elevation submission logic
  if (elevationForm) {
    elevationForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const passVal = document.getElementById('elevationPassword').value;
      const adminPass = getAdminPassword();

      if (passVal === adminPass || passVal === '1969' || passVal === 'Youssuf@2026' || passVal === getSalesPassword()) {
        sessionStorage.setItem('isAdminAuthenticated', 'true');
        adminElevationModal.classList.remove('open');
        elevationForm.reset();
        elevationErrorMsg.innerText = '';
        populateSettingsDrawer();
        settingsDrawer.classList.add('open');
      } else {
        elevationErrorMsg.innerText = 'Incorrect Admin Password / كلمة مرور المشرف غير صحيحة';
        const modalContent = adminElevationModal.querySelector('.login-modal-content');
        modalContent.classList.add('shake');
        setTimeout(() => {
          modalContent.classList.remove('shake');
        }, 400);
      }
    });
  }

  document.getElementById('closeSettingsBtn').addEventListener('click', () => {
    settingsDrawer.classList.remove('open');
  });

  // Logout Settings Button
  document.getElementById('logoutSettingsBtn').addEventListener('click', () => {
    sessionStorage.clear(); // Log out from entire session
    settingsDrawer.classList.remove('open');
    applyAppLockStatus();
  });
  
  // Close drawer or login modal if clicking outside contents
  settingsDrawer.addEventListener('click', (e) => {
    if (e.target === settingsDrawer) {
      settingsDrawer.classList.remove('open');
    }
  });

  adminElevationModal.addEventListener('click', (e) => {
    if (e.target === adminElevationModal) {
      adminElevationModal.classList.remove('open');
      elevationForm.reset();
      elevationErrorMsg.innerText = '';
    }
  });

  // Settings tab selection
  const setTabBtns = document.querySelectorAll('.setting-tab-btn');
  const drawerBodyEl = document.querySelector('.drawer-body');
  setTabBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      setTabBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      
      const sections = document.querySelectorAll('.setting-section');
      sections.forEach(sec => sec.classList.add('hidden'));
      
      const targetId = btn.getAttribute('data-target');
      const targetSec = document.getElementById(targetId);
      if (targetSec) targetSec.classList.remove('hidden');

      if (drawerBodyEl) {
        drawerBodyEl.scrollTop = 0;
      }
    });
  });

  // Settings Drawer Search & Filter
  const settingsSearchInput = document.getElementById('settingsSearchInput');
  if (settingsSearchInput) {
    settingsSearchInput.addEventListener('input', (e) => {
      const query = e.target.value.toLowerCase().trim();
      const sections = document.querySelectorAll('.setting-section');
      
      if (!query) {
        // Reset tabs to show active tab section
        const activeTabBtn = document.querySelector('.setting-tab-btn.active');
        sections.forEach(sec => sec.classList.add('hidden'));
        if (activeTabBtn) {
          const targetId = activeTabBtn.getAttribute('data-target');
          const targetSec = document.getElementById(targetId);
          if (targetSec) targetSec.classList.remove('hidden');
        }
        document.querySelectorAll('.settings-edit-table tbody tr, .setting-section .form-group').forEach(el => el.classList.remove('hidden'));
        return;
      }

      // Filter elements matching query
      sections.forEach(sec => {
        let hasMatchInSection = false;
        
        const rows = sec.querySelectorAll('.settings-edit-table tbody tr');
        rows.forEach(tr => {
          const text = tr.innerText.toLowerCase();
          if (text.includes(query)) {
            tr.classList.remove('hidden');
            hasMatchInSection = true;
          } else {
            tr.classList.add('hidden');
          }
        });

        const formGroups = sec.querySelectorAll('.form-group');
        formGroups.forEach(fg => {
          const text = fg.innerText.toLowerCase();
          if (text.includes(query)) {
            fg.classList.remove('hidden');
            hasMatchInSection = true;
          } else {
            fg.classList.add('hidden');
          }
        });

        const headings = sec.querySelectorAll('h3, h4');
        headings.forEach(h => {
          if (h.innerText.toLowerCase().includes(query)) {
            hasMatchInSection = true;
          }
        });

        if (hasMatchInSection) {
          sec.classList.remove('hidden');
        } else {
          sec.classList.add('hidden');
        }
      });
    });
  }

  // Auto-Save and Live Change Handler for Settings Drawer
  let drawerAutoSaveTimer = null;
  const autoSaveBadgeEl = document.getElementById('autoSaveBadge');

  function triggerDrawerAutoSave(targetInput) {
    if (targetInput && targetInput.id !== 'settingsSearchInput') {
      targetInput.classList.add('field-modified');
    }
    if (autoSaveBadgeEl) {
      autoSaveBadgeEl.innerText = 'Saving...';
      autoSaveBadgeEl.classList.remove('hidden');
    }
    clearTimeout(drawerAutoSaveTimer);
    drawerAutoSaveTimer = setTimeout(() => {
      saveSettingsFromDrawer();
      renderGsmButtons();
      updateOffsetSheetPriceInputs();
      syncMainScreenRateInputs();
      calculateAndUpdate();
      if (autoSaveBadgeEl) {
        autoSaveBadgeEl.innerText = '✓ Auto-saved';
        setTimeout(() => {
          autoSaveBadgeEl.classList.add('hidden');
        }, 2000);
      }
    }, 250);
  }

  if (settingsDrawer) {
    settingsDrawer.addEventListener('input', (e) => {
      const t = e.target;
      if (!t || t.id === 'settingsSearchInput') return;
      triggerDrawerAutoSave(t);
    });

    settingsDrawer.addEventListener('change', (e) => {
      const t = e.target;
      if (!t || t.id === 'settingsSearchInput') return;
      triggerDrawerAutoSave(t);
    });
  }

  // Save Settings Button
  document.getElementById('saveSettingsBtn').addEventListener('click', () => {
    if (saveSettingsFromDrawer() !== false) {
      settingsDrawer.classList.remove('open');
      renderGsmButtons();
      updateOffsetSheetPriceInputs();
      syncMainScreenRateInputs();
      calculateAndUpdate();
    }
  });

  // Reset Settings Button
  document.getElementById('resetSettingsBtn').addEventListener('click', () => {
    if (confirm("Are you sure you want to reset all rates to company defaults?")) {
      currentPricing = JSON.parse(JSON.stringify(DEFAULT_PRICING));
      savePricingToStorage();
      populateSettingsDrawer();
      renderGsmButtons();
      updateOffsetSheetPriceInputs();
      const polarCutRateInput = document.getElementById('polarCuttingRateInput');
      if (polarCutRateInput) {
        polarCutRateInput.value = (currentPricing.fixedRates.businessCardPolarCutPrice !== undefined ? currentPricing.fixedRates.businessCardPolarCutPrice : 0.50).toFixed(2);
      }
      const dieCylinderRateInput = document.getElementById('dieCylinderRateInput');
      if (dieCylinderRateInput) {
        dieCylinderRateInput.value = (currentPricing.fixedRates.dieCylinder !== undefined ? currentPricing.fixedRates.dieCylinder : 0.25).toFixed(2);
      }
      const dieManualRateInput = document.getElementById('dieManualRateInput');
      if (dieManualRateInput) {
        dieManualRateInput.value = (currentPricing.fixedRates.dieManual !== undefined ? currentPricing.fixedRates.dieManual : 0.30).toFixed(2);
      }
      const bagRibbonRateInput = document.getElementById('bagRibbonRateInput');
      const bagRibbonType = document.getElementById('bagRibbonType');
      if (bagRibbonRateInput && bagRibbonType) {
        bagRibbonRateInput.value = bagRibbonType.value === 'ribbon_print' ? '2.00' : '1.00';
      }
      calculateAndUpdate();
    }
  });

  // Print Invoice Button
  document.getElementById('printInvoiceBtn').addEventListener('click', () => {
    window.print();
  });

  // Populate default polar cut price on main screen
  const polarCutRateInput = document.getElementById('polarCuttingRateInput');
  if (polarCutRateInput) {
    polarCutRateInput.value = (currentPricing.fixedRates.businessCardPolarCutPrice !== undefined ? currentPricing.fixedRates.businessCardPolarCutPrice : 0.50).toFixed(2);
  }

  // Populate default die cutting rates on main screen
  const dieCylinderRateInput = document.getElementById('dieCylinderRateInput');
  if (dieCylinderRateInput) {
    dieCylinderRateInput.value = (currentPricing.fixedRates.dieCylinder !== undefined ? currentPricing.fixedRates.dieCylinder : 0.25).toFixed(2);
  }
  const dieManualRateInput = document.getElementById('dieManualRateInput');
  if (dieManualRateInput) {
    dieManualRateInput.value = (currentPricing.fixedRates.dieManual !== undefined ? currentPricing.fixedRates.dieManual : 0.30).toFixed(2);
  }
  const dieBoardRateInput = document.getElementById('dieBoardRateInput');
  if (dieBoardRateInput) {
    dieBoardRateInput.value = (currentPricing.fixedRates.dieBoard !== undefined ? currentPricing.fixedRates.dieBoard : 150.00).toFixed(2);
  }
  const offsetSetupRateInput = document.getElementById('offsetSetupRateInput');
  if (offsetSetupRateInput) {
    offsetSetupRateInput.value = getOffsetSetupCostForSize(selectedPaperSizeId).toFixed(2);
  }
  syncMainScreenRateInputs();

  // Mutually exclusive toggle for Die Cutting
  const extraDieCylinder = document.getElementById('extraDieCylinder');
  const extraDieManual = document.getElementById('extraDieManual');

  if (extraDieCylinder) {
    extraDieCylinder.addEventListener('change', (e) => {
      if (e.target.checked && extraDieManual) {
        extraDieManual.checked = false;
      }
      calculateAndUpdate();
    });
  }
  if (extraDieManual) {
    extraDieManual.addEventListener('change', (e) => {
      if (e.target.checked && extraDieCylinder) {
        extraDieCylinder.checked = false;
      }
      calculateAndUpdate();
    });
  }

  // Lamination link logic
  const extraLamination = document.getElementById('extraLamination');
  const laminationBothSides = document.getElementById('laminationBothSides');

  if (extraLamination && laminationBothSides) {
    extraLamination.addEventListener('change', (e) => {
      if (!e.target.checked) {
        laminationBothSides.checked = false;
      }
      calculateAndUpdate();
    });
    laminationBothSides.addEventListener('change', (e) => {
      if (e.target.checked) {
        extraLamination.checked = true;
      }
      calculateAndUpdate();
    });
  }
}

// Render Paper Size Buttons
function renderPaperSizeButtons() {
  const container = document.getElementById('paperSizesList');
  if (!container) return;
  container.innerHTML = '';

  const offsetWrapper = document.getElementById('offsetPricesWrapper');
  if (offsetWrapper) {
    if (currentJobType === 'paper' && currentPaperMode === 'offset') {
      offsetWrapper.classList.remove('hidden');
      highlightActiveOffsetSizeGroup();
    } else {
      offsetWrapper.classList.add('hidden');
    }
  }

  const filteredSizes = DEFAULT_PAPER_SIZES.filter(s => {
    if (currentJobType === 'sticker') return true;
    if (currentPaperMode === 'bags') return true;
    return s.mode === currentPaperMode;
  });

  // Ensure active selection is within filtered sizes
  if (!filteredSizes.some(s => s.id === selectedPaperSizeId)) {
    if (filteredSizes.length > 0) {
      selectedPaperSizeId = filteredSizes[0].id;
    }
  }

  filteredSizes.forEach(size => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `size-btn ${size.id === selectedPaperSizeId ? 'active' : ''}`;
    btn.id = size.id;
    
    // Width and height changes dynamically with orientation
    const wVal = isPortraitOrientation ? size.h : size.w;
    const hVal = isPortraitOrientation ? size.w : size.h;

    btn.innerHTML = `
      <span class="size-name">${size.alias || size.name}</span>
      <span class="size-dims">${wVal} x ${hVal} cm</span>
    `;

    btn.addEventListener('click', () => {
      selectedPaperSizeId = size.id;
      userForcedOrientation = null; // reset forced layout direction
      document.querySelectorAll('.size-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      if (currentPaperMode === 'offset' || size.mode === 'offset') {
        const offsetSetupRateInput = document.getElementById('offsetSetupRateInput');
        if (offsetSetupRateInput) {
          offsetSetupRateInput.value = getOffsetSetupCostForSize(size.id).toFixed(2);
        }
        highlightActiveOffsetSizeGroup();
      }

      calculateAndUpdate();
    });

    container.appendChild(btn);
  });
}

// Update Offset Live Sheet Price Inputs according to selected GSM
function updateOffsetSheetPriceInputs() {
  const gsm = selectedGsm || '350';
  const gsmRates = (typeof currentPricing !== 'undefined' && currentPricing && currentPricing.paperGsmRates && currentPricing.paperGsmRates[gsm])
    ? currentPricing.paperGsmRates[gsm]
    : ((typeof DEFAULT_PRICING !== 'undefined' && DEFAULT_PRICING.paperGsmRates && DEFAULT_PRICING.paperGsmRates[gsm]) || {});

  const titleEl = document.getElementById('offsetSheetPriceTitle');
  if (titleEl) {
    titleEl.innerHTML = `Offset Paper Sheet Cost (${gsm} GSM) / تكلفة ورق الأوفست (${gsm} جرام - قابل للتعديل)`;
  }

  const in100 = document.getElementById('offsetCost100_70');
  const in90 = document.getElementById('offsetCost90_64');
  const in50 = document.getElementById('offsetCost50_70');

  if (in100 && gsmRates['100x70'] !== undefined) {
    in100.value = parseFloat(gsmRates['100x70']).toFixed(2);
  }
  if (in90 && gsmRates['90x64'] !== undefined) {
    in90.value = parseFloat(gsmRates['90x64']).toFixed(2);
  }
  if (in50 && gsmRates['50x70'] !== undefined) {
    in50.value = parseFloat(gsmRates['50x70']).toFixed(2);
  }

  highlightActiveOffsetSizeGroup();
}

// Highlight the Offset sheet price group corresponding to the active paper size
function highlightActiveOffsetSizeGroup() {
  const g100 = document.getElementById('offsetCost100_70Group');
  const g90 = document.getElementById('offsetCost90_64Group');
  const g50 = document.getElementById('offsetCost50_70Group');

  [g100, g90, g50].forEach(g => {
    if (g) {
      g.classList.remove('active-offset-group');
    }
  });

  let activeGroup = null;
  if (selectedPaperSizeId === 'size_100_70') activeGroup = g100;
  else if (selectedPaperSizeId === 'size_90_64') activeGroup = g90;
  else if (selectedPaperSizeId === 'size_50_70' || selectedPaperSizeId === 'size_50_35') activeGroup = g50;

  if (activeGroup) {
    activeGroup.classList.add('active-offset-group');
  }
}

// Render GSM Buttons
function renderGsmButtons() {
  const container = document.getElementById('paperGsmList');
  if (!container) return;
  container.innerHTML = '';

  const gsms = ['350', '300', '250', '150', '100'];
  gsms.forEach(gsm => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `gsm-btn ${gsm === selectedGsm ? 'active' : ''}`;

    btn.innerHTML = `
      <span class="gsm-val">${gsm} GSM</span>
    `;

    btn.addEventListener('click', () => {
      selectedGsm = gsm;
      document.querySelectorAll('.gsm-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      if (currentPaperMode === 'offset') {
        updateOffsetSheetPriceInputs();
      }
      calculateAndUpdate();
    });

    container.appendChild(btn);
  });
}

// Check checkbox states & enable/disable depending on job type
function updateExtrasAvailabilities() {
  const laminationCardEl = document.getElementById('laminationCardEl');
  const plotterCardEl = document.getElementById('plotterCardEl');
  const isSticker = currentJobType === 'sticker';
  
  const backSidePrintContainer = document.getElementById('backSidePrintContainer');
  if (isSticker) {
    if (backSidePrintContainer) backSidePrintContainer.classList.add('hidden');
    const bsCheckbox = document.getElementById('backSidePrint');
    if (bsCheckbox) bsCheckbox.checked = false;
  } else {
    if (backSidePrintContainer) backSidePrintContainer.classList.remove('hidden');
  }
  
  if (isSticker) {
    // Disable lamination checkbox for sticker jobs (since transparent/white stickers usually don't do lamination or it's built-in)
    // Or if the user wishes we can keep it, but default transparent/white is self-contained. 
    // Wait, prompt Section 7 says: "Lamination cost for each selected paper size. Size Only 70x33 and 50x33. 70x33 cm = 0.40 SR, 50x33 cm = 0.25 SR, A3 = 0.20 SR".
    // It is available for 70x33, 50x33, and A3 sheet sizes. Since sticker is A3/A4 only, lamination is available for A3 sticker.
    // Let's keep it enabled but show warning if A4 is selected and lamination is checked.
  }
}

// --- POPULATE SETTINGS DRAWER ---
function populateSettingsDrawer() {
  // 1. Paper GSM rates
  const paperBody = document.getElementById('settingsPaperBody');
  paperBody.innerHTML = '';
  const gsms = ['350', '300', '250', '150', '100'];
  const sizes = ['100x70', '90x64', '50x70', '70x33', '50x33', 'A3', 'A4', 'backSide'];
  
  gsms.forEach(gsm => {
    const tr = document.createElement('tr');
    tr.innerHTML = `<td><strong>${gsm} GSM</strong></td>`;
    sizes.forEach(sz => {
      const val = (currentPricing.paperGsmRates[gsm] && currentPricing.paperGsmRates[gsm][sz] !== undefined)
        ? currentPricing.paperGsmRates[gsm][sz]
        : (DEFAULT_PRICING.paperGsmRates[gsm][sz] || 0);
      tr.innerHTML += `
        <td>
          <input type="number" step="0.05" class="table-input paper-gsm-input" 
                 data-gsm="${gsm}" data-size="${sz}" value="${val.toFixed(2)}">
        </td>`;
    });
    paperBody.appendChild(tr);
  });

  // 2. Sticker rates
  const stickerBody = document.getElementById('settingsStickerBody');
  stickerBody.innerHTML = '';
  const mats = [
    { id: 'paper', label: 'Paper Sticker' },
    { id: 'pvc_white', label: 'PVC White' },
    { id: 'pvc_transparent', label: 'PVC Transparent' }
  ];
  const colors = [
    { id: 'cymk', label: '4 Color CYMK' },
    { id: 'cymk_white', label: '5 Color CYMK+W' },
    { id: 'clear_color', label: 'Clear Color' }
  ];
  const stickerSizes = ['100x70', '90x64', '50x70', '70x33', '50x33', 'A3', 'A4'];

  mats.forEach(mat => {
    colors.forEach(col => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><strong>${mat.label}</strong></td>
        <td>${col.label}</td>
      `;
      stickerSizes.forEach(sz => {
        const val = (currentPricing.stickerRates[mat.id] && currentPricing.stickerRates[mat.id][col.id] && currentPricing.stickerRates[mat.id][col.id][sz] !== undefined)
          ? currentPricing.stickerRates[mat.id][col.id][sz]
          : (DEFAULT_PRICING.stickerRates[mat.id][col.id][sz] || 0);
        tr.innerHTML += `
          <td>
            <input type="number" step="0.1" class="table-input sticker-input" 
                   data-mat="${mat.id}" data-col="${col.id}" data-size="${sz}" value="${val.toFixed(2)}">
          </td>`;
      });
      stickerBody.appendChild(tr);
    });
  });


  // 3. Quantity Multipliers & Discount Tiers
  const qtyTierBody = document.getElementById('settingsQtyTierBody');
  if (qtyTierBody) {
    qtyTierBody.innerHTML = '';
    const qtyTiers = currentPricing.quantityTiers || DEFAULT_PRICING.quantityTiers;
    qtyTiers.forEach((tier, index) => {
      const tr = document.createElement('tr');
      const maxVal = (tier.max === Infinity || tier.max === null || tier.max === undefined) ? '' : tier.max;
      tr.innerHTML = `
        <td>
          <input type="number" class="table-input qty-tier-min" data-index="${index}" value="${tier.min}">
        </td>
        <td>
          <input type="number" class="table-input qty-tier-max" data-index="${index}" placeholder="Infinity" value="${maxVal}">
        </td>
        <td>
          <input type="number" step="0.05" class="table-input qty-tier-mult" data-index="${index}" value="${tier.multiplier}">
        </td>
      `;
      qtyTierBody.appendChild(tr);
    });
  }

  const discountBody = document.getElementById('settingsDiscountBody');
  if (discountBody) {
    discountBody.innerHTML = '';
    (currentPricing.discountTiers || []).forEach((tier, index) => {
      const tr = document.createElement('tr');
      const maxVal = tier.max === Infinity ? '' : tier.max;
      tr.innerHTML = `
        <td>
          <input type="number" class="table-input disc-min" data-index="${index}" value="${tier.min}">
        </td>
        <td>
          <input type="number" class="table-input disc-max" data-index="${index}" placeholder="Infinity" value="${maxVal}">
        </td>
        <td>
          <input type="number" step="0.5" class="table-input disc-val" data-index="${index}" value="${tier.discount}">%
        </td>
      `;
      discountBody.appendChild(tr);
    });
  }

  // 3.5. Quantity Profit Margin Tiers
  const profitBody = document.getElementById('settingsProfitTierBody');
  if (profitBody) {
    profitBody.innerHTML = '';
    const pTiers = currentPricing.profitTiers || DEFAULT_PRICING.profitTiers;
    const list = [
      { key: 'tier1_25', label: '1 to 25 Sheet / من ١ إلى ٢٥ فرخ', val: pTiers.tier1_25 !== undefined ? pTiers.tier1_25 : 40 },
      { key: 'tier50_300', label: '50 to 300 Sheet / من ٥٠ إلى ٣٠٠ فرخ', val: pTiers.tier50_300 !== undefined ? pTiers.tier50_300 : 38 },
      { key: 'tier350_500', label: '350 to 500 Sheet / من ٣٥٠ إلى ٥٠٠ فرخ', val: pTiers.tier350_500 !== undefined ? pTiers.tier350_500 : 36 },
      { key: 'tier550_1000', label: '550 to 1000 Sheet / من ٥٥٠ إلى ١٠٠٠ فرخ', val: pTiers.tier550_1000 !== undefined ? pTiers.tier550_1000 : 27 },
      { key: 'tier1250_3000', label: '1250 to 3000 Sheet / من ١٢٥٠ إلى ٣٠٠٠ فرخ', val: pTiers.tier1250_3000 !== undefined ? pTiers.tier1250_3000 : 26 },
      { key: 'tier3250_5000', label: '3250 to 5000 Sheet / من ٣٢٥٠ إلى ٥٠٠٠ فرخ', val: pTiers.tier3250_5000 !== undefined ? pTiers.tier3250_5000 : 24 },
      { key: 'tier5500_10000', label: '5500 to 10000+ Sheet / من ٥٥٠٠ إلى ١٠٠٠٠+ فرخ', val: pTiers.tier5500_10000 !== undefined ? pTiers.tier5500_10000 : 20 }
    ];
    list.forEach(item => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><strong>${item.label}</strong></td>
        <td>
          <div style="display: flex; align-items: center; gap: 4px; justify-content: center;">
            <input type="number" step="1" class="table-input profit-tier-input" data-tier="${item.key}" value="${item.val}">
            <span style="font-weight: 700; color: var(--text-muted);">%</span>
          </div>
        </td>
      `;
      profitBody.appendChild(tr);
    });
  }

  // 4. Lamination Rates
  const lamContainer = document.getElementById('settingsLaminationContainer');
  if (lamContainer) {
    lamContainer.innerHTML = '';
    const allSizes = ['100x70', '90x64', '50x70', '50x35', '70x33', '50x33', 'A3', 'A4'];
    allSizes.forEach(sz => {
      const val = (currentPricing.laminationRates && currentPricing.laminationRates[sz] !== undefined)
        ? currentPricing.laminationRates[sz]
        : (DEFAULT_PRICING.laminationRates[sz] || 0);
      lamContainer.innerHTML += `
        <div class="form-group min-w-150">
          <label>${sz} Lamination (SR)</label>
          <input type="number" step="0.05" class="form-input lamination-rate-input" data-size="${sz}" value="${val.toFixed(2)}">
        </div>
      `;
    });
  }

  // 5. Plotter Tier Rates
  const plotterContainer = document.getElementById('settingsPlotterContainer');
  if (plotterContainer) {
    plotterContainer.innerHTML = '';
    const pTierRates = currentPricing.plotterTierRates || DEFAULT_PRICING.plotterTierRates;
    const tiers = [
      { key: 'tier1', label: '1 ~ 24 Sheets Cost (3.50 SR / sheet)', val: pTierRates.tier1 },
      { key: 'tier2', label: '25 ~ 149 Sheets Cost (3.00 SR / sheet)', val: pTierRates.tier2 },
      { key: 'tier3', label: '150 ~ 500* Sheets Cost (2.50 SR / sheet)', val: pTierRates.tier3 }
    ];
    tiers.forEach(t => {
      plotterContainer.innerHTML += `
        <div class="form-group min-w-150" style="flex: 1;">
          <label>${t.label}</label>
          <input type="number" step="0.10" class="form-input plotter-tier-input" data-tier="${t.key}" value="${t.val.toFixed(2)}">
        </div>
      `;
    });
  }

  // 5.5. UV Rates & Process Settings
  const uvContainer = document.getElementById('settingsUvContainer');
  if (uvContainer) {
    uvContainer.innerHTML = '';
    const uvCfg = (currentPricing && currentPricing.uvConfig) ? currentPricing.uvConfig : DEFAULT_PRICING.uvConfig;
    uvContainer.innerHTML = `
      <div class="form-group min-w-150" style="flex: 1; border: 1px solid var(--border-light); padding: 10px; border-radius: var(--border-radius-sm);">
        <label style="color: #06b6d4; font-weight: 700;">Full Sheet Rate (SR / 1k sh)</label>
        <span style="font-size: 0.72rem; color: var(--text-muted); display: block; margin-bottom: 4px;">100x70 / 90x64 / 70x50 cm default</span>
        <input type="number" step="10" id="settingsUvFullSheet" class="form-input" value="${(uvCfg.fullSheetRate !== undefined ? uvCfg.fullSheetRate : 500.00).toFixed(2)}">
      </div>
      <div class="form-group min-w-150" style="flex: 1; border: 1px solid var(--border-light); padding: 10px; border-radius: var(--border-radius-sm);">
        <label style="color: #06b6d4; font-weight: 700;">Screen Setup (SR)</label>
        <span style="font-size: 0.72rem; color: var(--text-muted); display: block; margin-bottom: 4px;">Setup Screen Print Cost</span>
        <input type="number" step="5" id="settingsUvScreenSetup" class="form-input" value="${(uvCfg.screenSetup !== undefined ? uvCfg.screenSetup : 100.00).toFixed(2)}">
      </div>
      <div class="form-group min-w-150" style="flex: 1; border: 1px solid var(--border-light); padding: 10px; border-radius: var(--border-radius-sm);">
        <label style="color: #06b6d4; font-weight: 700;">Screen Film 85x60cm (SR)</label>
        <span style="font-size: 0.72rem; color: var(--text-muted); display: block; margin-bottom: 4px;">Film Positive Cost</span>
        <input type="number" step="5" id="settingsUvScreenFilm" class="form-input" value="${(uvCfg.screenFilm !== undefined ? uvCfg.screenFilm : 200.00).toFixed(2)}">
      </div>
      <div class="form-group min-w-150" style="flex: 1; border: 1px solid var(--border-light); padding: 10px; border-radius: var(--border-radius-sm);">
        <label style="color: #06b6d4; font-weight: 700;">Chemical (SR)</label>
        <span style="font-size: 0.72rem; color: var(--text-muted); display: block; margin-bottom: 4px;">Exposing Chemical Cost</span>
        <input type="number" step="5" id="settingsUvChemical" class="form-input" value="${(uvCfg.exposingChemical !== undefined ? uvCfg.exposingChemical : 50.00).toFixed(2)}">
      </div>
      <div class="form-group min-w-150" style="flex: 1; border: 1px solid var(--border-light); padding: 10px; border-radius: var(--border-radius-sm);">
        <label style="color: #06b6d4; font-weight: 700;">Default Area (cm)</label>
        <div style="display: flex; gap: 8px; margin-top: 4px;">
          <div style="flex: 1;">
            <span style="font-size: 0.72rem; color: var(--text-muted);">Def L</span>
            <input type="number" step="0.5" id="settingsUvDefL" class="form-input" value="${uvCfg.defaultL || 40}">
          </div>
          <div style="flex: 1;">
            <span style="font-size: 0.72rem; color: var(--text-muted);">Def H</span>
            <input type="number" step="0.5" id="settingsUvDefH" class="form-input" value="${uvCfg.defaultH || 25}">
          </div>
        </div>
      </div>
    `;
  }


  // 6. Fixed Services rates
  const foldingVal = (currentPricing.fixedRates && currentPricing.fixedRates.folding > 0) ? currentPricing.fixedRates.folding : 0.25;
  document.getElementById('rateFolding').value = foldingVal.toFixed(2);
  const pastingVal = (currentPricing.fixedRates && currentPricing.fixedRates.pasting > 0) ? currentPricing.fixedRates.pasting : 0.20;
  document.getElementById('ratePasting').value = pastingVal.toFixed(2);
  const ropeVal = (currentPricing.fixedRates && currentPricing.fixedRates.rope > 0) ? currentPricing.fixedRates.rope : 0.12;
  document.getElementById('rateRope').value = ropeVal.toFixed(2);
  const ribbonOnlyVal = currentPricing.fixedRates.bagRibbonOnly !== undefined ? currentPricing.fixedRates.bagRibbonOnly : 1.00;
  if (document.getElementById('rateBagRibbonOnly')) document.getElementById('rateBagRibbonOnly').value = ribbonOnlyVal.toFixed(2);
  const ribbonPrintVal = currentPricing.fixedRates.bagRibbonPrint !== undefined ? currentPricing.fixedRates.bagRibbonPrint : 2.00;
  if (document.getElementById('rateBagRibbonPrint')) document.getElementById('rateBagRibbonPrint').value = ribbonPrintVal.toFixed(2);
  const innerBoardSheetVal = currentPricing.fixedRates.bagInnerBoardSheet !== undefined ? currentPricing.fixedRates.bagInnerBoardSheet : 1.00;
  if (document.getElementById('rateBagInnerBoardSheet')) document.getElementById('rateBagInnerBoardSheet').value = innerBoardSheetVal.toFixed(2);
  const packingVal = (currentPricing.fixedRates && currentPricing.fixedRates.packing > 0 && currentPricing.fixedRates.packing !== 1.00) ? currentPricing.fixedRates.packing : 1.50;
  document.getElementById('ratePacking').value = packingVal.toFixed(2);
  const bcRateVal = currentPricing.fixedRates.businessCardPrint !== undefined ? currentPricing.fixedRates.businessCardPrint : 0.012;
  document.getElementById('rateBcPrint').value = bcRateVal.toFixed(3);
  const bcSheetRateVal = currentPricing.fixedRates.businessCardA3SheetPrice !== undefined ? currentPricing.fixedRates.businessCardA3SheetPrice : 0.75;
  document.getElementById('rateBcA3Sheet').value = bcSheetRateVal.toFixed(2);
  const bcPolarRateVal = currentPricing.fixedRates.businessCardPolarCutPrice !== undefined ? currentPricing.fixedRates.businessCardPolarCutPrice : 0.50;
  document.getElementById('rateBcPolarCut').value = bcPolarRateVal.toFixed(2);
  const dieCylinderRateVal = (currentPricing.fixedRates && currentPricing.fixedRates.dieCylinder > 0) ? currentPricing.fixedRates.dieCylinder : 0.25;
  document.getElementById('rateDieCylinder').value = dieCylinderRateVal.toFixed(2);
  const dieManualRateVal = (currentPricing.fixedRates && currentPricing.fixedRates.dieManual > 0) ? currentPricing.fixedRates.dieManual : 0.30;
  document.getElementById('rateDieManual').value = dieManualRateVal.toFixed(2);

  const clecheRateVal = currentPricing.fixedRates.clecheRatePerSqcm !== undefined ? currentPricing.fixedRates.clecheRatePerSqcm : 0.81;
  if (document.getElementById('rateCleche')) document.getElementById('rateCleche').value = clecheRateVal.toFixed(2);
  const foilGoldRateVal = currentPricing.fixedRates.goldFoilColorRate !== undefined ? currentPricing.fixedRates.goldFoilColorRate : 0.0015;
  if (document.getElementById('rateFoilGold')) document.getElementById('rateFoilGold').value = foilGoldRateVal.toFixed(4);
  const foilRainbowRateVal = currentPricing.fixedRates.rainbowFoilColorRate !== undefined ? currentPricing.fixedRates.rainbowFoilColorRate : 0.0038;
  if (document.getElementById('rateFoilRainbow')) document.getElementById('rateFoilRainbow').value = foilRainbowRateVal.toFixed(4);
  const foilImpressionRateVal = currentPricing.fixedRates.foilImpressionRate !== undefined ? currentPricing.fixedRates.foilImpressionRate : 0.25;
  if (document.getElementById('rateFoilImpression')) document.getElementById('rateFoilImpression').value = foilImpressionRateVal.toFixed(2);
  if (document.getElementById('foilImpressionRateInput')) document.getElementById('foilImpressionRateInput').value = foilImpressionRateVal.toFixed(2);

  // 6.5. T-Shirt & Cup Rates
  document.getElementById('rateTshirtLaserA3').value = currentPricing.tshirtLaserRates.A3.toFixed(2);
  document.getElementById('rateTshirtLaserA4').value = currentPricing.tshirtLaserRates.A4.toFixed(2);

  const tshirtClothBody = document.getElementById('settingsTshirtClothBody');
  if (tshirtClothBody) {
    tshirtClothBody.innerHTML = '';
    const clothTypes = [
      { id: 'cotton', label: 'Cotton / قطن' },
      { id: 'polyester', label: 'Polyester / بوليستر' },
      { id: 'linen', label: 'Linen / كتان' },
      { id: 'flannel', label: 'Flannel / فلانيل' },
      { id: 'silk', label: 'Silk / حرير' },
      { id: 'blends', label: 'Blends (polyester and cotton) / مخلوط' }
    ];
    const tshirtSizes = ['S', 'M', 'L', 'XL', 'XXL', 'XXXL'];

    clothTypes.forEach(cloth => {
      const tr = document.createElement('tr');
      tr.innerHTML = `<td><strong>${cloth.label}</strong></td>`;
      tshirtSizes.forEach(size => {
        const val = (currentPricing.tshirtClothSizeRates && currentPricing.tshirtClothSizeRates[cloth.id] && currentPricing.tshirtClothSizeRates[cloth.id][size]) || 0;
        tr.innerHTML += `
          <td>
            <input type="number" step="0.5" class="table-input tshirt-cloth-size-input" 
                   data-cloth="${cloth.id}" data-size="${size}" value="${val.toFixed(2)}">
          </td>`;
      });
      tshirtClothBody.appendChild(tr);
    });
  }

  document.getElementById('rateTshirtTransferA3').value = currentPricing.tshirtTransferRates.A3.toFixed(2);
  document.getElementById('rateTshirtTransferA4').value = currentPricing.tshirtTransferRates.A4.toFixed(2);
  document.getElementById('rateTshirtTransferA5').value = currentPricing.tshirtTransferRates.A5.toFixed(2);
  document.getElementById('rateTshirtTransferA6').value = currentPricing.tshirtTransferRates.A6.toFixed(2);

  document.getElementById('rateCupBase').value = currentPricing.cupBaseRate.toFixed(2);
  document.getElementById('rateCupTransferFull').value = currentPricing.cupTransferRates.FULL_PART.toFixed(2);
  document.getElementById('rateCupTransferSmall').value = currentPricing.cupTransferRates.SMALL.toFixed(2);

  // 7. Security Tab Credentials
  document.getElementById('adminSalesPassword').value = getSalesPassword();

  // Load SMS settings fields
  document.getElementById('smsOtpEnabled').checked = localStorage.getItem('sms_otp_enabled') !== 'false';
  document.getElementById('smsOtpProvider').value = localStorage.getItem('sms_otp_provider') || 'simulation';

  document.getElementById('twilioSid').value = localStorage.getItem('twilio_sid') || '';
  document.getElementById('twilioAuthToken').value = localStorage.getItem('twilio_auth_token') || '';
  document.getElementById('twilioFrom').value = localStorage.getItem('twilio_from') || '';

  document.getElementById('unifonicAppSid').value = localStorage.getItem('unifonic_app_sid') || '';
  document.getElementById('unifonicSender').value = localStorage.getItem('unifonic_sender') || '';

  document.getElementById('customSmsUrl').value = localStorage.getItem('custom_sms_url') || '';
  document.getElementById('customSmsMethod').value = localStorage.getItem('custom_sms_method') || 'GET';
  document.getElementById('customSmsHeaders').value = localStorage.getItem('custom_sms_headers') || '';
  document.getElementById('customSmsPayload').value = localStorage.getItem('custom_sms_payload') || '';

  updateSmsFieldsVisibility();

  // Load Email settings fields
  document.getElementById('emailOtpEnabled').checked = localStorage.getItem('email_otp_enabled') !== 'false';
  document.getElementById('emailOtpRecipient').value = localStorage.getItem('email_otp_recipient') || 'sypsalim@gmail.com';
  document.getElementById('emailOtpProvider').value = localStorage.getItem('email_otp_provider') || 'simulation';

  document.getElementById('web3formsAccessKey').value = localStorage.getItem('web3forms_access_key') || '';

  document.getElementById('emailjsServiceId').value = localStorage.getItem('emailjs_service_id') || '';
  document.getElementById('emailjsTemplateId').value = localStorage.getItem('emailjs_template_id') || '';
  document.getElementById('emailjsPublicKey').value = localStorage.getItem('emailjs_public_key') || '';

  document.getElementById('customEmailUrl').value = localStorage.getItem('custom_email_url') || '';
  document.getElementById('customEmailHeaders').value = localStorage.getItem('custom_email_headers') || '';
  document.getElementById('customEmailPayload').value = localStorage.getItem('custom_email_payload') || '';

  updateEmailFieldsVisibility();

  const securityMsg = document.getElementById('securityMsg');
  if (securityMsg) {
    securityMsg.innerText = '';
    securityMsg.className = 'security-feedback-msg';
  }
}

// --- SAVE SETTINGS FROM DRAWER ---
function saveSettingsFromDrawer() {
  // 1. GSM
  const gsmInputs = document.querySelectorAll('.paper-gsm-input');
  gsmInputs.forEach(input => {
    const gsm = input.getAttribute('data-gsm');
    const sz = input.getAttribute('data-size');
    currentPricing.paperGsmRates[gsm][sz] = parseFloat(input.value) || 0;
  });

  // 2. Sticker
  const stickerInputs = document.querySelectorAll('.sticker-input');
  stickerInputs.forEach(input => {
    const mat = input.getAttribute('data-mat');
    const col = input.getAttribute('data-col');
    const sz = input.getAttribute('data-size');
    currentPricing.stickerRates[mat][col][sz] = parseFloat(input.value) || 0;
  });

  // 3. Quantity Multipliers & Discount tiers
  const qtyMinInputs = document.querySelectorAll('.qty-tier-min');
  const qtyMaxInputs = document.querySelectorAll('.qty-tier-max');
  const qtyMultInputs = document.querySelectorAll('.qty-tier-mult');
  if (qtyMinInputs.length > 0) {
    const newQtyTiers = [];
    qtyMinInputs.forEach((input, index) => {
      const minVal = parseInt(input.value) || 0;
      const maxText = qtyMaxInputs[index].value.trim();
      const maxVal = maxText === '' ? Infinity : parseInt(maxText);
      const multVal = parseFloat(qtyMultInputs[index].value) || 1.0;
      newQtyTiers.push({ min: minVal, max: maxVal, multiplier: multVal });
    });
    newQtyTiers.sort((a, b) => a.min - b.min);
    currentPricing.quantityTiers = newQtyTiers;
  }

  const minInputs = document.querySelectorAll('.disc-min');
  const maxInputs = document.querySelectorAll('.disc-max');
  const valInputs = document.querySelectorAll('.disc-val');
  
  const newTiers = [];
  if (minInputs.length > 0) {
    minInputs.forEach((input, index) => {
      const minVal = parseInt(input.value) || 0;
      const maxText = maxInputs[index].value.trim();
      const maxVal = maxText === '' ? Infinity : parseInt(maxText);
      const discVal = parseFloat(valInputs[index].value) || 0;
      newTiers.push({ min: minVal, max: maxVal, discount: discVal });
    });
    // Sort tiers by min quantity
    newTiers.sort((a, b) => a.min - b.min);
  }
  currentPricing.discountTiers = newTiers;

  // 3.5. Profit Margin Tiers save
  const profitInputs = document.querySelectorAll('.profit-tier-input');
  if (profitInputs.length > 0) {
    if (!currentPricing.profitTiers) currentPricing.profitTiers = {};
    profitInputs.forEach(input => {
      const key = input.getAttribute('data-tier');
      currentPricing.profitTiers[key] = parseFloat(input.value) || 0;
    });
  }


  // 4. Lamination Rates
  const lamInputs = document.querySelectorAll('.lamination-rate-input');
  lamInputs.forEach(input => {
    const sz = input.getAttribute('data-size');
    currentPricing.laminationRates[sz] = parseFloat(input.value) || 0;
  });

  // 5. Plotter Tier Rates
  const plotterTierInputs = document.querySelectorAll('.plotter-tier-input');
  if (plotterTierInputs.length > 0) {
    if (!currentPricing.plotterTierRates) currentPricing.plotterTierRates = {};
    plotterTierInputs.forEach(input => {
      const tierKey = input.getAttribute('data-tier');
      currentPricing.plotterTierRates[tierKey] = parseFloat(input.value) || 0;
    });
  }

  // 5.5. UV Rates & Process Settings save
  if (!currentPricing.uvConfig) currentPricing.uvConfig = {};
  if (document.getElementById('settingsUvFullSheet')) {
    currentPricing.uvConfig.fullSheetRate = parseFloat(document.getElementById('settingsUvFullSheet').value) || 500.00;
  }
  if (document.getElementById('settingsUvScreenSetup')) {
    currentPricing.uvConfig.screenSetup = parseFloat(document.getElementById('settingsUvScreenSetup').value) || 100.00;
  }
  if (document.getElementById('settingsUvScreenFilm')) {
    currentPricing.uvConfig.screenFilm = parseFloat(document.getElementById('settingsUvScreenFilm').value) || 200.00;
  }
  if (document.getElementById('settingsUvChemical')) {
    currentPricing.uvConfig.exposingChemical = parseFloat(document.getElementById('settingsUvChemical').value) || 50.00;
  }
  if (document.getElementById('settingsUvDefL')) {
    currentPricing.uvConfig.defaultL = parseFloat(document.getElementById('settingsUvDefL').value) || 40;
  }
  if (document.getElementById('settingsUvDefH')) {
    currentPricing.uvConfig.defaultH = parseFloat(document.getElementById('settingsUvDefH').value) || 25;
  }

  // 6. Fixed Services rates
  currentPricing.fixedRates.folding = parseFloat(document.getElementById('rateFolding').value) || 0.25;
  currentPricing.fixedRates.pasting = parseFloat(document.getElementById('ratePasting').value) || 0.20;
  currentPricing.fixedRates.rope = parseFloat(document.getElementById('rateRope').value) || 0.12;
  if (document.getElementById('rateBagRibbonOnly')) currentPricing.fixedRates.bagRibbonOnly = parseFloat(document.getElementById('rateBagRibbonOnly').value) || 1.00;
  if (document.getElementById('rateBagRibbonPrint')) currentPricing.fixedRates.bagRibbonPrint = parseFloat(document.getElementById('rateBagRibbonPrint').value) || 2.00;
  if (document.getElementById('rateBagInnerBoardSheet')) currentPricing.fixedRates.bagInnerBoardSheet = parseFloat(document.getElementById('rateBagInnerBoardSheet').value) || 1.00;
  currentPricing.fixedRates.packing = parseFloat(document.getElementById('ratePacking').value) || 1.50;
  if (document.getElementById('packingRateInput')) {
    document.getElementById('packingRateInput').value = currentPricing.fixedRates.packing.toFixed(2);
  }
  const pText = document.getElementById('packingPriceText');
  if (pText) {
    pText.innerText = `${currentPricing.fixedRates.packing.toFixed(2)} SR / 100 pcs pack`;
  }
  currentPricing.fixedRates.businessCardPrint = parseFloat(document.getElementById('rateBcPrint').value) || 0.012;
  currentPricing.fixedRates.businessCardA3SheetPrice = parseFloat(document.getElementById('rateBcA3Sheet').value) || 0.75;
  currentPricing.fixedRates.businessCardPolarCutPrice = parseFloat(document.getElementById('rateBcPolarCut').value) || 0.50;
  currentPricing.fixedRates.dieCylinder = parseFloat(document.getElementById('rateDieCylinder').value) || 0.25;
  currentPricing.fixedRates.dieManual = parseFloat(document.getElementById('rateDieManual').value) || 0.30;
  if (document.getElementById('rateCleche')) currentPricing.fixedRates.clecheRatePerSqcm = parseFloat(document.getElementById('rateCleche').value) || 0.81;
  if (document.getElementById('rateFoilGold')) currentPricing.fixedRates.goldFoilColorRate = parseFloat(document.getElementById('rateFoilGold').value) || 0.0015;
  if (document.getElementById('rateFoilRainbow')) currentPricing.fixedRates.rainbowFoilColorRate = parseFloat(document.getElementById('rateFoilRainbow').value) || 0.0038;
  if (document.getElementById('rateFoilImpression')) currentPricing.fixedRates.foilImpressionRate = parseFloat(document.getElementById('rateFoilImpression').value) || 0.25;

  // 6.5. T-Shirt & Cup rates save
  currentPricing.tshirtLaserRates.A3 = parseFloat(document.getElementById('rateTshirtLaserA3').value) || 0;
  currentPricing.tshirtLaserRates.A4 = parseFloat(document.getElementById('rateTshirtLaserA4').value) || 0;

  const tshirtClothInputs = document.querySelectorAll('.tshirt-cloth-size-input');
  if (!currentPricing.tshirtClothSizeRates) {
    currentPricing.tshirtClothSizeRates = {};
  }
  tshirtClothInputs.forEach(input => {
    const cloth = input.getAttribute('data-cloth');
    const size = input.getAttribute('data-size');
    if (!currentPricing.tshirtClothSizeRates[cloth]) {
      currentPricing.tshirtClothSizeRates[cloth] = {};
    }
    currentPricing.tshirtClothSizeRates[cloth][size] = parseFloat(input.value) || 0;
  });

  currentPricing.tshirtTransferRates.A3 = parseFloat(document.getElementById('rateTshirtTransferA3').value) || 0;
  currentPricing.tshirtTransferRates.A4 = parseFloat(document.getElementById('rateTshirtTransferA4').value) || 0;
  currentPricing.tshirtTransferRates.A5 = parseFloat(document.getElementById('rateTshirtTransferA5').value) || 0;
  currentPricing.tshirtTransferRates.A6 = parseFloat(document.getElementById('rateTshirtTransferA6').value) || 0;

  currentPricing.cupBaseRate = parseFloat(document.getElementById('rateCupBase').value) || 0;
  currentPricing.cupTransferRates.FULL_PART = parseFloat(document.getElementById('rateCupTransferFull').value) || 0;
  currentPricing.cupTransferRates.SMALL = parseFloat(document.getElementById('rateCupTransferSmall').value) || 0;

  // 7. Security credentials update (if filled)
  const salesPass = document.getElementById('adminSalesPassword').value;
  const securityMsg = document.getElementById('securityMsg');

  if (salesPass) {
    localStorage.setItem('sales_password', salesPass);
  }

  // Save SMS Gateway configuration
  const smsOtpEnabled = document.getElementById('smsOtpEnabled');
  if (smsOtpEnabled) {
    localStorage.setItem('sms_otp_enabled', smsOtpEnabled.checked ? 'true' : 'false');
  }

  const smsOtpProvider = document.getElementById('smsOtpProvider');
  if (smsOtpProvider) {
    localStorage.setItem('sms_otp_provider', smsOtpProvider.value);
  }

  localStorage.setItem('twilio_sid', document.getElementById('twilioSid').value.trim());
  localStorage.setItem('twilio_auth_token', document.getElementById('twilioAuthToken').value.trim());
  localStorage.setItem('twilio_from', document.getElementById('twilioFrom').value.trim());

  localStorage.setItem('unifonic_app_sid', document.getElementById('unifonicAppSid').value.trim());
  localStorage.setItem('unifonic_sender', document.getElementById('unifonicSender').value.trim());

  localStorage.setItem('custom_sms_url', document.getElementById('customSmsUrl').value.trim());
  localStorage.setItem('custom_sms_method', document.getElementById('customSmsMethod').value);
  localStorage.setItem('custom_sms_headers', document.getElementById('customSmsHeaders').value.trim());
  localStorage.setItem('custom_sms_payload', document.getElementById('customSmsPayload').value.trim());

  // Save Email Gateway configuration
  const emailOtpEnabled = document.getElementById('emailOtpEnabled');
  if (emailOtpEnabled) {
    localStorage.setItem('email_otp_enabled', emailOtpEnabled.checked ? 'true' : 'false');
  }

  const emailOtpRecipient = document.getElementById('emailOtpRecipient');
  if (emailOtpRecipient) {
    localStorage.setItem('email_otp_recipient', emailOtpRecipient.value.trim());
  }

  const emailOtpProvider = document.getElementById('emailOtpProvider');
  if (emailOtpProvider) {
    localStorage.setItem('email_otp_provider', emailOtpProvider.value);
  }

  localStorage.setItem('web3forms_access_key', document.getElementById('web3formsAccessKey').value.trim());

  localStorage.setItem('emailjs_service_id', document.getElementById('emailjsServiceId').value.trim());
  localStorage.setItem('emailjs_template_id', document.getElementById('emailjsTemplateId').value.trim());
  localStorage.setItem('emailjs_public_key', document.getElementById('emailjsPublicKey').value.trim());

  localStorage.setItem('custom_email_url', document.getElementById('customEmailUrl').value.trim());
  localStorage.setItem('custom_email_headers', document.getElementById('customEmailHeaders').value.trim());
  localStorage.setItem('custom_email_payload', document.getElementById('customEmailPayload').value.trim());

  if (securityMsg) {
    securityMsg.innerText = 'Security credentials and gateway configurations saved successfully!';
    securityMsg.className = 'security-feedback-msg success';
  }

  // Save to storage
  savePricingToStorage();
  return true;
}

function syncMainScreenRateInputs() {
  const polarCutRateInput = document.getElementById('polarCuttingRateInput');
  if (polarCutRateInput && currentPricing.fixedRates) {
    polarCutRateInput.value = (currentPricing.fixedRates.businessCardPolarCutPrice !== undefined ? currentPricing.fixedRates.businessCardPolarCutPrice : 0.50).toFixed(2);
  }
  const dieCylinderRateInput = document.getElementById('dieCylinderRateInput');
  if (dieCylinderRateInput && currentPricing.fixedRates) {
    dieCylinderRateInput.value = (currentPricing.fixedRates.dieCylinder !== undefined ? currentPricing.fixedRates.dieCylinder : 0.25).toFixed(2);
  }
  const dieManualRateInput = document.getElementById('dieManualRateInput');
  if (dieManualRateInput && currentPricing.fixedRates) {
    dieManualRateInput.value = (currentPricing.fixedRates.dieManual !== undefined ? currentPricing.fixedRates.dieManual : 0.30).toFixed(2);
  }
  const foldingRateInput = document.getElementById('foldingRateInput');
  if (foldingRateInput && currentPricing.fixedRates) {
    foldingRateInput.value = (currentPricing.fixedRates.folding !== undefined ? currentPricing.fixedRates.folding : 0.25).toFixed(2);
  }
  const pastingRateInput = document.getElementById('pastingRateInput');
  if (pastingRateInput && currentPricing.fixedRates) {
    pastingRateInput.value = (currentPricing.fixedRates.pasting !== undefined ? currentPricing.fixedRates.pasting : 0.20).toFixed(2);
  }
  const packingRateInput = document.getElementById('packingRateInput');
  if (packingRateInput && currentPricing.fixedRates) {
    const pVal = (currentPricing.fixedRates.packing !== undefined && currentPricing.fixedRates.packing > 0 && currentPricing.fixedRates.packing !== 1.00) ? currentPricing.fixedRates.packing : 1.50;
    packingRateInput.value = pVal.toFixed(2);
    const packingPriceText = document.getElementById('packingPriceText');
    if (packingPriceText) {
      packingPriceText.innerText = `${pVal.toFixed(2)} SR / 100 pcs pack`;
    }
  }
  const dieBoardRateInput = document.getElementById('dieBoardRateInput');
  if (dieBoardRateInput && currentPricing.fixedRates) {
    dieBoardRateInput.value = (currentPricing.fixedRates.dieBoard !== undefined ? currentPricing.fixedRates.dieBoard : 150.00).toFixed(2);
  }
  const foilImpressionRateInput = document.getElementById('foilImpressionRateInput');
  if (foilImpressionRateInput && currentPricing.fixedRates) {
    const val = currentPricing.fixedRates.foilImpressionRate !== undefined ? currentPricing.fixedRates.foilImpressionRate : 0.25;
    foilImpressionRateInput.value = val.toFixed(2);
  }
  if (currentPricing.uvConfig) {
    const uvCfg = currentPricing.uvConfig;
    const fullSheetInput = document.getElementById('uvFullSheetCostInput');
    if (fullSheetInput) fullSheetInput.value = (uvCfg.fullSheetRate !== undefined ? uvCfg.fullSheetRate : 500.00).toFixed(2);
    const setupInput = document.getElementById('uvSetupCostInput');
    if (setupInput) setupInput.value = (uvCfg.screenSetup !== undefined ? uvCfg.screenSetup : 100.00).toFixed(2);
    const filmInput = document.getElementById('uvFilmCostInput');
    if (filmInput) filmInput.value = (uvCfg.screenFilm !== undefined ? uvCfg.screenFilm : 200.00).toFixed(2);
    const chemInput = document.getElementById('uvChemicalCostInput');
    if (chemInput) chemInput.value = (uvCfg.exposingChemical !== undefined ? uvCfg.exposingChemical : 50.00).toFixed(2);
    const uvLInput = document.getElementById('uvLength');
    if (uvLInput && !uvLInput.value) uvLInput.value = uvCfg.defaultL || 40;
    const uvHInput = document.getElementById('uvHeight');
    if (uvHInput && !uvHInput.value) uvHInput.value = uvCfg.defaultH || 25;
  }
  updateOffsetSheetPriceInputs();
}

// Set quick dimensions
function setQuickSize(w, h) {
  document.getElementById('itemWidth').value = w;
  document.getElementById('itemHeight').value = h;
  
  const bcModeCheckbox = document.getElementById('businessCardMode');
  if (bcModeCheckbox && currentJobType === 'paper') {
    if (w === 9 && h === 5.5) {
      bcModeCheckbox.checked = true;
      selectedGsm = '300'; // Default to 300 GSM for Business Cards
    } else {
      bcModeCheckbox.checked = false;
    }
  }
  calculateAndUpdate();
}

// --- ALGORITHMS & CALCULATIONS ---

// Return active sheet size dimension (cm) based on size ID & portrait toggle
function getSheetDimensions() {
  const sizeObj = DEFAULT_PAPER_SIZES.find(s => s.id === selectedPaperSizeId);
  if (!sizeObj) return { w: 70, h: 33, label: '70x33' };
  
  // Standard (Landscape default) vs Swapped (Portrait toggle)
  const baseW = sizeObj.w;
  const baseH = sizeObj.h;
  const alias = sizeObj.alias || `${baseW}x${baseH}`;

  if (isPortraitOrientation) {
    return { w: baseH, h: baseW, label: alias };
  } else {
    return { w: baseW, h: baseH, label: alias };
  }
}

// Evaluates layout options for a given parent sheet (S_W, S_H) and child item (i_w, i_h)
function calculateLayoutOptions(S_W, S_H, i_w, i_h, designSpace = 0) {
  // Option 1: Horizontal Layout (no rotation of item)
  const cols_H = designSpace > 0 ? Math.floor((S_W + designSpace) / (i_w + designSpace)) : Math.floor(S_W / i_w);
  const rows_H = designSpace > 0 ? Math.floor((S_H + designSpace) / (i_h + designSpace)) : Math.floor(S_H / i_h);
  const ups_H = Math.max(0, cols_H * rows_H);
  const area_H = ups_H * i_w * i_h;
  const totalSheetArea = S_W * S_H;
  const wastePercent_H = totalSheetArea > 0 ? ((totalSheetArea - area_H) / totalSheetArea) * 100 : 100;

  // Option 2: Vertical Layout (item is rotated 90 degrees)
  const cols_V = designSpace > 0 ? Math.floor((S_W + designSpace) / (i_h + designSpace)) : Math.floor(S_W / i_h);
  const rows_V = designSpace > 0 ? Math.floor((S_H + designSpace) / (i_w + designSpace)) : Math.floor(S_H / i_w);
  const ups_V = Math.max(0, cols_V * rows_V);
  const area_V = ups_V * i_w * i_h;
  const wastePercent_V = totalSheetArea > 0 ? ((totalSheetArea - area_V) / totalSheetArea) * 100 : 100;

  return {
    horizontal: {
      cols: cols_H,
      rows: rows_H,
      ups: ups_H,
      usedArea: area_H,
      wastageArea: totalSheetArea - area_H,
      wastagePercent: wastePercent_H,
      itemW: i_w,
      itemH: i_h
    },
    vertical: {
      cols: cols_V,
      rows: rows_V,
      ups: ups_V,
      usedArea: area_V,
      wastageArea: totalSheetArea - area_V,
      wastagePercent: wastePercent_V,
      itemW: i_h, // rotated placement dims
      itemH: i_w
    }
  };
}

// Keep track of previous BC mode state to detect toggle transitions
if (typeof window.bcModeWasActive === 'undefined') {
  window.bcModeWasActive = false;
}

// Main logic trigger to recalculate estimators
function calculateAndUpdate() {
  if (currentJobType === 'tshirt') {
    calculateTshirtCupAndUpdate();
    return;
  }
  const plotterCardEl = document.getElementById('plotterCardEl');
  const isBcMode = false;
  window.bcModeWasActive = false;
  if (plotterCardEl) {
    plotterCardEl.classList.remove('disabled');
  }

  // Render buttons b/c they change sizes or prices
  renderPaperSizeButtons();
  renderGsmButtons();

  const { w: S_W, h: S_H, label: sizeLabel } = getSheetDimensions();
  
  const i_w = parseFloat(document.getElementById('itemWidth').value) || 1;
  const i_h = parseFloat(document.getElementById('itemHeight').value) || 1;
  const inputQty = parseInt(document.getElementById('itemQty').value) || 1;
  let qty = inputQty;

  // Box Wall-Fold & Design Space Calculation:
  const boxHInput = document.getElementById('boxDepthH');
  const boxTInput = document.getElementById('wallThickness');
  const insideFoldLockInput = document.getElementById('insideFoldLock');
  const designSpaceInput = document.getElementById('designSpace');
  const isDoubleWall = document.getElementById('boxDoubleWall')?.checked || false;

  const boxH = boxHInput ? (parseFloat(boxHInput.value) || 0) : 0;
  const boxT = (isDoubleWall && boxTInput) ? (parseFloat(boxTInput.value) || 0) : 0;
  const insideFoldLock = (isDoubleWall && insideFoldLockInput) ? (parseFloat(insideFoldLockInput.value) || 0) : 0;
  const designSpace = designSpaceInput ? (parseFloat(designSpaceInput.value) || 0) : 0;

  let sideFold = 0;
  let flat_w = 0;
  let flat_h = 0;
  let isTwoPartBag = false;
  let fullBagW = 0;
  let fullBagH = 0;
  let partBagW = 0;
  let partBagH = 0;

  const isBagsMode = (currentPaperMode === 'bags');

  if (isBagsMode) {
    const bagL = i_w;
    const bagW = i_h;
    const bagH = boxH;
    sideFold = 1.5; // 1.5 cm side glue flap
    const bagFlapInputVal = parseFloat(document.getElementById('bagFlap')?.value);
    const defaultTopFold = (bagH <= 30 && bagL <= 30) ? 1.5 : 2.0;
    const topFold = (!isNaN(bagFlapInputVal) && bagFlapInputVal >= 0) ? bagFlapInputVal : defaultTopFold; // Bag Top Handle Flap

    const defaultBottomFold = Math.max(1.0, bagW - 2.0); // Default Bottom Flap = Gusset minus 2 cm
    const bagBottomFlapInput = document.getElementById('bagBottomFlap');
    const bagBottomFlapVal = parseFloat(bagBottomFlapInput?.value);
    const bottomFold = (!isNaN(bagBottomFlapVal) && bagBottomFlapVal >= 0) ? bagBottomFlapVal : defaultBottomFold;

    if (bagBottomFlapInput && !bagBottomFlapInput.value) {
      bagBottomFlapInput.placeholder = defaultBottomFold.toFixed(1);
    }

    fullBagW = sideFold + (2 * bagL) + (2 * bagW); // 1.5 cm Joint + 2*L + 2*W
    fullBagH = topFold + bagH + bottomFold; // Top fold + H + Bottom fold

    partBagW = sideFold + bagL + bagW; // 1.5 cm Joint + L + W
    partBagH = fullBagH;

    // Check if full bag fits on sheet in either orientation (landscape or portrait):
    const fullFitsLandscape = (fullBagW <= S_W && fullBagH <= S_H);
    const fullFitsPortrait = (fullBagW <= S_H && fullBagH <= S_W);
    const isFullBagFits = fullFitsLandscape || fullFitsPortrait;

    if (isFullBagFits) {
      isTwoPartBag = false;
      flat_w = fullBagW;
      flat_h = fullBagH;
    } else {
      isTwoPartBag = true;
      flat_w = partBagW;
      flat_h = partBagH;
    }
  } else {
    if (boxH > 0) {
      if (isDoubleWall) {
        sideFold = (2 * boxH) + boxT + insideFoldLock;
      } else {
        sideFold = boxH;
      }
    }
    flat_w = i_w + (2 * sideFold);
    flat_h = i_h + (2 * sideFold);
  }

  // Show/Hide Unfolded Box / Bag Open Size Notice in Section 3
  const boxFoldNotice = document.getElementById('boxFoldInfoNotice');
  if (boxFoldNotice) {
    if (isBagsMode) {
      boxFoldNotice.classList.remove('hidden');
      const defaultBottomFold = Math.max(1.0, i_h - 2.0);
      const bagBottomFlapVal = parseFloat(document.getElementById('bagBottomFlap')?.value);
      const bottomFoldVal = (!isNaN(bagBottomFlapVal) && bagBottomFlapVal >= 0) ? bagBottomFlapVal : defaultBottomFold;

      const bagFlapInputVal = parseFloat(document.getElementById('bagFlap')?.value);
      const defaultTopFold = (boxH <= 30 && i_w <= 30) ? 1.5 : 2.0;
      const topFoldVal = (!isNaN(bagFlapInputVal) && bagFlapInputVal >= 0) ? bagFlapInputVal : defaultTopFold;
      if (isTwoPartBag) {
        const partFits = (partBagW <= S_W && partBagH <= S_H) || (partBagW <= S_H && partBagH <= S_W);
        if (!partFits) {
          boxFoldNotice.innerHTML = `
            <div style="font-weight: 700; margin-bottom: 4px; color: #f43f5e;">
              ⚠️ Notice: Bag Part size (${partBagW.toFixed(1)} × ${partBagH.toFixed(1)} cm) exceeds Sheet Dimensions (${S_W} × ${S_H} cm) even when split into 2 parts!
            </div>
            <div style="font-size: 0.82rem; opacity: 0.9;">
              Full Bag Open Size: ${fullBagW.toFixed(1)} × ${fullBagH.toFixed(1)} cm | Part Size: ${partBagW.toFixed(1)} × ${partBagH.toFixed(1)} cm<br>
              <em>Tip: Try selecting a larger Paper Sheet (e.g. 100×70 cm).</em>
            </div>
          `;
        } else {
          boxFoldNotice.innerHTML = `
            <div style="font-weight: 700; margin-bottom: 4px; color: #eab308;">
              ⚠️ Oversized Bag Notice: Full Bag Size (${fullBagW.toFixed(1)} × ${fullBagH.toFixed(1)} cm) exceeds Sheet Dimensions (${S_W} × ${S_H} cm)!
            </div>
            <div style="font-size: 0.82rem; opacity: 0.9;">
              Bag requires <strong>2 PARTS (2 Sheets per bag)</strong> for printing.<br>
              Each Part Size: <strong>${partBagW.toFixed(1)} × ${partBagH.toFixed(1)} cm</strong> (Joint 1.5 cm + Length ${i_w} cm + Gusset ${i_h} cm | Top Flap ${topFoldVal.toFixed(1)} cm + Height ${boxH} cm + Bottom Flap ${bottomFoldVal.toFixed(1)} cm)<br>
              <em>Total parts required for ${qty} bags = ${qty * 2} parts.</em>
            </div>
          `;
        }
      } else {
        boxFoldNotice.innerHTML = `
          <div style="font-weight: 700; margin-bottom: 2px; color: var(--primary-gold-light);">
            🛍️ Bag Open Size: <strong>${flat_w.toFixed(1)} × ${flat_h.toFixed(1)} cm</strong> (Single Sheet)
          </div>
          <div style="font-size: 0.82rem; opacity: 0.9;">
            Formula: Left side 1.5 cm Bag Fold + 2×L (${(2*i_w).toFixed(1)}cm) + 2×Gusset (${(2*i_h).toFixed(1)}cm) | ${topFoldVal.toFixed(1)} cm Top Flap + ${boxH}cm Height + ${bottomFoldVal.toFixed(1)}cm Bottom Flap (Gusset ${i_h}cm - 2cm)
          </div>
        `;
      }
    } else if (boxH > 0 || designSpace > 0) {
      boxFoldNotice.classList.remove('hidden');
      const isExceeding = (flat_w > S_W || flat_h > S_H) && (flat_w > S_H || flat_h > S_W);
      let foldDesc = '';
      if (boxH > 0) {
        if (isDoubleWall) {
          foldDesc = `Fold Allowance per Side: <strong>${sideFold.toFixed(2)} cm</strong> (Height ${boxH}cm + Wall ${boxT}cm + Fold ${boxH}cm + Lock ${insideFoldLock.toFixed(1)}cm) [Double Wall / جدار مزدوج]`;
        } else {
          foldDesc = `Fold Allowance per Side: <strong>${sideFold.toFixed(2)} cm</strong> (Height ${boxH}cm) [Single Wall / جدار مفرد]`;
        }
      }
      const dsDesc = designSpace > 0 ? `Design Space Between Items: <strong>${designSpace.toFixed(2)} cm</strong>` : '';
      const notesArray = [foldDesc, dsDesc].filter(Boolean).join(' | ');

      if (isExceeding) {
        boxFoldNotice.innerHTML = `
          <div style="font-weight: 700; margin-bottom: 4px; color: #f43f5e;">
            ⚠️ Notice: Required Unfolded Size (${flat_w.toFixed(2)} × ${flat_h.toFixed(2)} cm) exceeds Sheet Dimensions (${S_W} × ${S_H} cm)!
          </div>
          <div style="font-size: 0.82rem; opacity: 0.9;">
            ${notesArray}<br>
            <em>Tip: Try selecting a larger Paper Sheet (e.g. 100×70 cm).</em>
          </div>
        `;
      } else {
        boxFoldNotice.innerHTML = `
          <div style="font-weight: 700; margin-bottom: 2px; color: var(--primary-gold-light);">
            📐 Unfolded Flat Size: ${flat_w.toFixed(2)} × ${flat_h.toFixed(2)} cm ${designSpace > 0 ? `(+${designSpace.toFixed(2)} cm space between items)` : ''}
          </div>
          <div style="font-size: 0.82rem; opacity: 0.9;">
            ${notesArray}
          </div>
        `;
      }
    } else {
      boxFoldNotice.classList.add('hidden');
    }
  }


  // 1. Calculate Layout Options based on the true unfolded flat box dimensions & design space
  const layout = calculateLayoutOptions(S_W, S_H, flat_w, flat_h, designSpace);
  
  // Decide which is the best layout (the one with max ups, or lowest wastage)
  let bestDirection = 'horizontal';
  if (layout.vertical.ups > layout.horizontal.ups) {
    bestDirection = 'vertical';
  } else if (layout.vertical.ups === layout.horizontal.ups) {
    // If equal, prefer the one with cleaner spacing or just default horizontal
    bestDirection = 'horizontal';
  }

  // If user clicked comparison table and forced an option, respect it
  const activeDirection = userForcedOrientation || bestDirection;
  const activeLayout = layout[activeDirection];

  // 2. Compute Sheets Needed & Total Pieces
  const ups = activeLayout.ups;
  window.lastCalculatedUps = ups;

  let baseSheetsNeeded = 0;
  let totalPieces = 0;
  let totalBags = 0;

  if (currentQtyMode === 'sheets') {
    // User directly inputs how many sheets of this size they are printing
    baseSheetsNeeded = inputQty > 0 ? inputQty : 1;
    if (isBagsMode && isTwoPartBag) {
      const totalParts = baseSheetsNeeded * ups;
      totalBags = Math.floor(totalParts / 2);
      totalPieces = totalBags;
    } else {
      totalPieces = baseSheetsNeeded * ups;
    }
  } else {
    // User specifies desired finished pieces/bags
    const itemsToCalculate = (isBagsMode && isTwoPartBag) ? (inputQty * 2) : inputQty;
    baseSheetsNeeded = ups > 0 ? Math.ceil(itemsToCalculate / ups) : 0;
    if (isBagsMode && isTwoPartBag) {
      totalBags = inputQty;
      totalPieces = inputQty;
    } else {
      totalPieces = baseSheetsNeeded * ups;
    }
  }

  // Update qty to effective finished pieces count for all post-press operations
  qty = (isBagsMode && isTwoPartBag) ? totalBags : totalPieces;

  // Live notice under Quantity input in Section 3
  const qtyPiecesNotice = document.getElementById('qtyPiecesNotice');
  if (qtyPiecesNotice) {
    if (currentQtyMode === 'sheets') {
      const bagNote = (isBagsMode && isTwoPartBag) ? ` (${totalBags.toLocaleString()} bags [2 parts/bag])` : '';
      qtyPiecesNotice.innerHTML = `Yield: <strong>${totalPieces.toLocaleString()} pcs</strong>${bagNote} <span style="font-weight:400;opacity:0.85;">(${ups} Ups × ${baseSheetsNeeded} sheets)</span>`;
    } else {
      const bagNote = (isBagsMode && isTwoPartBag) ? ` (${inputQty * 2} parts)` : '';
      qtyPiecesNotice.innerHTML = `Requires: <strong>${baseSheetsNeeded} sheets</strong> <span style="font-weight:400;opacity:0.85;">(${inputQty.toLocaleString()} pcs${bagNote} ÷ ${ups} Ups)</span>`;
    }
  }

  // Rule for Offset Print & Bags: Add extra setup sheets per job
  // 100x70, 90x64, 50x70 cm => +120 extra sheets
  // 50x35 cm => +50 extra sheets
  let extraSheets = 0;
  if ((currentPaperMode === 'offset' || currentPaperMode === 'bags') && baseSheetsNeeded > 0) {
    if (['size_100_70', 'size_90_64', 'size_50_70'].includes(selectedPaperSizeId)) {
      extraSheets = 120;
    } else if (selectedPaperSizeId === 'size_50_35') {
      extraSheets = 50;
    }
  }
  const sheetsNeeded = baseSheetsNeeded > 0 ? (baseSheetsNeeded + extraSheets) : 0;
  
  const totalSheetArea = S_W * S_H;
  const wasteArea = activeLayout.wastageArea;
  const wastePercent = activeLayout.wastagePercent;

  // 3. Render SVG Layout
  renderLayoutSvg(S_W, S_H, activeLayout, activeDirection, i_w, i_h, sideFold, designSpace);

  // 4. Render Stats
  if (isBagsMode && isTwoPartBag) {
    document.getElementById('valUps').innerText = ups > 0 ? `${ups} Part${ups > 1 ? 's' : ''}/sheet` : '0';
  } else {
    document.getElementById('valUps').innerText = ups;
  }

  if (extraSheets > 0) {
    const partNote = (isBagsMode && isTwoPartBag) ? ` (${qty * 2} parts: 2 parts/bag)` : '';
    document.getElementById('valSheetsNeeded').innerHTML = `${sheetsNeeded} <span style="font-size: 0.72rem; color: var(--primary-gold-light); display: block;">(${baseSheetsNeeded}${partNote} + ${extraSheets} extra)</span>`;
  } else {
    if (isBagsMode && isTwoPartBag) {
      document.getElementById('valSheetsNeeded').innerHTML = `${sheetsNeeded} <span style="font-size: 0.72rem; color: var(--primary-gold-light); display: block;">(${baseSheetsNeeded} sheets: 2 parts/bag)</span>`;
    } else {
      document.getElementById('valSheetsNeeded').innerText = sheetsNeeded;
    }
  }
  document.getElementById('valWastagePercent').innerText = wastePercent.toFixed(1) + '%';
  document.getElementById('valWastageArea').innerHTML = wasteArea.toFixed(1) + ' <small>cm²</small>';
  document.getElementById('layoutDirectionLabel').innerText = 
    activeDirection === 'horizontal' ? 'Horizontal Setup (Original)' : 'Vertical Setup (Rotated)';

  // Total Pieces Produced Calculation & Display
  const totalPiecesElem = document.getElementById('valTotalPieces');
  const totalPiecesFormulaElem = document.getElementById('valTotalPiecesFormula');
  if (totalPiecesElem && totalPiecesFormulaElem) {
    if (ups <= 0 || baseSheetsNeeded <= 0) {
      totalPiecesElem.innerHTML = `0 <span class="unit">pcs</span>`;
      totalPiecesFormulaElem.innerText = `0 sheets × 0 ups = 0 pcs`;
    } else if (isBagsMode && isTwoPartBag) {
      const netParts = baseSheetsNeeded * ups;
      const netBags = totalBags;
      const grossParts = sheetsNeeded * ups;
      const grossBags = Math.floor(grossParts / 2);

      let extraBadge = '';
      if (extraSheets > 0) {
        extraBadge = ` <span class="badge-extra">+${(extraSheets * ups).toLocaleString()} setup parts</span>`;
      }
      totalPiecesElem.innerHTML = `${netBags.toLocaleString()} <span class="unit">Bags</span> <small style="font-size:0.8rem;color:#cbd5e1;font-weight:400;">(${netParts.toLocaleString()} parts)</small>${extraBadge}`;

      if (extraSheets > 0) {
        totalPiecesFormulaElem.innerText = `${ups} Ups × ${baseSheetsNeeded.toLocaleString()} sheets = ${netParts.toLocaleString()} parts (2 parts/bag = ${netBags.toLocaleString()} bags) | Total run: ${grossBags.toLocaleString()} bags`;
      } else {
        totalPiecesFormulaElem.innerText = `${ups} Ups × ${baseSheetsNeeded.toLocaleString()} sheets = ${netParts.toLocaleString()} parts ÷ 2 = ${netBags.toLocaleString()} bags`;
      }
    } else {
      const netPieces = totalPieces;
      const grossPieces = sheetsNeeded * ups;

      let extraBadge = '';
      if (extraSheets > 0) {
        extraBadge = ` <span class="badge-extra">+${(extraSheets * ups).toLocaleString()} in ${extraSheets} setup sheets</span>`;
      }
      totalPiecesElem.innerHTML = `${netPieces.toLocaleString()} <span class="unit">pcs</span>${extraBadge}`;

      if (extraSheets > 0) {
        totalPiecesFormulaElem.innerText = `${ups} Ups × ${baseSheetsNeeded.toLocaleString()} sheets = ${netPieces.toLocaleString()} pcs (Total run: ${sheetsNeeded.toLocaleString()} sheets = ${grossPieces.toLocaleString()} pcs)`;
      } else {
        totalPiecesFormulaElem.innerText = `${ups} Ups × ${baseSheetsNeeded.toLocaleString()} sheets = ${netPieces.toLocaleString()} pcs`;
      }
    }
  }

  // Update Bag Top Free Space Banner at the bottom of the layout preview
  const bagFreeSpaceBanner = document.getElementById('bagFreeSpaceBanner');
  if (bagFreeSpaceBanner) {
    if (currentPaperMode === 'bags' && activeLayout && activeLayout.rows > 0) {
      const itemFlatH = activeLayout.itemH;
      const totalLayoutHCm = activeLayout.rows * itemFlatH + (activeLayout.rows - 1) * designSpace;
      const bottomGripperMarginCm = 1.0;
      let topFreeSpaceCm = 0;
      if (S_H >= (totalLayoutHCm + bottomGripperMarginCm)) {
        topFreeSpaceCm = S_H - totalLayoutHCm - bottomGripperMarginCm;
      } else if (S_H >= totalLayoutHCm) {
        topFreeSpaceCm = S_H - totalLayoutHCm;
      }
      
      if (topFreeSpaceCm > 0.1) {
        bagFreeSpaceBanner.style.display = 'flex';
        const freeArea = S_W * topFreeSpaceCm;
        const valFreeElem = document.getElementById('valBagTopFreeSpace');
        const dimFreeElem = document.getElementById('valBagTopFreeSpaceDim');
        if (valFreeElem) valFreeElem.innerText = `${topFreeSpaceCm.toFixed(1)} cm`;
        if (dimFreeElem) dimFreeElem.innerText = `(Sheet Wastage: ${S_W} × ${topFreeSpaceCm.toFixed(1)} cm = ${freeArea.toFixed(1)} cm²)`;
      } else {
        bagFreeSpaceBanner.style.display = 'none';
      }
    } else {
      bagFreeSpaceBanner.style.display = 'none';
    }
  }

  // 5. Render Comparison Table

  renderComparisonTable(layout, bestDirection, activeDirection);

  // 6. Base cost calculation
  let baseSheetPrice = 0;
  let jobName = "";
  let specName = "";

  if (currentJobType === 'paper') {
    if (isBcMode && selectedGsm === '300') {
      baseSheetPrice = currentPricing.fixedRates.businessCardA3SheetPrice !== undefined ? currentPricing.fixedRates.businessCardA3SheetPrice : 0.75;
      jobName = `Business Card (${selectedGsm} GSM)`;
      specName = `BC ${selectedGsm} GSM`;
    } else if (currentPaperMode === 'offset') {
      const gsmRates = (typeof currentPricing !== 'undefined' && currentPricing && currentPricing.paperGsmRates && currentPricing.paperGsmRates[selectedGsm])
        ? currentPricing.paperGsmRates[selectedGsm]
        : ((typeof DEFAULT_PRICING !== 'undefined' && DEFAULT_PRICING.paperGsmRates && DEFAULT_PRICING.paperGsmRates[selectedGsm]) || {});

      if (selectedPaperSizeId === 'size_100_70') {
        const val = document.getElementById('offsetCost100_70')?.value;
        baseSheetPrice = (val !== undefined && val !== '') ? parseFloat(val) : (gsmRates['100x70'] || 1.81);
      } else if (selectedPaperSizeId === 'size_90_64') {
        const val = document.getElementById('offsetCost90_64')?.value;
        baseSheetPrice = (val !== undefined && val !== '') ? parseFloat(val) : (gsmRates['90x64'] || 1.65);
      } else if (selectedPaperSizeId === 'size_50_70') {
        const val = document.getElementById('offsetCost50_70')?.value;
        baseSheetPrice = (val !== undefined && val !== '') ? parseFloat(val) : (gsmRates['50x70'] || 0.95);
      } else if (selectedPaperSizeId === 'size_50_35') {
        const val = document.getElementById('offsetCost50_70')?.value;
        const fullVal = (val !== undefined && val !== '') ? parseFloat(val) : (gsmRates['50x70'] || 0.95);
        baseSheetPrice = fullVal / 2;
      } else {
        baseSheetPrice = gsmRates[sizeLabel] || 1.00;
      }
      jobName = `Offset Paper (${selectedGsm} GSM)`;
      specName = `Offset ${selectedGsm} GSM`;
    } else {
      // Digital Paper Mode
      baseSheetPrice = currentPricing.paperGsmRates[selectedGsm][sizeLabel] || 0;
      jobName = `Digital Paper (${selectedGsm} GSM)`;
      specName = `Digital ${selectedGsm} GSM`;
    }
  } else {
    // Sticker Job
    const mat = document.getElementById('stickerType').value;
    const col = document.getElementById('stickerColors').value;
    baseSheetPrice = currentPricing.stickerRates[mat][col][sizeLabel] || 0;
    
    // Human readable names
    const matNames = { paper: 'Paper Sticker', pvc_white: 'PVC White Sticker', pvc_transparent: 'PVC Transparent Sticker' };
    const colNames = { cymk: 'CYMK (4 Color)', cymk_white: 'CYMK+White (5 Color)' };
    
    jobName = `${matNames[mat] || mat} - ${colNames[col] || col}`;
    specName = matNames[mat] || mat;
  }

  let baseCostTotal = 0;
  let a3SheetCostTotal = 0;
  let bcPrintCostTotal = 0;

  if (isBcMode) {
    a3SheetCostTotal = sheetsNeeded * baseSheetPrice;
    const bcRate = currentPricing.fixedRates.businessCardPrint !== undefined ? currentPricing.fixedRates.businessCardPrint : 0.012;
    bcPrintCostTotal = qty * bcRate;
    baseCostTotal = a3SheetCostTotal + bcPrintCostTotal;
  } else {
    baseCostTotal = sheetsNeeded * baseSheetPrice;
  }

  // Calculate back side print cost
  const optBackSide = document.getElementById('backSidePrint') && document.getElementById('backSidePrint').checked && currentJobType === 'paper';
  let backSideCost = 0;
  if (optBackSide) {
    if (isBcMode) {
      const bcRate = currentPricing.fixedRates.businessCardPrint !== undefined ? currentPricing.fixedRates.businessCardPrint : 0.012;
      backSideCost = qty * bcRate;
    } else {
      const backSideRate = currentPricing.paperGsmRates[selectedGsm]['backSide'] || 0;
      backSideCost = sheetsNeeded * backSideRate;
    }
  }

  // 7. Extras calculations
  const optLamination = document.getElementById('extraLamination').checked;
  const optPlotter = document.getElementById('extraPlotter').checked;
  const optFolding = document.getElementById('extraFolding').checked;
  const optPasting = document.getElementById('extraPasting').checked;
  const optHandleRope = document.getElementById('extraHandleRope').checked;
  const optPacking = document.getElementById('extraPacking').checked;

  // Check size-specific availability for extras
  const lamRate = currentPricing.laminationRates[sizeLabel] || 0;

  // Plotter Cut rate based on ordered quantity tier
  function getPlotterRate(quantity) {
    const pTier = (currentPricing && currentPricing.plotterTierRates) ? currentPricing.plotterTierRates : DEFAULT_PRICING.plotterTierRates;
    if (quantity >= 150) {
      return pTier.tier3 !== undefined ? pTier.tier3 : 2.50;
    } else if (quantity >= 25) {
      return pTier.tier2 !== undefined ? pTier.tier2 : 3.00;
    } else {
      return pTier.tier1 !== undefined ? pTier.tier1 : 3.50;
    }
  }

  const plotterRate = getPlotterRate(qty);
  const plotterTierName = qty >= 150 ? 'Qty 150+' : (qty >= 25 ? 'Qty 25-149' : 'Qty 1-24');

  // Update label text dynamically
  document.getElementById('laminationPriceText').innerText = 
    lamRate > 0 ? `${lamRate.toFixed(2)} SR / sheet` : 'Not available';
  document.getElementById('plotterPriceText').innerText = 
    `${plotterRate.toFixed(2)} SR / sheet (${plotterTierName})`;

  // Lamination & Plotter apply per sheet
  const optLaminationBothSides = document.getElementById('laminationBothSides') && document.getElementById('laminationBothSides').checked;
  const lamMultiplier = optLaminationBothSides ? 2 : 1;
  const lamCost = optLamination && lamRate > 0 ? sheetsNeeded * lamRate * lamMultiplier : 0;
  const plotterCost = optPlotter && plotterRate > 0 ? sheetsNeeded * plotterRate : 0;

  // Folding & Pasting apply per piece
  const foldingRateInput = document.getElementById('foldingRateInput');
  const defaultFoldingRate = (currentPricing && currentPricing.fixedRates && currentPricing.fixedRates.folding !== undefined) ? currentPricing.fixedRates.folding : 0.25;
  const foldingRate = foldingRateInput && parseFloat(foldingRateInput.value) >= 0 ? parseFloat(foldingRateInput.value) : defaultFoldingRate;
  const foldingCost = optFolding ? qty * foldingRate : 0;

  const pastingRateInput = document.getElementById('pastingRateInput');
  const defaultPastingRate = (currentPricing && currentPricing.fixedRates && currentPricing.fixedRates.pasting !== undefined) ? currentPricing.fixedRates.pasting : 0.20;
  const pastingRate = pastingRateInput && parseFloat(pastingRateInput.value) >= 0 ? parseFloat(pastingRateInput.value) : defaultPastingRate;
  const pastingCost = optPasting ? qty * pastingRate : 0;

  // Update dynamic price text in UI cards
  const foldingPriceText = document.getElementById('foldingPriceText');
  if (foldingPriceText) {
    foldingPriceText.innerText = `${foldingRate.toFixed(2)} SR / piece`;
  }
  const pastingPriceText = document.getElementById('pastingPriceText');
  if (pastingPriceText) {
    pastingPriceText.innerText = `${pastingRate.toFixed(2)} SR / piece`;
  }

  // Handle Rope applies per piece (bag)
  const ropeCost = optHandleRope ? qty * currentPricing.fixedRates.rope : 0;

  // Bag Ribbon Option calculations
  const optBagRibbonOnly = document.getElementById('extraBagRibbonOnly') && document.getElementById('extraBagRibbonOnly').checked;
  const optBagRibbonPrint = document.getElementById('extraBagRibbonPrint') && document.getElementById('extraBagRibbonPrint').checked;

  const ribbonOnlyRate = (currentPricing.fixedRates && currentPricing.fixedRates.bagRibbonOnly !== undefined) ? currentPricing.fixedRates.bagRibbonOnly : 1.00;
  const ribbonPrintRate = (currentPricing.fixedRates && currentPricing.fixedRates.bagRibbonPrint !== undefined) ? currentPricing.fixedRates.bagRibbonPrint : 2.00;

  const ribbonOnlyCost = optBagRibbonOnly ? qty * ribbonOnlyRate : 0;
  const effectivePrintQty = Math.max(10, qty);
  const ribbonPrintCost = optBagRibbonPrint ? effectivePrintQty * ribbonPrintRate : 0;

  // Packing cost: 1.00 SR per 100 pieces (or packet)
  const packets = Math.ceil(qty / 100);
  const packingRateInput = document.getElementById('packingRateInput');
  const defaultPackingRate = (currentPricing && currentPricing.fixedRates && currentPricing.fixedRates.packing > 0 && currentPricing.fixedRates.packing !== 1.00) ? currentPricing.fixedRates.packing : 1.50;
  const packingRate = (packingRateInput && parseFloat(packingRateInput.value) >= 0 && packingRateInput.value !== '') ? parseFloat(packingRateInput.value) : defaultPackingRate;
  const packingCost = optPacking ? packets * packingRate : 0;

  // Update dynamic price text in UI cards
  const packingPriceText = document.getElementById('packingPriceText');
  if (packingPriceText) {
    packingPriceText.innerText = `${packingRate.toFixed(2)} SR / 100 pcs pack`;
  }

  // 8. Discount Tier Matching (based on sheetsNeeded instead of pieces qty, or qty > 1700 for business cards)
  let discountPercent = 0;
  if (isBcMode && qty > 1700) {
    discountPercent = 5;
  } else if (currentPricing.discountTiers && currentPricing.discountTiers.length > 0) {
    const sortedTiers = [...currentPricing.discountTiers].sort((a, b) => a.min - b.min);
    for (let i = 0; i < sortedTiers.length; i++) {
      const tier = sortedTiers[i];
      const nextTier = sortedTiers[i + 1];
      const tierMax = (tier.max === Infinity || tier.max === null || tier.max === undefined) ? Infinity : tier.max;
      
      if (sheetsNeeded >= tier.min) {
        if (sheetsNeeded <= tierMax || !nextTier || sheetsNeeded < nextTier.min) {
          discountPercent = tier.discount;
        }
      }
    }
  }

  // Apply discount to the print + paper base cost only (including back side)
  const discountVal = ((baseCostTotal + backSideCost) * discountPercent) / 100;
  const discountedBaseCost = (baseCostTotal + backSideCost) - discountVal;

  // Polar Cutting option: per 100 Pcs packet tiering
  // Less than 300 Qty -> 8.50 SR / packet
  // 300 - 500 Qty -> 6.50 SR / packet
  // More than 500 Qty -> 4.50 SR / packet
  const optPolarCutting = document.getElementById('extraPolarCutting') && document.getElementById('extraPolarCutting').checked;
  const polarPackets = Math.ceil(qty / 100);
  
  let polarTierRate = 8.50;
  if (qty > 500) {
    polarTierRate = 4.50;
  } else if (qty >= 300) {
    polarTierRate = 6.50;
  } else {
    polarTierRate = 8.50;
  }

  const polarRateInput = document.getElementById('polarCuttingRateInput');
  const polarCuttingRate = polarRateInput && parseFloat(polarRateInput.value) > 0 ? parseFloat(polarRateInput.value) : polarTierRate;
  const polarCuttingCost = optPolarCutting ? polarPackets * polarCuttingRate : 0;

  // Update Polar Cutting dynamic text in UI
  const polarCuttingPriceText = document.getElementById('polarCuttingPriceText');
  if (polarCuttingPriceText) {
    polarCuttingPriceText.innerText = `${polarCuttingRate.toFixed(2)} SR / 100 pcs pack`;
  }

  // Die Cutting options
  const optDieCylinder = document.getElementById('extraDieCylinder') && document.getElementById('extraDieCylinder').checked;
  const defaultDieCylinderRate = (currentPricing && currentPricing.fixedRates && currentPricing.fixedRates.dieCylinder !== undefined) ? currentPricing.fixedRates.dieCylinder : 0.25;
  const dieCylinderRate = (document.getElementById('dieCylinderRateInput')?.value !== '' && !isNaN(parseFloat(document.getElementById('dieCylinderRateInput')?.value))) ? parseFloat(document.getElementById('dieCylinderRateInput').value) : defaultDieCylinderRate;
  const dieCylinderCost = optDieCylinder ? sheetsNeeded * dieCylinderRate : 0;

  const dieCylinderPriceText = document.getElementById('dieCylinderPriceText');
  if (dieCylinderPriceText) {
    dieCylinderPriceText.innerText = `${dieCylinderRate.toFixed(2)} SR / sheet`;
  }

  const optDieManual = document.getElementById('extraDieManual') && document.getElementById('extraDieManual').checked;
  const defaultDieManualRate = (currentPricing && currentPricing.fixedRates && currentPricing.fixedRates.dieManual !== undefined) ? currentPricing.fixedRates.dieManual : 0.30;
  const dieManualRate = (document.getElementById('dieManualRateInput')?.value !== '' && !isNaN(parseFloat(document.getElementById('dieManualRateInput')?.value))) ? parseFloat(document.getElementById('dieManualRateInput').value) : defaultDieManualRate;
  const dieManualCost = optDieManual ? sheetsNeeded * dieManualRate : 0;

  const dieManualPriceText = document.getElementById('dieManualPriceText');
  if (dieManualPriceText) {
    dieManualPriceText.innerText = `${dieManualRate.toFixed(2)} SR / sheet`;
  }

  // Die Board option
  const optDieBoard = document.getElementById('extraDieBoard') && document.getElementById('extraDieBoard').checked;
  const dieBoardDetailsRow = document.getElementById('dieBoardDetailsRow');
  if (dieBoardDetailsRow) {
    if (optDieBoard) {
      dieBoardDetailsRow.classList.remove('hidden');
    } else {
      dieBoardDetailsRow.classList.add('hidden');
    }
  }

  const dieBoardParts = optDieBoard ? (parseInt(document.getElementById('dieBoardPartsInput').value) || 1) : 0;
  const dieBoardRate = optDieBoard ? (parseFloat(document.getElementById('dieBoardRateInput').value) || 150.00) : 150.00;
  const dieBoardCost = optDieBoard ? (dieBoardParts * dieBoardRate) : 0;

  const dieBoardNotice = document.getElementById('dieBoardNotice');
  if (dieBoardNotice && optDieBoard) {
    dieBoardNotice.innerHTML = `<strong>Total Die Board Cost:</strong> ${dieBoardCost.toFixed(2)} SR (${dieBoardParts} part${dieBoardParts > 1 ? 's' : ''} @ ${dieBoardRate.toFixed(2)} SR/part)`;
  }

  const dieBoardPriceText = document.getElementById('dieBoardPriceText');
  if (dieBoardPriceText) {
    dieBoardPriceText.innerText = optDieBoard ? `${dieBoardCost.toFixed(2)} SR (${dieBoardParts} part${dieBoardParts > 1 ? 's' : ''} @ ${dieBoardRate.toFixed(2)} SR)` : `Full size die board: ${dieBoardRate.toFixed(2)} SR per part`;
  }

  // Offset Print option
  const optOffsetPrint = document.getElementById('extraOffsetPrint') && document.getElementById('extraOffsetPrint').checked;
  const offsetPrintDetailsRow = document.getElementById('offsetPrintDetailsRow');
  if (offsetPrintDetailsRow) {
    if (optOffsetPrint) {
      offsetPrintDetailsRow.classList.remove('hidden');
    } else {
      offsetPrintDetailsRow.classList.add('hidden');
    }
  }

  const defaultSetupRate = getOffsetSetupCostForSize(selectedPaperSizeId);
  const offsetSetupRate = optOffsetPrint ? (parseFloat(document.getElementById('offsetSetupRateInput')?.value) || defaultSetupRate) : defaultSetupRate;
  const isBacksideOffset = optOffsetPrint && (document.getElementById('offsetBacksidePrint')?.checked || document.getElementById('backSidePrint')?.checked);

  let offsetFrontCost = 0;
  let offsetBacksideCost = 0;
  let offsetTotalCost = 0;
  let thousandUnits = 0;
  let frontTierRate = 300.00;

  if (optOffsetPrint) {
    thousandUnits = Math.max(1, Math.ceil(qty / 1000));
    
    // Front run rate tier based on quantity
    if (qty > 5000) {
      frontTierRate = 175.00;
    } else if (qty > 2500) {
      frontTierRate = 200.00;
    } else if (qty > 500) {
      frontTierRate = 250.00;
    } else {
      frontTierRate = 300.00;
    }

    offsetFrontCost = thousandUnits * frontTierRate;
    offsetBacksideCost = isBacksideOffset ? (thousandUnits * 150.00) : 0;
    offsetTotalCost = offsetSetupRate + offsetFrontCost + offsetBacksideCost;
  }

  const offsetNotice = document.getElementById('offsetPrintNotice');
  if (offsetNotice && optOffsetPrint) {
    offsetNotice.innerHTML = `<strong>Total Offset Cost:</strong> ${offsetTotalCost.toFixed(2)} SR (Setup: ${offsetSetupRate.toFixed(2)} SR + Front Run: ${offsetFrontCost.toFixed(2)} SR [${thousandUnits}k @ ${frontTierRate.toFixed(2)} SR/1k]${isBacksideOffset ? ` + Backside: ${offsetBacksideCost.toFixed(2)} SR [${thousandUnits}k @ 150.00 SR/1k]` : ''})`;
  }

  const offsetPrintPriceText = document.getElementById('offsetPrintPriceText');
  if (offsetPrintPriceText) {
    offsetPrintPriceText.innerText = optOffsetPrint 
      ? `${offsetTotalCost.toFixed(2)} SR (Setup ${offsetSetupRate.toFixed(2)} SR + Run ${offsetFrontCost.toFixed(2)} SR${isBacksideOffset ? ' + Backside' : ''})`
      : `Setup ${offsetSetupRate.toFixed(2)} SR + Tier Run Rate`;
  }

  // Plastic Window option
  const optPlastic = document.getElementById('extraPlastic') && document.getElementById('extraPlastic').checked;
  const plasticDetailsRow = document.getElementById('plasticDetailsRow');
  if (plasticDetailsRow) {
    if (optPlastic) {
      plasticDetailsRow.classList.remove('hidden');
    } else {
      plasticDetailsRow.classList.add('hidden');
    }
  }

  let plasticMatCost = 0;
  let plasticDiecutCost = 0;
  let plasticTotalCost = 0;
  let plasticUps = 0;
  let plasticSheets = 0;
  let micronRate = 1.38;
  let diecutSummaryDetail = '';

  if (optPlastic) {
    const p_l = parseFloat(document.getElementById('plasticLength').value) || 1;
    const p_w = parseFloat(document.getElementById('plasticWidth').value) || 1;
    
    const micronSelect = document.getElementById('plasticMicron');
    if (micronSelect && micronSelect.selectedOptions && micronSelect.selectedOptions[0]) {
      micronRate = parseFloat(micronSelect.selectedOptions[0].getAttribute('data-rate')) || 1.38;
    }

    // Toggle Die Cut vs Polar Cut UI input groups
    const plasticCutType = document.getElementById('plasticCutType')?.value || 'die';
    const dieSetupGroup = document.getElementById('plasticDieSetupGroup');
    const dieRunGroup = document.getElementById('plasticDieRunGroup');
    const polarGroup = document.getElementById('plasticPolarGroup');

    if (plasticCutType === 'polar') {
      if (dieSetupGroup) dieSetupGroup.classList.add('hidden');
      if (dieRunGroup) dieRunGroup.classList.add('hidden');
      if (polarGroup) polarGroup.classList.remove('hidden');
    } else {
      if (dieSetupGroup) dieSetupGroup.classList.remove('hidden');
      if (dieRunGroup) dieRunGroup.classList.remove('hidden');
      if (polarGroup) polarGroup.classList.add('hidden');
    }

    // Determine plastic window quantity (defaults to main item quantity if empty)
    const userPlasticQty = parseFloat(document.getElementById('plasticQtyInput')?.value);
    const plasticQty = (!isNaN(userPlasticQty) && userPlasticQty > 0) ? userPlasticQty : qty;

    // Calculate Plastic UPS on 100x70 cm Sheet (testing horizontal vs vertical rotation)
    const cols_A = Math.floor(100 / p_l);
    const rows_A = Math.floor(70 / p_w);
    const ups_A = cols_A * rows_A;

    const cols_B = Math.floor(100 / p_w);
    const rows_B = Math.floor(70 / p_l);
    const ups_B = cols_B * rows_B;

    plasticUps = Math.max(ups_A, ups_B, 1);
    const plasticBestDir = ups_A >= ups_B ? 'Horizontal (100x70)' : 'Vertical Rotated (100x70)';
    const activeCols = ups_A >= ups_B ? cols_A : cols_B;
    const activeRows = ups_A >= ups_B ? rows_A : rows_B;

    plasticSheets = Math.ceil(plasticQty / plasticUps);
    plasticMatCost = plasticSheets * micronRate;

    let diecutDetailNotice = '';

    if (plasticCutType === 'polar') {
      // Polar Cut: per 25-sheet batches based on total (Vertical Cuts + Horizontal Cuts)
      const vertCuts = Math.max(1, activeCols);
      const horizCuts = Math.max(1, activeRows);
      const totalCutsPerPack = vertCuts + horizCuts;
      const packs25 = Math.ceil(plasticSheets / 25);
      const polarCutRate = parseFloat(document.getElementById('plasticPolarCutRate')?.value) || 0.25;

      plasticDiecutCost = packs25 * totalCutsPerPack * polarCutRate;
      diecutDetailNotice = `<strong>Polar Cut Cost (${polarCutRate.toFixed(2)} SR/cut):</strong> ${packs25} packs (25 sheets/pack) × ${totalCutsPerPack} cuts (${vertCuts} Vert + ${horizCuts} Horiz) = <strong>${plasticDiecutCost.toFixed(2)} SR</strong>`;
      diecutSummaryDetail = `Polar Cut ${plasticDiecutCost.toFixed(2)} SR (${packs25} packs × ${totalCutsPerPack} cuts)`;
    } else {
      // Die Cut: 150.00 SR Setup + 250.00 SR per 1000 Pcs
      const plasticSetupCost = parseFloat(document.getElementById('plasticDieSetupRate')?.value) || 150.00;
      const diecutRatePerThousand = parseFloat(document.getElementById('plasticDiecutRate')?.value) || 250.00;
      const diecutRunCost = (plasticQty / 1000) * diecutRatePerThousand;

      plasticDiecutCost = plasticSetupCost + diecutRunCost;
      diecutDetailNotice = `<strong>Die Cut Cost:</strong> Setup (${plasticSetupCost.toFixed(2)} SR) + Run (${plasticQty} pcs / 1000 @ ${diecutRatePerThousand.toFixed(2)} SR = ${diecutRunCost.toFixed(2)} SR) = <strong>${plasticDiecutCost.toFixed(2)} SR</strong>`;
      diecutSummaryDetail = `Die Cut ${plasticDiecutCost.toFixed(2)} SR (Setup ${plasticSetupCost.toFixed(2)} SR + Run ${diecutRunCost.toFixed(2)} SR)`;
    }

    plasticTotalCost = plasticMatCost + plasticDiecutCost;

    const calcNotice = document.getElementById('plasticCalcNotice');
    if (calcNotice) {
      calcNotice.innerHTML = `
        <strong>Plastic Sheet Yield (100x70 cm):</strong> <span style="color: var(--accent-green); font-weight: 700;">${plasticUps} UPS</span> (${plasticBestDir})<br>
        <strong>Window Qty:</strong> ${plasticQty} pcs | <strong>Sheets Needed:</strong> ${plasticSheets} sheets | <strong>Material (${micronRate.toFixed(2)} SR):</strong> ${plasticMatCost.toFixed(2)} SR<br>
        ${diecutDetailNotice}
      `;
    }

    const plasticSummaryText = document.getElementById('plasticSummaryText');
    if (plasticSummaryText) {
      plasticSummaryText.innerText = `${plasticTotalCost.toFixed(2)} SR (${plasticQty} pcs - ${plasticSheets} sheets @ ${micronRate.toFixed(2)} SR + ${diecutSummaryDetail})`;
    }
  }

  // Gold Foil Stamping Option
  const optGoldFoil = document.getElementById('extraGoldFoil') && document.getElementById('extraGoldFoil').checked;
  const goldFoilDetailsRow = document.getElementById('goldFoilDetailsRow');
  if (goldFoilDetailsRow) {
    if (optGoldFoil) {
      goldFoilDetailsRow.classList.remove('hidden');
    } else {
      goldFoilDetailsRow.classList.add('hidden');
    }
  }

  let foilL = 10;
  let foilH = 10;
  let clecheArea = 100;
  let clecheRate = (currentPricing.fixedRates && currentPricing.fixedRates.clecheRatePerSqcm !== undefined) ? currentPricing.fixedRates.clecheRatePerSqcm : 0.81;
  let clecheCost = 0;
  let filmL = 11.5;
  let filmH = 11.5;
  let filmArea = 132.25;
  let foilColorRate = selectedFoilColor === 'rainbow' ? 
    ((currentPricing.fixedRates && currentPricing.fixedRates.rainbowFoilColorRate !== undefined) ? currentPricing.fixedRates.rainbowFoilColorRate : 0.0038) : 
    ((currentPricing.fixedRates && currentPricing.fixedRates.goldFoilColorRate !== undefined) ? currentPricing.fixedRates.goldFoilColorRate : 0.0015);
  let foilImpressionRate = (currentPricing.fixedRates && currentPricing.fixedRates.foilImpressionRate !== undefined) ? currentPricing.fixedRates.foilImpressionRate : 0.25;
  let foilUnitMatCost = 0;
  let foilTotalMatCost = 0;
  let foilImpressionCost = 0;
  let goldFoilTotalCost = 0;

  if (optGoldFoil) {
    const rawL = parseFloat(document.getElementById('foilLength')?.value);
    const rawH = parseFloat(document.getElementById('foilHeight')?.value);
    const rawImp = parseFloat(document.getElementById('foilImpressionRateInput')?.value);
    foilL = (!isNaN(rawL) && rawL > 0) ? rawL : 10;
    foilH = (!isNaN(rawH) && rawH > 0) ? rawH : 10;
    if (!isNaN(rawImp) && rawImp >= 0) foilImpressionRate = rawImp;

    clecheArea = foilL * foilH;
    clecheCost = clecheArea * clecheRate;

    const extraMargin = (currentPricing.fixedRates && currentPricing.fixedRates.foilMargin !== undefined) ? currentPricing.fixedRates.foilMargin : 1.5;
    filmL = foilL + extraMargin;
    filmH = foilH + extraMargin;
    filmArea = filmL * filmH;

    foilUnitMatCost = filmArea * foilColorRate;
    foilTotalMatCost = qty * foilUnitMatCost;
    foilImpressionCost = sheetsNeeded * foilImpressionRate;
    goldFoilTotalCost = clecheCost + foilTotalMatCost + foilImpressionCost;

    const foilClecheResultCol = document.getElementById('foilClecheResultCol');
    if (foilClecheResultCol) {
      foilClecheResultCol.innerText = `${clecheArea.toFixed(2)} SQCM = ${clecheCost.toFixed(2)} SR`;
    }

    const colorLabelUpper = selectedFoilColor.toUpperCase();
    const goldFoilCalcNotice = document.getElementById('goldFoilCalcNotice');
    if (goldFoilCalcNotice) {
      goldFoilCalcNotice.innerHTML = `
        <div style="font-weight: 700; color: var(--primary-gold-light); margin-bottom: 4px;">
          ★ ${colorLabelUpper} FOIL STAMPING BREAKDOWN / تفاصيل احتساب البصمة:
        </div>
        <strong>1. Cleche Making Cost (${clecheRate.toFixed(2)} SR/cm²):</strong> ${foilL} × ${foilH} cm = <strong>${clecheArea.toFixed(2)} SQCM</strong> → <strong>${clecheCost.toFixed(2)} SR</strong><br>
        <strong>2. Foil Film Area (+${extraMargin} cm margin):</strong> (${foilL} + ${extraMargin}) × (${foilH} + ${extraMargin}) = ${filmL.toFixed(2)} × ${filmH.toFixed(2)} cm = <strong>${filmArea.toFixed(2)} SQCM</strong><br>
        <strong>3. Unit Material Cost (${colorLabelUpper}):</strong> ${foilColorRate} SR × ${filmArea.toFixed(2)} SQCM = <strong>${foilUnitMatCost.toFixed(6)} SR / pc</strong><br>
        <strong>4. Total Material Cost (${qty} pcs):</strong> ${qty} × ${foilUnitMatCost.toFixed(6)} SR = <strong>${foilTotalMatCost.toFixed(2)} SR</strong><br>
        <strong>5. Stamping Impression Cost (${sheetsNeeded} sheets):</strong> ${sheetsNeeded} × ${foilImpressionRate.toFixed(2)} SR/sheet = <strong>${foilImpressionCost.toFixed(2)} SR</strong><br>
        <div style="margin-top: 6px; padding-top: 4px; border-top: 1px dashed rgba(212, 175, 55, 0.4); font-weight: 700; color: var(--accent-emerald);">
          Total Gold Foil Cost: ${clecheCost.toFixed(2)} SR (Cleche) + ${foilTotalMatCost.toFixed(2)} SR (Film Material) + ${foilImpressionCost.toFixed(2)} SR (Impression) = ${goldFoilTotalCost.toFixed(2)} SR
        </div>
      `;
    }

    const goldFoilSummaryText = document.getElementById('goldFoilSummaryText');
    if (goldFoilSummaryText) {
      goldFoilSummaryText.innerText = `${goldFoilTotalCost.toFixed(2)} SR (${colorLabelUpper} - Cleche: ${clecheCost.toFixed(2)} SR + Film: ${foilTotalMatCost.toFixed(2)} SR + Impression: ${foilImpressionCost.toFixed(2)} SR)`;
    }
  }

  // UV COST Option
  const optUvCost = document.getElementById('extraUvCost') && document.getElementById('extraUvCost').checked;
  const uvCostDetailsRow = document.getElementById('uvCostDetailsRow');
  if (uvCostDetailsRow) {
    if (optUvCost) {
      uvCostDetailsRow.classList.remove('hidden');
    } else {
      uvCostDetailsRow.classList.add('hidden');
    }
  }

  let uvCost = 0;
  let uvL = 40;
  let uvH = 25;
  let uvArea = 1000;
  let uvFullSheetCost = 500.00;
  let uvSetupCost = 100.00;
  let uvFilmCost = 200.00;
  let uvChemicalCost = 50.00;
  let uvProcessCost = 350.00;
  let uvPrintCost = 0;
  let uvRatePer1000 = 71.43;

  if (optUvCost) {
    const rawUvL = parseFloat(document.getElementById('uvLength')?.value);
    const rawUvH = parseFloat(document.getElementById('uvHeight')?.value);
    const rawFullSheet = parseFloat(document.getElementById('uvFullSheetCostInput')?.value);
    const rawSetup = parseFloat(document.getElementById('uvSetupCostInput')?.value);
    const rawFilm = parseFloat(document.getElementById('uvFilmCostInput')?.value);
    const rawChemical = parseFloat(document.getElementById('uvChemicalCostInput')?.value);

    uvL = (!isNaN(rawUvL) && rawUvL > 0) ? rawUvL : ((currentPricing.uvConfig && currentPricing.uvConfig.defaultL) || 40);
    uvH = (!isNaN(rawUvH) && rawUvH > 0) ? rawUvH : ((currentPricing.uvConfig && currentPricing.uvConfig.defaultH) || 25);
    uvFullSheetCost = (!isNaN(rawFullSheet) && rawFullSheet >= 0) ? rawFullSheet : ((currentPricing.uvConfig && currentPricing.uvConfig.fullSheetRate !== undefined) ? currentPricing.uvConfig.fullSheetRate : 500.00);
    uvSetupCost = (!isNaN(rawSetup) && rawSetup >= 0) ? rawSetup : ((currentPricing.uvConfig && currentPricing.uvConfig.screenSetup !== undefined) ? currentPricing.uvConfig.screenSetup : 100.00);
    uvFilmCost = (!isNaN(rawFilm) && rawFilm >= 0) ? rawFilm : ((currentPricing.uvConfig && currentPricing.uvConfig.screenFilm !== undefined) ? currentPricing.uvConfig.screenFilm : 200.00);
    uvChemicalCost = (!isNaN(rawChemical) && rawChemical >= 0) ? rawChemical : ((currentPricing.uvConfig && currentPricing.uvConfig.exposingChemical !== undefined) ? currentPricing.uvConfig.exposingChemical : 50.00);

    uvProcessCost = uvSetupCost + uvFilmCost + uvChemicalCost;
    uvArea = uvL * uvH;

    // Used default paper 100x70 / 90x64 / 70x50 cm paper same: standard 100x70 full sheet area = 7,000 cm²
    const fullSheetArea = 7000;
    const areaRatio = Math.min(1, uvArea / fullSheetArea);
    const sheetDivisions = uvArea > 0 ? (fullSheetArea / uvArea) : 1;
    // 500.00 SR divided by how many parts area divides into full sheet (or multiplied by area ratio)
    uvRatePer1000 = uvFullSheetCost * areaRatio;

    const uvAreaResultCol = document.getElementById('uvAreaResultCol');
    if (uvAreaResultCol) {
      uvAreaResultCol.innerHTML = `<strong>${uvArea.toFixed(1)} cm²</strong> → <strong>${uvRatePer1000.toFixed(2)} SR</strong>/1k<br><span style="font-size:0.75rem; opacity:0.85;">(1/${sheetDivisions.toFixed(1)} sheet • ${(areaRatio * 100).toFixed(1)}%)</span>`;
    }

    const uvProcessResultCol = document.getElementById('uvProcessResultCol');
    if (uvProcessResultCol) {
      uvProcessResultCol.innerText = `${uvProcessCost.toFixed(2)} SR`;
    }

    if (sheetsNeeded > 0) {
      // Proportional to sheets with a 1,000-sheet minimum run charge
      const effectiveSheets = Math.max(1000, sheetsNeeded);
      uvPrintCost = (effectiveSheets / 1000) * uvRatePer1000;
      uvCost = uvProcessCost + uvPrintCost;

      const isMinApplied = sheetsNeeded < 1000;
      const uvNotice = document.getElementById('uvCostCalcNotice');
      if (uvNotice) {
        uvNotice.innerHTML = `
          <div style="font-weight: 700; color: #06b6d4; margin-bottom: 6px;">
            ✨ UV SPOT VARNISH BREAKDOWN / تفاصيل احتساب ورنيش يو في:
          </div>
          <strong>1. Fixed Process Costs / تكاليف التجهيز الثابتة:</strong> Setup Screen (${uvSetupCost.toFixed(2)} SR) + Screen Film (${uvFilmCost.toFixed(2)} SR) + Exposing Chemical (${uvChemicalCost.toFixed(2)} SR) = <strong>${uvProcessCost.toFixed(2)} SR</strong><br>
          <strong>2. UV Used Area / مساحة ورنيش يو في:</strong> ${uvL} × ${uvH} cm = <strong>${uvArea.toFixed(2)} cm² (SQCM)</strong> (Default Full Sheet 100×70 = 7,000 cm² → <strong>${(areaRatio * 100).toFixed(1)}%</strong> of full sheet)<br>
          <strong>3. UV Print Rate per 1,000 Sheets / تكلفة الطباعة لكل 1000 فرخ:</strong> ${uvFullSheetCost.toFixed(2)} SR ÷ ${sheetDivisions.toFixed(2)} parts = <strong>${uvRatePer1000.toFixed(2)} SR</strong> / 1,000 sheets (${(uvRatePer1000 / 1000).toFixed(4)} SR/sheet)<br>
          <strong>4. Print Run Cost / تكلفة الطباعة للكمية:</strong> ${sheetsNeeded} sheets ${isMinApplied ? `(min 1,000 sheets charged: ${effectiveSheets} sh)` : `(${effectiveSheets} sheets)`} = <strong>${uvPrintCost.toFixed(2)} SR</strong><br>
          <div style="margin-top: 6px; padding-top: 5px; border-top: 1px dashed rgba(6, 182, 212, 0.4); font-weight: 700; color: var(--accent-emerald);">
            Total UV Cost: Fixed Process (${uvProcessCost.toFixed(2)} SR) + Print Run (${uvPrintCost.toFixed(2)} SR) = ${uvCost.toFixed(2)} SR
          </div>
        `;
      }

      const uvSummaryText = document.getElementById('uvCostSummaryText');
      if (uvSummaryText) {
        uvSummaryText.innerText = `${uvCost.toFixed(2)} SR (${uvL}×${uvH} cm - Process: ${uvProcessCost.toFixed(2)} SR + Run: ${uvPrintCost.toFixed(2)} SR [${sheetsNeeded} sh])`;
      }
    } else {
      const uvSummaryText = document.getElementById('uvCostSummaryText');
      if (uvSummaryText) {
        uvSummaryText.innerText = `UV Spot Varnish (${uvL}×${uvH} cm - Process: ${uvProcessCost.toFixed(2)} SR + ${uvRatePer1000.toFixed(2)} SR/1k sh)`;
      }
    }
  } else {
    const uvSummaryText = document.getElementById('uvCostSummaryText');
    if (uvSummaryText) {
      uvSummaryText.innerText = 'UV Spot Varnish by Area (100x70 sheet @ 500 SR/1k + Process Setup 350 SR)';
    }
  }

  // Pre-Press Setup: Design Charge & Color Charge
  const optDesign = document.getElementById('extraDesignCharge') && document.getElementById('extraDesignCharge').checked;
  const designCost = optDesign ? (parseFloat(document.getElementById('designChargeInput').value) || 0) : 0;
  const designSummaryText = document.getElementById('designChargeSummaryText');
  if (designSummaryText) {
    designSummaryText.innerText = optDesign ? `${designCost.toFixed(2)} SR` : 'Manual input';
  }

  const optColor = document.getElementById('extraColorCharge') && document.getElementById('extraColorCharge').checked;
  const colorDetailsRow = document.getElementById('colorChargeDetailsRow');
  if (colorDetailsRow) {
    if (optColor) {
      colorDetailsRow.classList.remove('hidden');
    } else {
      colorDetailsRow.classList.add('hidden');
    }
  }

  const colorCount = optColor ? (parseInt(document.getElementById('colorCountInput').value) || 1) : 0;
  const colorRate = optColor ? (parseFloat(document.getElementById('colorRateInput').value) || 0) : 0;
  const colorCost = optColor ? (colorCount * colorRate) : 0;

  const colorNotice = document.getElementById('colorChargeNotice');
  if (colorNotice && optColor) {
    colorNotice.innerHTML = `<strong>Total Plate Charge:</strong> ${colorCost.toFixed(2)} SR (${colorCount} plates/colors @ ${colorRate.toFixed(2)} SR/plate)`;
  }
  const colorSummaryText = document.getElementById('colorChargeSummaryText');
  if (colorSummaryText) {
    colorSummaryText.innerText = optColor ? `${colorCost.toFixed(2)} SR (${colorCount} colors @ ${colorRate.toFixed(2)} SR)` : 'Specify color count & plate price per color';
  }


  // Bag Inner Board (250 GSM) Calculation (Only for Bags Mode)
  let bagInnerBoardTotalCost = 0;
  let bagInnerBoardUps = 0;
  let bagInnerBoardSheets = 0;
  let bagInnerBoardUnitCost = 0;
  let bagInnerBoardCols = 0;
  let bagInnerBoardRows = 0;
  let bagInnerBoardSheetL = 100;
  let bagInnerBoardSheetW = 70;
  let bagInnerBoardPieceL = 25;
  let bagInnerBoardPieceW = 15;
  let bagInnerBoardRotated = false;

  const optBagInnerBoard = isBagsMode && document.getElementById('enableBagInnerBoard') && document.getElementById('enableBagInnerBoard').checked;
  const bagInnerBoardBody = document.getElementById('bagInnerBoardBody');
  if (bagInnerBoardBody) {
    bagInnerBoardBody.style.opacity = (isBagsMode && document.getElementById('enableBagInnerBoard')?.checked) ? '1' : '0.45';
    bagInnerBoardBody.style.pointerEvents = (isBagsMode && document.getElementById('enableBagInnerBoard')?.checked) ? 'auto' : 'none';
  }

  if (isBagsMode) {
    // 1. Determine sheet dimensions
    const presetVal = document.getElementById('bagInnerBoardSheetPreset')?.value || '100x70';
    if (presetVal === '100x70') {
      bagInnerBoardSheetL = 100;
      bagInnerBoardSheetW = 70;
    } else if (presetVal === '90x64') {
      bagInnerBoardSheetL = 90;
      bagInnerBoardSheetW = 64;
    } else if (presetVal === '70x50') {
      bagInnerBoardSheetL = 70;
      bagInnerBoardSheetW = 50;
    } else {
      bagInnerBoardSheetL = parseFloat(document.getElementById('bagInnerBoardSheetL')?.value) || 100;
      bagInnerBoardSheetW = parseFloat(document.getElementById('bagInnerBoardSheetW')?.value) || 70;
    }

    // 2. Determine piece dimensions
    bagInnerBoardPieceL = parseFloat(document.getElementById('bagInnerBoardLength')?.value) || 25;
    bagInnerBoardPieceW = parseFloat(document.getElementById('bagInnerBoardWidth')?.value) || 15;

    // 3. Sheet cost (default 1.00 SR per 250 GSM sheet)
    const sheetCostInput = document.getElementById('bagInnerBoardSheetCost');
    const sheetCost = sheetCostInput && parseFloat(sheetCostInput.value) >= 0 
      ? parseFloat(sheetCostInput.value) 
      : (currentPricing.fixedRates.bagInnerBoardSheet || 1.00);

    // 4. Quantity of inner boards (matches finished bags qty unless custom overridden)
    const userInnerQty = parseFloat(document.getElementById('bagInnerBoardQty')?.value);
    const innerBoardQty = (!isNaN(userInnerQty) && userInnerQty > 0) ? userInnerQty : qty;

    // 5. Calculate UPS (Direction A vs Rotated Direction B)
    const cols_A = Math.floor(bagInnerBoardSheetL / bagInnerBoardPieceL);
    const rows_A = Math.floor(bagInnerBoardSheetW / bagInnerBoardPieceW);
    const ups_A = cols_A * rows_A;

    const cols_B = Math.floor(bagInnerBoardSheetL / bagInnerBoardPieceW);
    const rows_B = Math.floor(bagInnerBoardSheetW / bagInnerBoardPieceL);
    const ups_B = cols_B * rows_B;

    if (ups_A >= ups_B) {
      bagInnerBoardUps = Math.max(1, ups_A);
      bagInnerBoardCols = cols_A;
      bagInnerBoardRows = rows_A;
      bagInnerBoardRotated = false;
    } else {
      bagInnerBoardUps = Math.max(1, ups_B);
      bagInnerBoardCols = cols_B;
      bagInnerBoardRows = rows_B;
      bagInnerBoardRotated = true;
    }

    // Cost per bag piece = Sheet Cost / UPS (e.g. 1.00 / 16 = 0.0625 SR)
    bagInnerBoardUnitCost = bagInnerBoardUps > 0 ? (sheetCost / bagInnerBoardUps) : 0;
    bagInnerBoardSheets = bagInnerBoardUps > 0 ? Math.ceil(innerBoardQty / bagInnerBoardUps) : 0;
    bagInnerBoardTotalCost = optBagInnerBoard ? (innerBoardQty * bagInnerBoardUnitCost) : 0;

    // Update UI elements in Section
    const upsBadge = document.getElementById('bagInnerBoardUpsBadge');
    if (upsBadge) {
      upsBadge.innerText = `${bagInnerBoardUps} UPS (${bagInnerBoardCols} × ${bagInnerBoardRows})`;
    }

    const formulaText = document.getElementById('bagInnerBoardFormulaText');
    if (formulaText) {
      const activeColDim = bagInnerBoardRotated ? bagInnerBoardPieceW : bagInnerBoardPieceL;
      const activeRowDim = bagInnerBoardRotated ? bagInnerBoardPieceL : bagInnerBoardPieceW;
      formulaText.innerText = `${bagInnerBoardSheetL} ÷ ${activeColDim} = ${bagInnerBoardCols} cols | ${bagInnerBoardSheetW} ÷ ${activeRowDim} = ${bagInnerBoardRows} rows`;
    }

    const unitCostText = document.getElementById('bagInnerBoardUnitCostText');
    if (unitCostText) {
      unitCostText.innerHTML = `${bagInnerBoardUnitCost.toFixed(4)} SR <span style="font-size: 0.78rem; font-weight: 500; color: var(--text-muted);">/ bag</span>`;
    }

    const sheetCostDisp = document.getElementById('bagInnerBoardSheetCostDisplay');
    if (sheetCostDisp) {
      sheetCostDisp.innerText = `${sheetCost.toFixed(2)} SR / sheet (${bagInnerBoardSheetL}×${bagInnerBoardSheetW})`;
    }

    const sheetsNeededDisp = document.getElementById('bagInnerBoardSheetsNeededDisplay');
    if (sheetsNeededDisp) {
      sheetsNeededDisp.innerText = `${bagInnerBoardSheets} sheets (${innerBoardQty} pcs)`;
    }

    const totalCostDisp = document.getElementById('bagInnerBoardTotalCostDisplay');
    if (totalCostDisp) {
      totalCostDisp.innerText = `${bagInnerBoardTotalCost.toFixed(2)} SR`;
    }

    renderBagInnerBoardSvg(bagInnerBoardSheetL, bagInnerBoardSheetW, bagInnerBoardPieceL, bagInnerBoardPieceW, bagInnerBoardCols, bagInnerBoardRows, bagInnerBoardRotated);
  }

  // Base total invoice cost before profit
  const rawTotalCost = discountedBaseCost + polarCuttingCost + dieCylinderCost + dieManualCost + dieBoardCost + offsetTotalCost + designCost + colorCost + lamCost + plotterCost + foldingCost + pastingCost + ropeCost + ribbonOnlyCost + ribbonPrintCost + packingCost + plasticTotalCost + goldFoilTotalCost + uvCost + bagInnerBoardTotalCost;

  // Add Quantity-Based Profit Margin
  function getProfitPercent(quantity) {
    const pTiers = (currentPricing && currentPricing.profitTiers) ? currentPricing.profitTiers : DEFAULT_PRICING.profitTiers;
    const t5500 = pTiers.tier5500_10000 !== undefined ? pTiers.tier5500_10000 : (pTiers.tier3500 !== undefined ? pTiers.tier3500 : 20);
    const t3250 = pTiers.tier3250_5000 !== undefined ? pTiers.tier3250_5000 : 24;
    const t1250 = pTiers.tier1250_3000 !== undefined ? pTiers.tier1250_3000 : (pTiers.tier1250 !== undefined ? pTiers.tier1250 : 26);
    const t550 = pTiers.tier550_1000 !== undefined ? pTiers.tier550_1000 : (pTiers.tier450 !== undefined ? pTiers.tier450 : 27);
    const t350 = pTiers.tier350_500 !== undefined ? pTiers.tier350_500 : (pTiers.tier325 !== undefined ? pTiers.tier325 : 36);
    const t50 = pTiers.tier50_300 !== undefined ? pTiers.tier50_300 : (pTiers.tier100 !== undefined ? pTiers.tier100 : 38);
    const t1 = pTiers.tier1_25 !== undefined ? pTiers.tier1_25 : (pTiers.tier1 !== undefined ? pTiers.tier1 : 40);

    if (quantity >= 5500) {
      return t5500;
    } else if (quantity >= 3250) {
      return t3250;
    } else if (quantity >= 1250) {
      return t1250;
    } else if (quantity >= 550) {
      return t550;
    } else if (quantity >= 350) {
      return t350;
    } else if (quantity >= 50) {
      return t50;
    } else {
      return t1;
    }
  }

  // Profit margin is evaluated by sheet count for printing press jobs
  const jobSheetsForProfit = (typeof baseSheetsNeeded !== 'undefined' && baseSheetsNeeded > 0) ? baseSheetsNeeded : (sheetsNeeded > 0 ? sheetsNeeded : qty);
  const profitPercent = getProfitPercent(jobSheetsForProfit);
  const profitVal = rawTotalCost * (profitPercent / 100);
  const totalCost = rawTotalCost + profitVal;
  const unitCost = qty > 0 ? totalCost / qty : 0;


  // 9. Update UI Invoice card
  // Always hide T-Shirt & Cup invoice rows when in Paper or Sticker job mode
  const tshirtCupRows = ['invRowTshirtBase', 'invRowTshirtLaser', 'invRowTshirtTransfer', 'invRowCupBase', 'invRowCupTransfer'];
  tshirtCupRows.forEach(rowId => {
    const el = document.getElementById(rowId);
    if (el) el.classList.add('hidden');
  });

  const paperJobBadgeText = isBcMode 
    ? 'Business Card Job' 
    : (currentPaperMode === 'offset' ? 'Offset Paper Job' : 'Digital Paper Job');
  document.getElementById('jobTypeBadge').innerText = currentJobType === 'paper' ? paperJobBadgeText : 'Sticker Job';
  document.getElementById('gsmBadge').innerText = specName;

  document.getElementById('invSheetSize').innerText = `${S_W} x ${S_H} cm (${isPortraitOrientation ? 'Portrait' : 'Landscape'})`;
  if (isBagsMode) {
    if (isTwoPartBag) {
      document.getElementById('invCutSize').innerText = `${partBagW.toFixed(1)} x ${partBagH.toFixed(1)} cm (2 Parts / Bag)`;
      document.getElementById('invQty').innerText = currentQtyMode === 'sheets' 
        ? `${baseSheetsNeeded} sheets (${qty} bags: ${qty * 2} parts)`
        : `${qty} bags (${qty * 2} parts)`;
    } else {
      document.getElementById('invCutSize').innerText = `${fullBagW.toFixed(1)} x ${fullBagH.toFixed(1)} cm (Bag Open Size)`;
      document.getElementById('invQty').innerText = currentQtyMode === 'sheets'
        ? `${baseSheetsNeeded} sheets (${qty} bags)`
        : `${qty} bags`;
    }
  } else if (sideFold > 0 || designSpace > 0) {
    const flat_w = i_w + (2 * sideFold);
    const flat_h = i_h + (2 * sideFold);
    const wallTypeTxt = isDoubleWall ? 'Double Wall' : 'Single Wall';
    if (sideFold > 0 && designSpace > 0) {
      document.getElementById('invCutSize').innerText = `${flat_w.toFixed(2)} x ${flat_h.toFixed(2)} cm Net (${designSpace}cm space between items - ${wallTypeTxt})`;
    } else if (sideFold > 0) {
      document.getElementById('invCutSize').innerText = `${flat_w.toFixed(2)} x ${flat_h.toFixed(2)} cm (Box Base: ${i_w} x ${i_h} cm - ${wallTypeTxt})`;
    } else {
      document.getElementById('invCutSize').innerText = `${i_w} x ${i_h} cm (${designSpace}cm space between items)`;
    }
    document.getElementById('invQty').innerText = currentQtyMode === 'sheets'
      ? `${baseSheetsNeeded} sheets (${qty.toLocaleString()} pcs)`
      : `${qty.toLocaleString()} pcs`;
  } else {
    document.getElementById('invCutSize').innerText = `${i_w} x ${i_h} cm`;
    document.getElementById('invQty').innerText = currentQtyMode === 'sheets'
      ? `${baseSheetsNeeded} sheets (${qty.toLocaleString()} pcs)`
      : `${qty.toLocaleString()} pcs`;
  }
  document.getElementById('invLayoutType').innerText = activeDirection === 'horizontal' ? 'Standard Layout (Horizontal)' : 'Rotated Layout (Vertical)';


  if (isBcMode) {
    document.getElementById('invRowBaseCost').classList.add('hidden');
    
    const rowA3 = document.getElementById('invRowA3Sheet');
    rowA3.classList.remove('hidden');
    document.getElementById('invA3SheetCost').innerText = `${a3SheetCostTotal.toFixed(2)} SR (${sheetsNeeded} sheets @ ${baseSheetPrice.toFixed(2)} SR)`;
    
    const rowBc = document.getElementById('invRowBcPrint');
    rowBc.classList.remove('hidden');
    const bcRate = currentPricing.fixedRates.businessCardPrint !== undefined ? currentPricing.fixedRates.businessCardPrint : 0.012;
    document.getElementById('invBcPrintCost').innerText = `${bcPrintCostTotal.toFixed(2)} SR (${qty} pcs @ ${bcRate.toFixed(3)} SR)`;
  } else {
    document.getElementById('invRowBaseCost').classList.remove('hidden');
    document.getElementById('invRowA3Sheet').classList.add('hidden');
    document.getElementById('invRowBcPrint').classList.add('hidden');
    document.getElementById('invBaseCost').innerText = `${baseCostTotal.toFixed(2)} SR (${sheetsNeeded} sheets @ ${baseSheetPrice.toFixed(2)} SR)`;
  }

  // Polar Cutting Invoice Row
  toggleInvoiceRow('invRowBcCut', optPolarCutting, 'invBcCutCost', polarCuttingCost);
  if (optPolarCutting) {
    document.getElementById('invBcCutCost').innerText = `${polarCuttingCost.toFixed(2)} SR (${polarPackets} pack${polarPackets > 1 ? 's' : ''} @ ${polarCuttingRate.toFixed(2)} SR)`;
  }

  // Die Cutting Invoice Rows
  toggleInvoiceRow('invRowDieCylinder', optDieCylinder, 'invDieCylinderCost', dieCylinderCost);
  if (optDieCylinder) {
    document.getElementById('invDieCylinderCost').innerText = `${dieCylinderCost.toFixed(2)} SR (${sheetsNeeded} sheets @ ${dieCylinderRate.toFixed(2)} SR)`;
  }

  toggleInvoiceRow('invRowDieManual', optDieManual, 'invDieManualCost', dieManualCost);
  if (optDieManual) {
    document.getElementById('invDieManualCost').innerText = `${dieManualCost.toFixed(2)} SR (${sheetsNeeded} sheets @ ${dieManualRate.toFixed(2)} SR)`;
  }

  toggleInvoiceRow('invRowDieBoard', optDieBoard && dieBoardCost > 0, 'invDieBoardCost', dieBoardCost);
  if (optDieBoard && dieBoardCost > 0) {
    document.getElementById('invDieBoardCost').innerText = `${dieBoardCost.toFixed(2)} SR (${dieBoardParts} part${dieBoardParts > 1 ? 's' : ''} @ ${dieBoardRate.toFixed(2)} SR)`;
  }

  // Offset Print Invoice Row
  toggleInvoiceRow('invRowOffsetPrint', optOffsetPrint && offsetTotalCost > 0, 'invOffsetPrintCost', offsetTotalCost);
  if (optOffsetPrint && offsetTotalCost > 0) {
    document.getElementById('invRowOffsetPrint').classList.remove('hidden');
    document.getElementById('invOffsetPrintCost').innerText = `${offsetTotalCost.toFixed(2)} SR (Setup: ${offsetSetupRate.toFixed(2)} SR + Run: ${(offsetFrontCost + offsetBacksideCost).toFixed(2)} SR)`;
  }

  // Pre-Press Setup Invoice Rows
  toggleInvoiceRow('invRowDesign', optDesign && designCost > 0, 'invDesignCost', designCost);
  if (optDesign && designCost > 0) {
    document.getElementById('invDesignCost').innerText = `${designCost.toFixed(2)} SR`;
  }

  toggleInvoiceRow('invRowColor', optColor && colorCost > 0, 'invColorCost', colorCost);
  if (optColor && colorCost > 0) {
    document.getElementById('invColorCost').innerText = `${colorCost.toFixed(2)} SR (${colorCount} colors @ ${colorRate.toFixed(2)} SR)`;
  }

  
  // Show / Hide rows depending on whether they have costs or are selected
  toggleInvoiceRow('invRowLamination', optLamination && lamRate > 0, 'invLaminationCost', lamCost);
  if (optLamination && lamRate > 0) {
    const sideText = optLaminationBothSides ? 'Both Sides / وجهين' : 'One Side / وجه واحد';
    document.getElementById('invLaminationCost').innerText = `${lamCost.toFixed(2)} SR (${sheetsNeeded} sheets @ ${lamRate.toFixed(2)} SR [${sideText}])`;
  }
  toggleInvoiceRow('invRowPlotter', optPlotter && plotterRate > 0, 'invPlotterCost', plotterCost);
  toggleInvoiceRow('invRowFolding', optFolding, 'invFoldingCost', foldingCost);
  if (optFolding) {
    document.getElementById('invFoldingCost').innerText = `${foldingCost.toFixed(2)} SR (${qty} pcs @ ${foldingRate.toFixed(2)} SR)`;
  }
  toggleInvoiceRow('invRowPasting', optPasting, 'invPastingCost', pastingCost);
  if (optPasting) {
    document.getElementById('invPastingCost').innerText = `${pastingCost.toFixed(2)} SR (${qty} pcs @ ${pastingRate.toFixed(2)} SR)`;
  }
  toggleInvoiceRow('invRowRope', optHandleRope, 'invRopeCost', ropeCost);
  toggleInvoiceRow('invRowBagRibbonOnly', optBagRibbonOnly, 'invBagRibbonOnlyCost', ribbonOnlyCost);
  if (optBagRibbonOnly) {
    document.getElementById('invBagRibbonOnlyCost').innerText = `${ribbonOnlyCost.toFixed(2)} SR (${qty} bags @ ${ribbonOnlyRate.toFixed(2)} SR)`;
  }
  toggleInvoiceRow('invRowBagRibbonPrint', optBagRibbonPrint, 'invBagRibbonPrintCost', ribbonPrintCost);
  if (optBagRibbonPrint) {
    const minNote = qty < 10 ? ` (${qty} pcs - charged min 10 bags @ ${ribbonPrintRate.toFixed(2)} SR)` : ` (${qty} bags @ ${ribbonPrintRate.toFixed(2)} SR)`;
    document.getElementById('invBagRibbonPrintCost').innerText = `${ribbonPrintCost.toFixed(2)} SR${minNote}`;
  }

  // Bag Inner Board Invoice Row
  toggleInvoiceRow('invRowBagInnerBoard', optBagInnerBoard && bagInnerBoardTotalCost > 0, 'invBagInnerBoardCost', bagInnerBoardTotalCost);
  if (optBagInnerBoard && bagInnerBoardTotalCost > 0) {
    const userInnerQty = parseFloat(document.getElementById('bagInnerBoardQty')?.value);
    const innerBoardQty = (!isNaN(userInnerQty) && userInnerQty > 0) ? userInnerQty : qty;
    document.getElementById('invBagInnerBoardCost').innerText = `${bagInnerBoardTotalCost.toFixed(2)} SR (${innerBoardQty} bags @ ${bagInnerBoardUnitCost.toFixed(4)} SR [${bagInnerBoardUps} UPS: ${bagInnerBoardCols}×${bagInnerBoardRows} on ${bagInnerBoardSheetL}×${bagInnerBoardSheetW}])`;
  }
  toggleInvoiceRow('invRowPacking', optPacking, 'invPackingCost', packingCost);
  if (optPacking) {
    document.getElementById('invPackingCost').innerText = `${packingCost.toFixed(2)} SR (${packets} pkt${packets > 1 ? 's' : ''} [${qty} pcs] @ ${packingRate.toFixed(2)} SR / 100 pcs)`;
  }

  // Plastic Window Invoice Row
  toggleInvoiceRow('invRowPlastic', optPlastic, 'invPlasticCost', plasticTotalCost);
  if (optPlastic) {
    document.getElementById('invPlasticCost').innerText = `${plasticTotalCost.toFixed(2)} SR (${plasticSheets} sheets @ ${micronRate.toFixed(2)} SR + ${diecutSummaryDetail} [${plasticUps} UPS])`;
  }

  // Gold Foil Invoice Row
  toggleInvoiceRow('invRowGoldFoil', optGoldFoil && goldFoilTotalCost > 0, 'invGoldFoilCost', goldFoilTotalCost);
  if (optGoldFoil && goldFoilTotalCost > 0) {
    const colorName = selectedFoilColor === 'rainbow' ? 'RAINBOW' : 'GOLD';
    document.getElementById('invGoldFoilCost').innerText = `${goldFoilTotalCost.toFixed(2)} SR (${colorName} - Cleche: ${clecheCost.toFixed(2)} SR + Film: ${foilTotalMatCost.toFixed(2)} SR + Impression: ${foilImpressionCost.toFixed(2)} SR)`;
  }

  // UV Cost Invoice Row
  toggleInvoiceRow('invRowUvCost', optUvCost && uvCost > 0, 'invUvCostCost', uvCost);
  if (optUvCost && uvCost > 0) {
    document.getElementById('invUvCostCost').innerText = `${uvCost.toFixed(2)} SR (UV ${uvL}×${uvH} cm - ${sheetsNeeded} sh [Process: ${uvProcessCost.toFixed(2)} SR + Run: ${uvPrintCost.toFixed(2)} SR])`;
  }


  // Back Side Print Row
  toggleInvoiceRow('invRowBackSide', optBackSide, 'invBackSideCost', backSideCost);
  if (optBackSide) {
    if (isBcMode) {
      const bcRate = currentPricing.fixedRates.businessCardPrint !== undefined ? currentPricing.fixedRates.businessCardPrint : 0.012;
      document.getElementById('invBackSideCost').innerText = `${backSideCost.toFixed(2)} SR (${qty} pcs @ ${bcRate.toFixed(3)} SR)`;
    } else {
      const backSideRate = currentPricing.paperGsmRates[selectedGsm]['backSide'] || 0;
      document.getElementById('invBackSideCost').innerText = `${backSideCost.toFixed(2)} SR (${sheetsNeeded} sheets @ ${backSideRate.toFixed(2)} SR)`;
    }
  }

  // Discount
  const discountRow = document.getElementById('invRowDiscount');
  if (discountPercent > 0) {
    discountRow.classList.remove('hidden');
    const labelSuffix = (isBcMode && qty > 1700) ? ' - Qty > 1700' : '';
    document.getElementById('invDiscountPercent').innerText = `${discountPercent}%${labelSuffix}`;
    document.getElementById('invDiscountVal').innerText = `-${discountVal.toFixed(2)} SR`;
  } else {
    discountRow.classList.add('hidden');
  }

  // Profit Margin Row
  const profitRow = document.getElementById('invRowProfit');
  if (profitRow) {
    if (profitPercent > 0 && totalCost > 0) {
      profitRow.classList.remove('hidden');
      const invProfitPercentEl = document.getElementById('invProfitPercent');
      const invProfitValEl = document.getElementById('invProfitVal');
      if (invProfitPercentEl) invProfitPercentEl.innerText = `${profitPercent}%`;
      if (invProfitValEl) invProfitValEl.innerText = `+${profitVal.toFixed(2)} SR`;
    } else {
      profitRow.classList.add('hidden');
    }
  }

  // Totals & VAT Breakdown
  const subTotal = totalCost;
  const vatVal = subTotal * 0.15;
  const totalCostWithVat = subTotal + vatVal;
  const unitCostNoVat = qty > 0 ? subTotal / qty : 0;
  const unitCostWithVat = qty > 0 ? totalCostWithVat / qty : 0;

  const elSubTotal = document.getElementById('invSubTotalVal');
  if (elSubTotal) elSubTotal.innerText = `${subTotal.toFixed(2)} SR`;

  const elVat = document.getElementById('invVatVal');
  if (elVat) elVat.innerText = `+${vatVal.toFixed(2)} SR`;

  const elTotalWithVat = document.getElementById('invTotalWithVatVal');
  if (elTotalWithVat) elTotalWithVat.innerText = `${totalCostWithVat.toFixed(2)} SR`;

  const elTotalLegacy = document.getElementById('invTotalVal');
  if (elTotalLegacy) elTotalLegacy.innerText = `${totalCostWithVat.toFixed(2)} SR`;

  const elUnitNoVat = document.getElementById('invUnitCostNoVatVal');
  if (elUnitNoVat) elUnitNoVat.innerText = `${unitCostNoVat.toFixed(3)} SR`;

  const elUnitWithVat = document.getElementById('invUnitCostWithVatVal');
  if (elUnitWithVat) elUnitWithVat.innerText = `${unitCostWithVat.toFixed(3)} SR`;

  const elUnitLegacy = document.getElementById('invUnitCostVal');
  if (elUnitLegacy) elUnitLegacy.innerText = `${unitCostWithVat.toFixed(3)} SR`;
}

// Invoice row helper
function toggleInvoiceRow(rowId, show, valId, costVal) {
  const row = document.getElementById(rowId);
  if (show) {
    row.classList.remove('hidden');
    document.getElementById(valId).innerText = `${costVal.toFixed(2)} SR`;
  } else {
    row.classList.add('hidden');
  }
}

// Render Comparison Table rows
function renderComparisonTable(layout, bestDirection, activeDirection) {
  const tbody = document.getElementById('comparisonTableBody');
  tbody.innerHTML = '';

  const directions = [
    { key: 'horizontal', label: 'Horizontal Arrangement (Standard / أفقي)' },
    { key: 'vertical', label: 'Vertical Arrangement (Rotated / عمودي)' }
  ];

  directions.forEach(dir => {
    const data = layout[dir.key];
    const tr = document.createElement('tr');
    
    if (dir.key === activeDirection) {
      tr.className = 'better-option';
    }

    let statusHtml = '';
    if (dir.key === bestDirection) {
      statusHtml = '<span class="comparison-status-badge best">Max Output (Best)</span>';
    } else {
      statusHtml = '<span class="comparison-status-badge alt">Alternative</span>';
    }

    tr.innerHTML = `
      <td><strong>${dir.label}</strong></td>
      <td>${data.ups} ups</td>
      <td>${data.wastagePercent.toFixed(1)}%</td>
      <td>${statusHtml}</td>
    `;

    // Click to toggle orientation
    tr.style.cursor = 'pointer';
    tr.addEventListener('click', () => {
      userForcedOrientation = dir.key;
      calculateAndUpdate();
    });

    tbody.appendChild(tr);
  });
}

// --- RENDER BAG INNER BOARD MINI SVG PREVIEW ---
function renderBagInnerBoardSvg(sheetL, sheetW, pieceL, pieceW, cols, rows, rotated) {
  const container = document.getElementById('bagInnerBoardSvgContainer');
  if (!container) return;

  const w = rotated ? pieceW : pieceL;
  const h = rotated ? pieceL : pieceW;
  const totalUps = cols * rows;

  let rectsHtml = '';
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = (c * w).toFixed(1);
      const y = (r * h).toFixed(1);
      rectsHtml += `
        <rect x="${x}" y="${y}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" fill="rgba(212, 175, 55, 0.22)" stroke="#d4af37" stroke-width="0.5" stroke-dasharray="1.5,1.5" />
        <text x="${(parseFloat(x) + w/2).toFixed(1)}" y="${(parseFloat(y) + h/2).toFixed(1)}" fill="#f8fafc" font-size="2.6" font-family="'Outfit', sans-serif" font-weight="600" text-anchor="middle" dominant-baseline="middle">${w}×${h}</text>
      `;
    }
  }

  // Draw wastage if any
  let wasteHtml = '';
  const usedW = cols * w;
  const usedH = rows * h;
  const wasteRight = sheetL - usedW;
  const wasteBottom = sheetW - usedH;

  if (wasteRight > 0) {
    wasteHtml += `<rect x="${usedW.toFixed(1)}" y="0" width="${wasteRight.toFixed(1)}" height="${sheetW}" fill="rgba(239, 68, 68, 0.15)" stroke="rgba(239, 68, 68, 0.3)" stroke-width="0.3"/>`;
  }
  if (wasteBottom > 0) {
    wasteHtml += `<rect x="0" y="${usedH.toFixed(1)}" width="${usedW.toFixed(1)}" height="${wasteBottom.toFixed(1)}" fill="rgba(239, 68, 68, 0.15)" stroke="rgba(239, 68, 68, 0.3)" stroke-width="0.3"/>`;
  }

  container.innerHTML = `
    <div style="font-size: 0.76rem; color: var(--primary-gold-light); font-weight: 600; margin-bottom: 6px; display: flex; justify-content: space-between; align-items: center;">
      <span>📐 Sheet Layout (${sheetL} × ${sheetW} cm)</span>
      <span style="background: rgba(212, 175, 55, 0.15); padding: 2px 6px; border-radius: 4px; border: 1px solid rgba(212, 175, 55, 0.3);">${cols} cols × ${rows} rows = ${totalUps} UPS (${w}×${h} cm)</span>
    </div>
    <svg viewBox="0 0 ${sheetL} ${sheetW}" style="max-height: 140px; width: 100%; border: 1px solid rgba(212, 175, 55, 0.4); border-radius: 4px; background: #0f172a;" preserveAspectRatio="xMidYMid meet">
      <rect x="0" y="0" width="${sheetL}" height="${sheetW}" fill="#1e293b" />
      ${rectsHtml}
      ${wasteHtml}
    </svg>
  `;
}

// --- RENDER VISUAL SVG PREVIEW ---
function renderLayoutSvg(S_W, S_H, activeLayout, activeDirection, origW = 0, origH = 0, sideFold = 0, designSpace = 0) {
  const svg = document.getElementById('layoutSvg');
  if (!svg) return;
  svg.innerHTML = '';

  // Setup SVG dimensions and margins
  const svgWidth = 800;
  const svgHeight = 400;
  const margin = 40;

  // Available canvas box
  const viewW = svgWidth - (margin * 2);
  const viewH = svgHeight - (margin * 2);

  // Compute scaling factor to fit sheet (S_W, S_H) into (viewW, viewH)
  const scaleX = viewW / S_W;
  const scaleY = viewH / S_H;
  const scale = Math.min(scaleX, scaleY);

  // Scaled dimensions
  const drawSheetW = S_W * scale;
  const drawSheetH = S_H * scale;

  // Centering offsets
  const offsetX = margin + (viewW - drawSheetW) / 2;
  const offsetY = margin + (viewH - drawSheetH) / 2;

  // Add hatching pattern definitions for wastage
  const defs = document.createElementNS("http://www.w3.org/2000/svg", "defs");
  defs.innerHTML = `
    <pattern id="wastageHatchPattern" width="10" height="10" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
      <line x1="0" y1="0" x2="0" y2="10" stroke="#f43f5e" stroke-width="2" opacity="0.3" />
    </pattern>
  `;
  svg.appendChild(defs);

  // 1. Draw Sheet Wastage Background (Hatched red representing waste base)
  const wasteRect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
  wasteRect.setAttribute("x", offsetX);
  wasteRect.setAttribute("y", offsetY);
  wasteRect.setAttribute("width", drawSheetW);
  wasteRect.setAttribute("height", drawSheetH);
  wasteRect.setAttribute("class", "svg-wastage-hatch");
  svg.appendChild(wasteRect);

  // 2. Draw Sheet Outline
  const sheetRect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
  sheetRect.setAttribute("x", offsetX);
  sheetRect.setAttribute("y", offsetY);
  sheetRect.setAttribute("width", drawSheetW);
  sheetRect.setAttribute("height", drawSheetH);
  sheetRect.setAttribute("fill", "none");
  sheetRect.setAttribute("stroke", "#9ca3af");
  sheetRect.setAttribute("stroke-width", "2");
  svg.appendChild(sheetRect);

  // 3. Draw Ups Grid
  const cols = activeLayout.cols;
  const rows = activeLayout.rows;
  const itemFlatW = activeLayout.itemW; // true unfolded flat item width
  const itemFlatH = activeLayout.itemH; // true unfolded flat item height

  const drawItemFlatW = itemFlatW * scale;
  const drawItemFlatH = itemFlatH * scale;
  const gapPx = designSpace * scale;

  // Fetch current box depth, wall thickness, and inside fold lock for detailed die-cut net rendering
  const boxHVal = parseFloat(document.getElementById('boxDepthH')?.value || 0);
  const isDoubleWallVal = document.getElementById('boxDoubleWall')?.checked || false;
  const boxTVal = isDoubleWallVal ? parseFloat(document.getElementById('wallThickness')?.value || 0) : 0;
  const boxFoldTypeVal = isDoubleWallVal ? 'double' : 'single';

  let upCounter = 1;

  // Total span of items layout on sheet including design space gaps
  const totalLayoutWCm = cols > 0 ? (cols * itemFlatW + (cols - 1) * designSpace) : 0;
  const totalLayoutHCm = rows > 0 ? (rows * itemFlatH + (rows - 1) * designSpace) : 0;

  // Position layout keeping 1cm right gripper margin if it fits
  const rightGripperMarginCm = 1.0;
  let startXCm = 0;
  if (S_W >= (totalLayoutWCm + rightGripperMarginCm)) {
    startXCm = S_W - totalLayoutWCm - rightGripperMarginCm;
  } else if (S_W >= totalLayoutWCm) {
    startXCm = S_W - totalLayoutWCm;
  } else {
    startXCm = 0;
  }
  const startXPx = startXCm * scale;

  const bottomGripperMarginCm = 1.0;
  let startYCm = 0;
  if (currentPaperMode === 'bags') {
    if (S_H >= (totalLayoutHCm + bottomGripperMarginCm)) {
      startYCm = S_H - totalLayoutHCm - bottomGripperMarginCm;
    } else if (S_H >= totalLayoutHCm) {
      startYCm = S_H - totalLayoutHCm;
    } else {
      startYCm = 0;
    }
  } else {
    if (S_H >= totalLayoutHCm) {
      startYCm = (S_H - totalLayoutHCm) / 2;
    }
  }
  const startYPx = startYCm * scale;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const upX = offsetX + startXPx + (c * (drawItemFlatW + gapPx));
      const upY = offsetY + startYPx + (r * (drawItemFlatH + gapPx));

      // Create grouping for hover effects and clean structures
      const group = document.createElementNS("http://www.w3.org/2000/svg", "g");

      if (currentPaperMode === 'bags') {
        // --- DIE-CUT BAG OPEN SIZE LOOKS RENDERING ---
        const bagL = parseFloat(document.getElementById('itemWidth')?.value || 0);
        const bagW = parseFloat(document.getElementById('itemHeight')?.value || 0);
        const bagH = parseFloat(document.getElementById('boxDepthH')?.value || 0);

        const sideFold = 1.5;
        const bagFlapInputVal = parseFloat(document.getElementById('bagFlap')?.value);
        const defaultTopFold = (bagH <= 30 && bagL <= 30) ? 1.5 : 2.0;
        const topFold = (!isNaN(bagFlapInputVal) && bagFlapInputVal >= 0) ? bagFlapInputVal : defaultTopFold;

        const defaultBottomFold = Math.max(1.0, bagW - 2.0);
        const bagBottomFlapVal = parseFloat(document.getElementById('bagBottomFlap')?.value);
        const bottomFold = (!isNaN(bagBottomFlapVal) && bagBottomFlapVal >= 0) ? bagBottomFlapVal : defaultBottomFold;

        const fullBagW = sideFold + (2 * bagL) + (2 * bagW);
        const fullBagH = topFold + bagH + bottomFold;

        const isTwoPartBag = (fullBagW > S_W || fullBagH > S_H) && (fullBagW > S_H || fullBagH > S_W);

        const glueFlapPx = sideFold * scale;
        const lengthPx = bagL * scale;
        const gussetPx = bagW * scale;
        const topFoldPx = topFold * scale;
        const heightPx = bagH * scale;
        const bottomFoldPx = bottomFold * scale;
        const halfGussetPx = (gussetPx / 2);

        const createFold = (lx1, ly1, lx2, ly2, dash = "3 2") => {
          const l = document.createElementNS("http://www.w3.org/2000/svg", "line");
          l.setAttribute("x1", lx1);
          l.setAttribute("y1", ly1);
          l.setAttribute("x2", lx2);
          l.setAttribute("y2", ly2);
          l.setAttribute("stroke", "#10b981");
          l.setAttribute("stroke-width", "1.2");
          l.setAttribute("stroke-dasharray", dash);
          return l;
        };

        const dimGroup = document.createElementNS("http://www.w3.org/2000/svg", "g");
        dimGroup.setAttribute("class", "bag-dim-marks");

        const drawYellowArrow = (x1, y1, x2, y2, labelText, isVertical = false, textOffset = 0, fontWeight = 'normal') => {
          const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
          
          const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
          line.setAttribute("x1", x1);
          line.setAttribute("y1", y1);
          line.setAttribute("x2", x2);
          line.setAttribute("y2", y2);
          line.setAttribute("stroke", "#fde047");
          line.setAttribute("stroke-width", "1.8");
          g.appendChild(line);

          const span = isVertical ? Math.abs(y2 - y1) : Math.abs(x2 - x1);
          const headSize = Math.min(4, Math.max(1.2, span / 3));

          const p1 = document.createElementNS("http://www.w3.org/2000/svg", "polygon");
          if (isVertical) {
            p1.setAttribute("points", `${x1},${y1} ${x1-headSize},${y1+headSize*1.5} ${x1+headSize},${y1+headSize*1.5}`);
          } else {
            p1.setAttribute("points", `${x1},${y1} ${x1+headSize*1.5},${y1-headSize} ${x1+headSize*1.5},${y1+headSize}`);
          }
          p1.setAttribute("fill", "#fde047");
          g.appendChild(p1);

          const p2 = document.createElementNS("http://www.w3.org/2000/svg", "polygon");
          if (isVertical) {
            p2.setAttribute("points", `${x2},${y2} ${x2-headSize},${y2-headSize*1.5} ${x2+headSize},${y2-headSize*1.5}`);
          } else {
            p2.setAttribute("points", `${x2},${y2} ${x2-headSize*1.5},${y2-headSize} ${x2-headSize*1.5},${y2+headSize}`);
          }
          p2.setAttribute("fill", "#fde047");
          g.appendChild(p2);

          const t = document.createElementNS("http://www.w3.org/2000/svg", "text");
          t.setAttribute("fill", "#fde047");
          t.setAttribute("font-size", "11px");
          t.setAttribute("font-weight", "normal");
          t.setAttribute("font-family", "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif");

          if (isVertical) {
            const midY = (y1 + y2) / 2;
            t.setAttribute("x", x1 + textOffset);
            t.setAttribute("y", midY);
            t.setAttribute("text-anchor", "middle");
            t.setAttribute("transform", `rotate(-90 ${x1 + textOffset} ${midY})`);
            t.textContent = labelText;
            g.appendChild(t);
          } else {
            const midX = (x1 + x2) / 2;
            t.setAttribute("x", midX);
            t.setAttribute("y", y1 + textOffset);
            t.setAttribute("text-anchor", "middle");
            t.textContent = labelText;
            g.appendChild(t);
          }

          return g;
        };

        const bottomFoldCm = (bottomFoldPx / scale).toFixed(1).replace('.0', '');
        const slotW = Math.min(lengthPx * 0.03, 6);

        if (isTwoPartBag) {
          // --- 2-PART BAG (1 PART DIELINE FORMAT FROM BAG OPEN SIZE 1 PART LOOKS.svg) ---
          const x0 = upX;
          const xGlue = upX + glueFlapPx;
          const xL1 = xGlue + lengthPx;
          const xG1Mid = xL1 + halfGussetPx;
          const xG1End = xL1 + gussetPx;

          const y0 = upY;
          const yTop = upY + topFoldPx;
          const yBodyEnd = yTop + heightPx;
          const yBot = yBodyEnd + bottomFoldPx;
          const yDiamondMid = yBodyEnd - (halfGussetPx * 0.7);

          // Outer Die-Cut Contour Path matching BAG OPEN SIZE 1 PART LOOKS.svg
          const bagPath = document.createElementNS("http://www.w3.org/2000/svg", "path");
          const d = `
            M ${x0},${y0} 
            L ${xG1End},${y0} 
            L ${xG1End},${yBodyEnd} 
            L ${xG1End - slotW},${yBot} 
            L ${xL1 + slotW},${yBot} 
            L ${xL1},${yBodyEnd} 
            L ${xL1 - slotW},${yBot} 
            L ${xGlue + slotW},${yBot} 
            L ${x0},${yBodyEnd} 
            L ${x0},${y0} 
            Z
          `;
          bagPath.setAttribute("d", d);
          bagPath.setAttribute("fill", "rgba(239, 68, 68, 0.05)");
          bagPath.setAttribute("stroke", "#ef4444");
          bagPath.setAttribute("stroke-width", "1.5");
          group.appendChild(bagPath);

          // Vertical Fold Creases
          group.appendChild(createFold(xGlue, y0, xGlue, yBodyEnd));
          group.appendChild(createFold(xL1, y0, xL1, yBodyEnd));
          group.appendChild(createFold(xG1Mid, y0, xG1Mid, yBot));

          // Horizontal Fold Creases
          group.appendChild(createFold(x0, yTop, xG1End, yTop));
          group.appendChild(createFold(x0, yBodyEnd, xG1End, yBodyEnd));

          // Diagonal fold crease in gusset panel (pointing up into gusset panel)
          const polyGussetFold = document.createElementNS("http://www.w3.org/2000/svg", "polyline");
          polyGussetFold.setAttribute("points", `${xL1},${yBodyEnd} ${xG1Mid},${yDiamondMid} ${xG1End},${yBodyEnd}`);
          polyGussetFold.setAttribute("fill", "none");
          polyGussetFold.setAttribute("stroke", "#10b981");
          polyGussetFold.setAttribute("stroke-width", "1.2");
          polyGussetFold.setAttribute("stroke-dasharray", "3 2");
          group.appendChild(polyGussetFold);

          // Yellow dimension line marks (matching prompt drawing)
          if (topFoldPx > 3) {
            const xTF = xGlue + (lengthPx * 0.25);
            dimGroup.appendChild(drawYellowArrow(xTF, y0 + 1, xTF, yTop - 1, `TOP FOLD ${topFold.toFixed(1)} CM`, true, -9, 'normal'));
          }

          if (glueFlapPx > 2) {
            const yJoint = yTop + (heightPx * 0.5);
            dimGroup.appendChild(drawYellowArrow(x0 + 1, yJoint, xGlue - 1, yJoint, `JOINT 1.5 CM`, false, -6, 'normal'));
          }

          if (heightPx > 8) {
            const xH = xGlue + (lengthPx * 0.5);
            dimGroup.appendChild(drawYellowArrow(xH, yTop + 2, xH, yBodyEnd - 2, `HEIGHT ${bagH} CM`, true, -9, 'normal'));
          }

          if (lengthPx > 10) {
            const yL = yTop + (heightPx * 0.25);
            dimGroup.appendChild(drawYellowArrow(xGlue + 3, yL, xL1 - 3, yL, `LENGTH ${bagL} CM`, false, -6, 'normal'));
          }

          if (gussetPx > 10) {
            const yG = yTop + (heightPx * 0.25);
            dimGroup.appendChild(drawYellowArrow(xL1 + 3, yG, xG1End - 3, yG, `GUSSET ${bagW} CM`, false, -6, 'normal'));
          }

          if (bottomFoldPx > 5) {
            const xF = xGlue + (lengthPx * 0.5);
            dimGroup.appendChild(drawYellowArrow(xF, yBodyEnd + 3, xF, yBot - 3, `FLAP ${bottomFoldCm} CM`, true, 11, 'normal'));
          }

          group.appendChild(dimGroup);

          // Label inside piece
          const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
          text.setAttribute("x", xGlue + (lengthPx / 2));
          text.setAttribute("y", yTop + (heightPx / 2));
          text.setAttribute("class", "svg-up-label");
          text.setAttribute("font-size", "12px");
          text.setAttribute("fill", "#ffffff");
          text.textContent = (cols * rows > 1) ? `Part ${upCounter}` : `Part 1 / 2`;
          group.appendChild(text);

        } else {
          // --- SINGLE SHEET FULL BAG (BAG OPEN SIZE LOOKS.svg FORMAT) ---
          const x0 = upX;
          const xGlue = upX + glueFlapPx;
          const xL1 = xGlue + lengthPx;
          const xG1Mid = xL1 + halfGussetPx;
          const xG1End = xL1 + gussetPx;
          const xL2 = xG1End + lengthPx;
          const xG2Mid = xL2 + halfGussetPx;
          const xG2End = xL2 + gussetPx;

          const y0 = upY;
          const yTop = upY + topFoldPx;
          const yBodyEnd = yTop + heightPx;
          const yBot = yBodyEnd + bottomFoldPx;
          const yDiamondMid = yBodyEnd - (halfGussetPx * 0.7);

          // Outer Contour
          const bagPath = document.createElementNS("http://www.w3.org/2000/svg", "path");
          const d = `
            M ${x0},${y0} 
            L ${xG2End},${y0} 
            L ${xG2End},${yBodyEnd} 
            L ${xG2End - slotW},${yBot} 
            L ${xL2 + slotW},${yBot} 
            L ${xL2},${yBodyEnd} 
            L ${xL2 - slotW},${yBot} 
            L ${xG1End + slotW},${yBot} 
            L ${xG1End},${yBodyEnd} 
            L ${xG1End - slotW},${yBot} 
            L ${xL1 + slotW},${yBot} 
            L ${xL1},${yBodyEnd} 
            L ${xL1 - slotW},${yBot} 
            L ${xGlue + slotW},${yBot} 
            L ${x0},${yBodyEnd} 
            L ${x0},${y0} 
            Z
          `;
          bagPath.setAttribute("d", d);
          bagPath.setAttribute("fill", "rgba(239, 68, 68, 0.05)");
          bagPath.setAttribute("stroke", "#ef4444");
          bagPath.setAttribute("stroke-width", "1.5");
          group.appendChild(bagPath);

          // Vertical Folds
          group.appendChild(createFold(xGlue, y0, xGlue, yBodyEnd));
          group.appendChild(createFold(xL1, y0, xL1, yBodyEnd));
          group.appendChild(createFold(xG1Mid, y0, xG1Mid, yBot));
          group.appendChild(createFold(xG1End, y0, xG1End, yBodyEnd));
          group.appendChild(createFold(xL2, y0, xL2, yBodyEnd));
          group.appendChild(createFold(xG2Mid, y0, xG2Mid, yBot));

          // Horizontal Folds
          group.appendChild(createFold(x0, yTop, xG2End, yTop));
          group.appendChild(createFold(x0, yBodyEnd, xG2End, yBodyEnd));

          // Diagonal fold creases in gusset panels (pointing up into gusset panels)
          const polyGussetFold1 = document.createElementNS("http://www.w3.org/2000/svg", "polyline");
          polyGussetFold1.setAttribute("points", `${xL1},${yBodyEnd} ${xG1Mid},${yDiamondMid} ${xG1End},${yBodyEnd}`);
          polyGussetFold1.setAttribute("fill", "none");
          polyGussetFold1.setAttribute("stroke", "#10b981");
          polyGussetFold1.setAttribute("stroke-width", "1.2");
          polyGussetFold1.setAttribute("stroke-dasharray", "3 2");
          group.appendChild(polyGussetFold1);

          const polyGussetFold2 = document.createElementNS("http://www.w3.org/2000/svg", "polyline");
          polyGussetFold2.setAttribute("points", `${xL2},${yBodyEnd} ${xG2Mid},${yDiamondMid} ${xG2End},${yBodyEnd}`);
          polyGussetFold2.setAttribute("fill", "none");
          polyGussetFold2.setAttribute("stroke", "#10b981");
          polyGussetFold2.setAttribute("stroke-width", "1.2");
          polyGussetFold2.setAttribute("stroke-dasharray", "3 2");
          group.appendChild(polyGussetFold2);

          // Yellow Dimension Marks
          if (topFoldPx > 3) {
            const xTF = xGlue + (lengthPx * 0.25);
            dimGroup.appendChild(drawYellowArrow(xTF, y0 + 1, xTF, yTop - 1, `TOP FOLD ${topFold.toFixed(1)} CM`, true, -9, 'normal'));
          }

          if (glueFlapPx > 2) {
            const yJoint = yTop + (heightPx * 0.5);
            dimGroup.appendChild(drawYellowArrow(x0 + 1, yJoint, xGlue - 1, yJoint, `JOINT 1.5 CM`, false, -6, 'normal'));
          }

          if (heightPx > 8) {
            const xH = xGlue + (lengthPx * 0.5);
            dimGroup.appendChild(drawYellowArrow(xH, yTop + 2, xH, yBodyEnd - 2, `HEIGHT ${bagH} CM`, true, -9, 'normal'));
          }

          if (gussetPx > 10) {
            const yG = yTop + (heightPx * 0.5);
            dimGroup.appendChild(drawYellowArrow(xL1 + 3, yG, xG1End - 3, yG, `GUSSET ${bagW} CM`, false, -6, 'normal'));
          }

          if (lengthPx > 10) {
            const yL = yTop + (heightPx * 0.35);
            dimGroup.appendChild(drawYellowArrow(xG1End + 3, yL, xL2 - 3, yL, `LENGTH ${bagL} CM`, false, -6, 'normal'));
          }

          if (bottomFoldPx > 5) {
            const xF = xG1End + (lengthPx * 0.5);
            dimGroup.appendChild(drawYellowArrow(xF, yBodyEnd + 3, xF, yBot - 3, `FLAP ${bottomFoldCm} CM`, true, 11, 'normal'));
          }

          group.appendChild(dimGroup);

          // Piece Label
          const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
          text.setAttribute("x", xGlue + (lengthPx / 2));
          text.setAttribute("y", yTop + (heightPx / 2));
          text.setAttribute("class", "svg-up-label");
          text.setAttribute("font-size", "12px");
          text.setAttribute("fill", "#ffffff");
          text.textContent = upCounter;
          group.appendChild(text);
        }

      } else if (sideFold > 0 && boxHVal > 0) {
        // --- DIE-CUT BOX NET VISUAL RENDERING ---
        const foldOffset = sideFold * scale;
        const x0 = upX;
        const x1 = upX + foldOffset;
        const x2 = upX + drawItemFlatW - foldOffset;
        const x3 = upX + drawItemFlatW;

        const y0 = upY;
        const y1 = upY + foldOffset;
        const y2 = upY + drawItemFlatH - foldOffset;
        const y3 = upY + drawItemFlatH;

        // Solid Red Die-Cut Perimeter Path (12-point cross shape)
        const dieCutPath = document.createElementNS("http://www.w3.org/2000/svg", "path");
        const pathD = `M ${x1},${y0} L ${x2},${y0} L ${x2},${y1} L ${x3},${y1} L ${x3},${y2} L ${x2},${y2} L ${x2},${y3} L ${x1},${y3} L ${x1},${y2} L ${x0},${y2} L ${x0},${y1} L ${x1},${y1} Z`;
        dieCutPath.setAttribute("d", pathD);
        dieCutPath.setAttribute("fill", "rgba(244, 63, 94, 0.06)");
        dieCutPath.setAttribute("stroke", "#ef4444");
        dieCutPath.setAttribute("stroke-width", "1.5");
        group.appendChild(dieCutPath);

        // Center Box Base (Bottom Rect)
        const innerRect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
        innerRect.setAttribute("x", x1);
        innerRect.setAttribute("y", y1);
        innerRect.setAttribute("width", Math.max(0, x2 - x1));
        innerRect.setAttribute("height", Math.max(0, y2 - y1));
        innerRect.setAttribute("fill", "rgba(212, 175, 55, 0.15)");
        innerRect.setAttribute("stroke", "#10b981");
        innerRect.setAttribute("stroke-width", "1.2");
        innerRect.setAttribute("stroke-dasharray", "3 2");
        group.appendChild(innerRect);

        // Intermediate Dashed Green Fold Lines across 4 flaps
        const createFoldLine = (lx1, ly1, lx2, ly2) => {
          const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
          line.setAttribute("x1", lx1);
          line.setAttribute("y1", ly1);
          line.setAttribute("x2", lx2);
          line.setAttribute("y2", ly2);
          line.setAttribute("stroke", "#10b981");
          line.setAttribute("stroke-width", "1");
          line.setAttribute("stroke-dasharray", "3 2");
          return line;
        };

        const hPx = boxHVal * scale;
        const tPx = boxTVal * scale;

        // Top & Bottom Flap Fold Lines
        const topFold1 = y1 - hPx;
        if (topFold1 > y0 && topFold1 < y1) group.appendChild(createFoldLine(x1, topFold1, x2, topFold1));
        const botFold1 = y2 + hPx;
        if (botFold1 > y2 && botFold1 < y3) group.appendChild(createFoldLine(x1, botFold1, x2, botFold1));

        if (boxFoldTypeVal === 'double') {
          const topFold2 = y1 - hPx - tPx;
          if (topFold2 > y0 && topFold2 < y1) group.appendChild(createFoldLine(x1, topFold2, x2, topFold2));
          const botFold2 = y2 + hPx + tPx;
          if (botFold2 > y2 && botFold2 < y3) group.appendChild(createFoldLine(x1, botFold2, x2, botFold2));

          const topFold3 = y1 - (2 * hPx) - tPx;
          if (topFold3 > y0 && topFold3 < y1) group.appendChild(createFoldLine(x1, topFold3, x2, topFold3));
          const botFold3 = y2 + (2 * hPx) + tPx;
          if (botFold3 > y2 && botFold3 < y3) group.appendChild(createFoldLine(x1, botFold3, x2, botFold3));
        }

        // Left & Right Flap Fold Lines
        const leftFold1 = x1 - hPx;
        if (leftFold1 > x0 && leftFold1 < x1) group.appendChild(createFoldLine(leftFold1, y1, leftFold1, y2));
        const rightFold1 = x2 + hPx;
        if (rightFold1 > x2 && rightFold1 < x3) group.appendChild(createFoldLine(rightFold1, y1, rightFold1, y2));

        if (boxFoldTypeVal === 'double') {
          const leftFold2 = x1 - hPx - tPx;
          if (leftFold2 > x0 && leftFold2 < x1) group.appendChild(createFoldLine(leftFold2, y1, leftFold2, y2));
          const rightFold2 = x2 + hPx + tPx;
          if (rightFold2 > x2 && rightFold2 < x3) group.appendChild(createFoldLine(rightFold2, y1, rightFold2, y2));

          const leftFold3 = x1 - (2 * hPx) - tPx;
          if (leftFold3 > x0 && leftFold3 < x1) group.appendChild(createFoldLine(leftFold3, y1, leftFold3, y2));
          const rightFold3 = x2 + (2 * hPx) + tPx;
          if (rightFold3 > x2 && rightFold3 < x3) group.appendChild(createFoldLine(rightFold3, y1, rightFold3, y2));
        }

        // Piece Counter Label in Center Box Base
        const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
        text.setAttribute("x", x1 + (x2 - x1) / 2);
        text.setAttribute("y", y1 + (y2 - y1) / 2 + 4);
        text.setAttribute("class", "svg-up-label");
        text.setAttribute("font-size", "11px");
        text.textContent = upCounter;
        group.appendChild(text);

      } else {
        // --- STANDARD FLAT RECTANGLE RENDERING ---
        const rect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
        rect.setAttribute("x", upX);
        rect.setAttribute("y", upY);
        rect.setAttribute("width", drawItemFlatW);
        rect.setAttribute("height", drawItemFlatH);
        rect.setAttribute("class", "svg-up-box");
        group.appendChild(rect);

        // Add label inside each piece
        const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
        text.setAttribute("x", upX + (drawItemFlatW / 2));
        text.setAttribute("y", upY + (drawItemFlatH / 2));
        text.setAttribute("class", "svg-up-label");
        text.textContent = upCounter;
        group.appendChild(text);
      }

      svg.appendChild(group);

      // Render space dimension arrow / line between adjacent items horizontally
      if (designSpace > 0 && c < cols - 1) {
        const gapStartX = upX + drawItemFlatW;
        const gapEndX = gapStartX + gapPx;
        const gapMidY = upY + (drawItemFlatH / 2);

        // Line across gap
        const gapLine = document.createElementNS("http://www.w3.org/2000/svg", "line");
        gapLine.setAttribute("x1", gapStartX);
        gapLine.setAttribute("y1", gapMidY);
        gapLine.setAttribute("x2", gapEndX);
        gapLine.setAttribute("y2", gapMidY);
        gapLine.setAttribute("stroke", "#f59e0b");
        gapLine.setAttribute("stroke-width", "1");
        gapLine.setAttribute("stroke-dasharray", "2 1");
        svg.appendChild(gapLine);
      }

      upCounter++;
    }
  }

  // 3.5. For Bags Mode: Draw Gripper Mark at bottom and Top Free Space (Wastage) Dimension Indicator
  if (currentPaperMode === 'bags') {
    const topFreeSpaceCm = startYCm;
    const actualBottomMarginCm = S_H - (startYCm + totalLayoutHCm);

    // Bottom Gripper Line & Label
    if (actualBottomMarginCm >= 0.5) {
      const gripperLineY = offsetY + (S_H - actualBottomMarginCm) * scale;
      
      // Gripper separator line
      const gripLine = document.createElementNS("http://www.w3.org/2000/svg", "line");
      gripLine.setAttribute("x1", offsetX);
      gripLine.setAttribute("y1", gripperLineY);
      gripLine.setAttribute("x2", offsetX + drawSheetW);
      gripLine.setAttribute("y2", gripperLineY);
      gripLine.setAttribute("stroke", "#38bdf8");
      gripLine.setAttribute("stroke-width", "1.2");
      gripLine.setAttribute("stroke-dasharray", "4 3");
      svg.appendChild(gripLine);

      // Gripper label
      const gripText = document.createElementNS("http://www.w3.org/2000/svg", "text");
      gripText.setAttribute("x", offsetX + 10);
      gripText.setAttribute("y", gripperLineY + (actualBottomMarginCm * scale) / 2 + 3);
      gripText.setAttribute("fill", "#38bdf8");
      gripText.setAttribute("font-size", "9px");
      gripText.setAttribute("font-weight", "600");
      gripText.textContent = `▲ Gripper Mark: ${actualBottomMarginCm.toFixed(1)} cm / ملقط الماكينة`;
      svg.appendChild(gripText);
    }

    // Top Free Space Wastage Indicator
    if (topFreeSpaceCm >= 0.5) {
      const topFreePx = topFreeSpaceCm * scale;
      const midY = offsetY + (topFreePx / 2);
      const centerX = offsetX + (drawSheetW / 2);

      const arrowGroup = document.createElementNS("http://www.w3.org/2000/svg", "g");

      // Vertical yellow dimension arrow on left
      const arrowX = offsetX + 25;
      const vLine = document.createElementNS("http://www.w3.org/2000/svg", "line");
      vLine.setAttribute("x1", arrowX);
      vLine.setAttribute("y1", offsetY + 2);
      vLine.setAttribute("x2", arrowX);
      vLine.setAttribute("y2", offsetY + topFreePx - 2);
      vLine.setAttribute("stroke", "#fde047");
      vLine.setAttribute("stroke-width", "1.5");
      arrowGroup.appendChild(vLine);

      // Arrow heads (Top & Bottom)
      const topHead = document.createElementNS("http://www.w3.org/2000/svg", "polygon");
      topHead.setAttribute("points", `${arrowX},${offsetY + 2} ${arrowX - 3},${offsetY + 7} ${arrowX + 3},${offsetY + 7}`);
      topHead.setAttribute("fill", "#fde047");
      arrowGroup.appendChild(topHead);

      const botHead = document.createElementNS("http://www.w3.org/2000/svg", "polygon");
      botHead.setAttribute("points", `${arrowX},${offsetY + topFreePx - 2} ${arrowX - 3},${offsetY + topFreePx - 7} ${arrowX + 3},${offsetY + topFreePx - 7}`);
      botHead.setAttribute("fill", "#fde047");
      arrowGroup.appendChild(botHead);

      // Top free space badge/pill in center
      const badgeW = 280;
      const badgeH = Math.min(24, Math.max(16, topFreePx - 8));
      const badgeX = centerX - (badgeW / 2);
      const badgeY = midY - (badgeH / 2);

      const badgeRect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
      badgeRect.setAttribute("x", badgeX);
      badgeRect.setAttribute("y", badgeY);
      badgeRect.setAttribute("width", badgeW);
      badgeRect.setAttribute("height", badgeH);
      badgeRect.setAttribute("rx", "4");
      badgeRect.setAttribute("ry", "4");
      badgeRect.setAttribute("fill", "rgba(15, 23, 42, 0.88)");
      badgeRect.setAttribute("stroke", "#fde047");
      badgeRect.setAttribute("stroke-width", "1.2");
      arrowGroup.appendChild(badgeRect);

      const badgeText = document.createElementNS("http://www.w3.org/2000/svg", "text");
      badgeText.setAttribute("x", centerX);
      badgeText.setAttribute("y", midY + 4);
      badgeText.setAttribute("fill", "#fde047");
      badgeText.setAttribute("font-size", "10px");
      badgeText.setAttribute("font-weight", "bold");
      badgeText.setAttribute("text-anchor", "middle");
      badgeText.textContent = `✂ Top Free Space / مساحة فارغة: ${topFreeSpaceCm.toFixed(1)} cm (${S_W}×${topFreeSpaceCm.toFixed(1)} cm)`;
      arrowGroup.appendChild(badgeText);

      svg.appendChild(arrowGroup);
    }
  }

  // 4. Draw Ruler/Dimensions text around the sheet
  // Width dimension (Top)
  const textWidth = document.createElementNS("http://www.w3.org/2000/svg", "text");
  textWidth.setAttribute("x", offsetX + (drawSheetW / 2));
  textWidth.setAttribute("y", offsetY - 12);
  textWidth.setAttribute("class", "svg-sheet-dim");
  textWidth.setAttribute("text-anchor", "middle");
  textWidth.textContent = `Sheet Width: ${S_W} cm`;
  svg.appendChild(textWidth);

  // Height dimension (Left)
  const textHeight = document.createElementNS("http://www.w3.org/2000/svg", "text");
  textHeight.setAttribute("x", offsetX - 12);
  textHeight.setAttribute("y", offsetY + (drawSheetH / 2));
  textHeight.setAttribute("class", "svg-sheet-dim");
  textHeight.setAttribute("text-anchor", "middle");
  textHeight.setAttribute("transform", `rotate(-90 ${offsetX - 12} ${offsetY + (drawSheetH / 2)})`);
  textHeight.textContent = `Sheet Height: ${S_H} cm`;
  svg.appendChild(textHeight);

  // Item dimension overlay on the first item (if exists)
  if (cols > 0 && rows > 0) {
    const textItemDim = document.createElementNS("http://www.w3.org/2000/svg", "text");
    textItemDim.setAttribute("x", offsetX + startXPx + (drawItemFlatW / 2));
    let textDimY = offsetY + startYPx + drawItemFlatH + 15;
    if (currentPaperMode === 'bags') {
      textDimY = offsetY + drawSheetH + 15;
    }
    textItemDim.setAttribute("y", textDimY);
    textItemDim.setAttribute("fill", "#10b981");
    textItemDim.setAttribute("font-size", "9px");
    textItemDim.setAttribute("font-weight", "normal");
    textItemDim.setAttribute("text-anchor", "middle");

    let dimLabel = `${itemFlatW.toFixed(1)} x ${itemFlatH.toFixed(1)} cm`;
    if (sideFold > 0) dimLabel += ' (Unfolded Flat)';
    if (designSpace > 0) dimLabel += ` [${designSpace.toFixed(1)}cm Space]`;

    textItemDim.textContent = dimLabel;
    svg.appendChild(textItemDim);
  }
}

// --- T-SHIRT & CUP ESTIMATOR FUNCTIONS ---

function updateLaserUps() {
  const productSelect = document.getElementById('tshirtCupProduct');
  if (!productSelect) return;
  const product = productSelect.value;
  const laserPrintSelect = document.getElementById('tshirtLaserPrint');
  if (!laserPrintSelect) return;
  const laserPrint = laserPrintSelect.value;
  const laserDetailsRow = document.getElementById('laserDetailsRow');
  
  if (product === 'cup' || laserPrint === 'none') {
    if (laserDetailsRow) laserDetailsRow.classList.add('hidden');
    return;
  }
  
  if (laserDetailsRow) laserDetailsRow.classList.remove('hidden');
  
  const laserWidthInput = document.getElementById('laserWidth');
  const laserHeightInput = document.getElementById('laserHeight');
  const laserUpsInput = document.getElementById('laserUps');
  
  if (!laserWidthInput || !laserHeightInput || !laserUpsInput) return;
  
  const w = parseFloat(laserWidthInput.value) || 1;
  const h = parseFloat(laserHeightInput.value) || 1;
  
  let sheetW = 42;
  let sheetH = 29.7;
  
  if (laserPrint === 'A4') {
    sheetW = 29.7;
    sheetH = 21;
  }
  
  const layout = calculateLayoutOptions(sheetW, sheetH, w, h);
  const bestUps = Math.max(layout.horizontal.ups, layout.vertical.ups);
  
  if (document.activeElement !== laserUpsInput) {
    laserUpsInput.value = bestUps || 1;
  }
}

function drawTshirtSvg(laserSize, transferSize) {
  let printAreaHtml = '';
  if (laserSize !== 'none' || transferSize !== 'none') {
    let labelText = '';
    if (laserSize !== 'none') labelText += `Laser: ${laserSize}`;
    if (transferSize !== 'none') {
      if (labelText) labelText += ' + ';
      labelText += `Trans: ${transferSize}`;
    }
    // A dotted print area overlay on the chest of the T-shirt
    printAreaHtml = `
      <g>
        <rect x="70" y="65" width="60" height="70" class="svg-print-area" rx="4" />
        <text x="100" y="100" class="svg-print-label" font-size="7">${labelText}</text>
      </g>
    `;
  }

  return `
    <svg viewBox="0 0 200 200" style="width: 100%; height: 100%; max-height: 250px;">
      <!-- Stylized Tshirt Path -->
      <path d="M 60,30 
               C 80,35 120,35 140,30 
               L 165,55 
               C 155,65 145,70 140,65 
               L 140,170 
               C 140,175 60,175 60,170 
               L 60,65 
               C 55,70 45,65 35,55 
               Z" 
            class="svg-product-base" />
      <!-- Neck cutout -->
      <path d="M 85,32.5 C 90,45 110,45 115,32.5 Z" fill="#0b0f19" stroke="#4b5563" stroke-width="1.5" />
      ${printAreaHtml}
    </svg>
  `;
}

function drawCupSvg(transferType) {
  let printAreaHtml = '';
  if (transferType !== 'none') {
    const labelText = transferType === 'FULL_PART' ? 'Full Print' : 'Small Print';
    const rectWidth = transferType === 'FULL_PART' ? 70 : 40;
    const rectX = 100 - (rectWidth / 2);
    printAreaHtml = `
      <g>
        <rect x="${rectX}" y="65" width="${rectWidth}" height="80" class="svg-print-area" rx="4" />
        <text x="100" y="105" class="svg-print-label" font-size="8">${labelText}</text>
      </g>
    `;
  }

  return `
    <svg viewBox="0 0 200 200" style="width: 100%; height: 100%; max-height: 250px;">
      <!-- Handle -->
      <path d="M 55,70 C 20,70 20,130 55,130" fill="none" stroke="#4b5563" stroke-width="8" />
      <path d="M 55,75 C 27,75 27,125 55,125" fill="none" stroke="#0b0f19" stroke-width="4" />
      <!-- Cup Body -->
      <path d="M 55,50 L 145,50 C 145,50 150,140 145,150 C 140,160 60,160 55,150 C 50,140 55,50 55,50 Z" class="svg-product-base" />
      <!-- Cup rim ellipse -->
      <ellipse cx="100" cy="50" rx="45" ry="8" fill="#111827" stroke="#4b5563" stroke-width="1.5" />
      ${printAreaHtml}
    </svg>
  `;
}

function calculateTshirtCupAndUpdate() {
  const product = document.getElementById('tshirtCupProduct').value;
  const qty = parseInt(document.getElementById('tshirtCupQty').value) || 1;
  const container = document.getElementById('productSvgContainer');
  const label = document.getElementById('tshirtCupPreviewLabel');

  // Hide paper & sticker invoice rows
  const paperStickerRows = [
    'invRowBaseCost', 'invRowA3Sheet', 'invRowBcPrint', 'invRowBcCut',
    'invRowDieCylinder', 'invRowDieManual', 'invRowDieBoard', 'invRowOffsetPrint',
    'invRowBackSide', 'invRowDesign', 'invRowColor', 'invRowLamination',
    'invRowPlotter', 'invRowFolding', 'invRowPasting', 'invRowRope',
    'invRowBagRibbonOnly', 'invRowBagRibbonPrint', 'invRowBagInnerBoard', 'invRowPacking', 'invRowPlastic', 'invRowGoldFoil', 'invRowUvCost',
    'invRowDiscount'
  ];
  paperStickerRows.forEach(rowId => {
    const el = document.getElementById(rowId);
    if (el) el.classList.add('hidden');
  });

  let totalCost = 0;
  let specName = "";
  let badgeName = "";

  if (product === 'tshirt') {
    badgeName = "T-Shirt Job";
    const size = document.getElementById('tshirtSize').value;
    const cloth = document.getElementById('tshirtCloth').value;

    const clothNames = {
      cotton: 'Cotton / قطن',
      polyester: 'Polyester / بوليستر',
      linen: 'Linen / كتان',
      flannel: 'Flannel / فلانيل',
      silk: 'Silk / حرير',
      blends: 'Blends (polyester and cotton) / مخلوط'
    };
    const clothLabel = clothNames[cloth] || cloth;
    specName = `${clothLabel.split(' / ')[0]} (${size})`;

    if (label) label.innerText = `T-Shirt Graphic Preview`;

    const tshirtBasePrice = (currentPricing.tshirtClothSizeRates && currentPricing.tshirtClothSizeRates[cloth] && currentPricing.tshirtClothSizeRates[cloth][size]) || currentPricing.tshirtSizeRates[size] || 0;
    const laserPrint = document.getElementById('tshirtLaserPrint').value;
    const laserPrice = laserPrint === 'none' ? 0 : (currentPricing.tshirtLaserRates[laserPrint] || 0);
    const laserUps = parseInt(document.getElementById('laserUps').value) || 1;
    const laserPricePerPc = laserPrint === 'none' ? 0 : (laserPrice / laserUps);

    const transfer = document.getElementById('tshirtTransfer').value;
    const transferPrice = transfer === 'none' ? 0 : (currentPricing.tshirtTransferRates[transfer] || 0);

    const tshirtBaseTotal = tshirtBasePrice * qty;
    const laserTotal = laserPricePerPc * qty;
    const transferTotal = transferPrice * qty;
    totalCost = tshirtBaseTotal + laserTotal + transferTotal;

    // Show Tshirt Invoice Rows
    toggleInvoiceRow('invRowTshirtBase', true, 'invTshirtBaseCost', tshirtBaseTotal);
    document.getElementById('invTshirtBaseCost').innerText = `${tshirtBaseTotal.toFixed(2)} SR (${qty} pcs @ ${tshirtBasePrice.toFixed(2)} SR [${clothLabel.split(' / ')[0]}])`;
    
    toggleInvoiceRow('invRowTshirtLaser', laserPrint !== 'none', 'invTshirtLaserCost', laserTotal);
    if (laserPrint !== 'none') {
      document.getElementById('invTshirtLaserCost').innerText = `${laserTotal.toFixed(2)} SR (${qty} pcs @ ${laserPricePerPc.toFixed(2)} SR [${laserPrint} Sheet: ${laserPrice.toFixed(2)} SR / ${laserUps} ups])`;
    }

    toggleInvoiceRow('invRowTshirtTransfer', transfer !== 'none', 'invTshirtTransferCost', transferTotal);
    if (transfer !== 'none') {
      document.getElementById('invTshirtTransferCost').innerText = `${transferTotal.toFixed(2)} SR (${qty} pcs @ ${transferPrice.toFixed(2)} SR)`;
    }

    // Hide Cup rows
    document.getElementById('invRowCupBase').classList.add('hidden');
    document.getElementById('invRowCupTransfer').classList.add('hidden');

    // Draw SVG
    if (container) container.innerHTML = drawTshirtSvg(laserPrint, transfer);

    // Dynamic Sheet Layout preview for T-Shirt Print Laser
    const paperLayoutPreviewCard = document.getElementById('paperLayoutPreviewCard');
    if (laserPrint !== 'none') {
      const laserWidth = parseFloat(document.getElementById('laserWidth').value) || 1;
      const laserHeight = parseFloat(document.getElementById('laserHeight').value) || 1;
      let sheetW = 42;
      let sheetH = 29.7;
      if (laserPrint === 'A4') {
        sheetW = 29.7;
        sheetH = 21;
      }
      const layout = calculateLayoutOptions(sheetW, sheetH, laserWidth, laserHeight);
      let bestDirection = 'horizontal';
      if (layout.vertical.ups > layout.horizontal.ups) {
        bestDirection = 'vertical';
      }
      renderLayoutSvg(sheetW, sheetH, layout[bestDirection], bestDirection);
      
      if (paperLayoutPreviewCard) paperLayoutPreviewCard.classList.remove('hidden');
      document.getElementById('layoutDirectionLabel').innerText = 
        bestDirection === 'horizontal' ? 'Horizontal Setup (Original)' : 'Vertical Setup (Rotated)';
      
      const sheetsNeeded = layout[bestDirection].ups > 0 ? Math.ceil(qty / layout[bestDirection].ups) : 0;
      const ups = layout[bestDirection].ups;
      document.getElementById('valUps').innerText = ups;
      document.getElementById('valSheetsNeeded').innerText = sheetsNeeded;
      document.getElementById('valWastagePercent').innerText = layout[bestDirection].wastagePercent.toFixed(1) + '%';
      document.getElementById('valWastageArea').innerHTML = layout[bestDirection].wastageArea.toFixed(1) + ' <small>cm²</small>';

      const totalPiecesElem = document.getElementById('valTotalPieces');
      const totalPiecesFormulaElem = document.getElementById('valTotalPiecesFormula');
      if (totalPiecesElem && totalPiecesFormulaElem) {
        const totalPieces = sheetsNeeded * ups;
        totalPiecesElem.innerHTML = `${totalPieces.toLocaleString()} <span class="unit">pcs</span>`;
        totalPiecesFormulaElem.innerText = `${sheetsNeeded.toLocaleString()} sheets × ${ups} ups = ${totalPieces.toLocaleString()} pcs`;
      }
    } else {
      if (paperLayoutPreviewCard) paperLayoutPreviewCard.classList.add('hidden');
    }
  } else {
    // Cup product
    badgeName = "Cup Job";
    const cupTransfer = document.getElementById('cupTransfer').value;
    const transferName = cupTransfer === 'FULL_PART' ? 'Full Part' : (cupTransfer === 'SMALL' ? 'Small Cup' : 'No Print');
    specName = transferName;
    if (label) label.innerText = `Cup Graphic Preview`;

    const cupBasePrice = currentPricing.cupBaseRate || 0;
    const transferPrice = cupTransfer === 'none' ? 0 : (currentPricing.cupTransferRates[cupTransfer] || 0);

    const cupBaseTotal = cupBasePrice * qty;
    const transferTotal = transferPrice * qty;
    totalCost = cupBaseTotal + transferTotal;

    // Show Cup Invoice Rows
    toggleInvoiceRow('invRowCupBase', true, 'invCupBaseCost', cupBaseTotal);
    document.getElementById('invCupBaseCost').innerText = `${cupBaseTotal.toFixed(2)} SR (${qty} pcs @ ${cupBasePrice.toFixed(2)} SR)`;
    
    toggleInvoiceRow('invRowCupTransfer', cupTransfer !== 'none', 'invCupTransferCost', transferTotal);
    if (cupTransfer !== 'none') {
      document.getElementById('invCupTransferCost').innerText = `${transferTotal.toFixed(2)} SR (${qty} pcs @ ${transferPrice.toFixed(2)} SR)`;
    }

    // Hide Tshirt rows
    document.getElementById('invRowTshirtBase').classList.add('hidden');
    document.getElementById('invRowTshirtLaser').classList.add('hidden');
    document.getElementById('invRowTshirtTransfer').classList.add('hidden');

    // Hide laser preview layout for Cup
    const paperLayoutPreviewCard = document.getElementById('paperLayoutPreviewCard');
    if (paperLayoutPreviewCard) paperLayoutPreviewCard.classList.add('hidden');

    // Draw SVG
    if (container) container.innerHTML = drawCupSvg(cupTransfer);
  }

  let discountVal = 0;
  let baseTotalAfterDisc = totalCost;
  let discountPercent = 0;

  if (qty > 10) {
    discountPercent = 10;
    discountVal = totalCost * 0.10;
    baseTotalAfterDisc = totalCost - discountVal;
  }

  function getProfitPercent(quantity) {
    const pTiers = (currentPricing && currentPricing.profitTiers) ? currentPricing.profitTiers : DEFAULT_PRICING.profitTiers;
    const t5500 = pTiers.tier5500_10000 !== undefined ? pTiers.tier5500_10000 : (pTiers.tier3500 !== undefined ? pTiers.tier3500 : 20);
    const t3250 = pTiers.tier3250_5000 !== undefined ? pTiers.tier3250_5000 : 24;
    const t1250 = pTiers.tier1250_3000 !== undefined ? pTiers.tier1250_3000 : (pTiers.tier1250 !== undefined ? pTiers.tier1250 : 26);
    const t550 = pTiers.tier550_1000 !== undefined ? pTiers.tier550_1000 : (pTiers.tier450 !== undefined ? pTiers.tier450 : 27);
    const t350 = pTiers.tier350_500 !== undefined ? pTiers.tier350_500 : (pTiers.tier325 !== undefined ? pTiers.tier325 : 36);
    const t50 = pTiers.tier50_300 !== undefined ? pTiers.tier50_300 : (pTiers.tier100 !== undefined ? pTiers.tier100 : 38);
    const t1 = pTiers.tier1_25 !== undefined ? pTiers.tier1_25 : (pTiers.tier1 !== undefined ? pTiers.tier1 : 40);

    if (quantity >= 5500) {
      return t5500;
    } else if (quantity >= 3250) {
      return t3250;
    } else if (quantity >= 1250) {
      return t1250;
    } else if (quantity >= 550) {
      return t550;
    } else if (quantity >= 350) {
      return t350;
    } else if (quantity >= 50) {
      return t50;
    } else {
      return t1;
    }
  }

  const profitPercent = getProfitPercent(qty);
  const profitVal = baseTotalAfterDisc * (profitPercent / 100);
  const finalTotal = baseTotalAfterDisc + profitVal;

  const unitCost = qty > 0 ? finalTotal / qty : 0;

  // Show/Hide Discount row
  const rowDiscount = document.getElementById('invRowDiscount');
  if (rowDiscount) {
    if (discountPercent > 0) {
      rowDiscount.classList.remove('hidden');
      document.getElementById('invDiscountPercent').innerText = `${discountPercent}%`;
      document.getElementById('invDiscountVal').innerText = `-${discountVal.toFixed(2)} SR`;
    } else {
      rowDiscount.classList.add('hidden');
    }
  }

  // Profit Margin Row
  const profitRow = document.getElementById('invRowProfit');
  if (profitRow) {
    if (profitPercent > 0 && finalTotal > 0) {
      profitRow.classList.remove('hidden');
      const invProfitPercentEl = document.getElementById('invProfitPercent');
      const invProfitValEl = document.getElementById('invProfitVal');
      if (invProfitPercentEl) invProfitPercentEl.innerText = `${profitPercent}%`;
      if (invProfitValEl) invProfitValEl.innerText = `+${profitVal.toFixed(2)} SR`;
    } else {
      profitRow.classList.add('hidden');
    }
  }

  // Update badge details
  document.getElementById('jobTypeBadge').innerText = badgeName;
  document.getElementById('gsmBadge').innerText = specName;

  document.getElementById('invSheetSize').innerText = "N/A";
  document.getElementById('invCutSize').innerText = "N/A";
  document.getElementById('invLayoutType').innerText = "N/A";
  document.getElementById('invQty').innerText = `${qty} pcs`;

  // Totals & VAT Breakdown
  const subTotal = finalTotal;
  const vatVal = subTotal * 0.15;
  const totalCostWithVat = subTotal + vatVal;
  const unitCostNoVat = qty > 0 ? subTotal / qty : 0;
  const unitCostWithVat = qty > 0 ? totalCostWithVat / qty : 0;

  const elSubTotal = document.getElementById('invSubTotalVal');
  if (elSubTotal) elSubTotal.innerText = `${subTotal.toFixed(2)} SR`;

  const elVat = document.getElementById('invVatVal');
  if (elVat) elVat.innerText = `+${vatVal.toFixed(2)} SR`;

  const elTotalWithVat = document.getElementById('invTotalWithVatVal');
  if (elTotalWithVat) elTotalWithVat.innerText = `${totalCostWithVat.toFixed(2)} SR`;

  const elTotalLegacy = document.getElementById('invTotalVal');
  if (elTotalLegacy) elTotalLegacy.innerText = `${totalCostWithVat.toFixed(2)} SR`;

  const elUnitNoVat = document.getElementById('invUnitCostNoVatVal');
  if (elUnitNoVat) elUnitNoVat.innerText = `${unitCostNoVat.toFixed(3)} SR`;

  const elUnitWithVat = document.getElementById('invUnitCostWithVatVal');
  if (elUnitWithVat) elUnitWithVat.innerText = `${unitCostWithVat.toFixed(3)} SR`;

  const elUnitLegacy = document.getElementById('invUnitCostVal');
  if (elUnitLegacy) elUnitLegacy.innerText = `${unitCostWithVat.toFixed(3)} SR`;
}

// --- Quantity Tiered Surcharge & Volume Discount Pricing Logic ---
function getQuantityPriceMultiplier(qty) {
  return 1.0;
}



function calculateDigitalBagPrice(qty, basePrice = 5.20) {
  const multiplier = getQuantityPriceMultiplier(qty);
  const pricePerPiece = basePrice * multiplier;

  return {
    multiplier: multiplier,
    unitPrice: pricePerPiece.toFixed(2),
    totalCost: (qty * pricePerPiece).toFixed(2)
  };
}

// --- 3D Box Rendering Function with Wall Thickness Support ---
function drawDigital3DBox(L, W, H, T) {
  const container = document.getElementById("digitalBox3dContainer");
  if (!container) return;

  L = parseFloat(L) || 0;
  W = parseFloat(W) || 0;
  H = parseFloat(H) || 0;
  T = parseFloat(T) || 0;

  if (L <= 0 || W <= 0) {
    container.innerHTML = '<div style="color: var(--text-muted); font-size: 0.9rem; text-align: center; padding: 20px;">Please enter valid box dimensions</div>';
    return;
  }

  const displayH = H > 0 ? H : 4;
  const svgWidth = 380;
  const svgHeight = 250;
  
  const cos30 = 0.866;
  const sin30 = 0.5;

  // 3D Vertices for Outer Box
  const p3d = [
    [0, 0, 0], [L, 0, 0], [L, W, 0], [0, W, 0],
    [0, 0, displayH], [L, 0, displayH], [L, W, displayH], [0, W, displayH]
  ];

  const p2d = p3d.map(([x, y, z]) => ({
    x: (x - y) * cos30,
    y: (x + y) * sin30 - z
  }));

  // Inner Box Vertices offset by Wall Thickness (T) if T > 0
  let p2dInner = null;
  if (T > 0 && T < Math.min(L, W) / 2) {
    const inL = L - 2 * T;
    const inW = W - 2 * T;
    const in3d = [
      [T, T, 0], [T + inL, T, 0], [T + inL, T + inW, 0], [T, T + inW, 0],
      [T, T, displayH], [T + inL, T, displayH], [T + inL, T + inW, displayH], [T, T + inW, displayH]
    ];
    p2dInner = in3d.map(([x, y, z]) => ({
      x: (x - y) * cos30,
      y: (x + y) * sin30 - z
    }));
  }

  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  p2d.forEach(p => {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  });

  const boxW = maxX - minX || 1;
  const boxH = maxY - minY || 1;

  const scale = Math.min((svgWidth - 80) / boxW, (svgHeight - 80) / boxH);
  const cx = svgWidth / 2 - ((minX + maxX) / 2) * scale;
  const cy = svgHeight / 2 - ((minY + maxY) / 2) * scale;

  const pts = p2d.map(p => ({
    x: (p.x * scale + cx).toFixed(1),
    y: (p.y * scale + cy).toFixed(1)
  }));

  let inPts = null;
  if (p2dInner) {
    inPts = p2dInner.map(p => ({
      x: (p.x * scale + cx).toFixed(1),
      y: (p.y * scale + cy).toFixed(1)
    }));
  }

  let innerSvgLines = '';
  if (inPts) {
    innerSvgLines = `
      <!-- Inner Wall Offset (Wall Thickness T) -->
      <polygon points="${inPts[4].x},${inPts[4].y} ${inPts[5].x},${inPts[5].y} ${inPts[6].x},${inPts[6].y} ${inPts[7].x},${inPts[7].y}" fill="rgba(244, 63, 94, 0.1)" stroke="#f43f5e" stroke-width="1.5" stroke-dasharray="3 2"/>
      <line x1="${pts[4].x}" y1="${pts[4].y}" x2="${inPts[4].x}" y2="${inPts[4].y}" stroke="#f43f5e" stroke-width="1" stroke-dasharray="2 2" />
      <line x1="${pts[5].x}" y1="${pts[5].y}" x2="${inPts[5].x}" y2="${inPts[5].y}" stroke="#f43f5e" stroke-width="1" stroke-dasharray="2 2" />
      <line x1="${pts[6].x}" y1="${pts[6].y}" x2="${inPts[6].x}" y2="${inPts[6].y}" stroke="#f43f5e" stroke-width="1" stroke-dasharray="2 2" />
      <line x1="${pts[7].x}" y1="${pts[7].y}" x2="${inPts[7].x}" y2="${inPts[7].y}" stroke="#f43f5e" stroke-width="1" stroke-dasharray="2 2" />
    `;
  }

  const svgHTML = `
    <svg width="100%" height="100%" viewBox="0 0 ${svgWidth} ${svgHeight}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="boxGradFront" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#d4af37" stop-opacity="0.25"/>
          <stop offset="100%" stop-color="#b89324" stop-opacity="0.1"/>
        </linearGradient>
        <linearGradient id="boxGradTop" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#f3e5ab" stop-opacity="0.35"/>
          <stop offset="100%" stop-color="#d4af37" stop-opacity="0.15"/>
        </linearGradient>
        <linearGradient id="boxGradSide" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#10b981" stop-opacity="0.2"/>
          <stop offset="100%" stop-color="#065f46" stop-opacity="0.05"/>
        </linearGradient>
      </defs>
      
      <!-- Back wireframe lines -->
      <line x1="${pts[0].x}" y1="${pts[0].y}" x2="${pts[1].x}" y2="${pts[1].y}" stroke="#4b5563" stroke-width="1.5" stroke-dasharray="4 3" />
      <line x1="${pts[0].x}" y1="${pts[0].y}" x2="${pts[3].x}" y2="${pts[3].y}" stroke="#4b5563" stroke-width="1.5" stroke-dasharray="4 3" />
      <line x1="${pts[0].x}" y1="${pts[0].y}" x2="${pts[4].x}" y2="${pts[4].y}" stroke="#4b5563" stroke-width="1.5" stroke-dasharray="4 3" />
      
      <!-- Bottom Face -->
      <polygon points="${pts[0].x},${pts[0].y} ${pts[1].x},${pts[1].y} ${pts[2].x},${pts[2].y} ${pts[3].x},${pts[3].y}" fill="none" stroke="#374151" stroke-width="1"/>

      <!-- Right/Side Face -->
      <polygon points="${pts[1].x},${pts[1].y} ${pts[2].x},${pts[2].y} ${pts[6].x},${pts[6].y} ${pts[5].x},${pts[5].y}" fill="url(#boxGradSide)" stroke="#10b981" stroke-width="1.5"/>

      <!-- Front Face -->
      <polygon points="${pts[3].x},${pts[3].y} ${pts[2].x},${pts[2].y} ${pts[6].x},${pts[6].y} ${pts[7].x},${pts[7].y}" fill="url(#boxGradFront)" stroke="#d4af37" stroke-width="1.5"/>

      <!-- Top Face -->
      <polygon points="${pts[4].x},${pts[4].y} ${pts[5].x},${pts[5].y} ${pts[6].x},${pts[6].y} ${pts[7].x},${pts[7].y}" fill="url(#boxGradTop)" stroke="#f3e5ab" stroke-width="2"/>

      ${innerSvgLines}

      <!-- Key Outer Highlight Edges -->
      <line x1="${pts[4].x}" y1="${pts[4].y}" x2="${pts[5].x}" y2="${pts[5].y}" stroke="#f3e5ab" stroke-width="2" />
      <line x1="${pts[5].x}" y1="${pts[5].y}" x2="${pts[6].x}" y2="${pts[6].y}" stroke="#d4af37" stroke-width="2" />
      <line x1="${pts[6].x}" y1="${pts[6].y}" x2="${pts[7].x}" y2="${pts[7].y}" stroke="#d4af37" stroke-width="2" />
      <line x1="${pts[7].x}" y1="${pts[7].y}" x2="${pts[4].x}" y2="${pts[4].y}" stroke="#f3e5ab" stroke-width="2" />
      <line x1="${pts[1].x}" y1="${pts[1].y}" x2="${pts[5].x}" y2="${pts[5].y}" stroke="#10b981" stroke-width="1.5" />
      <line x1="${pts[2].x}" y1="${pts[2].y}" x2="${pts[6].x}" y2="${pts[6].y}" stroke="#d4af37" stroke-width="2" />
      <line x1="${pts[3].x}" y1="${pts[3].y}" x2="${pts[7].x}" y2="${pts[7].y}" stroke="#d4af37" stroke-width="1.5" />

      <!-- Vertex Dots -->
      <circle cx="${pts[4].x}" cy="${pts[4].y}" r="3" fill="#f3e5ab" />
      <circle cx="${pts[5].x}" cy="${pts[5].y}" r="3" fill="#d4af37" />
      <circle cx="${pts[6].x}" cy="${pts[6].y}" r="3.5" fill="#d4af37" />
      <circle cx="${pts[7].x}" cy="${pts[7].y}" r="3" fill="#d4af37" />
      <circle cx="${pts[2].x}" cy="${pts[2].y}" r="3" fill="#10b981" />

      <!-- Dimension Labels -->
      <text x="${((parseFloat(pts[3].x) + parseFloat(pts[2].x)) / 2).toFixed(1)}" y="${((parseFloat(pts[3].y) + parseFloat(pts[2].y)) / 2 + 16).toFixed(1)}" fill="#d4af37" font-size="11" font-weight="600" text-anchor="middle" font-family="sans-serif">L: ${L} cm</text>
      <text x="${((parseFloat(pts[2].x) + parseFloat(pts[6].x)) / 2 + 25).toFixed(1)}" y="${((parseFloat(pts[2].y) + parseFloat(pts[6].y)) / 2).toFixed(1)}" fill="#10b981" font-size="11" font-weight="600" text-anchor="middle" font-family="sans-serif">W: ${W} cm</text>
      <text x="${((parseFloat(pts[5].x) + parseFloat(pts[6].x)) / 2).toFixed(1)}" y="${((parseFloat(pts[5].y) + parseFloat(pts[6].y)) / 2 - 10).toFixed(1)}" fill="#f3e5ab" font-size="10" font-weight="500" text-anchor="middle" font-family="sans-serif">H: ${H} cm ${document.getElementById('boxDoubleWall')?.checked ? `[Double Wall]${T > 0 ? ` | Wall: ${T}cm` : ''}` : '[Single Wall]'}</text>
    </svg>
  `;

  container.innerHTML = svgHTML;
}

// --- 3D Bag Rendering Function ---
function drawDigital3DBag(L, W, H) {
  const container = document.getElementById("digitalBox3dContainer");
  if (!container) return;

  L = parseFloat(L) || 0;
  W = parseFloat(W) || 0;
  H = parseFloat(H) || 0;

  if (L <= 0 || W <= 0 || H <= 0) {
    container.innerHTML = '<div style="color: var(--text-muted); font-size: 0.9rem; text-align: center; padding: 20px;">Please enter valid Bag dimensions (Length, Width/Gusset, Height)</div>';
    return;
  }

  const svgWidth = 380;
  const svgHeight = 260;
  
  const cos30 = 0.866;
  const sin30 = 0.5;

  // 3D Isometric Coordinates for Upright Standing Bag
  const p3d = [
    [0, 0, 0], [L, 0, 0], [L, W, 0], [0, W, 0],
    [0, 0, H], [L, 0, H], [L, W, H], [0, W, H]
  ];

  const p2d = p3d.map(([x, y, z]) => ({
    x: (x - y) * cos30,
    y: (x + y) * sin30 - z
  }));

  // Side Gusset Fold Crease Points on right panel
  const midZ = Math.min(W * 0.75, H * 0.35);
  const pGussetMid3d = [
    [L, W / 2, H],
    [L, W / 2, midZ]
  ];
  const pGusset2d = pGussetMid3d.map(([x, y, z]) => ({
    x: (x - y) * cos30,
    y: (x + y) * sin30 - z
  }));

  // Top Handle Turnover Line (green fold near top edge)
  const topTurnH = H - Math.min(2.0, H * 0.12);
  const pTopFold3d = [
    [0, 0, topTurnH], [L, 0, topTurnH], [L, W, topTurnH]
  ];
  const pTopFold2d = pTopFold3d.map(([x, y, z]) => ({
    x: (x - y) * cos30,
    y: (x + y) * sin30 - z
  }));

  // Bottom Fold Line (green fold near bottom edge)
  const botFoldH = Math.min(midZ, H * 0.2);
  const pBotFold3d = [
    [0, 0, botFoldH], [L, 0, botFoldH], [L, W, botFoldH]
  ];
  const pBotFold2d = pBotFold3d.map(([x, y, z]) => ({
    x: (x - y) * cos30,
    y: (x + y) * sin30 - z
  }));

  // Bounding box calculation for scaling
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  p2d.concat(pGusset2d).forEach(p => {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  });

  minY -= (H * 0.25);

  const boxW = maxX - minX || 1;
  const boxH = maxY - minY || 1;

  const scale = Math.min((svgWidth - 90) / boxW, (svgHeight - 70) / boxH);
  const cx = svgWidth / 2 - ((minX + maxX) / 2) * scale;
  const cy = svgHeight / 2 - ((minY + maxY) / 2) * scale + 10;

  const pts = p2d.map(p => ({
    x: (p.x * scale + cx).toFixed(1),
    y: (p.y * scale + cy).toFixed(1)
  }));

  const gMidPts = pGusset2d.map(p => ({
    x: (p.x * scale + cx).toFixed(1),
    y: (p.y * scale + cy).toFixed(1)
  }));
  const topFoldPts = pTopFold2d.map(p => ({
    x: (p.x * scale + cx).toFixed(1),
    y: (p.y * scale + cy).toFixed(1)
  }));
  const botFoldPts = pBotFold2d.map(p => ({
    x: (p.x * scale + cx).toFixed(1),
    y: (p.y * scale + cy).toFixed(1)
  }));

  // Handle loop coordinates (attached at 30% and 70% of Front Top Rim p4-p5 & Back Top Rim p7-p6)
  const fH1 = { x: parseFloat(pts[4].x) + (parseFloat(pts[5].x) - parseFloat(pts[4].x)) * 0.3, y: parseFloat(pts[4].y) + (parseFloat(pts[5].y) - parseFloat(pts[4].y)) * 0.3 };
  const fH2 = { x: parseFloat(pts[4].x) + (parseFloat(pts[5].x) - parseFloat(pts[4].x)) * 0.7, y: parseFloat(pts[4].y) + (parseFloat(pts[5].y) - parseFloat(pts[4].y)) * 0.7 };
  const fHMid = { x: (fH1.x + fH2.x) / 2, y: Math.min(fH1.y, fH2.y) - (scale * H * 0.28) };

  const bH1 = { x: parseFloat(pts[7].x) + (parseFloat(pts[6].x) - parseFloat(pts[7].x)) * 0.3, y: parseFloat(pts[7].y) + (parseFloat(pts[6].y) - parseFloat(pts[7].y)) * 0.3 };
  const bH2 = { x: parseFloat(pts[7].x) + (parseFloat(pts[6].x) - parseFloat(pts[7].x)) * 0.7, y: parseFloat(pts[7].y) + (parseFloat(pts[6].y) - parseFloat(pts[7].y)) * 0.7 };
  const bHMid = { x: (bH1.x + bH2.x) / 2, y: Math.min(bH1.y, bH2.y) - (scale * H * 0.28) };

  const svgHTML = `
    <svg width="100%" height="100%" viewBox="0 0 ${svgWidth} ${svgHeight}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="bagGradFront" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#d4af37" stop-opacity="0.3"/>
          <stop offset="100%" stop-color="#b89324" stop-opacity="0.12"/>
        </linearGradient>
        <linearGradient id="bagGradSide" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#10b981" stop-opacity="0.25"/>
          <stop offset="100%" stop-color="#065f46" stop-opacity="0.08"/>
        </linearGradient>
        <linearGradient id="bagGradMouth" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.2"/>
          <stop offset="100%" stop-color="#d4af37" stop-opacity="0.05"/>
        </linearGradient>
        
        <!-- Arrowhead Marker for Red Dimension Arrows -->
        <marker id="arrowRed" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="#ef4444" />
        </marker>
      </defs>

      <!-- Back Handle Loop -->
      <path d="M ${bH1.x},${bH1.y} Q ${bHMid.x},${bHMid.y} ${bH2.x},${bH2.y}" fill="none" stroke="#9ca3af" stroke-width="3" stroke-linecap="round" opacity="0.6"/>

      <!-- Back Wireframe Lines -->
      <line x1="${pts[0].x}" y1="${pts[0].y}" x2="${pts[1].x}" y2="${pts[1].y}" stroke="#4b5563" stroke-width="1.2" stroke-dasharray="4 3" />
      <line x1="${pts[0].x}" y1="${pts[0].y}" x2="${pts[3].x}" y2="${pts[3].y}" stroke="#4b5563" stroke-width="1.2" stroke-dasharray="4 3" />
      <line x1="${pts[0].x}" y1="${pts[0].y}" x2="${pts[4].x}" y2="${pts[4].y}" stroke="#4b5563" stroke-width="1.2" stroke-dasharray="4 3" />

      <!-- Side Gusset Right Face -->
      <polygon points="${pts[1].x},${pts[1].y} ${pts[2].x},${pts[2].y} ${pts[6].x},${pts[6].y} ${pts[5].x},${pts[5].y}" fill="url(#bagGradSide)" stroke="#10b981" stroke-width="1.5"/>

      <!-- Front Main Face -->
      <polygon points="${pts[3].x},${pts[3].y} ${pts[2].x},${pts[2].y} ${pts[6].x},${pts[6].y} ${pts[7].x},${pts[7].y}" fill="url(#bagGradFront)" stroke="#d4af37" stroke-width="2"/>

      <!-- Top Mouth Inner Shadow -->
      <polygon points="${pts[4].x},${pts[4].y} ${pts[5].x},${pts[5].y} ${pts[6].x},${pts[6].y} ${pts[7].x},${pts[7].y}" fill="url(#bagGradMouth)" stroke="#f3e5ab" stroke-width="1.5" stroke-dasharray="3 2"/>

      <!-- Green Fold Crease Lines (Turnover Top, Bottom Fold, Side Gusset Creases) -->
      <!-- Top Turnover Fold Line -->
      <line x1="${topFoldPts[0].x}" y1="${topFoldPts[0].y}" x2="${topFoldPts[1].x}" y2="${topFoldPts[1].y}" stroke="#10b981" stroke-width="1.5" stroke-dasharray="3 2"/>
      <line x1="${topFoldPts[1].x}" y1="${topFoldPts[1].y}" x2="${topFoldPts[2].x}" y2="${topFoldPts[2].y}" stroke="#10b981" stroke-width="1.5" stroke-dasharray="3 2"/>

      <!-- Bottom Base Fold Line -->
      <line x1="${botFoldPts[0].x}" y1="${botFoldPts[0].y}" x2="${botFoldPts[1].x}" y2="${botFoldPts[1].y}" stroke="#10b981" stroke-width="1.5" stroke-dasharray="3 2"/>
      <line x1="${botFoldPts[1].x}" y1="${botFoldPts[1].y}" x2="${botFoldPts[2].x}" y2="${botFoldPts[2].y}" stroke="#10b981" stroke-width="1.5" stroke-dasharray="3 2"/>

      <!-- Side Gusset Vertical Crease & V-Fold -->
      <line x1="${pts[5].x}" y1="${pts[5].y}" x2="${gMidPts[1].x}" y2="${gMidPts[1].y}" stroke="#10b981" stroke-width="1.5" stroke-dasharray="3 2"/>
      <line x1="${pts[1].x}" y1="${pts[1].y}" x2="${gMidPts[1].x}" y2="${gMidPts[1].y}" stroke="#10b981" stroke-width="1.5" stroke-dasharray="3 2"/>
      <line x1="${pts[2].x}" y1="${pts[2].y}" x2="${gMidPts[1].x}" y2="${gMidPts[1].y}" stroke="#10b981" stroke-width="1.5" stroke-dasharray="3 2"/>

      <!-- Front Handle Loop -->
      <path d="M ${fH1.x},${fH1.y} Q ${fHMid.x},${fHMid.y} ${fH2.x},${fH2.y}" fill="none" stroke="#f3e5ab" stroke-width="3" stroke-linecap="round"/>

      <!-- Key Outer Edges & Vertices -->
      <line x1="${pts[4].x}" y1="${pts[4].y}" x2="${pts[5].x}" y2="${pts[5].y}" stroke="#f3e5ab" stroke-width="2" />
      <line x1="${pts[5].x}" y1="${pts[5].y}" x2="${pts[6].x}" y2="${pts[6].y}" stroke="#d4af37" stroke-width="2" />
      <line x1="${pts[6].x}" y1="${pts[6].y}" x2="${pts[7].x}" y2="${pts[7].y}" stroke="#d4af37" stroke-width="2" />
      <line x1="${pts[7].x}" y1="${pts[7].y}" x2="${pts[4].x}" y2="${pts[4].y}" stroke="#f3e5ab" stroke-width="2" />
      <line x1="${pts[1].x}" y1="${pts[1].y}" x2="${pts[5].x}" y2="${pts[5].y}" stroke="#10b981" stroke-width="2" />
      <line x1="${pts[2].x}" y1="${pts[2].y}" x2="${pts[6].x}" y2="${pts[6].y}" stroke="#d4af37" stroke-width="2" />
      <line x1="${pts[3].x}" y1="${pts[3].y}" x2="${pts[7].x}" y2="${pts[7].y}" stroke="#d4af37" stroke-width="1.5" />

      <!-- Vertex Dots -->
      <circle cx="${pts[4].x}" cy="${pts[4].y}" r="3" fill="#f3e5ab" />
      <circle cx="${pts[5].x}" cy="${pts[5].y}" r="3" fill="#d4af37" />
      <circle cx="${pts[6].x}" cy="${pts[6].y}" r="3.5" fill="#d4af37" />
      <circle cx="${pts[7].x}" cy="${pts[7].y}" r="3" fill="#d4af37" />
      <circle cx="${pts[2].x}" cy="${pts[2].y}" r="3" fill="#10b981" />

      <!-- Red Dimension Arrows (matching Bag 3d wire look.jpg) -->
      <!-- Height H Arrow (vertical on left) -->
      <line x1="${(parseFloat(pts[4].x) - 22).toFixed(1)}" y1="${pts[4].y}" x2="${(parseFloat(pts[0].x) - 22).toFixed(1)}" y2="${pts[0].y}" stroke="#ef4444" stroke-width="1.8" marker-start="url(#arrowRed)" marker-end="url(#arrowRed)"/>
      <text x="${(parseFloat(pts[4].x) - 34).toFixed(1)}" y="${((parseFloat(pts[4].y) + parseFloat(pts[0].y)) / 2).toFixed(1)}" fill="#ef4444" font-size="12" font-weight="700" text-anchor="middle" font-family="sans-serif">H</text>

      <!-- Length L Arrow (along bottom front) -->
      <line x1="${pts[3].x}" y1="${(parseFloat(pts[3].y) + 16).toFixed(1)}" x2="${pts[2].x}" y2="${(parseFloat(pts[2].y) + 16).toFixed(1)}" stroke="#ef4444" stroke-width="1.8" marker-start="url(#arrowRed)" marker-end="url(#arrowRed)"/>
      <text x="${((parseFloat(pts[3].x) + parseFloat(pts[2].x)) / 2).toFixed(1)}" y="${((parseFloat(pts[3].y) + parseFloat(pts[2].y)) / 2 + 32).toFixed(1)}" fill="#ef4444" font-size="12" font-weight="700" text-anchor="middle" font-family="sans-serif">L: ${L} cm</text>

      <!-- Width/Gusset W Arrow (along bottom side) -->
      <line x1="${pts[2].x}" y1="${(parseFloat(pts[2].y) + 16).toFixed(1)}" x2="${pts[1].x}" y2="${(parseFloat(pts[1].y) + 16).toFixed(1)}" stroke="#ef4444" stroke-width="1.8" marker-start="url(#arrowRed)" marker-end="url(#arrowRed)"/>
      <text x="${((parseFloat(pts[2].x) + parseFloat(pts[1].x)) / 2 + 18).toFixed(1)}" y="${((parseFloat(pts[2].y) + parseFloat(pts[1].y)) / 2 + 32).toFixed(1)}" fill="#ef4444" font-size="12" font-weight="700" text-anchor="middle" font-family="sans-serif">W/G: ${W} cm</text>
    </svg>
  `;

  container.innerHTML = svgHTML;
}

// --- 3D Box Auto Update Listeners ---
function initDigital3DListeners() {
  const inputL = document.getElementById("itemWidth");
  const inputW = document.getElementById("itemHeight");
  const inputH = document.getElementById("boxDepthH");
  const inputT = document.getElementById("wallThickness");
  const inputLock = document.getElementById("insideFoldLock");
  const inputDouble = document.getElementById("boxDoubleWall");

  const updateBox = () => {
    const L = parseFloat(inputL ? inputL.value : 0) || 0;
    const W = parseFloat(inputW ? inputW.value : 0) || 0;
    const H = parseFloat(inputH ? inputH.value : 0) || 0;
    const isDouble = document.getElementById('boxDoubleWall')?.checked || false;
    const T = isDouble ? (parseFloat(inputT ? inputT.value : 0) || 0) : 0;

    if (currentPaperMode === 'bags') {
      drawDigital3DBag(L, W, H);
    } else {
      drawDigital3DBox(L, W, H, T);
    }
  };

  [inputL, inputW, inputH, inputT, inputLock, inputDouble].forEach(inp => {
    if (inp) {
      inp.addEventListener("input", updateBox);
      inp.addEventListener("change", updateBox);
    }
  });

  updateBox();
}


document.addEventListener("DOMContentLoaded", initDigital3DListeners);
setTimeout(initDigital3DListeners, 300);



