/* ==========================================================================
   THE ALDERTON — COMPACT ROUNDED AI CONCIERGE WIDGET (Clean Minimal Edition)
   Auto-opens on arrival with continuous inside & minimized typing welcome
   ========================================================================== */

(function () {
  const pageCfg = window.CONCIERGE_CONFIG || {};

  const cfg = {
    brandName: pageCfg.brandName || "The Alderton Concierge",
    subtitle: "Front Desk · 24/7",
    buttonLabel: "Chat With Us",
    webhookUrl:
      pageCfg.webhookUrl ||
      "https://p01--n8n--6s6w692hslrz.code.run/webhook/hotel-concierge",
    accentColor: pageCfg.accentColor || "#121315",
    autoOpenDelay: 800,
    typingText: "Welcome to The Alderton.",
    welcomeMessage:
      "Ask about suites, stay quotes, dining, or airport transfers.",
    quickReplies: [
      { label: "Suite Rates", prompt: "Compare suite rates" },
      { label: "3-Night Quote", prompt: "Calculate a 3-night stay quote" },
      { label: "Airport Pickup", prompt: "Airport pickup details" },
    ],
  };

  const STORAGE_SESSION_KEY = "alderton_concierge_session_id";
  const STORAGE_HISTORY_KEY = "alderton_concierge_history_v2";

  /* 1. Session, Page Context & History Persistence across Subpages */
  const getSessionId = () => {
    let id = sessionStorage.getItem(STORAGE_SESSION_KEY);
    if (!id) {
      id =
        "sess_" +
        Date.now().toString(36) +
        "_" +
        Math.random().toString(36).slice(2, 8);
      sessionStorage.setItem(STORAGE_SESSION_KEY, id);
    }
    return id;
  };

  const getCurrentPage = () => {
    const path = window.location.pathname.split("/").pop();
    return path || "index.html";
  };

  const loadHistory = () => {
    try {
      const raw = sessionStorage.getItem(STORAGE_HISTORY_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  };

  const saveHistory = (items) => {
    try {
      sessionStorage.setItem(
        STORAGE_HISTORY_KEY,
        JSON.stringify(items.slice(-30)),
      );
    } catch {
      /* Ignore storage quota errors */
    }
  };

  /* 2. Safe Bot Message Formatter (Escapes HTML, converts bullets, **bold**, and *italics*) */
  const formatMessage = (rawText) => {
    const safeText = String(rawText || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");

    return safeText
      .replace(/^\s*[-*–]\s+/gm, "&bull; ")
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/\*([^*\n]+)\*/g, "<em>$1</em>")
      .replace(/\n/g, "<br />");
  };

  /* 3. Scoped Compact Rounded High-Contrast Styles */
  const style = document.createElement("style");
  style.textContent = `
    .cw-root,
    .cw-root * {
      box-sizing: border-box;
    }

    .cw-root {
      --cw-accent: ${cfg.accentColor};
      --cw-surface: #F5F2EC;
      --cw-card: #FFFFFF;
      --cw-ink: #0B0C0E;
      --cw-ink-soft: #26292E;
      --cw-muted: #45484F;
      --cw-line: rgba(18, 19, 21, 0.14);
      --cw-online: #2FB36D;
      font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif;
      position: fixed;
      z-index: 1200;
      bottom: 18px;
      right: 18px;
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 10px;
      -webkit-font-smoothing: auto;
      -moz-osx-font-smoothing: auto;
    }

    /* Minimized Floating Typing Bubble (Continues when widget is closed) */
    .cw-teaser {
      position: relative;
      max-width: 260px;
      background-color: var(--cw-card);
      color: var(--cw-ink);
      border: 1px solid rgba(18, 19, 21, 0.16);
      border-radius: 16px 16px 4px 16px;
      padding: 9px 28px 10px 14px;
      box-shadow: 0 12px 28px rgba(0, 0, 0, 0.22);
      cursor: pointer;
      opacity: 0;
      transform: translateY(10px) scale(0.96);
      pointer-events: none;
      transition: opacity 0.35s cubic-bezier(0.16, 1, 0.3, 1),
                  transform 0.35s cubic-bezier(0.16, 1, 0.3, 1);
    }

    .cw-teaser.is-visible {
      opacity: 1;
      transform: translateY(0) scale(1);
      pointer-events: auto;
      animation: cwFloat 3.4s ease-in-out infinite 0.3s;
    }

    .cw-teaser:hover {
      border-color: rgba(18, 19, 21, 0.34);
    }

    @keyframes cwFloat {
      0%, 100% { transform: translateY(0); }
      50% { transform: translateY(-4px); }
    }

    .cw-teaser__text {
      font-size: 0.86rem;
      font-weight: 700;
      color: var(--cw-ink);
      line-height: 1.35;
      min-height: 1.35em;
      white-space: nowrap;
    }

    /* Uses background-color instead of opacity to avoid GPU layer thrashing */
    .cw-cursor {
      display: inline-block;
      width: 2px;
      height: 0.92em;
      background-color: var(--cw-accent);
      margin-left: 2px;
      vertical-align: -2px;
      animation: cwBlink 0.75s step-end infinite;
    }

    @keyframes cwBlink {
      0%, 100% { background-color: var(--cw-accent); }
      50% { background-color: transparent; }
    }

    .cw-teaser__close {
      position: absolute;
      top: 50%;
      right: 6px;
      transform: translateY(-50%);
      width: 20px;
      height: 20px;
      border-radius: 50%;
      border: none;
      background: transparent;
      color: var(--cw-muted);
      font-size: 0.95rem;
      font-weight: 600;
      line-height: 1;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: background-color 0.2s ease, color 0.2s ease;
    }

    .cw-teaser__close:hover {
      background-color: rgba(20, 21, 23, 0.1);
      color: var(--cw-ink);
    }

    /* Compact Rounded Pill Trigger ("Chat With Us") */
    .cw-trigger {
      display: inline-flex;
      align-items: center;
      gap: 9px;
      height: 44px;
      padding: 0 18px 0 14px;
      border-radius: 999px;
      background-color: var(--cw-accent);
      color: #FFFFFF;
      border: 1px solid rgba(255, 255, 255, 0.22);
      box-shadow: 0 10px 26px rgba(0, 0, 0, 0.32);
      font-size: 0.84rem;
      font-weight: 600;
      letter-spacing: 0.02em;
      cursor: pointer;
      -webkit-font-smoothing: antialiased;
      transition: transform 0.28s cubic-bezier(0.16, 1, 0.3, 1),
                  box-shadow 0.28s ease,
                  background-color 0.25s ease;
    }

    .cw-trigger:hover {
      background-color: #202226;
      transform: translateY(-2px);
      box-shadow: 0 14px 30px rgba(0, 0, 0, 0.38);
    }

    .cw-trigger__icon {
      position: relative;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 20px;
      height: 20px;
    }

    .cw-trigger__dot {
      position: absolute;
      top: -1px;
      right: -2px;
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background-color: var(--cw-online);
      border: 1.5px solid var(--cw-accent);
    }

    /* Compact Rounded Chat Panel */
    .cw-panel {
      position: fixed;
      bottom: 72px;
      right: 18px;
      width: min(338px, calc(100vw - 24px));
      height: min(410px, calc(100svh - 96px));
      background-color: var(--cw-surface);
      color: var(--cw-ink);
      border-radius: 20px;
      border: 1px solid rgba(18, 19, 21, 0.16);
      box-shadow: 0 20px 52px rgba(0, 0, 0, 0.3);
      display: flex;
      flex-direction: column;
      overflow: hidden;
      overflow: clip;
      isolation: isolate;
      opacity: 0;
      visibility: hidden;
      transform: translateY(14px) scale(0.95);
      transform-origin: bottom right;
      transition: opacity 0.28s cubic-bezier(0.16, 1, 0.3, 1),
                  transform 0.28s cubic-bezier(0.16, 1, 0.3, 1),
                  visibility 0.28s;
    }

    .cw-panel.is-open {
      opacity: 1;
      visibility: visible;
      transform: none;
    }

    /* Sleek Panel Header (Explicit inner corner radius prevents square-corner flashes) */
    .cw-header {
      position: relative;
      z-index: 2;
      background-color: var(--cw-accent);
      color: #FFFFFF;
      padding: 12px 14px 12px 15px;
      border-radius: 19px 19px 0 0;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      flex-shrink: 0;
      -webkit-font-smoothing: antialiased;
    }

    .cw-header__brand {
      display: flex;
      align-items: center;
      gap: 10px;
      min-width: 0;
    }

    .cw-header__avatar {
      width: 30px;
      height: 30px;
      border-radius: 50%;
      background-color: rgba(239, 236, 230, 0.14);
      border: 1px solid rgba(239, 236, 230, 0.3);
      color: #FFFFFF;
      font-family: 'Cormorant Garamond', Georgia, serif;
      font-size: 1.05rem;
      font-weight: 600;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .cw-header__title {
      font-family: 'Cormorant Garamond', Georgia, serif;
      font-size: 1.15rem;
      font-weight: 600;
      letter-spacing: 0.03em;
      line-height: 1.1;
      color: #FFFFFF;
    }

    .cw-header__sub {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 0.7rem;
      font-weight: 500;
      letter-spacing: 0.02em;
      color: rgba(255, 255, 255, 0.9);
      margin-top: 2px;
    }

    .cw-header__sub-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background-color: var(--cw-online);
      flex-shrink: 0;
    }

    .cw-header__actions {
      display: flex;
      align-items: center;
      gap: 4px;
    }

    .cw-icon-btn {
      width: 28px;
      height: 28px;
      border-radius: 50%;
      border: none;
      background: rgba(255, 255, 255, 0.12);
      color: #FFFFFF;
      font-size: 0.92rem;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: background-color 0.2s ease;
    }

    .cw-icon-btn:hover {
      background: rgba(255, 255, 255, 0.24);
    }

    /* Messages Stream (Paint-contained so animations never repaint the header) */
    .cw-messages {
      position: relative;
      z-index: 1;
      flex: 1;
      overflow-y: auto;
      padding: 14px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      overscroll-behavior: contain;
      contain: layout paint;
    }

    .cw-msg {
      max-width: 88%;
      padding: 10px 14px;
      font-size: 0.87rem;
      font-weight: 500;
      line-height: 1.5;
      word-wrap: break-word;
    }

    .cw-msg--bot {
      align-self: flex-start;
      background-color: var(--cw-card);
      color: var(--cw-ink);
      border: 1px solid var(--cw-line);
      border-radius: 16px 16px 16px 4px;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
    }

    /* Steady Typing Greeting Inside Widget (No transform jitter against header) */
    .cw-msg--welcome-live {
      min-width: 215px;
      background-color: var(--cw-card);
      border: 1px solid rgba(18, 19, 21, 0.16);
      font-weight: 700;
      color: #000000;
      min-height: 41px;
    }

    .cw-msg--bot strong {
      font-weight: 700;
      color: #000000;
    }

    .cw-msg--bot em {
      font-style: italic;
      color: var(--cw-ink-soft);
    }

    .cw-msg--user {
      align-self: flex-end;
      background-color: var(--cw-accent);
      color: #FFFFFF;
      font-weight: 500;
      border-radius: 16px 16px 4px 16px;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.14);
      -webkit-font-smoothing: antialiased;
    }

    /* Compact Single-Row Quick-Reply Pills */
    .cw-quick-replies {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      padding: 0 14px 10px;
      flex-shrink: 0;
    }

    .cw-chip {
      padding: 6px 11px;
      border-radius: 999px;
      font-size: 0.74rem;
      font-weight: 600;
      border: 1px solid rgba(18, 19, 21, 0.22);
      background-color: var(--cw-card);
      color: var(--cw-ink);
      cursor: pointer;
      transition: background-color 0.2s ease, color 0.2s ease, border-color 0.2s ease, transform 0.2s ease;
    }

    .cw-chip:hover {
      background-color: var(--cw-accent);
      border-color: var(--cw-accent);
      color: #FFFFFF;
      transform: translateY(-1px);
    }

    /* Typing Indicator */
    .cw-typing {
      align-self: flex-start;
      padding: 10px 14px;
      background-color: var(--cw-card);
      border: 1px solid var(--cw-line);
      border-radius: 16px 16px 16px 4px;
      display: inline-flex;
      align-items: center;
      gap: 5px;
    }

    .cw-typing span {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background-color: var(--cw-ink-soft);
      animation: cwPulse 1.1s infinite ease-in-out;
    }

    .cw-typing span:nth-child(2) { animation-delay: 0.18s; }
    .cw-typing span:nth-child(3) { animation-delay: 0.36s; }

    @keyframes cwPulse {
      0%, 80%, 100% { opacity: 0.3; transform: scale(0.85); }
      40% { opacity: 1; transform: scale(1.15); }
    }

    /* Rounded Input Bar */
    .cw-form-wrap {
      position: relative;
      z-index: 2;
      padding: 9px 12px 11px;
      background-color: var(--cw-surface);
      border-top: 1px solid var(--cw-line);
      border-radius: 0 0 19px 19px;
      flex-shrink: 0;
    }

    .cw-form {
      display: flex;
      align-items: center;
      gap: 6px;
      background-color: var(--cw-card);
      border: 1px solid rgba(18, 19, 21, 0.22);
      border-radius: 999px;
      padding: 4px 4px 4px 14px;
      transition: border-color 0.2s ease, box-shadow 0.2s ease;
    }

    .cw-form:focus-within {
      border-color: var(--cw-accent);
      box-shadow: 0 0 0 3px rgba(18, 19, 21, 0.1);
    }

    .cw-input {
      flex: 1;
      min-width: 0;
      padding: 5px 0;
      font-size: 0.86rem;
      font-weight: 500;
      color: var(--cw-ink);
      background: transparent;
      border: none;
      outline: none;
    }

    .cw-input::placeholder {
      color: #4A4D54;
      font-weight: 400;
      opacity: 1;
    }

    .cw-send {
      width: 34px;
      height: 34px;
      border-radius: 50%;
      background-color: var(--cw-accent);
      color: #FFFFFF;
      border: none;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      cursor: pointer;
      transition: background-color 0.2s ease, transform 0.2s ease, opacity 0.2s ease;
    }

    .cw-send:hover {
      background-color: #26292E;
      transform: scale(1.04);
    }

    .cw-send:disabled {
      opacity: 0.4;
      cursor: not-allowed;
      transform: none;
    }

    @media (max-width: 480px) {
      .cw-root {
        bottom: 14px;
        right: 14px;
      }
      .cw-teaser {
        max-width: calc(100vw - 28px);
      }
      .cw-trigger {
        height: 42px;
        padding: 0 15px 0 12px;
        font-size: 0.78rem;
      }
      .cw-panel {
        left: 12px;
        right: 12px;
        bottom: 66px;
        width: auto;
        height: min(64svh, 400px);
        border-radius: 18px;
      }
      .cw-header {
        border-radius: 17px 17px 0 0;
      }
      .cw-form-wrap {
        border-radius: 0 0 17px 17px;
      }
    }
  `;
  document.head.appendChild(style);

  /* 4. Build Widget DOM */
  const root = document.createElement("div");
  root.className = "cw-root";
  root.innerHTML = `
    <div class="cw-panel" id="cwPanel" role="dialog" aria-label="${cfg.brandName}" aria-hidden="true">
      <div class="cw-header">
        <div class="cw-header__brand">
          <div class="cw-header__avatar" aria-hidden="true">A</div>
          <div>
            <div class="cw-header__title">${cfg.brandName}</div>
            <div class="cw-header__sub">
              <span class="cw-header__sub-dot" aria-hidden="true"></span>
              <span>${cfg.subtitle}</span>
            </div>
          </div>
        </div>
        <div class="cw-header__actions">
          <button type="button" class="cw-icon-btn" id="cwReset" title="New conversation" aria-label="Reset conversation">&#8635;</button>
          <button type="button" class="cw-icon-btn" id="cwClose" title="Close" aria-label="Close concierge">&times;</button>
        </div>
      </div>

      <div class="cw-messages" id="cwMessages" data-lenis-prevent></div>
      <div class="cw-quick-replies" id="cwQuickReplies"></div>

      <div class="cw-form-wrap">
        <form class="cw-form" id="cwForm">
          <input type="text" class="cw-input" id="cwInput" placeholder="Ask a question..." autocomplete="off" required />
          <button type="submit" class="cw-send" id="cwSend" aria-label="Send message">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <line x1="22" y1="2" x2="11" y2="13"></line>
              <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
            </svg>
          </button>
        </form>
      </div>
    </div>

    <div class="cw-teaser" id="cwTeaser" role="status" aria-live="polite">
      <button type="button" class="cw-teaser__close" id="cwTeaserClose" aria-label="Dismiss greeting">&times;</button>
      <div class="cw-teaser__text">
        <span id="cwTeaserTyped"></span><span class="cw-cursor" aria-hidden="true"></span>
      </div>
    </div>

    <button type="button" class="cw-trigger" id="cwTrigger" aria-expanded="false" aria-controls="cwPanel">
      <span class="cw-trigger__icon" aria-hidden="true">
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path>
        </svg>
        <span class="cw-trigger__dot"></span>
      </span>
      <span>${cfg.buttonLabel}</span>
    </button>
  `;
  document.body.appendChild(root);

  const panel = document.getElementById("cwPanel");
  const trigger = document.getElementById("cwTrigger");
  const closeBtn = document.getElementById("cwClose");
  const resetBtn = document.getElementById("cwReset");
  const messagesEl = document.getElementById("cwMessages");
  const quickRepliesEl = document.getElementById("cwQuickReplies");
  const form = document.getElementById("cwForm");
  const input = document.getElementById("cwInput");
  const sendBtn = document.getElementById("cwSend");
  const teaser = document.getElementById("cwTeaser");
  const teaserClose = document.getElementById("cwTeaserClose");
  const teaserTyped = document.getElementById("cwTeaserTyped");

  let insideTypedEl = null;
  let history = loadHistory();
  let isSending = false;
  let teaserDismissed = false;

  /* 5. Continuous Synced Typewriter (Updates only the currently visible element) */
  let charIdx = 0;
  let isDeleting = false;
  let currentTypedText = "";

  const syncTypedText = (text) => {
    currentTypedText = text;
    if (panel.classList.contains("is-open")) {
      if (insideTypedEl) insideTypedEl.textContent = text;
    } else if (!teaserDismissed) {
      if (teaserTyped) teaserTyped.textContent = text;
    }
  };

  const runTypewriter = () => {
    const phrase = cfg.typingText;

    if (!isDeleting) {
      charIdx += 1;
      syncTypedText(phrase.slice(0, charIdx));

      if (charIdx === phrase.length) {
        isDeleting = true;
        setTimeout(runTypewriter, 2200);
      } else {
        setTimeout(runTypewriter, 60);
      }
    } else {
      charIdx -= 1;
      syncTypedText(phrase.slice(0, charIdx));

      if (charIdx === 0) {
        isDeleting = false;
        setTimeout(runTypewriter, 450);
      } else {
        setTimeout(runTypewriter, 30);
      }
    }
  };

  /* 6. Conversation Rendering */
  const scrollToBottom = () => {
    messagesEl.scrollTop = messagesEl.scrollHeight;
  };

  const mountInsideWelcomeBubble = () => {
    const liveWrap = document.createElement("div");
    liveWrap.className = "cw-msg cw-msg--bot cw-msg--welcome-live";
    liveWrap.innerHTML = `<span id="cwInsideTyped"></span><span class="cw-cursor" aria-hidden="true"></span>`;
    messagesEl.appendChild(liveWrap);
    insideTypedEl = liveWrap.querySelector("#cwInsideTyped");
    insideTypedEl.textContent = currentTypedText;
  };

  const appendBubble = (role, text) => {
    const div = document.createElement("div");
    div.className = `cw-msg cw-msg--${role}`;
    if (role === "bot") {
      div.innerHTML = formatMessage(text);
    } else {
      div.textContent = text;
    }
    messagesEl.appendChild(div);
    scrollToBottom();
  };

  const renderQuickReplies = () => {
    quickRepliesEl.innerHTML = "";
    if (!cfg.quickReplies.length || history.length > 1) {
      quickRepliesEl.style.display = "none";
      return;
    }
    quickRepliesEl.style.display = "flex";
    cfg.quickReplies.forEach((item) => {
      const label = typeof item === "string" ? item : item.label;
      const prompt = typeof item === "string" ? item : item.prompt;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cw-chip";
      btn.textContent = label;
      btn.addEventListener("click", () => sendMessage(prompt));
      quickRepliesEl.appendChild(btn);
    });
  };

  const initConversation = () => {
    messagesEl.innerHTML = "";
    mountInsideWelcomeBubble();
    if (!history.length) {
      history = [{ role: "bot", text: cfg.welcomeMessage }];
      saveHistory(history);
    }
    history.forEach((m) => appendBubble(m.role, m.text));
    renderQuickReplies();
  };

  const togglePanel = (forceOpen, shouldFocusInput = true) => {
    const shouldOpen =
      typeof forceOpen === "boolean"
        ? forceOpen
        : !panel.classList.contains("is-open");
    panel.classList.toggle("is-open", shouldOpen);
    panel.setAttribute("aria-hidden", String(!shouldOpen));
    trigger.setAttribute("aria-expanded", String(shouldOpen));

    if (shouldOpen) {
      teaser.classList.remove("is-visible");
      if (insideTypedEl) insideTypedEl.textContent = currentTypedText;
      scrollToBottom();
      if (shouldFocusInput) {
        setTimeout(() => input.focus(), 180);
      }
    } else if (!teaserDismissed) {
      if (teaserTyped) teaserTyped.textContent = currentTypedText;
      teaser.classList.add("is-visible");
    }
  };

  /* 7. Extract Reply Safely from Any n8n Response Shape */
  const extractReply = (data) => {
    if (!data) return null;
    const item = Array.isArray(data) ? data[0] : data;
    if (typeof item === "string") return item;
    return (
      item.reply ||
      item.output ||
      item.text ||
      item.message ||
      item.response ||
      null
    );
  };

  /* 8. Send Payload to n8n Webhook */
  const sendMessage = async (rawText) => {
    const text = String(rawText || "").trim();
    if (!text || isSending) return;

    isSending = true;
    input.disabled = true;
    sendBtn.disabled = true;
    input.value = "";

    history.push({ role: "user", text });
    saveHistory(history);
    appendBubble("user", text);
    renderQuickReplies();

    const typingEl = document.createElement("div");
    typingEl.className = "cw-typing";
    typingEl.innerHTML = "<span></span><span></span><span></span>";
    messagesEl.appendChild(typingEl);
    scrollToBottom();

    const currentPage = getCurrentPage();
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 45000);

    try {
      const res = await fetch(cfg.webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          sessionId: getSessionId(),
          message: text,
          currentPage,
          pageUrl: currentPage,
          pageTitle: document.title,
          timestamp: new Date().toISOString(),
        }),
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const contentType = res.headers.get("content-type") || "";
      const payload = contentType.includes("application/json")
        ? await res.json()
        : await res.text();
      const reply =
        extractReply(payload) ||
        "Our front desk received your note. Please call +1 (212) 555-0194 for immediate assistance.";

      typingEl.remove();
      history.push({ role: "bot", text: reply });
      saveHistory(history);
      appendBubble("bot", reply);
    } catch (err) {
      typingEl.remove();
      const fallback =
        "Our concierge is taking a moment to respond. Please try again in a few seconds, or reach the Front Desk at +1 (212) 555-0194.";
      appendBubble("bot", fallback);
      console.error("[Alderton Concierge]", err);
    } finally {
      clearTimeout(timeoutId);
      isSending = false;
      input.disabled = false;
      sendBtn.disabled = false;
      input.focus();
    }
  };

  /* 9. Event Listeners */
  trigger.addEventListener("click", () => togglePanel());
  closeBtn.addEventListener("click", () => togglePanel(false));

  teaser.addEventListener("click", () => togglePanel(true));
  teaserClose.addEventListener("click", (e) => {
    e.stopPropagation();
    teaserDismissed = true;
    teaser.classList.remove("is-visible");
  });

  resetBtn.addEventListener("click", () => {
    sessionStorage.removeItem(STORAGE_SESSION_KEY);
    sessionStorage.removeItem(STORAGE_HISTORY_KEY);
    history = [];
    initConversation();
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    sendMessage(input.value);
  });

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && panel.classList.contains("is-open")) {
      togglePanel(false);
    }
  });

  /* 10. Initialize, Start Continuous Typing Loop & Auto-Open on Arrival */
  initConversation();
  runTypewriter();
  setTimeout(() => togglePanel(true, false), cfg.autoOpenDelay);
})();
