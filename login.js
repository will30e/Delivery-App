/* login.js - builds a sign-in page UI (JS-only) */
(() => {
  const app = document.getElementById("app");
  if (!app) return;

  // ------- Styles -------
  const style = document.createElement("style");
  style.textContent = `
    :root{
      --text:#0b0b0c;
      --muted:#6b6b70;
      --border:#e7e7ea;
      --shadow: 0 14px 40px rgba(0,0,0,.08);
      --radius: 14px;
    }
    *{ box-sizing:border-box; }
    body{
      margin:0;
      font-family: ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial;
      color:var(--text);
      background:#fff;
    }
    a{ color:inherit; text-decoration:none; }

    .page{
      min-height:100vh;
      padding: 28px 44px;
      display:flex;
      flex-direction:column;
    }
    .nav{
      display:flex;
      align-items:center;
      justify-content:space-between;
    }
    .brand{
      font-weight:700;
      letter-spacing:.2px;
    }
    .btnPrimary{
      background:#0b0b0c;
      color:#fff;
      border: 1px solid #0b0b0c;
      padding: 10px 14px;
      border-radius: 10px;
      font-size: 14px;
      cursor:pointer;
      transition:.15s transform, .15s opacity;
    }
    .btnPrimary:hover{ transform: translateY(-1px); opacity:.95; }

    .center{
      flex:1;
      display:flex;
      flex-direction:column;
      align-items:center;
      justify-content:flex-start;
      padding-top: 56px;
    }
    .bigTitle{
      margin:0;
      font-size: 34px;
      font-weight: 700;
      letter-spacing:-.4px;
    }

    .panel{
      width: min(420px, 92vw);
      margin-top: 72px;
      text-align:center;
    }
    .panelTitle{
      margin:0;
      font-size: 18px;
      font-weight: 700;
    }
    .panelSub{
      margin: 8px 0 18px;
      font-size: 12px;
      color: var(--muted);
    }

    .input{
      width:100%;
      padding: 12px 14px;
      border-radius: 6px;
      border: 1px solid var(--border);
      outline: none;
      font-size: 13px;
      margin: 10px 0;
    }
    .input:focus{
      border-color:#c8c8cf;
      box-shadow: 0 0 0 3px rgba(0,0,0,.04);
    }

    .submit{
      width:100%;
      margin-top: 10px;
      padding: 12px 14px;
      border-radius: 10px;
      border: 1px solid #0b0b0c;
      background: #0b0b0c;
      color:#fff;
      font-size: 13px;
      font-weight: 600;
      cursor:pointer;
      transition:.15s transform, .15s opacity;
    }
    .submit:hover{ transform: translateY(-1px); opacity:.95; }

    .linkRow{
      margin-top: 16px;
      font-size: 13px;
      color: var(--text);
      opacity: .9;
    }
    .linkRow a:hover{ text-decoration: underline; }

    .terms{
      margin-top: 18px;
      font-size: 11px;
      color: #8a8a92;
      line-height: 1.4;
    }
    .terms a{ color:#4d4d54; }
    .terms a:hover{ text-decoration: underline; }

    .msg{
      margin-top: 12px;
      font-size: 12px;
      padding: 10px 12px;
      border-radius: 10px;
      display:none;
      text-align:left;
    }
    .msg.ok{
      display:block;
      background:#dff7e8;
      border:1px solid #c7efd7;
      color:#1b6b39;
    }
    .msg.err{
      display:block;
      background:#ffe2e2;
      border:1px solid #ffc9c9;
      color:#8b1e1e;
    }

    @media (max-width: 720px){
      .page{ padding: 22px 18px; }
      .center{ padding-top: 42px; }
      .panel{ margin-top: 54px; }
    }
  `;
  document.head.appendChild(style);

  // ------- Layout -------
  app.innerHTML = `
    <div class="page">
      <div class="nav">
        <div class="brand">Shallow Seek</div>
        <button class="btnPrimary" id="goSignup">Sign Up</button>
      </div>

      <div class="center">
        <h1 class="bigTitle">Shallow Seek</h1>

        <div class="panel" role="region" aria-label="Sign in panel">
          <h2 class="panelTitle">Sign In</h2>
          <div class="panelSub">Enter your email to sign in to this app</div>

          <form id="loginForm" novalidate>
            <input class="input" id="email" type="email" placeholder="Email" autocomplete="email" required />
            <input class="input" id="password" type="password" placeholder="Password" autocomplete="current-password" required />
            <button class="submit" type="submit">Sign In</button>
          </form>

          <div id="message" class="msg" aria-live="polite"></div>

          <div class="linkRow">
            <a href="#" id="forgot">Forgot Password?</a>
          </div>

          <div class="terms">
            By clicking continue, you agree to our
            <a href="#" id="tos">Terms of Service</a> and
            <a href="#" id="privacy">Privacy Policy</a>
          </div>
        </div>
      </div>
    </div>
  `;

  // ------- Navigation -------
  document.getElementById("goSignup")?.addEventListener("click", () => {
    // Change if your route is different:
    window.location.href = "register.php";
  });


// ------- Messages -------
const msgEl = document.getElementById("message");
const showMsg = (type, text) => {
  if (!msgEl) return;
  msgEl.className = `msg ${type}`;
  msgEl.textContent = text;
};

document.getElementById("loginForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();

  const email = (document.getElementById("email")?.value || "").trim();
  const pass  = (document.getElementById("password")?.value || "");

  if (!email || !pass) {
    showMsg("err", "Please enter both email and password.");
    return;
  }

  try {
    const response = await fetch("./api_login.php", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password: pass }),
    });

    if (!response.ok) {
  const raw = await response.text();

  let message = `HTTP ${response.status}`;

  if (response.status === 404) {
    message = "404: api_login.php not found (wrong path)";
  } else if (response.status === 500) {
    message = "500: PHP crashed — check api_login.php";
  } else if (response.status === 400) {
    message = "400: Bad request — missing email/password";
  }

  console.log("HTTP error raw response:", raw);
  showMsg("err", message);
  return;
    }


    const text = await response.text();
    console.log("api_login.php response:", text);


    try {
      data = JSON.parse(text);
    } catch {
      showMsg("err", "api_login.php did not return JSON. Check console.");
      console.log("Raw response from api_login.php:", text);
      return;
    }

    if (data.success) {
      showMsg("ok", "Success: signed in. Redirecting to dashboard…");
      setTimeout(() => {
        window.location.href = "dashboard.php";
      }, 800);
    } else {
      showMsg("err", data.message || "Error: invalid email or password. Please try again.");
    }
  } catch (err) {
    console.error(err);
    showMsg("err", "Server error. Please try again.");
  }
});
})();
