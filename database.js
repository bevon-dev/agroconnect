// Simple in-memory database (no native dependencies needed)
const data = {
  farmers: [],
  orders: [],
  loans: [],
  reports: [],
  listings: []
};

// ── FARMER FUNCTIONS ──────────────────────────────────────
function getFarmer(phone) {
  return data.farmers.find(f => f.phone === phone);
}

function registerFarmer(phone, name, location, crop) {
  const existing = data.farmers.find(f => f.phone === phone);
  if (existing) return existing.farmer_id;
  
  const farmerId = 'AGR-' + Math.floor(10000 + Math.random() * 90000);
  data.farmers.push({
    id: data.farmers.length + 1,
    phone,
    name,
    location,
    crop,
    farmer_id: farmerId,
    registered_at: new Date().toLocaleString()
  });
  return farmerId;
}

function getAllFarmers() {
  return [...data.farmers].reverse();
}

// ── ORDER FUNCTIONS ───────────────────────────────────────
function createOrder(phone, item, quantity, total) {
  const ref = 'ORD' + Math.floor(100000 + Math.random() * 900000);
  data.orders.push({
    id: data.orders.length + 1,
    phone,
    item,
    quantity,
    total,
    status: 'pending',
    ordered_at: new Date().toLocaleString()
  });
  return ref;
}

function getAllOrders() {
  return [...data.orders].reverse();
}

// ── LOAN FUNCTIONS ────────────────────────────────────────
function createLoan(phone, amount) {
  data.loans.push({
    id: data.loans.length + 1,
    phone,
    amount,
    status: 'pending',
    applied_at: new Date().toLocaleString()
  });
}

function getAllLoans() {
  return [...data.loans].reverse();
}

// ── REPORT FUNCTIONS ──────────────────────────────────────
function createReport(phone, issue, severity) {
  const ref = 'RPT' + Math.floor(10000 + Math.random() * 90000);
  data.reports.push({
    id: data.reports.length + 1,
    phone,
    issue,
    severity,
    reported_at: new Date().toLocaleString()
  });
  return ref;
}

function getAllReports() {
  return [...data.reports].reverse();
}

// ── LISTING FUNCTIONS ─────────────────────────────────────
function createListing(phone, crop, quantity, price) {
  const ref = 'LST' + Math.floor(10000 + Math.random() * 90000);
  data.listings.push({
    id: data.listings.length + 1,
    phone,
    crop,
    quantity,
    price,
    status: 'active',
    listed_at: new Date().toLocaleString()
  });
  return ref;
}

function getAllListings() {
  return [...data.listings].reverse();
}

module.exports = {
  getFarmer, registerFarmer, getAllFarmers,
  createOrder, getAllOrders,
  createLoan, getAllLoans,
  createReport, getAllReports,
  createListing, getAllListings
};