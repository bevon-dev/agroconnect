const db = require('./database');

// Stores session state per phone number
const sessions = {};

function getSession(phone) {
  if (!sessions[phone]) {
    sessions[phone] = { state: 'main', data: {} };
  }
  return sessions[phone];
}

function clearSession(phone) {
  delete sessions[phone];
}

function handleUSSD({ phoneNumber, text }) {
  const phone = phoneNumber;
  const input = text.split('*').pop().trim();
  const session = getSession(phone);

  // Fresh session — show main menu
  if (text === '') {
    session.state = 'main';
    session.data = {};
    return mainMenu();
  }

  return route(session, input, phone);
}

function route(session, input, phone) {
  const { state } = session;

  // ── MAIN MENU ──────────────────────────────────────────
  if (state === 'main') {
    if (input === '1') { session.state = 'reg_name'; return ask('FARMER REGISTRATION\nStep 1 of 3\n\nEnter your full name:'); }
    if (input === '2') { session.state = 'fert_menu'; return fertMenu(); }
    if (input === '3') { session.state = 'sell_crop'; return sellCropMenu(); }
    if (input === '4') { session.state = 'loan_menu'; return loanMenu(phone); }
    if (input === '5') { session.state = 'report_menu'; return reportMenu(); }
    if (input === '6') { session.state = 'weather'; return weatherScreen(); }
    if (input === '0') { return accountScreen(phone); }
    return invalidOption();
  }

  // ── REGISTRATION ───────────────────────────────────────
  if (state === 'reg_name') {
    session.data.name = input;
    session.state = 'reg_location';
    return ask('FARMER REGISTRATION\nStep 2 of 3\n\nEnter your sub-county:\n(e.g. Meru, Nakuru, Kisumu)');
  }

  if (state === 'reg_location') {
    session.data.location = input;
    session.state = 'reg_crop';
    return ask('FARMER REGISTRATION\nStep 3 of 3\n\nSelect main crop:\n1. Maize\n2. Wheat\n3. Tea\n4. Vegetables\n5. Coffee\n6. Other');
  }

  if (state === 'reg_crop') {
    const crops = { '1':'Maize','2':'Wheat','3':'Tea','4':'Vegetables','5':'Coffee','6':'Other' };
    session.data.crop = crops[input] || 'Other';
    const farmerId = db.registerFarmer(phone, session.data.name, session.data.location, session.data.crop);
    clearSession(phone);
    return end(`✅ REGISTRATION SUCCESS!\n\nWelcome, ${session.data.name}!\nFarmer ID: ${farmerId}\nLocation: ${session.data.location}\nCrop: ${session.data.crop}\n\nYou will receive a\nconfirmation SMS shortly.`);
  }

  // ── FERTILIZER ─────────────────────────────────────────
  if (state === 'fert_menu') {
    if (input === '0') { session.state = 'main'; return mainMenu(); }
    const items = { '1':['DAP (50kg)',3200],'2':['CAN (50kg)',2800],'3':['NPK 17:17:17',3500],'4':['Urea (50kg)',2600],'5':['Organic Compost',800],'6':['Foliar Spray',450] };
    if (!items[input]) return invalidOption();
    session.data.fertItem = items[input][0];
    session.data.fertPrice = items[input][1];
    session.state = 'fert_qty';
    return ask(`ORDER: ${session.data.fertItem}\nPrice: KES ${session.data.fertPrice}/bag\n\nHow many bags do you need?\n(Enter a number e.g. 5)`);
  }

  if (state === 'fert_qty') {
    const qty = parseInt(input);
    if (isNaN(qty) || qty < 1) return ask('Please enter a valid number of bags:');
    session.data.fertQty = qty;
    session.data.fertTotal = qty * session.data.fertPrice;
    session.state = 'fert_confirm';
    return ask(`CONFIRM ORDER\n\nItem: ${session.data.fertItem}\nQty: ${qty} bags\nTotal: KES ${session.data.fertTotal.toLocaleString()}\nDelivery: 2-3 days\nPayment: M-Pesa on delivery\n\n1. Confirm Order\n2. Cancel`);
  }

  if (state === 'fert_confirm') {
    if (input === '1') {
      const ref = db.createOrder(phone, session.data.fertItem, session.data.fertQty, session.data.fertTotal);
      clearSession(phone);
      return end(`✅ ORDER CONFIRMED!\n\nRef: ${ref}\n${session.data.fertItem}\nQty: ${session.data.fertQty} bags\nTotal: KES ${session.data.fertTotal.toLocaleString()}\n\nDelivery in 2-3 days.\nYou will get SMS updates.`);
    }
    session.state = 'main';
    return mainMenu();
  }

  // ── SELL PRODUCE ───────────────────────────────────────
  if (state === 'sell_crop') {
    if (input === '0') { session.state = 'main'; return mainMenu(); }
    const crops = { '1':'Maize','2':'Wheat','3':'Tomatoes','4':'Potatoes','5':'Beans','6':'Vegetables' };
    if (!crops[input]) return invalidOption();
    session.data.sellCrop = crops[input];
    session.state = 'sell_qty';
    return ask(`SELL: ${session.data.sellCrop}\n\nEnter quantity available:\n(e.g. 20 for 20 bags)`);
  }

  if (state === 'sell_qty') {
    session.data.sellQty = input;
    session.state = 'sell_price';
    return ask(`SELL: ${session.data.sellCrop}\nQty: ${input} bags\n\nEnter your asking price (KES):\n(e.g. 2500 per bag)`);
  }

  if (state === 'sell_price') {
    session.data.sellPrice = input;
    const ref = db.createListing(phone, session.data.sellCrop, session.data.sellQty, session.data.sellPrice);
    clearSession(phone);
    return end(`✅ LISTING CREATED!\n\nID: ${ref}\nCrop: ${session.data.sellCrop}\nQty: ${session.data.sellQty} bags\nPrice: KES ${session.data.sellPrice}/bag\n\nBuyers in your area\nwill be notified via SMS\nwithin 24 hours.`);
  }

  // ── LOAN ───────────────────────────────────────────────
  if (state === 'loan_menu') {
    if (input === '0') { session.state = 'main'; return mainMenu(); }
    const amounts = { '1':5000,'2':10000,'3':15000 };
    if (!amounts[input]) return invalidOption();
    session.data.loanAmount = amounts[input];
    session.state = 'loan_confirm';
    const repay = Math.round(session.data.loanAmount * 1.08);
    return ask(`LOAN APPLICATION\n\nAmount: KES ${session.data.loanAmount.toLocaleString()}\nTerm: 3 months\nInterest: 8% flat\nRepayment: KES ${repay.toLocaleString()}\n\nDisbursed via M-Pesa\n\n1. CONFIRM & APPLY\n2. Cancel`);
  }

  if (state === 'loan_confirm') {
    if (input === '1') {
      db.createLoan(phone, session.data.loanAmount);
      clearSession(phone);
      return end(`✅ LOAN APPROVED!\n\nAmount: KES ${session.data.loanAmount.toLocaleString()}\nStatus: PROCESSING\n\nM-Pesa disbursement\nwithin 5 minutes.\n\nRepay within 3 months\nto keep good credit score.`);
    }
    session.state = 'main';
    return mainMenu();
  }

  // ── REPORT ─────────────────────────────────────────────
  if (state === 'report_menu') {
    if (input === '0') { session.state = 'main'; return mainMenu(); }
    const issues = { '1':'Pest Infestation','2':'Crop Disease','3':'Drought/Water Stress','4':'Market Price Complaint','5':'Stolen Farm Inputs','6':'Other Emergency' };
    if (!issues[input]) return invalidOption();
    session.data.issue = issues[input];
    session.state = 'report_severity';
    return ask(`REPORT: ${session.data.issue}\n\nHow severe is the problem?\n\n1. Low - Minor issue\n2. Medium - Affecting yield\n3. HIGH - Urgent help needed`);
  }

  if (state === 'report_severity') {
    const levels = { '1':'Low','2':'Medium','3':'HIGH - URGENT' };
    session.data.severity = levels[input] || 'Unknown';
    const ref = db.createReport(phone, session.data.issue, session.data.severity);
    clearSession(phone);
    return end(`✅ REPORT SUBMITTED\n\nRef: ${ref}\nIssue: ${session.data.issue}\nSeverity: ${session.data.severity}\n\nYour county extension\nofficer has been alerted.\nResponse within 24 hours.\n\nEmergency: 0800 723 743`);
  }

  // ── WEATHER ────────────────────────────────────────────
  if (state === 'weather') {
    if (input === '0') { session.state = 'main'; return mainMenu(); }
    if (input === '1') return end(`7-DAY FORECAST\nCentral Kenya\n\nMon: ⛅ 24°C Light rain\nTue: ☀️ 27°C Clear\nWed: 🌧 22°C Heavy rain\nThu: 🌧 21°C Heavy rain\nFri: ⛅ 23°C Overcast\nSat: ☀️ 26°C Clear\nSun: ☀️ 28°C Sunny\n\nBest planting: Sat-Sun`);
    if (input === '2') return end(`SEASONAL TIPS\nLong Rains 2025\n\n🌱 Plant maize by Mar 15\n💧 Use mulch in dry spells\n🐛 Watch for Fall Armyworm\n🌿 Apply DAP 4-6wks after\n   planting\n📦 Prepare storage by June`);
    return invalidOption();
  }

  // Back to main if lost
  session.state = 'main';
  return mainMenu();
}

// ── SCREEN HELPERS ─────────────────────────────────────────
function mainMenu() {
  return `CON AgroConnect 🌱
━━━━━━━━━━━━━━━━
Welcome, Farmer!

1. Register / My Profile
2. Order Fertilizer
3. Sell My Produce
4. Apply for Loan
5. Report a Problem
6. Weather & Tips
0. My Account`;
}

function fertMenu() {
  return `CON AgroConnect 🌱
━━━━━━━━━━━━━━━━
ORDER FERTILIZER

1. DAP (50kg)    KES 3,200
2. CAN (50kg)    KES 2,800
3. NPK 17:17:17  KES 3,500
4. Urea (50kg)   KES 2,600
5. Organic       KES   800
6. Foliar Spray  KES   450
0. Back`;
}

function sellCropMenu() {
  return `CON AgroConnect 🌱
━━━━━━━━━━━━━━━━
SELL MY PRODUCE

1. Maize (per 90kg bag)
2. Wheat (per 90kg bag)
3. Tomatoes (per crate)
4. Potatoes (per bag)
5. Beans (per 90kg bag)
6. Vegetables (per kg)
0. Back`;
}

function loanMenu(phone) {
  const farmer = db.getFarmer(phone);
  const name = farmer ? farmer.name : 'Farmer';
  return `CON AgroConnect 🌱
━━━━━━━━━━━━━━━━
FARM LOAN - ${name}
Credit Score: ●●●●○
Limit: KES 15,000

1. Apply - KES  5,000
2. Apply - KES 10,000
3. Apply - KES 15,000
4. Check Loan Status
5. Repay Loan
0. Back`;
}

function reportMenu() {
  return `CON AgroConnect 🌱
━━━━━━━━━━━━━━━━
REPORT A PROBLEM

1. Pest Infestation
2. Crop Disease
3. Drought/Water Stress
4. Market Price Complaint
5. Stolen Farm Inputs
6. Other Emergency
0. Back`;
}

function weatherScreen() {
  return `CON AgroConnect 🌱
━━━━━━━━━━━━━━━━
WEATHER & TIPS
Central Kenya

Today:    ⛅ 24°C Rain
Tomorrow: ☀️ 27°C Clear
Day 3:    🌧 22°C Heavy

⚠️ Apply fungicide before
heavy rain on Wednesday.

1. Full 7-Day Forecast
2. Seasonal Planting Tips
0. Back`;
}

function accountScreen(phone) {
  const farmer = db.getFarmer(phone);
  if (!farmer) {
    return `CON AgroConnect 🌱
━━━━━━━━━━━━━━━━
NOT REGISTERED YET

Please register first.

1. Register Now
0. Back`;
  }
  return `END AgroConnect 🌱
━━━━━━━━━━━━━━━━
MY ACCOUNT

Name: ${farmer.name}
ID: ${farmer.farmer_id}
Location: ${farmer.location}
Crop: ${farmer.crop}

Registered: ${farmer.registered_at.split(' ')[0]}`;
}

function ask(text) { return `CON AgroConnect 🌱\n━━━━━━━━━━━━━━━━\n${text}`; }
function end(text) { return `END AgroConnect 🌱\n━━━━━━━━━━━━━━━━\n${text}`; }
function invalidOption() { return `CON AgroConnect 🌱\n━━━━━━━━━━━━━━━━\n⚠️ Invalid option.\n\nPlease try again.\n\n0. Back to Main Menu`; }

module.exports = { handleUSSD };