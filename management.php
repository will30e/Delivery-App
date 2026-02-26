<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1"/>
  <title>Delivery App • Management</title>
  <style>
    :root{
      --bg:#f6f7fb;
      --panel:#ffffff;
      --muted:#6b7280;
      --text:#111827;
      --line:#e5e7eb;
      --blue:#0b66ff;
      --shadow: 0 10px 30px rgba(0,0,0,.08);
      --radius2:24px;
      --sidebarW: 260px;
      font-family: ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial;
    }

    * { box-sizing:border-box; }
    body{ margin:0; background:var(--bg); color:var(--text); }

    .app{ display:flex; min-height:100vh; width:100%; }

    .sidebar{
      width:var(--sidebarW);
      background:#fff;
      border-right:1px solid var(--line);
      padding:22px 16px;
    }
    .brand{ font-weight:700; margin:6px 10px 18px; }
    .nav{ display:flex; flex-direction:column; gap:6px; margin-top:10px; }
    .nav a{
      text-decoration:none;
      color:#111827;
      padding:10px 10px;
      border-radius:10px;
      display:flex;
      align-items:center;
      gap:10px;
    }
    .nav a:hover{ background:#f3f4f6; }
    .nav a.active{ background:#eef2ff; border:1px solid #dbeafe; }
    .icon{ width:18px; height:18px; display:inline-block; opacity:.85; }

    .main{ flex:1; padding:18px 22px 26px; }

    .topbar{
      display:flex;
      align-items:center;
      justify-content:flex-end;
      gap:10px;
      margin-bottom:10px;
    }
    .user{ display:flex; align-items:center; gap:10px; font-weight:600; }
    .avatar{
      width:34px; height:34px; border-radius:999px;
      background:#d1d5db; overflow:hidden;
    }
    .avatar img{ width:100%; height:100%; object-fit:cover; }

    .stats{
      display:grid;
      grid-template-columns: repeat(4, minmax(160px, 1fr));
      gap:12px;
      margin:8px 0 14px;
    }
    .stat{
      background:var(--panel);
      border:1px solid var(--line);
      border-radius:14px;
      padding:14px 14px 12px;
      min-height:68px;
    }
    .stat .label{ font-size:12px; color:var(--muted); margin-bottom:6px; }
    .stat .value{ font-weight:800; font-size:18px; }

    .grid{
      display:grid;
      grid-template-columns: 380px 1fr;
      gap:14px;
      align-items:stretch;
    }

    .panel{
      background:var(--panel);
      border:1px solid var(--line);
      border-radius:var(--radius2);
      box-shadow:var(--shadow);
      padding:14px;
      /* Force a height so overflow has something to overflow inside */
      height: 560px;
      display:flex;
      flex-direction:column;
    }

    .panelHeader{
      display:flex;
      align-items:center;
      justify-content:space-between;
      margin-bottom:10px;
      gap:10px;
    }
    .panelHeader .title{ font-weight:800; font-size:14px; }
    .panelHeader .hint{ font-size:12px; color:var(--muted); display:flex; gap:6px; user-select:none; }

    /* Couriers: vertical scroll list */
    .courierSectionLabel{
      font-size:12px;
      color:var(--muted);
      margin:8px 2px 10px;
    }

    .couriersList{
      overflow-y:auto;   /* VERTICAL SCROLL */
      overflow-x:hidden;
      padding-right:6px;
      display:flex;
      flex-direction:column;
      gap:12px;
      flex:1;
      min-height:0; /* important for flex overflow */
    }

    /* Deliveries: horizontal scroller */
    .deliveriesScroller{
    overflow-x: auto;     /* horizontal scroll */
    overflow-y: hidden;
    display: flex;
    gap: 14px;
    padding-bottom: 8px;

    scroll-snap-type: x mandatory;
    -webkit-overflow-scrolling: touch;

    flex: 1;
    min-height: 0;

    /* KEY: stop the page from hijacking scroll gestures */
    overscroll-behavior-x: contain;
    overscroll-behavior-y: contain;
    touch-action: pan-x;  /* trackpad/touch => horizontal pan here */
  }


    .deliveriesScroller::-webkit-scrollbar,
    .couriersList::-webkit-scrollbar{ height:10px; width:10px; }
    .deliveriesScroller::-webkit-scrollbar-thumb,
    .couriersList::-webkit-scrollbar-thumb{ background:#d1d5db; border-radius:999px; }
    .deliveriesScroller::-webkit-scrollbar-track,
    .couriersList::-webkit-scrollbar-track{ background:#f3f4f6; border-radius:999px; }

    .deliveriesScroller::-webkit-scrollbar{
      height: 12px; /* thicker so you can see it */
    }
    .deliveriesScroller::-webkit-scrollbar-thumb{
      background:#cbd5e1;
      border-radius:999px;
    }
    .deliveriesScroller::-webkit-scrollbar-track{
      background:#f1f5f9;
      border-radius:999px;
    }


    .card{
      background:#fff;
      border:1px solid var(--line);
      border-radius:26px;
      box-shadow: 0 14px 40px rgba(17,24,39,.08);
    }

    .courierCard{
      padding:16px;
      display:flex;
      align-items:flex-start;
      justify-content:space-between;
      gap:12px;
      min-height:100px;
    }
    .cLeft{ display:flex; gap:12px; align-items:flex-start; min-width:0; }
    .cPhoto{
      width:46px; height:46px; border-radius:999px;
      background:#e5e7eb; overflow:hidden; flex:0 0 auto;
    }
    .cPhoto img{ width:100%; height:100%; object-fit:cover; }
    .cInfo{ min-width:0; }
    .cNameRow{ display:flex; align-items:center; gap:10px; min-width:0; }
    .cName{
      font-weight:900;
      font-size:18px;
      white-space:nowrap; overflow:hidden; text-overflow:ellipsis;
      max-width: 220px;
    }
    .badge{
      font-size:11px;
      padding:4px 8px;
      border-radius:999px;
      font-weight:800;
      border:1px solid transparent;
      white-space:nowrap;
    }
    .badge.available{ background:#dcfce7; color:#166534; border-color:#bbf7d0; }
    .badge.unavailable{ background:#ffedd5; color:#9a3412; border-color:#fed7aa; }
    .cAddr{ color:var(--muted); font-size:13px; margin-top:2px; }

    .xBtn{
      width:34px; height:34px;
      border-radius:999px;
      border:none;
      background:#fff;
      cursor:pointer;
      display:grid;
      place-items:center;
    }
    .xBtn:hover{ background:#f3f4f6; }

    .deliveryCard{
    /* 4 cards visible at a time (3 gaps x 14px = 42px) */
    flex: 0 0 calc((100% - 42px) / 4);
    max-width: calc((100% - 42px) / 4);

    padding:18px 18px 14px;
    scroll-snap-align:start;
    display:flex;
    flex-direction:column;
    gap:12px;

    /* prevents the card from shrinking weirdly */
    min-width: 260px; /* tweak if you want */
  }

    .delId{ font-weight:900; font-size:20px; }
    .delCourier{ font-weight:600; margin-top:-6px; }

    .route{
      display:grid;
      grid-template-columns: 46px 1fr;
      gap:12px;
      align-items:flex-start;
      padding:10px 0 6px;
    }
    .pin{
      width:42px; height:42px; border-radius:14px;
      border:1px solid var(--line);
      display:grid; place-items:center;
      background:#fff;
    }
    .route .lbl{ color:var(--muted); font-size:12px; margin-bottom:2px; font-weight:700; }
    .route .addr{ color:#0b66ff; font-weight:700; line-height:1.2; }
    .divider{ height:1px; background:var(--line); margin:2px 0 0; }

    .delMeta{
      display:flex;
      align-items:center;
      justify-content:space-between;
      margin-top:auto;
      padding-top:10px;
      gap:10px;
    }
    .metaItem{ display:flex; align-items:center; gap:10px; font-weight:800; }
    .metaIcon{
      width:44px; height:44px; border-radius:16px;
      border:1px solid var(--line);
      display:grid; place-items:center;
      background:#fff;
    }
    .metaVal{ font-size:20px; }

    @media (max-width: 1060px){
      .stats{ grid-template-columns: repeat(2, minmax(160px, 1fr)); }
      .grid{ grid-template-columns: 1fr; }
      .panel{ height: 480px; }
      .deliveryCard{ flex-basis: 360px; }
    }
    @media (max-width: 740px){
      .sidebar{ display:none; }
      .stats{ grid-template-columns: 1fr; }
    }

    /* Dashboard-style sidebar */
    .sidebar{
      border-right:1px solid var(--line);
      padding:22px 16px;
      background:#fff;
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
      color:#111827;
      display:flex;
      align-items:center;
      gap:10px;
      font-weight:600;
      text-decoration:none;
    }

    .navLink:hover{
      background:#f3f4f6;
    }

    .navLink.active{
      background:#eef2ff;
      font-weight:800;
      border:1px solid #dbeafe;
    }



  </style>
</head>

<body>
  <div class="app">
    <aside class="sidebar">
      <div class="logo">Delivery app</div>
      <nav class="nav" aria-label="Sidebar navigation">
        <a class="navLink" href="./dashboard.html">Dashboard</a>
        <a class="navLink" href="#">Orders</a>
        <a class="navLink active" href="./management.php">Management</a>
      </nav>
    </aside>

    <main class="main">
      <div class="topbar">
        <div class="user">
          <span>Shallow Seek</span>
          <span class="avatar">
            <img alt="User avatar" src="https://images.unsplash.com/photo-1520975867597-0f8a5b2f2b58?auto=format&fit=crop&w=200&q=60"/>
          </span>
          <span style="opacity:.6">▾</span>
        </div>
      </div>

      <section class="stats">
        <div class="stat"><div class="label">Avg.Time of Delivery:</div><div class="value">22 mins</div></div>
        <div class="stat"><div class="label">Pending deliveries:</div><div class="value">14</div></div>
        <div class="stat"><div class="label">Available Couriers:</div><div class="value">6</div></div>
        <div class="stat"><div class="label">Assigned Orders:</div><div class="value">31</div></div>
      </section>

      <section class="grid">
        <!-- Couriers: vertical scroll -->
        <div class="panel">
          <div class="panelHeader">
            <div class="title">Previous Couriers</div>
            <div class="hint">Scroll ↑</div>
          </div>

          <div class="couriersList" id="couriersList">
            <!-- A bunch of couriers to FORCE vertical overflow -->
            <div class="card courierCard">
              <div class="cLeft">
                <div class="cPhoto"><img alt="" src="https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=60"></div>
                <div class="cInfo">
                  <div class="cNameRow"><div class="cName">Sam Kelly</div><span class="badge unavailable">Unavailable</span></div>
                  <div class="cAddr">123 New York</div>
                </div>
              </div>
              <button class="xBtn" aria-label="Remove">✕</button>
            </div>

            <div class="card courierCard">
              <div class="cLeft">
                <div class="cPhoto"><img alt="" src="https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&q=60"></div>
                <div class="cInfo">
                  <div class="cNameRow"><div class="cName">Sean Paul</div><span class="badge available">Available</span></div>
                  <div class="cAddr">123 New York</div>
                </div>
              </div>
              <button class="xBtn" aria-label="Remove">✕</button>
            </div>

            <div class="courierSectionLabel">Near-by couriers</div>

            <!-- 14 extra cards to make it scroll -->
            <div class="card courierCard"><div class="cLeft"><div class="cPhoto"></div><div class="cInfo"><div class="cNameRow"><div class="cName">Bob Ross</div><span class="badge available">Available</span></div><div class="cAddr">Kings Park</div></div></div><button class="xBtn">✕</button></div>
            <div class="card courierCard"><div class="cLeft"><div class="cPhoto"></div><div class="cInfo"><div class="cNameRow"><div class="cName">Maya Cruz</div><span class="badge available">Available</span></div><div class="cAddr">Midtown</div></div></div><button class="xBtn">✕</button></div>
            <div class="card courierCard"><div class="cLeft"><div class="cPhoto"></div><div class="cInfo"><div class="cNameRow"><div class="cName">David Lin</div><span class="badge unavailable">Unavailable</span></div><div class="cAddr">Queens Blvd</div></div></div><button class="xBtn">✕</button></div>
            <div class="card courierCard"><div class="cLeft"><div class="cPhoto"></div><div class="cInfo"><div class="cNameRow"><div class="cName">Aisha Brown</div><span class="badge available">Available</span></div><div class="cAddr">SoHo</div></div></div><button class="xBtn">✕</button></div>
            <div class="card courierCard"><div class="cLeft"><div class="cPhoto"></div><div class="cInfo"><div class="cNameRow"><div class="cName">Carlos Vega</div><span class="badge available">Available</span></div><div class="cAddr">Downtown</div></div></div><button class="xBtn">✕</button></div>
            <div class="card courierCard"><div class="cLeft"><div class="cPhoto"></div><div class="cInfo"><div class="cNameRow"><div class="cName">Jin Park</div><span class="badge unavailable">Unavailable</span></div><div class="cAddr">Brooklyn</div></div></div><button class="xBtn">✕</button></div>
            <div class="card courierCard"><div class="cLeft"><div class="cPhoto"></div><div class="cInfo"><div class="cNameRow"><div class="cName">Leah Stone</div><span class="badge available">Available</span></div><div class="cAddr">Chelsea</div></div></div><button class="xBtn">✕</button></div>
            <div class="card courierCard"><div class="cLeft"><div class="cPhoto"></div><div class="cInfo"><div class="cNameRow"><div class="cName">Omar Ali</div><span class="badge available">Available</span></div><div class="cAddr">Harlem</div></div></div><button class="xBtn">✕</button></div>
            <div class="card courierCard"><div class="cLeft"><div class="cPhoto"></div><div class="cInfo"><div class="cNameRow"><div class="cName">Nina Patel</div><span class="badge unavailable">Unavailable</span></div><div class="cAddr">Astoria</div></div></div><button class="xBtn">✕</button></div>
            <div class="card courierCard"><div class="cLeft"><div class="cPhoto"></div><div class="cInfo"><div class="cNameRow"><div class="cName">Theo Grant</div><span class="badge available">Available</span></div><div class="cAddr">LIC</div></div></div><button class="xBtn">✕</button></div>
            <div class="card courierCard"><div class="cLeft"><div class="cPhoto"></div><div class="cInfo"><div class="cNameRow"><div class="cName">Zara Khan</div><span class="badge available">Available</span></div><div class="cAddr">Tribeca</div></div></div><button class="xBtn">✕</button></div>
            <div class="card courierCard"><div class="cLeft"><div class="cPhoto"></div><div class="cInfo"><div class="cNameRow"><div class="cName">Eli Johnson</div><span class="badge unavailable">Unavailable</span></div><div class="cAddr">Bronx</div></div></div><button class="xBtn">✕</button></div>
            <div class="card courierCard"><div class="cLeft"><div class="cPhoto"></div><div class="cInfo"><div class="cNameRow"><div class="cName">Fatima Noor</div><span class="badge available">Available</span></div><div class="cAddr">Upper East</div></div></div><button class="xBtn">✕</button></div>
            <div class="card courierCard"><div class="cLeft"><div class="cPhoto"></div><div class="cInfo"><div class="cNameRow"><div class="cName">Ben Carter</div><span class="badge available">Available</span></div><div class="cAddr">Upper West</div></div></div><button class="xBtn">✕</button></div>
          </div>
        </div>

        <!-- Deliveries: horizontal scroll -->
        <div class="panel">
          <div class="panelHeader">
            <div class="title">Pending Deliveries</div>
            <div class="hint">Swipe for more →</div>
          </div>

          <div class="deliveriesScroller" id="deliveriesScroller">
            <!-- MANY cards to FORCE horizontal overflow -->
            <div class="card deliveryCard">
              <div class="delId">#DEL-1024</div>
              <div class="delCourier">Your Courier: Sarah Jennings</div>
              <div class="route"><div class="pin">📍</div><div><div class="lbl">Pick up:</div><div class="addr">123 Main St. Downtown</div></div></div>
              <div class="divider"></div>
              <div class="route"><div class="pin">📍</div><div><div class="lbl">Drop off:</div><div class="addr">67 Rice Lane, Kings park</div></div></div>
              <div class="delMeta"><div class="metaItem"><div class="metaIcon">📦</div><div class="metaVal">4 items</div></div><div class="metaItem"><div class="metaIcon">🕒</div><div class="metaVal">20mins</div></div></div>
            </div>

            <!-- Duplicate-style cards with different data -->
            <div class="card deliveryCard"><div class="delId">#DEL-1025</div><div class="delCourier">Your Courier: Marcus Hill</div><div class="route"><div class="pin">📍</div><div><div class="lbl">Pick up:</div><div class="addr">88 Market St. Uptown</div></div></div><div class="divider"></div><div class="route"><div class="pin">📍</div><div><div class="lbl">Drop off:</div><div class="addr">12 Ocean Ave, Bayview</div></div></div><div class="delMeta"><div class="metaItem"><div class="metaIcon">📦</div><div class="metaVal">2 items</div></div><div class="metaItem"><div class="metaIcon">🕒</div><div class="metaVal">14mins</div></div></div></div>

            <div class="card deliveryCard"><div class="delId">#DEL-1026</div><div class="delCourier">Your Courier: Nina Patel</div><div class="route"><div class="pin">📍</div><div><div class="lbl">Pick up:</div><div class="addr">5 Union Sq, Center</div></div></div><div class="divider"></div><div class="route"><div class="pin">📍</div><div><div class="lbl">Drop off:</div><div class="addr">221 Pine Rd, West End</div></div></div><div class="delMeta"><div class="metaItem"><div class="metaIcon">📦</div><div class="metaVal">6 items</div></div><div class="metaItem"><div class="metaIcon">🕒</div><div class="metaVal">28mins</div></div></div></div>

            <div class="card deliveryCard"><div class="delId">#DEL-1027</div><div class="delCourier">Your Courier: Aisha Brown</div><div class="route"><div class="pin">📍</div><div><div class="lbl">Pick up:</div><div class="addr">44 River Rd, East</div></div></div><div class="divider"></div><div class="route"><div class="pin">📍</div><div><div class="lbl">Drop off:</div><div class="addr">9 Lake Dr, Northside</div></div></div><div class="delMeta"><div class="metaItem"><div class="metaIcon">📦</div><div class="metaVal">3 items</div></div><div class="metaItem"><div class="metaIcon">🕒</div><div class="metaVal">19mins</div></div></div></div>

            <div class="card deliveryCard"><div class="delId">#DEL-1028</div><div class="delCourier">Your Courier: Carlos Vega</div><div class="route"><div class="pin">📍</div><div><div class="lbl">Pick up:</div><div class="addr">300 5th Ave, Midtown</div></div></div><div class="divider"></div><div class="route"><div class="pin">📍</div><div><div class="lbl">Drop off:</div><div class="addr">17 Pearl St, Harbor</div></div></div><div class="delMeta"><div class="metaItem"><div class="metaIcon">📦</div><div class="metaVal">5 items</div></div><div class="metaItem"><div class="metaIcon">🕒</div><div class="metaVal">31mins</div></div></div></div>

            <div class="card deliveryCard"><div class="delId">#DEL-1029</div><div class="delCourier">Your Courier: Theo Grant</div><div class="route"><div class="pin">📍</div><div><div class="lbl">Pick up:</div><div class="addr">19 Broadway, South</div></div></div><div class="divider"></div><div class="route"><div class="pin">📍</div><div><div class="lbl">Drop off:</div><div class="addr">66 Hill St, Ridge</div></div></div><div class="delMeta"><div class="metaItem"><div class="metaIcon">📦</div><div class="metaVal">1 item</div></div><div class="metaItem"><div class="metaIcon">🕒</div><div class="metaVal">10mins</div></div></div></div>

            <div class="card deliveryCard"><div class="delId">#DEL-1030</div><div class="delCourier">Your Courier: Zara Khan</div><div class="route"><div class="pin">📍</div><div><div class="lbl">Pick up:</div><div class="addr">72 Cedar St, West</div></div></div><div class="divider"></div><div class="route"><div class="pin">📍</div><div><div class="lbl">Drop off:</div><div class="addr">4 Maple Ave, Old Town</div></div></div><div class="delMeta"><div class="metaItem"><div class="metaIcon">📦</div><div class="metaVal">7 items</div></div><div class="metaItem"><div class="metaIcon">🕒</div><div class="metaVal">36mins</div></div></div></div>
          </div>
        </div>
      </section>
    </main>
  </div>

  <script>
  // remove courier card demo
  document.querySelectorAll(".xBtn").forEach(btn => {
    btn.addEventListener("click", (e) => {
      const card = e.currentTarget.closest(".courierCard");
      if (card) card.remove();
    });
  });

  // Make mouse wheel scroll the deliveries horizontally (and prevent page scroll)
  const scroller = document.getElementById("deliveriesScroller");

  scroller.addEventListener("wheel", (e) => {
    const canScrollX = scroller.scrollWidth > scroller.clientWidth;
    if (!canScrollX) return;

    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      e.preventDefault();
      scroller.scrollLeft += e.deltaY;
    }
  }, { passive: false });
</script>

</body>
</html>
