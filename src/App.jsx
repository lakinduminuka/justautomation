import { useState, useEffect, useCallback, useRef } from "react";

// ─── Constants ────────────────────────────────────────────────────────────────

const PRESETS = {
  login: `Navigate to /login, enter the email "user@example.com" and password "Test@123" into their fields, click Login, then assert the page redirects to /dashboard and a welcome message is visible.`,
  checkout: `Add the first product on /products to cart, go to /cart, click Proceed to Checkout, fill shipping details (name: John Doe, address: 123 Main St, city: London, postcode: SW1A 1AA), choose Standard Delivery, click Place Order, verify order confirmation number is displayed.`,
  search: `Navigate to the homepage, type "wireless headphones" into the search bar, press Enter, verify results appear, use the brand filter to select "Sony", confirm results update showing only Sony products.`,
  form: `Go to /contact-us, fill Name with "Jane Smith", Email with "jane@example.com", Message with "I need help with my account". Check Terms & Conditions, click Submit, assert success message "Thanks, we'll be in touch" appears.`,
  signup: `Visit /signup, enter full name "Alex Johnson", email "alex@example.com", password "Secure@2024". Confirm in repeat-password field, click Create Account, verify confirmation email prompt shows and URL changes to /verify-email.`,
};

const LANG_META = {
  py:   { label: "Python",     file: "test_script.py",   badge: "Python · pytest",  pill: "pill-py"   },
  java: { label: "Java",       file: "TestScript.java",  badge: "Java · JUnit 5",   pill: "pill-java" },
  cs:   { label: "C#",         file: "TestScript.cs",    badge: "C# · NUnit",       pill: "pill-cs"   },
  js:   { label: "JavaScript", file: "test.spec.js",     badge: "JS · Mocha",       pill: "pill-js"   },
};

// ─── Dependencies per language ────────────────────────────────────────────────

const DEPS = {
  py: {
    install: [
      { cmd: "pip install selenium", label: "Selenium WebDriver" },
      { cmd: "pip install pytest", label: "pytest test runner" },
      { cmd: "pip install pytest-html", label: "HTML test reports" },
      { cmd: "pip install webdriver-manager", label: "Auto ChromeDriver manager" },
    ],
    extras: [
      { name: "Chrome", url: "https://www.google.com/chrome/", note: "Browser required" },
      { name: "ChromeDriver", url: "https://chromedriver.chromium.org/", note: "Or use webdriver-manager to auto-download" },
    ],
    pmLabel: "pip",
    allInOne: "pip install selenium pytest pytest-html webdriver-manager",
    configFile: "pytest.ini",
    configContent: `[pytest]\naddopts = --html=report.html --self-contained-html\ntestpaths = tests`,
  },
  java: {
    install: [
      { cmd: "<!-- pom.xml dependency -->", label: "Add to pom.xml (Maven)" },
      { cmd: `<dependency>\n  <groupId>org.seleniumhq.selenium</groupId>\n  <artifactId>selenium-java</artifactId>\n  <version>4.18.1</version>\n</dependency>`, label: "Selenium Java" },
      { cmd: `<dependency>\n  <groupId>org.junit.jupiter</groupId>\n  <artifactId>junit-jupiter</artifactId>\n  <version>5.10.2</version>\n  <scope>test</scope>\n</dependency>`, label: "JUnit 5" },
      { cmd: `<dependency>\n  <groupId>io.github.bonigarcia</groupId>\n  <artifactId>webdrivermanager</artifactId>\n  <version>5.7.0</version>\n  <scope>test</scope>\n</dependency>`, label: "WebDriverManager" },
    ],
    extras: [
      { name: "Java JDK 11+", url: "https://adoptium.net/", note: "Required runtime" },
      { name: "Maven", url: "https://maven.apache.org/", note: "Build tool" },
    ],
    pmLabel: "Maven",
    allInOne: "mvn clean test",
    configFile: "pom.xml",
    configContent: `<!-- Add dependencies above to your pom.xml -->`,
  },
  cs: {
    install: [
      { cmd: "dotnet add package Selenium.WebDriver", label: "Selenium WebDriver" },
      { cmd: "dotnet add package Selenium.Support", label: "Selenium Support" },
      { cmd: "dotnet add package NUnit", label: "NUnit test framework" },
      { cmd: "dotnet add package NUnit3TestAdapter", label: "NUnit test adapter" },
      { cmd: "dotnet add package Microsoft.NET.Test.Sdk", label: ".NET Test SDK" },
      { cmd: "dotnet add package WebDriverManager", label: "Auto driver manager" },
    ],
    extras: [
      { name: ".NET SDK 6+", url: "https://dotnet.microsoft.com/download", note: "Required runtime" },
      { name: "Chrome", url: "https://www.google.com/chrome/", note: "Browser required" },
    ],
    pmLabel: "dotnet CLI",
    allInOne: "dotnet add package Selenium.WebDriver && dotnet add package NUnit && dotnet add package NUnit3TestAdapter && dotnet add package Microsoft.NET.Test.Sdk && dotnet add package WebDriverManager",
    configFile: null,
  },
  js: {
    install: [
      { cmd: "npm install selenium-webdriver", label: "Selenium WebDriver" },
      { cmd: "npm install --save-dev mocha", label: "Mocha test runner" },
      { cmd: "npm install --save-dev chai", label: "Chai assertions" },
      { cmd: "npm install chromedriver", label: "ChromeDriver" },
    ],
    extras: [
      { name: "Node.js 18+", url: "https://nodejs.org/", note: "Required runtime" },
      { name: "Chrome", url: "https://www.google.com/chrome/", note: "Browser required" },
    ],
    pmLabel: "npm",
    allInOne: "npm install selenium-webdriver chromedriver && npm install --save-dev mocha chai",
    configFile: ".mocharc.json",
    configContent: `{\n  "timeout": 10000,\n  "spec": "tests/**/*.spec.js"\n}`,
  },
};

const LOCATORS  = ["CSS selector", "XPath", "ID", "Name", "Link text", "Partial link text"];
const CI_TARGETS = ["GitHub Actions", "GitLab CI", "Jenkins"];

const SHORTCUTS = [
  { keys: ["Ctrl", "Enter"],       label: "Generate" },
  { keys: ["Ctrl", "Shift", "C"],  label: "Copy code" },
  { keys: ["Ctrl", "Shift", "N"],  label: "New script" },
  { keys: ["Ctrl", "Shift", "R"],  label: "Refine" },
];

function escHtml(s) {
  if (!s) return "";
  return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
}
function timeAgo(iso) {
  const d = (Date.now() - new Date(iso)) / 1000;
  if (d < 60)    return "just now";
  if (d < 3600)  return Math.floor(d / 60) + "m ago";
  if (d < 86400) return Math.floor(d / 3600) + "h ago";
  return Math.floor(d / 86400) + "d ago";
}
function stripFences(s) {
  return s.replace(/^```[a-z]*\n?/gm, "").replace(/```$/gm, "").trim();
}

// ─── Groq API ─────────────────────────────────────────────────────────────────

async function callGroq(apiKey, messages, systemPrompt, onChunk) {
  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", "Authorization": "Bearer " + apiKey },
    body: JSON.stringify({
      model: "llama-3.3-70b-versatile",
      max_tokens: 4096,
      stream: !!onChunk,
      messages: [{ role: "system", content: systemPrompt }, ...messages],
    }),
  });
  if (!res.ok) {
    const e = await res.json().catch(() => ({}));
    throw new Error(e.error?.message || "Groq API error " + res.status);
  }
  if (!onChunk) {
    const data = await res.json();
    return data.choices?.[0]?.message?.content || "";
  }
  // Streaming
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let full = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    const chunk = dec.decode(value);
    for (const line of chunk.split("\n")) {
      if (!line.startsWith("data: ")) continue;
      const raw = line.slice(6).trim();
      if (raw === "[DONE]") continue;
      try {
        const token = JSON.parse(raw)?.choices?.[0]?.delta?.content || "";
        full += token;
        onChunk(full);
      } catch {}
    }
  }
  return full;
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&family=Inter:wght@400;500;600&display=swap');
@import url('https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@3.31.0/dist/tabler-icons.min.css');

*{box-sizing:border-box;margin:0;padding:0}
:root{
  --bg:#0d0f17;--bg2:#141720;--bg3:#1c2030;--bg4:#252d42;
  --border:#252d42;--border2:#313a55;
  --text:#e2e8f0;--text2:#8892a4;--text3:#3d4a66;
  --accent:#6366f1;--accent2:#818cf8;--accent-bg:rgba(99,102,241,0.13);--accent-border:rgba(99,102,241,0.4);
  --green:#22c55e;--green-bg:rgba(34,197,94,0.1);--green-border:rgba(34,197,94,0.3);
  --amber:#f59e0b;--amber-bg:rgba(245,158,11,0.1);
  --red:#ef4444;--red-bg:rgba(239,68,68,0.1);
  --blue:#38bdf8;
  --r:8px;--rl:12px;
  --mono:'JetBrains Mono',monospace;
}
html,body,#root{height:100%;background:var(--bg);color:var(--text);font-family:'Inter',system-ui,sans-serif;font-size:14px;line-height:1.5}
::-webkit-scrollbar{width:4px;height:4px}
::-webkit-scrollbar-track{background:transparent}
::-webkit-scrollbar-thumb{background:var(--border2);border-radius:4px}

/* APP LAYOUT */
.app{display:grid;grid-template-columns:240px 1fr;height:100vh;overflow:hidden}

/* SIDEBAR */
.sidebar{background:var(--bg2);border-right:1px solid var(--border);display:flex;flex-direction:column;overflow:hidden}
.logo{padding:16px;border-bottom:1px solid var(--border);display:flex;align-items:center;gap:10px;flex-shrink:0}
.logo-mark{width:32px;height:32px;background:var(--accent);border-radius:8px;display:flex;align-items:center;justify-content:center;flex-shrink:0}
.logo-mark i{color:#fff;font-size:17px}
.logo-name{font-family:var(--mono);font-size:14px;font-weight:600;color:var(--text);letter-spacing:-.5px}
.logo-tag{font-size:10px;color:var(--text3);margin-top:1px}
.nav{padding:12px 8px;flex-shrink:0}
.nav-label{font-size:10px;color:var(--text3);text-transform:uppercase;letter-spacing:.08em;padding:6px 8px 4px}
.nav-item{display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:var(--r);cursor:pointer;font-size:13px;color:var(--text2);margin-bottom:1px;transition:background .1s,color .1s;border:1px solid transparent}
.nav-item:hover{background:var(--bg3);color:var(--text)}
.nav-item.active{background:var(--accent-bg);color:var(--accent2);border-color:var(--accent-border)}
.nav-item i{font-size:15px;flex-shrink:0}
.history-section{flex:1;overflow-y:auto;padding:8px}
.history-label{font-size:10px;color:var(--text3);text-transform:uppercase;letter-spacing:.08em;padding:6px 8px 6px}
.hist-item{padding:9px 10px;border-radius:var(--r);cursor:pointer;margin-bottom:3px;border:1px solid transparent;transition:all .15s}
.hist-item:hover{background:var(--bg3);border-color:var(--border)}
.hist-item .ht{font-size:12px;color:var(--text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-bottom:4px}
.hist-item .hm{display:flex;gap:5px;align-items:center}
.pill{display:inline-flex;align-items:center;padding:2px 7px;border-radius:20px;font-size:10px;font-weight:500;font-family:var(--mono)}
.pill-py{background:rgba(59,130,246,.15);color:#60a5fa}
.pill-java{background:rgba(245,158,11,.15);color:#fbbf24}
.pill-cs{background:rgba(168,85,247,.15);color:#c084fc}
.pill-js{background:rgba(34,197,94,.15);color:#4ade80}
.time-text{font-size:10px;color:var(--text3)}
.sidebar-footer{padding:12px;border-top:1px solid var(--border);flex-shrink:0}
.api-dot{width:7px;height:7px;border-radius:50%;background:var(--green);flex-shrink:0}
.api-dot.off{background:var(--text3)}

/* MAIN */
.main{display:flex;flex-direction:column;overflow:hidden}
.topbar{padding:10px 20px;border-bottom:1px solid var(--border);background:var(--bg2);display:flex;align-items:center;gap:10px;flex-shrink:0}
.topbar-title{font-size:14px;font-weight:500;flex:1}
.topbar-meta{font-size:11px;color:var(--text3)}

/* BUTTONS */
.btn{display:inline-flex;align-items:center;gap:5px;padding:7px 12px;border-radius:var(--r);border:1px solid var(--border2);background:transparent;color:var(--text2);font-size:12px;cursor:pointer;transition:all .15s;font-family:inherit;white-space:nowrap}
.btn:hover{background:var(--bg3);color:var(--text);border-color:var(--accent)}
.btn-primary{background:var(--accent);border-color:var(--accent);color:#fff}
.btn-primary:hover{background:#4f52d6;border-color:#4f52d6;color:#fff}
.btn-ghost{border-color:transparent}
.btn-ghost:hover{border-color:var(--border2)}
.btn-sm{padding:5px 10px;font-size:11px}
.btn-danger{border-color:var(--red-bg);color:var(--red)}
.btn-danger:hover{background:var(--red-bg);border-color:var(--red)}
.btn:disabled{opacity:.4;cursor:not-allowed}
.btn i{font-size:14px}

/* WORKSPACE */
.workspace{display:grid;grid-template-columns:320px 1fr;flex:1;overflow:hidden}
.panel{display:flex;flex-direction:column;border-right:1px solid var(--border);overflow:hidden}
.panel-hdr{padding:10px 14px;border-bottom:1px solid var(--border);display:flex;align-items:center;gap:8px;background:var(--bg2);flex-shrink:0}
.panel-hdr .title{font-size:12px;font-weight:500;flex:1}
.panel-body{flex:1;overflow-y:auto;padding:14px}

/* FORM */
.field-label{font-size:10px;color:var(--text3);text-transform:uppercase;letter-spacing:.06em;margin-bottom:6px;margin-top:14px}
.field-label:first-child{margin-top:0}
textarea,input[type=text],input[type=password],select{width:100%;background:var(--bg3);border:1px solid var(--border);border-radius:var(--r);padding:9px 11px;color:var(--text);font-size:12px;font-family:inherit;transition:border .15s}
textarea:focus,input[type=text]:focus,input[type=password]:focus,select:focus{outline:none;border-color:var(--accent)}
textarea{resize:vertical;line-height:1.6}
select option{background:var(--bg3);color:var(--text)}
.preset-wrap{display:flex;flex-wrap:wrap;gap:5px;margin-bottom:10px}
.chip{padding:4px 10px;border-radius:20px;border:1px solid var(--border2);font-size:11px;color:var(--text2);cursor:pointer;transition:all .15s;background:transparent}
.chip:hover{border-color:var(--accent);color:var(--accent2);background:var(--accent-bg)}
.opt-grid{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.opt-card{background:var(--bg3);border:1px solid var(--border);border-radius:var(--r);padding:9px 11px;cursor:pointer;transition:all .15s}
.opt-card:hover{border-color:var(--border2)}
.opt-card.sel{border-color:var(--accent);background:var(--accent-bg)}
.opt-card label{display:flex;align-items:center;gap:7px;cursor:pointer;font-size:12px;color:var(--text);font-weight:500;pointer-events:none}
.opt-card input[type=radio]{accent-color:var(--accent);width:13px;height:13px;cursor:pointer}
.opt-card .sub{font-size:10px;color:var(--text2);margin-top:3px;padding-left:20px}
.pills-row{display:flex;gap:5px;flex-wrap:wrap}
.sel-pill{padding:5px 12px;border-radius:20px;border:1px solid var(--border2);font-size:11px;color:var(--text2);cursor:pointer;transition:all .15s;background:transparent}
.sel-pill:hover{background:var(--bg3)}
.sel-pill.sel{border-color:var(--accent);color:var(--accent2);background:var(--accent-bg)}
.tgl-row{display:flex;align-items:center;justify-content:space-between;padding:7px 0}
.tgl-label{font-size:12px;color:var(--text);display:flex;align-items:center;gap:6px}
.tgl-label i{font-size:14px;color:var(--text2)}
.tgl{position:relative;width:34px;height:18px;flex-shrink:0}
.tgl input{opacity:0;width:0;height:0}
.tgl-s{position:absolute;inset:0;background:var(--border2);border-radius:20px;cursor:pointer;transition:.2s}
.tgl-s:before{content:'';position:absolute;width:12px;height:12px;left:3px;top:3px;background:#fff;border-radius:50%;transition:.2s}
.tgl input:checked+.tgl-s{background:var(--accent)}
.tgl input:checked+.tgl-s:before{transform:translateX(16px)}
.divider{height:1px;background:var(--border);margin:12px 0}

/* OUTPUT */
.out-panel{display:flex;flex-direction:column;overflow:hidden}
.tabs-bar{display:flex;border-bottom:1px solid var(--border);background:var(--bg2);flex-shrink:0;padding:0 14px}
.tab{padding:10px 14px;font-size:12px;color:var(--text2);cursor:pointer;border-bottom:2px solid transparent;margin-bottom:-1px;transition:all .15s;white-space:nowrap}
.tab:hover{color:var(--text)}
.tab.active{color:var(--accent2);border-bottom-color:var(--accent)}
.out-body{flex:1;overflow-y:auto;padding:14px}

/* STEPS */
.step-row{display:flex;gap:10px;align-items:flex-start;padding:10px 12px;border-radius:var(--r);border:1px solid var(--border);background:var(--bg2);margin-bottom:6px;transition:border-color .15s}
.step-row.editing{border-color:var(--accent);background:var(--accent-bg)}
.step-n{width:22px;height:22px;border-radius:50%;background:var(--accent-bg);color:var(--accent2);font-size:10px;font-weight:600;display:flex;align-items:center;justify-content:center;flex-shrink:0;margin-top:1px;font-family:var(--mono)}
.step-body{flex:1;min-width:0}
.step-main{font-size:12px;color:var(--text);line-height:1.5}
.step-sel{font-size:10px;color:var(--text2);font-family:var(--mono);margin-top:3px;padding:2px 6px;background:var(--bg);border-radius:4px;display:inline-block}
.step-edit-fields{margin-top:8px;display:flex;flex-direction:column;gap:6px}
.step-edit-fields input{font-size:11px;padding:6px 9px}
.step-actions{display:flex;gap:4px;flex-shrink:0}
.icon-btn{background:transparent;border:none;color:var(--text3);cursor:pointer;padding:3px;border-radius:4px;font-size:13px;display:flex;align-items:center;transition:all .15s}
.icon-btn:hover{color:var(--text);background:var(--bg3)}

/* CODE */
.code-wrap{background:var(--bg3);border:1px solid var(--border);border-radius:var(--rl);overflow:hidden}
.code-toolbar{padding:9px 12px;border-bottom:1px solid var(--border);display:flex;align-items:center;gap:8px;background:var(--bg2)}
.code-lang-badge{font-size:11px;font-weight:500;color:var(--accent2);font-family:var(--mono);flex:1}
.code-pre{padding:14px;font-size:11.5px;line-height:1.75;overflow-x:auto;font-family:var(--mono);color:var(--text);white-space:pre}
.ci-pre{background:var(--bg3);border:1px solid var(--border);border-radius:var(--rl);padding:14px;font-size:11px;line-height:1.75;font-family:var(--mono);color:var(--text2);overflow-x:auto;white-space:pre}

/* FEEDBACK */
.feedback-bar{padding:10px 14px;border-top:1px solid var(--border);background:var(--bg2);display:flex;gap:8px;align-items:center;flex-shrink:0}
.feedback-input{flex:1;background:var(--bg3);border:1px solid var(--border);border-radius:var(--r);padding:8px 11px;color:var(--text);font-size:12px;font-family:inherit;transition:border .15s}
.feedback-input:focus{outline:none;border-color:var(--accent)}
.feedback-input::placeholder{color:var(--text3)}

/* STATUS */
.status-banner{display:flex;align-items:center;gap:8px;padding:10px 12px;border-radius:var(--r);margin-bottom:12px;font-size:12px}
.status-banner.loading{background:var(--accent-bg);border:1px solid var(--accent-border);color:var(--accent2)}
.status-banner.success{background:var(--green-bg);border:1px solid var(--green-border);color:var(--green)}
.status-banner.error{background:var(--red-bg);border:1px solid rgba(239,68,68,.3);color:var(--red)}
.spin{animation:spin .8s linear infinite;display:inline-block}
@keyframes spin{to{transform:rotate(360deg)}}

/* EMPTY */
.empty{display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;gap:12px;color:var(--text3);text-align:center;padding:40px}
.empty i{font-size:36px;opacity:.3}
.empty p{font-size:13px;line-height:1.6;max-width:260px}

/* MODAL */
.modal-overlay{position:fixed;inset:0;background:rgba(0,0,0,.75);display:flex;align-items:center;justify-content:center;z-index:100}
.modal{background:var(--bg2);border:1px solid var(--border2);border-radius:var(--rl);padding:28px;width:420px;max-width:90vw}
.modal h2{font-size:16px;font-weight:500;margin-bottom:8px;color:var(--text)}
.modal p{font-size:12px;color:var(--text2);line-height:1.6;margin-bottom:12px}
.modal input{margin-bottom:8px}
.modal-actions{display:flex;gap:8px;justify-content:flex-end;margin-top:12px}
.key-hint{font-size:11px;color:var(--text3);margin-bottom:12px}
.key-hint a{color:var(--accent2)}
.key-status{display:flex;align-items:center;gap:5px;font-size:11px;padding:4px 0;margin-bottom:8px}
.key-dot{width:7px;height:7px;border-radius:50%;background:var(--text3);flex-shrink:0}
.key-dot.set{background:var(--green)}
.warning-note{background:var(--amber-bg);border:1px solid rgba(245,158,11,.3);border-radius:var(--r);padding:8px 10px;font-size:11px;color:var(--amber);margin-bottom:12px;display:flex;gap:6px;align-items:flex-start}

/* DEPS PANEL */
.dep-item{background:var(--bg3);border:1px solid var(--border);border-radius:var(--r);padding:10px 12px;margin-bottom:8px}
.dep-label{font-size:11px;color:var(--text2);margin-bottom:6px;display:flex;align-items:center;justify-content:space-between}
.dep-cmd{font-family:var(--mono);font-size:11px;color:var(--accent2);background:var(--bg);border-radius:5px;padding:6px 10px;white-space:pre-wrap;word-break:break-all;line-height:1.6}
.dep-all{background:var(--accent-bg);border:1px solid var(--accent-border);border-radius:var(--r);padding:10px 12px;margin-bottom:12px}
.dep-all-label{font-size:10px;color:var(--accent2);text-transform:uppercase;letter-spacing:.06em;margin-bottom:6px;display:flex;align-items:center;justify-content:space-between}
.dep-extra{display:flex;align-items:center;justify-content:space-between;padding:7px 0;border-bottom:1px solid var(--border);font-size:12px}
.dep-extra:last-child{border-bottom:none}
.dep-extra-note{font-size:10px;color:var(--text3)}
.dep-config{background:var(--bg3);border:1px solid var(--border);border-radius:var(--r);padding:10px 12px;margin-top:8px}
.dep-config pre{font-family:var(--mono);font-size:11px;color:var(--text2);white-space:pre-wrap;line-height:1.6}

/* SHORTCUTS MODAL */
.shortcuts-grid{display:grid;gap:8px;margin-top:8px}
.shortcut-row{display:flex;align-items:center;justify-content:space-between;padding:6px 0;border-bottom:1px solid var(--border)}
.shortcut-keys{display:flex;gap:4px}
.kbd{background:var(--bg3);border:1px solid var(--border2);border-radius:4px;padding:2px 7px;font-family:var(--mono);font-size:10px;color:var(--text2)}
.shortcut-label{font-size:12px;color:var(--text)}

/* HISTORY PAGE */
.history-search{display:flex;gap:8px;margin-bottom:14px;align-items:center}
.history-search input{flex:1;font-size:12px}
.hist-card{background:var(--bg2);border:1px solid var(--border);border-radius:var(--rl);padding:14px 16px;margin-bottom:10px}
.hist-card-header{display:flex;align-items:flex-start;gap:10px;margin-bottom:10px}
.hist-card-title{font-size:13px;font-weight:500;margin-bottom:4px;cursor:pointer}
.hist-card-title:hover{color:var(--accent2)}
.hist-card-title input{width:100%;background:transparent;border:none;border-bottom:1px solid var(--accent);color:var(--text);font-size:13px;font-weight:500;font-family:inherit;outline:none;padding-bottom:2px}
.hist-card-meta{display:flex;gap:6px;align-items:center}
.hist-preview{background:var(--bg3);border:1px solid var(--border);border-radius:var(--r);padding:10px;font-size:10px;font-family:var(--mono);color:var(--text2);overflow:hidden;max-height:80px;line-height:1.5}
`;

// ─── Components ───────────────────────────────────────────────────────────────

function Toggle({ checked, onChange, id }) {
  return (
    <label className="tgl">
      <input type="checkbox" id={id} checked={checked} onChange={e => onChange(e.target.checked)} />
      <span className="tgl-s" />
    </label>
  );
}

function StatusBanner({ type, icon, children }) {
  if (!children) return null;
  return (
    <div className={`status-banner ${type}`}>
      <i className={`ti ti-${icon}${type === "loading" ? " spin" : ""}`} />
      {children}
    </div>
  );
}

function StepRow({ step, index, onEdit, onDelete, onCopy }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({ action: step.action, detail: step.detail || "", selector: step.selector || "" });

  function save() {
    onEdit(index, draft);
    setEditing(false);
  }

  return (
    <div className={`step-row${editing ? " editing" : ""}`}>
      <div className="step-n">{step.step}</div>
      <div className="step-body">
        {editing ? (
          <div className="step-edit-fields">
            <input type="text" value={draft.action} placeholder="Action" onChange={e => setDraft(d => ({ ...d, action: e.target.value }))} />
            <input type="text" value={draft.detail} placeholder="Detail / value" onChange={e => setDraft(d => ({ ...d, detail: e.target.value }))} />
            <input type="text" value={draft.selector} placeholder="Selector (optional)" onChange={e => setDraft(d => ({ ...d, selector: e.target.value }))} />
            <div style={{ display: "flex", gap: 6 }}>
              <button className="btn btn-sm btn-primary" onClick={save}><i className="ti ti-check" /> Save</button>
              <button className="btn btn-sm" onClick={() => setEditing(false)}>Cancel</button>
            </div>
          </div>
        ) : (
          <>
            <div className="step-main">
              {step.action}{step.detail ? <>: <span style={{ color: "var(--accent2)" }}>{step.detail}</span></> : ""}
            </div>
            {step.selector && <div className="step-sel">{step.selector}</div>}
          </>
        )}
      </div>
      <div className="step-actions">
        <button className="icon-btn" title="Copy selector" onClick={() => onCopy(step.selector || step.detail)}>
          <i className="ti ti-copy" />
        </button>
        <button className="icon-btn" title="Edit" onClick={() => { setDraft({ action: step.action, detail: step.detail || "", selector: step.selector || "" }); setEditing(true); }}>
          <i className="ti ti-pencil" />
        </button>
        <button className="icon-btn" title="Delete" onClick={() => onDelete(index)}>
          <i className="ti ti-trash" />
        </button>
      </div>
    </div>
  );
}

function ApiKeyModal({ apiKey, onSave, onClose, canClose }) {
  const [val, setVal] = useState(apiKey);
  const keySet = !!apiKey;

  function save() {
    if (!val.trim().startsWith("gsk_")) { alert("Please enter a valid Groq key (starts with gsk_)"); return; }
    onSave(val.trim());
  }

  return (
    <div className="modal-overlay">
      <div className="modal">
        <h2><i className="ti ti-bolt" style={{ color: "var(--accent2)", marginRight: 6 }} />Enter your Groq API key</h2>
        <p>Your key is stored in your browser's localStorage and sent directly to Groq's API — never to any other server.</p>
        <div className="warning-note">
          <i className="ti ti-alert-triangle" style={{ flexShrink: 0, marginTop: 1 }} />
          On shared or public computers, clear your key after use. localStorage is not encrypted.
        </div>
        <div className="key-hint">
          Get a free key at <a href="https://console.groq.com" target="_blank" rel="noreferrer">console.groq.com</a> · Model: llama-3.3-70b-versatile · Free tier available
        </div>
        <div className="key-status">
          <div className={`key-dot${keySet ? " set" : ""}`} />
          <span style={{ color: keySet ? "var(--green)" : "var(--text3)" }}>{keySet ? "Key saved ✓" : "No key saved"}</span>
        </div>
        <input type="password" value={val} onChange={e => setVal(e.target.value)} placeholder="gsk_..." onKeyDown={e => e.key === "Enter" && save()} />
        <div className="modal-actions">
          {canClose && <button className="btn" onClick={onClose}>Cancel</button>}
          <button className="btn btn-primary" onClick={save}><i className="ti ti-check" /> Save key</button>
        </div>
      </div>
    </div>
  );
}

function ShortcutsModal({ onClose }) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <h2><i className="ti ti-keyboard" style={{ color: "var(--accent2)", marginRight: 6 }} />Keyboard shortcuts</h2>
        <div className="shortcuts-grid">
          {SHORTCUTS.map(s => (
            <div className="shortcut-row" key={s.label}>
              <span className="shortcut-label">{s.label}</span>
              <div className="shortcut-keys">{s.keys.map(k => <span className="kbd" key={k}>{k}</span>)}</div>
            </div>
          ))}
        </div>
        <div className="modal-actions"><button className="btn btn-primary" onClick={onClose}>Close</button></div>
      </div>
    </div>
  );
}

// ─── Main App ─────────────────────────────────────────────────────────────────

export default function App() {
  const [apiKey, setApiKey]       = useState(() => localStorage.getItem("ja_groq_key") || "");
  const [showKeyModal, setShowKeyModal] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [view, setView]           = useState("generate"); // generate | history
  const [activeTab, setActiveTab] = useState("steps");    // steps | code | ci

  // Form state
  const [req, setReq]         = useState("");
  const [url, setUrl]         = useState("");
  const [lang, setLang]       = useState("py");
  const [struct, setStruct]   = useState("flat");
  const [locator, setLocator] = useState("CSS selector");
  const [ciTarget, setCiTarget] = useState("GitHub Actions");
  const [comments, setComments] = useState(true);
  const [preview, setPreview]   = useState(true);
  const [genCI, setGenCI]       = useState(true);

  // Output state
  const [steps, setSteps]     = useState([]);
  const [code, setCode]       = useState("");
  const [ciYaml, setCiYaml]   = useState("");
  const [title, setTitle]     = useState("New test script");
  const [topbarMeta, setTopbarMeta] = useState("");

  // Status banners
  const [stepsBanner, setStepsBanner] = useState(null); // {type, icon, msg}
  const [codeBanner,  setCodeBanner]  = useState(null);
  const [ciBanner,    setCiBanner]    = useState(null);

  // Streaming
  const [streamingCode, setStreamingCode] = useState("");
  const [streamingCI,   setStreamingCI]   = useState("");

  // Loading flags
  const [genLoading,  setGenLoading]  = useState(false);
  const [codeLoading, setCodeLoading] = useState(false);
  const [refineLoading, setRefineLoading] = useState(false);

  // Feedback input
  const [feedback, setFeedback] = useState("");

  // History
  const [history, setHistory] = useState(() => {
    try { return JSON.parse(localStorage.getItem("ja_history") || "[]"); } catch { return []; }
  });
  const [histSearch, setHistSearch] = useState("");
  const [histLangFilter, setHistLangFilter] = useState("all");

  // Refs for keyboard shortcuts
  const reqRef      = useRef(null);
  const feedbackRef = useRef(null);

  // ── Init ──────────────────────────────────────────────────────────────────

  useEffect(() => {
    if (!apiKey) setShowKeyModal(true);
  }, []);

  useEffect(() => {
    const handler = (e) => {
      const ctrl = e.ctrlKey || e.metaKey;
      if (ctrl && e.key === "Enter")        { e.preventDefault(); handleGenerate(); }
      if (ctrl && e.shiftKey && e.key === "C") { e.preventDefault(); handleCopyCode(); }
      if (ctrl && e.shiftKey && e.key === "N") { e.preventDefault(); handleNew(); }
      if (ctrl && e.shiftKey && e.key === "R") { e.preventDefault(); if (feedback) handleRefine(); }
      if (e.key === "?")                    { setShowShortcuts(s => !s); }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [req, code, feedback, apiKey]);

  // ── History helpers ───────────────────────────────────────────────────────

  function persistHistory(h) {
    setHistory(h);
    try { localStorage.setItem("ja_history", JSON.stringify(h)); } catch {}
  }

  function saveToHistory(newCode, newCiYaml, newSteps, t) {
    const entry = {
      id: Date.now(), title: t, lang, struct,
      code: newCode, ciYaml: newCiYaml, steps: newSteps,
      ts: new Date().toISOString(),
    };
    const h = [entry, ...history].slice(0, 20);
    persistHistory(h);
  }

  function handleNew() {
    setReq(""); setUrl(""); setSteps([]); setCode(""); setCiYaml("");
    setStreamingCode(""); setStreamingCI("");
    setTitle("New test script"); setTopbarMeta("");
    setStepsBanner(null); setCodeBanner(null); setCiBanner(null);
    setFeedback(""); setActiveTab("steps"); setView("generate");
  }

  // ── Generate ──────────────────────────────────────────────────────────────

  async function handleGenerate() {
    if (!req.trim()) { alert("Please describe your test scenario first."); return; }
    if (!apiKey)     { setShowKeyModal(true); return; }
    if (genLoading)  return;

    setGenLoading(true);
    setSteps([]); setCode(""); setCiYaml("");
    setStreamingCode(""); setStreamingCI("");
    setCodeBanner(null); setCiBanner(null);
    setView("generate"); setActiveTab("steps");
    setStepsBanner({ type: "loading", icon: "loader-2", msg: "Parsing your test requirements…" });

    try {
      const sp = `You are a QA automation expert. Parse the following test requirement into discrete test steps. Output ONLY JSON lines, one per line, no markdown, no explanation.
Example format:
{"step":1,"action":"Navigate to URL","detail":"https://example.com/login","selector":null,"type":"navigation"}
{"step":2,"action":"Type text","detail":"user@example.com","selector":"[data-testid='email']","type":"input"}
Action types: navigation,input,click,assert,wait,select,hover,scroll
Preferred locator strategy: ${locator}
${url ? "Base URL context: " + url : ""}
Output ONLY the JSON lines, nothing else.`;

      const raw = await callGroq(apiKey, [{ role: "user", content: "Test requirement:\n" + req }], sp);
      const parsed = raw.trim().split("\n")
        .filter(l => l.trim().startsWith("{"))
        .map(l => { try { return JSON.parse(l); } catch { return null; } })
        .filter(Boolean);

      const newSteps = parsed.length ? parsed : [{ step: 1, action: "Parse error", detail: "Could not parse steps. Please try again.", selector: null, type: "error" }];
      setSteps(newSteps);

      const t = req.length > 50 ? req.substring(0, 50) + "…" : req;
      setTitle(t);
      setStepsBanner({ type: "success", icon: "check", msg: `${newSteps.length} steps parsed — review then build code` });

      if (!preview) {
        await handleBuildCode(newSteps, t);
      }
    } catch (e) {
      setStepsBanner({ type: "error", icon: "alert-circle", msg: e.message });
    }
    setGenLoading(false);
  }

  // ── Build code ────────────────────────────────────────────────────────────

  async function handleBuildCode(stepsArg, titleArg) {
    const useSteps = stepsArg || steps;
    const useTitle = titleArg || title;
    if (!useSteps.length) return;
    if (codeLoading) return;

    setCodeLoading(true);
    setStreamingCode("");
    setView("generate"); setActiveTab("code");
    setCodeBanner({ type: "loading", icon: "loader-2", msg: `Generating ${LANG_META[lang].label} code…` });

    const stepsText = useSteps.map(s => `${s.step}. ${s.action}: ${s.detail || ""}${s.selector ? " (selector: " + s.selector + ")" : ""}`).join("\n");

    const cp = `You are a senior QA automation engineer. Generate a complete, runnable ${LANG_META[lang].label} Selenium test script.
Configuration:
- Language: ${LANG_META[lang].label}
- Structure: ${struct === "pom" ? "Page Object Model (generate page class and test class together, clearly separated with comments)" : "Flat single script"}
- Locator strategy: ${locator}
- Add inline comments: ${comments ? "Yes, add a comment before each test step explaining what it does" : "No"}
${url ? "- Base URL: " + url : ""}
Test steps to implement:
${stepsText}
Requirements:
- Production-quality code with proper WebDriverWait (no Thread.sleep)
- Explicit waits for all element interactions
- Proper setup/teardown and driver lifecycle
- Output ONLY the code, no markdown fences, no explanation`;

    try {
      let final = "";
      await callGroq(apiKey, [{ role: "user", content: "Generate the test script for these steps:\n" + stepsText }], cp, chunk => {
        final = stripFences(chunk);
        setStreamingCode(final);
      });
      setCode(final);
      setStreamingCode("");
      setCodeBanner({ type: "success", icon: "check", msg: `Code generated — ${final.split("\n").length} lines` });

      if (genCI) await handleBuildCI(final, useTitle, useSteps);
      else saveToHistory(final, "", useSteps, useTitle);
    } catch (e) {
      setCodeBanner({ type: "error", icon: "alert-circle", msg: e.message });
    }
    setCodeLoading(false);
  }

  // ── Build CI ──────────────────────────────────────────────────────────────

  async function handleBuildCI(codeArg, titleArg, stepsArg) {
    const useCode  = codeArg  || code;
    const useTitle = titleArg || title;
    const useSteps = stepsArg || steps;

    setStreamingCI("");
    setView("generate"); setActiveTab("ci");
    setCiBanner({ type: "loading", icon: "loader-2", msg: `Generating ${ciTarget} config…` });

    const cp = `Generate a complete ${ciTarget} workflow/config for running ${LANG_META[lang].label} Selenium tests. Include: checkout, runtime setup, Chrome/ChromeDriver install, dependency install, test run, artifact upload for results. Output ONLY the YAML/Jenkinsfile, no markdown fences, no explanation.`;

    try {
      let final = "";
      await callGroq(apiKey, [{ role: "user", content: `Generate CI config for ${LANG_META[lang].label} Selenium tests using ${ciTarget}` }], cp, chunk => {
        final = stripFences(chunk);
        setStreamingCI(final);
      });
      setCiYaml(final);
      setStreamingCI("");
      setCiBanner(null);
      saveToHistory(useCode, final, useSteps, useTitle);
    } catch (e) {
      setCiBanner({ type: "error", icon: "alert-circle", msg: "CI generation failed: " + e.message });
    }
  }

  // ── Refine ────────────────────────────────────────────────────────────────

  async function handleRefine() {
    if (!code && !steps.length) { alert("Generate a script first, then add feedback."); return; }
    if (!feedback.trim()) { alert('Add some feedback first, e.g. "add error case", "use XPath", "switch to POM"'); return; }
    if (refineLoading) return;

    setRefineLoading(true);
    setStreamingCode("");
    setView("generate"); setActiveTab("code");
    setCodeBanner({ type: "loading", icon: "loader-2", msg: `Applying: "${feedback}"…` });

    const rp = `You are a QA automation engineer. Here is an existing ${LANG_META[lang].label} Selenium test script:\n\n${code || steps.map(s => `${s.step}. ${s.action}: ${s.detail}`).join("\n")}\n\nThe user wants to refine it: "${feedback}"\n\nApply the changes and return the complete updated script. Output ONLY the code, no markdown fences, no explanation.`;

    try {
      let final = "";
      await callGroq(apiKey, [{ role: "user", content: rp }], `You are an expert ${LANG_META[lang].label} Selenium automation engineer.`, chunk => {
        final = stripFences(chunk);
        setStreamingCode(final);
      });
      setCode(final);
      setStreamingCode("");
      setCodeBanner({ type: "success", icon: "check", msg: `Refined: ${feedback}` });
      setFeedback("");
      saveToHistory(final, ciYaml, steps, title);
    } catch (e) {
      setCodeBanner({ type: "error", icon: "alert-circle", msg: e.message });
    }
    setRefineLoading(false);
  }

  // ── Copy/Download ─────────────────────────────────────────────────────────

  function handleCopyCode() {
    const c = code || streamingCode;
    if (!c) return;
    navigator.clipboard.writeText(c);
  }

  function handleDownloadCode() {
    const c = code || streamingCode;
    if (!c) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([c], { type: "text/plain" }));
    a.download = LANG_META[lang].file;
    a.click();
  }

  function handleDownloadCI() {
    const c = ciYaml || streamingCI;
    if (!c) return;
    const ext = ciTarget === "Jenkins" ? "Jenkinsfile" : "selenium-tests.yml";
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([c], { type: "text/plain" }));
    a.download = ext;
    a.click();
  }

  function handleExportZip() {
    // Build a simple concatenated text file of all history as a fallback (no JSZip dependency)
    const content = history.map(h =>
      `=== ${h.title} (${h.lang.toUpperCase()}) ===\n\n${h.code || ""}\n\n--- CI Config ---\n${h.ciYaml || ""}\n\n`
    ).join("\n" + "─".repeat(60) + "\n\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([content], { type: "text/plain" }));
    a.download = "justautomation-history.txt";
    a.click();
  }

  // ── Step editing ──────────────────────────────────────────────────────────

  function handleEditStep(i, draft) {
    setSteps(prev => prev.map((s, idx) => idx === i ? { ...s, ...draft } : s));
  }

  function handleDeleteStep(i) {
    setSteps(prev => prev.filter((_, idx) => idx !== i).map((s, j) => ({ ...s, step: j + 1 })));
  }

  function handleAddStep() {
    setSteps(prev => [...prev, { step: prev.length + 1, action: "New step", detail: "", selector: "", type: "click" }]);
  }

  function handleCopyStepValue(val) {
    if (val) navigator.clipboard.writeText(val);
  }

  // ── History ───────────────────────────────────────────────────────────────

  function loadHistory(h) {
    setCode(h.code); setCiYaml(h.ciYaml); setSteps(h.steps || []);
    setTitle(h.title); setLang(h.lang); setStruct(h.struct);
    setTopbarMeta("Loaded from " + timeAgo(h.ts));
    setStreamingCode(""); setStreamingCI("");
    setView("generate");
    if (h.steps?.length) {
      setActiveTab("steps");
      setStepsBanner({ type: "success", icon: "history", msg: "Loaded from history" });
    }
    if (h.code) {
      setActiveTab("code");
      setCodeBanner(null);
    }
    if (h.ciYaml) setCiBanner(null);
  }

  function renameHistory(id, newTitle) {
    const h = history.map(x => x.id === id ? { ...x, title: newTitle } : x);
    persistHistory(h);
  }

  function deleteHistory(id) {
    persistHistory(history.filter(x => x.id !== id));
  }

  function clearHistory() {
    if (!confirm("Delete all history?")) return;
    persistHistory([]);
  }

  // ── Filtered history ──────────────────────────────────────────────────────

  const filteredHistory = history.filter(h => {
    const matchSearch = !histSearch || h.title.toLowerCase().includes(histSearch.toLowerCase());
    const matchLang   = histLangFilter === "all" || h.lang === histLangFilter;
    return matchSearch && matchLang;
  });

  // ── Sidebar history (recent 8) ────────────────────────────────────────────

  const recentHistory = history.slice(0, 8);

  // ─── Render ───────────────────────────────────────────────────────────────

  const displayCode = streamingCode || code;
  const displayCI   = streamingCI   || ciYaml;
  const hasOutput   = steps.length > 0 || displayCode;

  return (
    <>
      <style>{CSS}</style>

      {showKeyModal && (
        <ApiKeyModal
          apiKey={apiKey}
          canClose={!!apiKey}
          onSave={k => { setApiKey(k); localStorage.setItem("ja_groq_key", k); setShowKeyModal(false); }}
          onClose={() => setShowKeyModal(false)}
        />
      )}

      {showShortcuts && <ShortcutsModal onClose={() => setShowShortcuts(false)} />}

      <div className="app">
        {/* SIDEBAR */}
        <div className="sidebar">
          <div className="logo">
            <div className="logo-mark"><i className="ti ti-test-pipe" /></div>
            <div>
              <div className="logo-name">JustAutomation</div>
              <div className="logo-tag">AI Selenium Generator</div>
            </div>
          </div>

          <div className="nav">
            <div className="nav-label">Workspace</div>
            <div className={`nav-item${view === "generate" ? " active" : ""}`} onClick={() => setView("generate")}>
              <i className="ti ti-sparkles" /> Generate
            </div>
            <div className={`nav-item${view === "history" ? " active" : ""}`} onClick={() => { setView("history"); }}>
              <i className="ti ti-history" /> History
            </div>
          </div>

          <div className="history-label">Recent scripts</div>
          <div className="history-section">
            {recentHistory.length === 0
              ? <div style={{ fontSize: 11, color: "var(--text3)", padding: 8, textAlign: "center" }}>No history yet</div>
              : recentHistory.map(h => (
                  <div className="hist-item" key={h.id} onClick={() => loadHistory(h)}>
                    <div className="ht">{h.title}</div>
                    <div className="hm">
                      <span className={`pill ${LANG_META[h.lang]?.pill || "pill-py"}`}>{LANG_META[h.lang]?.label || h.lang}</span>
                      <span className="time-text">{timeAgo(h.ts)}</span>
                    </div>
                  </div>
                ))
            }
          </div>

          <div className="sidebar-footer">
            <div style={{ fontSize: 10, color: "var(--text3)", textTransform: "uppercase", letterSpacing: ".06em", marginBottom: 8 }}>Groq API</div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div className={`api-dot${apiKey ? "" : " off"}`} />
              <span style={{ fontSize: 11, color: "var(--text2)", flex: 1 }}>{apiKey ? "Groq · active" : "No key — click to set"}</span>
              <button className="btn btn-sm btn-ghost" onClick={() => setShowKeyModal(true)} style={{ padding: "3px 7px", fontSize: 10 }}>
                <i className="ti ti-settings" />
              </button>
            </div>
            <div style={{ marginTop: 8, display: "flex", gap: 6 }}>
              <button className="btn btn-sm btn-ghost" style={{ fontSize: 10 }} onClick={() => setShowShortcuts(true)}>
                <i className="ti ti-keyboard" /> Shortcuts
              </button>
            </div>
          </div>
        </div>

        {/* MAIN */}
        <div className="main">
          <div className="topbar">
            <i className="ti ti-sparkles" style={{ color: "var(--accent2)", fontSize: 16 }} />
            <span className="topbar-title">{title}</span>
            <span className="topbar-meta">{topbarMeta}</span>
            <button className="btn btn-sm" onClick={handleNew}><i className="ti ti-plus" /> New script</button>
          </div>

          {/* GENERATE VIEW */}
          {view === "generate" && (
            <div className="workspace">
              {/* LEFT: INPUT */}
              <div className="panel">
                <div className="panel-hdr">
                  <i className="ti ti-edit" style={{ color: "var(--text2)", fontSize: 14 }} />
                  <span className="title">Requirements</span>
                </div>
                <div className="panel-body">
                  <div className="field-label">Quick presets</div>
                  <div className="preset-wrap">
                    {Object.keys(PRESETS).map(p => (
                      <div className="chip" key={p} onClick={() => setReq(PRESETS[p])}>
                        {p.charAt(0).toUpperCase() + p.slice(1)}
                      </div>
                    ))}
                  </div>

                  <div className="field-label">Test scenario</div>
                  <textarea
                    ref={reqRef}
                    rows={6}
                    value={req}
                    onChange={e => setReq(e.target.value)}
                    placeholder="Describe what your test should do in plain English…"
                  />

                  <div className="field-label">Base URL (optional)</div>
                  <input type="text" value={url} onChange={e => setUrl(e.target.value)} placeholder="https://app.example.com" />

                  <div className="field-label">Language</div>
                  <div className="opt-grid">
                    {Object.entries(LANG_META).map(([k, v]) => (
                      <div className={`opt-card${lang === k ? " sel" : ""}`} key={k} onClick={() => setLang(k)}>
                        <label><input type="radio" name="lang" readOnly checked={lang === k} /> {v.label}</label>
                        <div className="sub">{v.badge.split("·")[1]?.trim()}</div>
                      </div>
                    ))}
                  </div>

                  <div className="field-label">Structure</div>
                  <div className="pills-row">
                    {["flat", "pom"].map(s => (
                      <div className={`sel-pill${struct === s ? " sel" : ""}`} key={s} onClick={() => setStruct(s)}>
                        {s === "flat" ? "Flat script" : "Page Object Model"}
                      </div>
                    ))}
                  </div>

                  <div className="field-label">Locator strategy</div>
                  <div className="pills-row">
                    {LOCATORS.map(l => (
                      <div className={`sel-pill${locator === l ? " sel" : ""}`} key={l} onClick={() => setLocator(l)}>{l}</div>
                    ))}
                  </div>

                  <div className="field-label">CI platform</div>
                  <div className="pills-row">
                    {CI_TARGETS.map(t => (
                      <div className={`sel-pill${ciTarget === t ? " sel" : ""}`} key={t} onClick={() => setCiTarget(t)}>{t}</div>
                    ))}
                  </div>

                  <div className="divider" />

                  <div className="tgl-row">
                    <span className="tgl-label"><i className="ti ti-message-code" /> Inline comments</span>
                    <Toggle checked={comments} onChange={setComments} />
                  </div>
                  <div className="tgl-row">
                    <span className="tgl-label"><i className="ti ti-eye" /> Preview steps first</span>
                    <Toggle checked={preview} onChange={setPreview} />
                  </div>
                  <div className="tgl-row">
                    <span className="tgl-label"><i className="ti ti-brand-github" /> Generate CI config</span>
                    <Toggle checked={genCI} onChange={setGenCI} />
                  </div>

                  <div style={{ marginTop: 16 }}>
                    <button
                      className="btn btn-primary"
                      disabled={genLoading}
                      onClick={handleGenerate}
                      style={{ width: "100%", justifyContent: "center" }}
                    >
                      {genLoading
                        ? <><i className="ti ti-loader-2 spin" /> Parsing steps…</>
                        : <><i className="ti ti-wand" /> Generate test script</>
                      }
                    </button>
                    <div style={{ fontSize: 10, color: "var(--text3)", textAlign: "center", marginTop: 6 }}>
                      Ctrl+Enter to generate · ? for shortcuts
                    </div>
                  </div>
                </div>
              </div>

              {/* RIGHT: OUTPUT */}
              <div className="out-panel">
                <div className="tabs-bar">
                  {["steps", "code", "ci", "deps"].map(t => (
                    <div className={`tab${activeTab === t ? " active" : ""}`} key={t} onClick={() => setActiveTab(t)}>
                      {t === "steps" ? "Steps"
                        : t === "code" ? "Code"
                        : t === "ci" ? "CI config"
                        : <span>Dependencies {displayCode && <span style={{background:"var(--accent)",color:"#fff",borderRadius:20,padding:"1px 6px",fontSize:9,marginLeft:4,fontFamily:"var(--mono)"}}>!</span>}</span>
                      }
                    </div>
                  ))}
                </div>

                {/* STEPS TAB */}
                {activeTab === "steps" && (
                  <div className="out-body">
                    {!steps.length && !genLoading && !stepsBanner && (
                      <div className="empty">
                        <i className="ti ti-terminal-2" />
                        <p>Describe your test scenario and click Generate. Steps will appear here for review before code is built.</p>
                      </div>
                    )}
                    {stepsBanner && (
                      <StatusBanner type={stepsBanner.type} icon={stepsBanner.icon}>{stepsBanner.msg}</StatusBanner>
                    )}
                    {steps.length > 0 && (
                      <>
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
                          <span style={{ fontSize: 11, color: "var(--text2)" }}>{steps.length} steps · {LANG_META[lang].label}</span>
                          <div style={{ display: "flex", gap: 6 }}>
                            <button className="btn btn-sm" onClick={handleAddStep}><i className="ti ti-plus" /> Add step</button>
                            <button className="btn btn-sm btn-primary" disabled={codeLoading} onClick={() => handleBuildCode()}>
                              {codeLoading ? <><i className="ti ti-loader-2 spin" /> Building…</> : <><i className="ti ti-code" /> Build code</>}
                            </button>
                          </div>
                        </div>
                        {steps.map((s, i) => (
                          <StepRow
                            key={i}
                            step={s}
                            index={i}
                            onEdit={handleEditStep}
                            onDelete={handleDeleteStep}
                            onCopy={handleCopyStepValue}
                          />
                        ))}
                      </>
                    )}
                  </div>
                )}

                {/* CODE TAB */}
                {activeTab === "code" && (
                  <div className="out-body">
                    {codeBanner && (
                      <StatusBanner type={codeBanner.type} icon={codeBanner.icon}>{codeBanner.msg}</StatusBanner>
                    )}
                    {!displayCode && !codeLoading && !codeBanner && (
                      <div className="empty">
                        <i className="ti ti-code" />
                        <p>Review your steps, then click "Build code" to generate the script.</p>
                      </div>
                    )}
                    {displayCode && (
                      <div className="code-wrap">
                        <div className="code-toolbar">
                          <span className="code-lang-badge">{LANG_META[lang].badge}</span>
                          {streamingCode && <span style={{ fontSize: 10, color: "var(--accent2)" }}><i className="ti ti-loader-2 spin" /> streaming…</span>}
                          <button className="btn btn-sm" onClick={handleCopyCode}><i className="ti ti-copy" /> Copy</button>
                          <button className="btn btn-sm" onClick={handleDownloadCode}><i className="ti ti-download" /> Download</button>
                        </div>
                        <pre className="code-pre">{displayCode}</pre>
                      </div>
                    )}
                  </div>
                )}

                {/* CI TAB */}
                {activeTab === "ci" && (
                  <div className="out-body">
                    {ciBanner && (
                      <StatusBanner type={ciBanner.type} icon={ciBanner.icon}>{ciBanner.msg}</StatusBanner>
                    )}
                    {!displayCI && !ciBanner && (
                      <div className="empty">
                        <i className="ti ti-brand-github" />
                        <p>CI config will appear here after code is generated with the CI toggle enabled.</p>
                      </div>
                    )}
                    {displayCI && (
                      <>
                        <div style={{ display: "flex", gap: 6, marginBottom: 12 }}>
                          {streamingCI && <span style={{ fontSize: 10, color: "var(--accent2)", alignSelf: "center" }}><i className="ti ti-loader-2 spin" /> streaming…</span>}
                          <button className="btn btn-sm" onClick={() => navigator.clipboard.writeText(displayCI)}><i className="ti ti-copy" /> Copy</button>
                          <button className="btn btn-sm" onClick={handleDownloadCI}><i className="ti ti-download" /> Download</button>
                          <button className="btn btn-sm" onClick={() => handleBuildCI(code, title, steps)} disabled={!code}>
                            <i className="ti ti-refresh" /> Regenerate
                          </button>
                        </div>
                        <pre className="ci-pre">{displayCI}</pre>
                      </>
                    )}
                  </div>
                )}

                {/* DEPS TAB */}
                {activeTab === "deps" && (
                  <div className="out-body">
                    {/* All-in-one install */}
                    <div className="dep-all">
                      <div className="dep-all-label">
                        <span><i className="ti ti-bolt" style={{marginRight:4}}/>One-line install ({DEPS[lang].pmLabel})</span>
                        <button className="btn btn-sm" onClick={() => navigator.clipboard.writeText(DEPS[lang].allInOne)}>
                          <i className="ti ti-copy"/> Copy
                        </button>
                      </div>
                      <div className="dep-cmd">{DEPS[lang].allInOne}</div>
                    </div>

                    {/* Individual packages */}
                    <div style={{fontSize:10,color:"var(--text3)",textTransform:"uppercase",letterSpacing:".06em",marginBottom:8}}>
                      Individual packages
                    </div>
                    {DEPS[lang].install.map((d, i) => (
                      <div className="dep-item" key={i}>
                        <div className="dep-label">
                          <span>{d.label}</span>
                          {!d.cmd.startsWith("<!--") && (
                            <button className="btn btn-sm" style={{padding:"2px 8px",fontSize:10}} onClick={() => navigator.clipboard.writeText(d.cmd)}>
                              <i className="ti ti-copy"/>
                            </button>
                          )}
                        </div>
                        <div className="dep-cmd">{d.cmd}</div>
                      </div>
                    ))}

                    {/* Prerequisites */}
                    <div style={{fontSize:10,color:"var(--text3)",textTransform:"uppercase",letterSpacing:".06em",margin:"14px 0 8px"}}>
                      Prerequisites / extras
                    </div>
                    <div style={{background:"var(--bg2)",border:"1px solid var(--border)",borderRadius:"var(--r)",padding:"4px 12px",marginBottom:12}}>
                      {DEPS[lang].extras.map((e, i) => (
                        <div className="dep-extra" key={i}>
                          <div>
                            <span style={{color:"var(--text)",fontWeight:500}}>{e.name}</span>
                            <div className="dep-extra-note">{e.note}</div>
                          </div>
                          <a href={e.url} target="_blank" rel="noreferrer" className="btn btn-sm" style={{fontSize:10}}>
                            <i className="ti ti-external-link"/> Download
                          </a>
                        </div>
                      ))}
                    </div>

                    {/* Config file */}
                    {DEPS[lang].configFile && (
                      <>
                        <div style={{fontSize:10,color:"var(--text3)",textTransform:"uppercase",letterSpacing:".06em",marginBottom:8}}>
                          Recommended config — <span style={{color:"var(--accent2)",fontFamily:"var(--mono)"}}>{DEPS[lang].configFile}</span>
                        </div>
                        <div className="dep-config">
                          <div style={{display:"flex",justifyContent:"flex-end",marginBottom:6}}>
                            <button className="btn btn-sm" style={{fontSize:10}} onClick={() => navigator.clipboard.writeText(DEPS[lang].configContent)}>
                              <i className="ti ti-copy"/> Copy
                            </button>
                          </div>
                          <pre>{DEPS[lang].configContent}</pre>
                        </div>
                      </>
                    )}

                    {/* Run command */}
                    <div style={{fontSize:10,color:"var(--text3)",textTransform:"uppercase",letterSpacing:".06em",margin:"14px 0 8px"}}>
                      Run your tests
                    </div>
                    <div className="dep-item">
                      <div className="dep-label">
                        <span>Execute test suite</span>
                        <button className="btn btn-sm" style={{padding:"2px 8px",fontSize:10}} onClick={() => navigator.clipboard.writeText(
                          lang==="py" ? "pytest" : lang==="java" ? "mvn clean test" : lang==="cs" ? "dotnet test" : "npx mocha"
                        )}>
                          <i className="ti ti-copy"/>
                        </button>
                      </div>
                      <div className="dep-cmd">
                        {lang==="py" ? "pytest" : lang==="java" ? "mvn clean test" : lang==="cs" ? "dotnet test" : "npx mocha"}
                      </div>
                    </div>
                  </div>
                )}

                {/* FEEDBACK BAR — only when output exists */}
                {hasOutput && (
                  <div className="feedback-bar">
                    <input
                      ref={feedbackRef}
                      className="feedback-input"
                      value={feedback}
                      onChange={e => setFeedback(e.target.value)}
                      placeholder="Refine: e.g. add error cases, switch to POM, use XPath…"
                      onKeyDown={e => e.key === "Enter" && handleRefine()}
                    />
                    <button className="btn" disabled={refineLoading} onClick={handleRefine}>
                      {refineLoading ? <i className="ti ti-loader-2 spin" /> : <><i className="ti ti-refresh" /> Refine</>}
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* HISTORY VIEW */}
          {view === "history" && (
            <div style={{ flex: 1, overflowY: "auto", padding: 16 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
                <span style={{ fontSize: 14, fontWeight: 500 }}>History <span style={{ fontSize: 11, color: "var(--text3)" }}>({history.length} scripts)</span></span>
                <div style={{ display: "flex", gap: 8 }}>
                  <button className="btn btn-sm" onClick={handleExportZip}><i className="ti ti-download" /> Export all</button>
                  <button className="btn btn-sm btn-danger" onClick={clearHistory}><i className="ti ti-trash" /> Clear all</button>
                </div>
              </div>

              {/* Search + filter */}
              <div className="history-search">
                <input type="text" value={histSearch} onChange={e => setHistSearch(e.target.value)} placeholder="Search by title…" />
                <div className="pills-row">
                  {["all", "py", "java", "cs", "js"].map(f => (
                    <div
                      className={`sel-pill${histLangFilter === f ? " sel" : ""}`}
                      key={f}
                      onClick={() => setHistLangFilter(f)}
                      style={{ fontSize: 10, padding: "3px 10px" }}
                    >
                      {f === "all" ? "All" : LANG_META[f]?.label}
                    </div>
                  ))}
                </div>
              </div>

              {filteredHistory.length === 0 ? (
                <div className="empty" style={{ height: "auto", paddingTop: 60 }}>
                  <i className="ti ti-history" />
                  <p>{history.length === 0 ? "No generated scripts yet. Go to Generate to create your first." : "No scripts match your filter."}</p>
                </div>
              ) : (
                filteredHistory.map(h => (
                  <HistoryCard
                    key={h.id}
                    entry={h}
                    onLoad={() => loadHistory(h)}
                    onDelete={() => deleteHistory(h.id)}
                    onRename={t => renameHistory(h.id, t)}
                  />
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

function HistoryCard({ entry: h, onLoad, onDelete, onRename }) {
  const [renaming, setRenaming] = useState(false);
  const [draft, setDraft] = useState(h.title);

  function commitRename() {
    if (draft.trim()) onRename(draft.trim());
    setRenaming(false);
  }

  return (
    <div className="hist-card">
      <div className="hist-card-header">
        <div style={{ flex: 1 }}>
          <div className="hist-card-title">
            {renaming ? (
              <input
                autoFocus
                value={draft}
                onChange={e => setDraft(e.target.value)}
                onBlur={commitRename}
                onKeyDown={e => { if (e.key === "Enter") commitRename(); if (e.key === "Escape") setRenaming(false); }}
              />
            ) : (
              <span onClick={() => setRenaming(true)} title="Double-click to rename">{h.title}</span>
            )}
          </div>
          <div className="hist-card-meta">
            <span className={`pill ${LANG_META[h.lang]?.pill || "pill-py"}`}>{LANG_META[h.lang]?.label || h.lang}</span>
            <span style={{ fontSize: 10, color: "var(--text3)" }}>{h.struct === "pom" ? "POM" : "Flat"}</span>
            <span style={{ fontSize: 10, color: "var(--text3)" }}>{timeAgo(h.ts)}</span>
          </div>
        </div>
        <div style={{ display: "flex", gap: 6 }}>
          <button className="btn btn-sm" onClick={() => setRenaming(true)}><i className="ti ti-pencil" /></button>
          <button className="btn btn-sm" onClick={onLoad}><i className="ti ti-eye" /> Load</button>
          <button className="btn btn-sm btn-danger" onClick={onDelete}><i className="ti ti-trash" /></button>
        </div>
      </div>
      {h.code && (
        <pre className="hist-preview">
          {h.code.split("\n").slice(0, 5).join("\n")}{h.code.split("\n").length > 5 ? "\n…" : ""}
        </pre>
      )}
    </div>
  );
}
