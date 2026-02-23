/* dashboard.js - builds the Dashboard page UI using JavaScript only */
(() => {
  const app = document.getElementById("app");
  if (!app) {
    console.error("Missing #app root element.");
    return;
  }

  // ---------- Styles (injected) ----------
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
    }
    .avatar{
      width:34px;height:34px;border-radius:999px;
      background:linear-gradient(180deg,#ddd,#bbb);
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
      font-weight:800;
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

    /* Responsive */
    @media (max-width: 980px){
      .layout{ grid-template-columns:1fr; }
      .sidebar{ display:none; }
      .cards{ grid-template-columns:repeat(2, 1fr); }
    }
  `;
  document.head.appendChild(style);

  // ---------- Data (placeholder) ----------
  const stats = [
    { title: "New Orders", value: "123" },
    { title: "In Queue", value: "123" },
    { title: "In Transit", value: "123" },
    { title: "Delivered", value: "123" },
  ];

  const orders = [
    { id: "D1001", address: "123 New York", driver: "Jay Patel", status: "New", eta: "12:40 PM" },
    { id: "D1002", address: "123 New York", driver: "Jay Patel", status: "New", eta: "12:40 PM" },
    { id: "D1003", address: "123 New York", driver: "Jay Patel", status: "New", eta: "12:40 PM" },
  ];

  // ---------- Layout ----------
  const layout = document.createElement("div");
  layout.className = "layout";

  // Sidebar
  const sidebar = document.createElement("aside");
  sidebar.className = "sidebar";
  sidebar.innerHTML = `
    <div class="logo">Delivery app</div>
    <nav class="nav" aria-label="Sidebar navigation">
      <a class="navLink active" href="dashboard.html">Dashboard</a>
      <a class="navLink" href="orders.html">Orders</a>
      <a class="navLink" href="management.html">Management</a>
    </nav>
  `;

  // Main
  const main = document.createElement("main");
  main.className = "main";

  // Topbar
  const topbar = document.createElement("div");
  topbar.className = "topbar";
  topbar.innerHTML = `
    <div class="searchWrap">
      <input class="search" placeholder="Where are you delivering?...." />
    </div>
  
    <div class="profile">
      <div style="font-weight:900;">Shallow Seek</div>
      <div class="avatar" id="avatarBtn" aria-label="Open profile menu"></div>
    </div>
  `;

  // Stats cards
  const cards = document.createElement("section");
  cards.className = "cards";
  cards.setAttribute("aria-label", "Summary cards");

  stats.forEach((s) => {
    const card = document.createElement("div");
    card.className = "card";
    card.innerHTML = `
      <div class="cardTitle">${s.title}</div>
      <div class="cardNum">${s.value}</div>
    `;
    cards.appendChild(card);
  });

  // CTA
  const ctaRow = document.createElement("div");
  ctaRow.className = "ctaRow";
  ctaRow.innerHTML = `<button class="btnPrimary" id="findCourierBtn">Find a new courier</button>`;

  // Orders panel
  const panel = document.createElement("section");
  panel.className = "panel";
  panel.setAttribute("aria-label", "Orders table");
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
    <tbody></tbody>
  `;

  const tbody = table.querySelector("tbody");
  orders.forEach((o) => {
    const tr = document.createElement("tr");
  
    tr.style.cursor = "pointer";

    tr.setAttribute("role", "link");
    tr.setAttribute("tabindex", "0");
  
    tr.innerHTML = `
      <td><b>${o.id}</b></td>
      <td>${o.address}</td>
      <td>${o.driver}</td>
      <td>${o.status}</td>
      <td>${o.eta}</td>
    `;
  
    // Click to jump to the order details page
    const go = () => {
      window.location.href = `order.html?id=${o.id}`;
    };
  
    tr.addEventListener("click", go);
  
    // Keyboard support (Enter / Space)
    tr.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") go();
    });
  
    tbody.appendChild(tr);
  });

  const panelTitle = document.createElement("div");
  panelTitle.className = "panelTitle";
  panelTitle.textContent = "Order";

  panel.appendChild(panelTitle);
  panel.appendChild(table);

  // Map placeholder
  const map = document.createElement("section");
  map.className = "map";
  map.setAttribute("aria-label", "Map placeholder");
  map.textContent = "Map Placeholder (not functional)";

  // Assemble
  main.appendChild(topbar);
  main.appendChild(cards);
  main.appendChild(ctaRow);
  main.appendChild(panel);
  main.appendChild(map);

  layout.appendChild(sidebar);
  layout.appendChild(main);
  app.appendChild(layout);

  // ---------- Behaviors ----------
  document.getElementById("findCourierBtn")?.addEventListener("click", () => {
    alert("Placeholder: Find courier (not implemented).");
  });
  // ---------- Behaviors ----------
  
  // Find courier button (placeholder)
  document.getElementById("findCourierBtn")?.addEventListener("click", () => {
    alert("Placeholder: Find courier (not implemented).");
  });
  
  
  // ⭐ Profile menu (avatar dropdown)
  const avatar = document.getElementById("avatarBtn");
  
  const menu = document.createElement("div");
  menu.style.position = "absolute";
  menu.style.top = "70px";
  menu.style.right = "30px";
  menu.style.background = "#fff";
  menu.style.border = "1px solid #e9e9ee";
  menu.style.borderRadius = "12px";
  menu.style.boxShadow = "0 10px 24px rgba(0,0,0,.1)";
  menu.style.padding = "8px";
  menu.style.display = "none";
  menu.style.zIndex = "1000";
  
  menu.innerHTML = `
    <div data-action="change">Change ID</div>
    <div data-action="logout">Logout</div>
  `;
  
  document.body.appendChild(menu);
  
  
  // Click on the avatar → open/close menu
  avatar?.addEventListener("click", (e) => {
    e.stopPropagation(); // 防止触发 document 点击关闭
    menu.style.display =
      menu.style.display === "none" ? "block" : "none";
  });
  
  
  // Click on menu item → Jump
  menu.addEventListener("click", (e) => {
    const action = e.target.dataset.action;
  
    if (action === "change") {
      window.location.href = "login.html";   // Change ID → 登录页
    }
  
    if (action === "logout") {
      window.location.href = "landing.html"; // Logout → landing page
    }
  });
  
  document.addEventListener("click", () => {
	  menu.style.display = "none";
    });
})();




