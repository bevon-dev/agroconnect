require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const path = require('path');
const { handleUSSD } = require('./ussd');
const db = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(bodyParser.urlencoded({ extended: false }));
app.use(bodyParser.json());
app.use(express.static('public'));

// ── USSD ENDPOINT ─────────────────────────────────────────
// Africa's Talking calls this when a farmer dials *384*275#
app.post('/ussd', (req, res) => {
  const { sessionId, phoneNumber, networkCode, text } = req.body;

  console.log(`📱 USSD | Phone: ${phoneNumber} | Input: "${text}"`);

  const response = handleUSSD({ sessionId, phoneNumber, text });

  res.set('Content-Type', 'text/plain');
  res.send(response);
});

// ── ADMIN DASHBOARD ───────────────────────────────────────
app.get('/', (req, res) => {
  const farmers  = db.getAllFarmers();
  const orders   = db.getAllOrders();
  const loans    = db.getAllLoans();
  const reports  = db.getAllReports();
  const listings = db.getAllListings();

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>AgroConnect Admin</title>
<link href="https://fonts.googleapis.com/css2?family=Nunito:wght@300;400;600;700;800&family=Share+Tech+Mono&display=swap" rel="stylesheet">
<style>
:root{--bg:#0a0f07;--panel:#0f1a0c;--green:#2ecc71;--green-dim:#1a7a43;--border:#1e3d1e;--text:#d4f5e0;--dim:#5a8a6a;--amber:#f39c12;--red:#e74c3c;--sky:#3498db}
*{box-sizing:border-box;margin:0;padding:0}
body{background:var(--bg);color:var(--text);font-family:'Nunito',sans-serif;padding:32px 24px 60px;min-height:100vh}
.header{margin-bottom:36px;padding-bottom:20px;border-bottom:1px solid var(--border)}
.eyebrow{font-size:10px;letter-spacing:.25em;text-transform:uppercase;color:var(--green);margin-bottom:8px}
h1{font-size:36px;font-weight:800;color:#fff;letter-spacing:-0.02em}
h1 span{color:var(--green)}
.meta{font-size:12px;color:var(--dim);margin-top:6px}
.kpi-row{display:grid;grid-template-columns:repeat(5,1fr);gap:12px;margin-bottom:32px}
.kpi{background:var(--panel);border:1px solid var(--border);border-radius:8px;padding:18px;position:relative;overflow:hidden}
.kpi::after{content:'';position:absolute;bottom:0;left:0;right:0;height:2px}
.kpi.g::after{background:linear-gradient(to right,var(--green),transparent)}
.kpi.a::after{background:linear-gradient(to right,var(--amber),transparent)}
.kpi.r::after{background:linear-gradient(to right,var(--red),transparent)}
.kpi.s::after{background:linear-gradient(to right,var(--sky),transparent)}
.kpi.d::after{background:linear-gradient(to right,#a878e8,transparent)}
.kpi-label{font-size:9px;letter-spacing:.2em;text-transform:uppercase;color:var(--dim);margin-bottom:8px}
.kpi-val{font-size:38px;font-weight:300;line-height:1;font-family:'Share Tech Mono',monospace}
.kpi.g .kpi-val{color:var(--green)}.kpi.a .kpi-val{color:var(--amber)}.kpi.r .kpi-val{color:var(--red)}.kpi.s .kpi-val{color:var(--sky)}.kpi.d .kpi-val{color:#a878e8}
.section{margin-bottom:32px}
.section-title{font-size:13px;letter-spacing:.15em;text-transform:uppercase;color:var(--green);margin-bottom:14px;display:flex;align-items:center;gap:8px}
.section-title::before{content:'';width:16px;height:1px;background:var(--green)}
table{width:100%;border-collapse:collapse;font-size:12px}
th{background:#0d2910;color:var(--dim);padding:10px 14px;text-align:left;font-size:9px;letter-spacing:.15em;text-transform:uppercase;font-weight:600}
td{padding:10px 14px;border-bottom:1px solid var(--border);color:var(--text);font-family:'Share Tech Mono',monospace;font-size:11px}
tr:hover td{background:rgba(46,204,113,0.03)}
.badge{display:inline-block;padding:2px 8px;border-radius:99px;font-size:9px;letter-spacing:.05em;font-family:'Nunito',sans-serif;font-weight:700}
.badge.pending{background:rgba(243,156,18,.15);color:var(--amber)}
.badge.active{background:rgba(46,204,113,.15);color:var(--green)}
.badge.high{background:rgba(231,76,60,.15);color:var(--red)}
.badge.medium{background:rgba(243,156,18,.15);color:var(--amber)}
.badge.low{background:rgba(52,152,219,.15);color:var(--sky)}
.empty{padding:20px;text-align:center;color:var(--dim);font-size:12px;font-style:italic}
.refresh{float:right;background:var(--green-dim);border:none;color:#fff;padding:6px 14px;border-radius:4px;font-size:10px;cursor:pointer;font-family:'Nunito',sans-serif;letter-spacing:.05em;text-transform:uppercase}
.refresh:hover{background:var(--green);color:#000}
@media(max-width:700px){.kpi-row{grid-template-columns:1fr 1fr}}
</style>
</head>
<body>
<div class="header">
  <div class="eyebrow">Admin Dashboard</div>
  <h1>Agro<span>Connect</span></h1>
  <div class="meta">Live data · Auto-refreshes every 30s · ${new Date().toLocaleString()}</div>
</div>

<div class="kpi-row">
  <div class="kpi g"><div class="kpi-label">Farmers</div><div class="kpi-val">${farmers.length}</div></div>
  <div class="kpi a"><div class="kpi-label">Orders</div><div class="kpi-val">${orders.length}</div></div>
  <div class="kpi s"><div class="kpi-label">Listings</div><div class="kpi-val">${listings.length}</div></div>
  <div class="kpi d"><div class="kpi-label">Loans</div><div class="kpi-val">${loans.length}</div></div>
  <div class="kpi r"><div class="kpi-label">Reports</div><div class="kpi-val">${reports.length}</div></div>
</div>

<div class="section">
  <div class="section-title">Registered Farmers <button class="refresh" onclick="location.reload()">↻ Refresh</button></div>
  <table>
    <thead><tr><th>Farmer ID</th><th>Name</th><th>Phone</th><th>Location</th><th>Crop</th><th>Registered</th></tr></thead>
    <tbody>
      ${farmers.length === 0
        ? `<tr><td colspan="6"><div class="empty">No farmers registered yet. Test by dialing the USSD code.</div></td></tr>`
        : farmers.map(f => `<tr>
            <td>${f.farmer_id}</td>
            <td>${f.name}</td>
            <td>${f.phone}</td>
            <td>${f.location}</td>
            <td>${f.crop}</td>
            <td>${f.registered_at.split(' ')[0]}</td>
          </tr>`).join('')}
    </tbody>
  </table>
</div>

<div class="section">
  <div class="section-title">Fertilizer Orders</div>
  <table>
    <thead><tr><th>Phone</th><th>Item</th><th>Qty</th><th>Total (KES)</th><th>Status</th><th>Date</th></tr></thead>
    <tbody>
      ${orders.length === 0
        ? `<tr><td colspan="6"><div class="empty">No orders yet.</div></td></tr>`
        : orders.map(o => `<tr>
            <td>${o.phone}</td>
            <td>${o.item}</td>
            <td>${o.quantity}</td>
            <td>${o.total.toLocaleString()}</td>
            <td><span class="badge pending">${o.status}</span></td>
            <td>${o.ordered_at.split(' ')[0]}</td>
          </tr>`).join('')}
    </tbody>
  </table>
</div>

<div class="section">
  <div class="section-title">Produce Listings</div>
  <table>
    <thead><tr><th>Phone</th><th>Crop</th><th>Quantity</th><th>Price (KES)</th><th>Status</th><th>Date</th></tr></thead>
    <tbody>
      ${listings.length === 0
        ? `<tr><td colspan="5"><div class="empty">No listings yet.</div></td></tr>`
        : listings.map(l => `<tr>
            <td>${l.phone}</td>
            <td>${l.crop}</td>
            <td>${l.quantity} bags</td>
            <td>${l.price}/bag</td>
            <td><span class="badge active">${l.status}</span></td>
            <td>${l.listed_at.split(' ')[0]}</td>
          </tr>`).join('')}
    </tbody>
  </table>
</div>

<div class="section">
  <div class="section-title">Loan Applications</div>
  <table>
    <thead><tr><th>Phone</th><th>Amount (KES)</th><th>Status</th><th>Applied</th></tr></thead>
    <tbody>
      ${loans.length === 0
        ? `<tr><td colspan="4"><div class="empty">No loan applications yet.</div></td></tr>`
        : loans.map(l => `<tr>
            <td>${l.phone}</td>
            <td>${l.amount.toLocaleString()}</td>
            <td><span class="badge pending">${l.status}</span></td>
            <td>${l.applied_at.split(' ')[0]}</td>
          </tr>`).join('')}
    </tbody>
  </table>
</div>

<div class="section">
  <div class="section-title">Problem Reports</div>
  <table>
    <thead><tr><th>Phone</th><th>Issue</th><th>Severity</th><th>Reported</th></tr></thead>
    <tbody>
      ${reports.length === 0
        ? `<tr><td colspan="4"><div class="empty">No reports yet.</div></td></tr>`
        : reports.map(r => `<tr>
            <td>${r.phone}</td>
            <td>${r.issue}</td>
            <td><span class="badge ${r.severity.toLowerCase().includes('high') ? 'high' : r.severity.toLowerCase() === 'medium' ? 'medium' : 'low'}">${r.severity}</span></td>
            <td>${r.reported_at.split(' ')[0]}</td>
          </tr>`).join('')}
    </tbody>
  </table>
</div>

<script>setTimeout(() => location.reload(), 30000);</script>
</body>
</html>`;

  res.send(html);
});

// ── START SERVER ──────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`
  ✅ AgroConnect Server Running!
  ━━━━━━━━━━━━━━━━━━━━━━━━━━━
  🌐 Admin Dashboard : http://localhost:${PORT}
  📡 USSD Endpoint   : http://localhost:${PORT}/ussd
  ━━━━━━━━━━━━━━━━━━━━━━━━━━━
  `);
});
