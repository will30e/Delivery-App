/* dashboard.js - builds the Dashboard page UI using JavaScript only */
(() => {
  const app = document.getElementById("app");
  if (!app) {
    console.error("Missing #app root element.");
    return;
  }

  // Aptitude
  // Pages address : /CSE442/2026-Spring/cse-442e/frontend/
  // API address:   /CSE442/2026-Spring/cse-442e/api/
  const BASE = "/CSE442/2026-Spring/cse-442e";
  const FRONTEND = `${BASE}/frontend`;
  const API_ORDERS_SUMMARY = `${BASE}/api/orders_summary.php`;
  const LOGIN_PAGE = `${BASE}/api/login.php`;     // you said login.php exists in api/
  const LANDING_PAGE = `${FRONTEND}/landing.html`; // landing page in frontend/

  // Styles (injected)
  const style = document.createElement("style");
  style.textContent = `
    :root{
      --text:#0b0b0c;
      --muted:#6b6b73;
      --border:#e9e9ee;
      --soft:#f6f6f8;
      --card:#ffffff;
      --shadow: 0 10px 30px rgba(0,0,0,.06);
      --radius:16px;
      --blue:#1677ff;
    }
    *{ box-sizing:border-box; }
    body{
      margin:0;
      font-family: ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial;
      color:var(--text);
      background:#fff;
    }
    a{ color:inherit; text-decoration:none; }

    .layout{
      display:grid;
      grid-template-columns:260px 1fr;
      min-height:100vh;
    }

    /* Sidebar */
    .sidebar{
      border-right:1px solid var(--border);
      padding:22px 16px;
    }
    .logo{
      font-weight:800;
      font-size:18px;
      margin-bottom:18px;
    }
    .nav{
      display:flex;
      flex-direction:column;
      gap:8px;
      margin-top:10px;
    }
    .navLink{
      padding:10px 12px;
      border-radius:12px;
      color:var(--text);
      display:flex;
      align-items:center;
      gap:10px;
    }
    .navLink:hover{ background:var(--soft); }
    .navLink.active{
      background:var(--soft);
      font-weight:800;
    }

    /* Main */
    .main{
      padding:22px 28px;
    }
    .topbar{
      display:flex;
      align-items:center;
      justify-content:space-between;
      gap:16px;
    }
    .searchWrap{
      flex:1;
      max-width:720px;
      display:flex;
      align-items:center;
      gap:10px;
    }
    .search{
      width:100%;
      border:1px solid var(--border);
      border-radius:12px;
      padding:10px 12px;
      font-size:14px;
    }
    .profile{
      display:flex;
      align-items:center;
      gap:10px;
      position:relative;
    }
    .avatar{
      width:34px;height:34px;border-radius:999px;
      background:linear-gradient(180deg,#ddd,#bbb);
      cursor:pointer;
    }

    /* Cards */
    .cards{
      display:grid;
      grid-template-columns:repeat(4, minmax(160px, 1fr));
      gap:18px;
      margin-top:18px;
    }
    .card{
      background:var(--card);
      border:1px solid var(--border);
      border-radius:var(--radius);
      box-shadow:var(--shadow);
      padding:18px;
      min-height:110px;
      display:flex;
      flex-direction:column;
      justify-content:center;
      gap:10px;
    }
    .cardTitle{
      font-weight:900;
      font-size:34px;
      letter-spacing:-.6px;
      line-height:1.05;
    }
    .cardNum{
      color:var(--muted);
      font-weight:900;
      font-size:16px;
    }

    /* CTA */
    .ctaRow{ margin:18px 0; }
    .btnPrimary{
      border:none;
      background:var(--blue);
      color:#fff;
      padding:14px 22px;
      border-radius:14px;
      font-size:20px;
      font-weight:900;
      cursor:pointer;
      box-shadow: 0 10px 24px rgba(22,119,255,.18);
      transition: .15s transform, .15s opacity;
    }
    .btnPrimary:hover{ transform: translateY(-1px); opacity:.97; }

    /* Panel/Table */
    .panel{
      background:var(--card);
      border:1px solid var(--border);
      border-radius:var(--radius);
      box-shadow:var(--shadow);
      padding:16px;
      margin-top:16px;
    }
    .panelTitle{
      font-weight:900;
      margin:6px 0 12px 6px;
    }
    table{
      width:100%;
      border-collapse:collapse;
      font-size:14px;
    }
    th, td{
      padding:12px 10px;
      border-bottom:1px solid var(--border);
      text-align:left;
      vertical-align:middle;
    }
    th{
      color:var(--muted);
      font-weight:900;
    }
    tr:last-child td{ border-bottom:none; }
    tbody tr:hover{ background: var(--soft); }

    /* Map placeholder */
    .map{
      margin-top:16px;
      height:260px;
      border:1px dashed #cfcfd8;
      border-radius:18px;
      background:linear-gradient(180deg,#fafafb,#f1f1f6);
      display:flex;
      align-items:center;
      justify-content:center;
      color:var(--muted);
      font-weight:900;
    }

    /* Profile menu */
    .menu{
      position:absolute;
      top:44px;
      right:0;
      background:#fff;
      border:1px solid var(--border);
      border-radius:12px;
      box-shadow:0 10px 24px rgba(0,0,0,.1);
      padding:8px;
      display:none;
      z-index:1000;
      min-width:160px;
    }
    .menuItem{
      padding:10px 12px;
      border-radius:10px;
      cursor:pointer;
      font-weight:700;
    }
    .menuItem:hover{ background: var(--soft); }

    .errorBox{
      margin-top:12px;
      padding:10px 12px;
      border-radius:12px;
      border:1px solid #ffd4d4;
      background:#fff2f2;
      color:#8a1f1f;
      display:none;
      font-weight:700;
    }

    @media (max-width: 980px){
      .layout{ grid-template-columns:1fr; }
      .sidebar{ display:none; }
      .cards{ grid-template-columns:repeat(2, 1fr); }
    }
  `;
  document.head.appendChild(style);

  // ---------- Layout ----------
  const layout = document.createElement("div");
  layout.className = "layout";

  const sidebar = document.createElement("aside");
  sidebar.className = "sidebar";
  sidebar.innerHTML = `
    <div class="logo">Delivery app</div>
    <nav class="nav" aria-label="Sidebar navigation">
      <a class="navLink active" href="${FRONTEND}/dashboard.html">Dashboard</a>
      <a class="navLink" href="${FRONTEND}/orders.html">Orders</a>
      <a class="navLink" href="${FRONTEND}/management.html">Management</a>
    </nav>
  `;

  const main = document.createElement("main");
  main.className = "main";

  const topbar = document.createElement("div");
  topbar.className = "topbar";
  topbar.innerHTML = `
    <div class="searchWrap">
      <input class="search" id="searchInput" placeholder="Where are you delivering?...." />
    </div>

    <div class="profile" id="profileWrap">
      <div style="font-weight:900;">Shallow Seek</div>
      <div class="avatar" id="avatarBtn" aria-label="Open profile menu" tabindex="0"></div>
      <div class="menu" id="profileMenu" role="menu" aria-label="Profile menu">
        <div class="menuItem" data-action="change" role="menuitem">Change ID</div>
        <div class="menuItem" data-action="logout" role="menuitem">Logout</div>
      </div>
    </div>
  `;

  // Cards with IDs so we can update counts from DB
  const stats = [
    { title: "New Orders", id: "countNEW" },
    { title: "In Queue", id: "countINQ" },
    { title: "In Transit", id: "countINT" },
    { title: "Delivered", id: "countDEL" },
  ];

  const cards = document.createElement("section");
  cards.className = "cards";
  cards.setAttribute("aria-label", "Summary cards");

  stats.forEach((s) => {
    const card = document.createElement("div");
    card.className = "card";
    card.innerHTML = `
      <div class="cardTitle">${s.title}</div>
      <div class="cardNum" id="${s.id}">0</div>
    `;
    cards.appendChild(card);
  });

  const ctaRow = document.createElement("div");
  ctaRow.className = "ctaRow";
  ctaRow.innerHTML = `<button class="btnPrimary" id="findCourierBtn">Find a new courier</button>`;

  const errorBox = document.createElement("div");
  errorBox.className = "errorBox";
  errorBox.id = "dashError";
  errorBox.textContent = "Failed to load orders from database.";

  const panel = document.createElement("section");
  panel.className = "panel";
  panel.setAttribute("aria-label", "Orders table");

  const panelTitle = document.createElement("div");
  panelTitle.className = "panelTitle";
  panelTitle.textContent = "Order";

  const table = document.createElement("table");
  table.innerHTML = `
    <thead>
      <tr>
        <th>Order ID</th>
        <th>Address</th>
        <th>Driver</th>
        <th>Status</th>
        <th>ETA</th>
      </tr>
    </thead>
    <tbody id="ordersTbody"></tbody>
  `;

  panel.appendChild(panelTitle);
  panel.appendChild(table);

  const map = document.createElement("section");
  map.className = "map";
  map.setAttribute("aria-label", "Map placeholder");
  map.textContent = "Map Placeholder (not functional)";

  main.appendChild(topbar);
  main.appendChild(cards);
  main.appendChild(ctaRow);
  main.appendChild(errorBox);
  main.appendChild(panel);
  main.appendChild(map);

  layout.appendChild(sidebar);
  layout.appendChild(main);
  app.appendChild(layout);

  // ---------- Helpers ----------
  function escapeHtml(s) {
    return String(s ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function humanStatus(status) {
    switch (status) {
      case "NEW": return "New";
      case "IN_QUEUE": return "In Queue";
      case "IN_TRANSIT": return "In Transit";
      case "DELIVERED": return "Delivered";
      default: return status || "";
    }
  }

  function setText(id, value) {
    const el = document.getElementById(id);
    if (el) el.textContent = String(value);
  }

  function renderOrders(orders) {
    const tbody = document.getElementById("ordersTbody");
    if (!tbody) return;

    tbody.innerHTML = "";

    (orders || []).forEach((o) => {
      const tr = document.createElement("tr");
      tr.style.cursor = "pointer";
      tr.setAttribute("role", "link");
      tr.setAttribute("tabindex", "0");

      const orderId = o.order_id;

      tr.innerHTML = `
        <td><b>${escapeHtml(orderId)}</b></td>
        <td>${escapeHtml(o.address)}</td>
        <td>${escapeHtml(o.driver)}</td>
        <td>${escapeHtml(humanStatus(o.status))}</td>
        <td>${escapeHtml(o.eta)}</td>
      `;

      const go = () => {
        window.location.href = `${FRONTEND}/order.html?id=${encodeURIComponent(orderId)}`;
      };
      tr.addEventListener("click", go);
      tr.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") go();
      });

      tbody.appendChild(tr);
    });
  }

  // ---------- Behaviors ----------
  document.getElementById("findCourierBtn")?.addEventListener("click", () => {
    alert("Placeholder: Find courier (not implemented).");
  });

  // Profile menu
  const avatar = document.getElementById("avatarBtn");
  const menu = document.getElementById("profileMenu");

  const toggleMenu = () => {
    if (!menu) return;
    menu.style.display = (menu.style.display === "block") ? "none" : "block";
  };

  avatar?.addEventListener("click", (e) => {
    e.stopPropagation();
    toggleMenu();
  });

  avatar?.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      toggleMenu();
    }
  });

  menu?.addEventListener("click", (e) => {
    const action = e.target?.dataset?.action;
    if (action === "change") {
      // Change ID -> go to login
      window.location.href = LOGIN_PAGE;
    } else if (action === "logout") {
      // Logout -> go to landing
      window.location.href = LANDING_PAGE;
    }
  });

  document.addEventListener("click", () => {
    if (menu) menu.style.display = "none";
  });

  // Load from DB (via PHP API)
  async function loadDashboardData() {
    const err = document.getElementById("dashError");
    try {
      const res = await fetch(API_ORDERS_SUMMARY, { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();

      const counts = data.counts || {};
      setText("countNEW", counts.NEW ?? 0);
      setText("countINQ", counts.IN_QUEUE ?? 0);
      setText("countINT", counts.IN_TRANSIT ?? 0);
      setText("countDEL", counts.DELIVERED ?? 0);

      renderOrders(data.orders || []);

      if (err) err.style.display = "none";
    } catch (e) {
      console.error("Failed to load dashboard data:", e);
      if (err) err.style.display = "block";
    }
  }

  loadDashboardData();
})();


