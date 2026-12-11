(() => {
  const STORAGE_KEY = "antigravity_launcher_state_v1";
  const DEFAULT_URL = "https://antigravity.google";

  const BUILTIN_LINKS = [
    {
      id: "home",
      title: "Antigravity Home",
      subtitle: "antigravity.google",
      url: "https://antigravity.google",
      builtin: true,
    },
    {
      id: "docs",
      title: "Documentation",
      subtitle: "Guides, CLI, Skills, MCP & SDK",
      url: "https://antigravity.google/docs",
      builtin: true,
    },
    {
      id: "getting-started",
      title: "Getting Started",
      subtitle: "Quickstart guide and setup",
      url: "https://antigravity.google/docs/getting-started",
      builtin: true,
    },
    {
      id: "changelog",
      title: "Release Notes",
      subtitle: "Latest Antigravity updates",
      url: "https://antigravity.google/docs/changelog",
      builtin: true,
    },
    {
      id: "support",
      title: "Troubleshooting & Support",
      subtitle: "Help center and FAQs",
      url: "https://antigravity.google/support",
      builtin: true,
    },
  ];

  const defaultState = {
    targetUrl: DEFAULT_URL,
    autoLaunch: false,
    openInNewTab: false,
    theme: "system",
    customLinks: [],
  };

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...defaultState };
      const parsed = JSON.parse(raw);
      return {
        ...defaultState,
        ...parsed,
        customLinks: Array.isArray(parsed.customLinks) ? parsed.customLinks : [],
      };
    } catch {
      return { ...defaultState };
    }
  }

  let state = loadState();
  let deferredInstallPrompt = null;
  let autoLaunchTimer = null;

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors in private browsing
    }
  }

  function normalizeUrl(input) {
    const trimmed = (input || "").trim();
    if (!trimmed) return null;
    const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    try {
      const parsed = new URL(candidate);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
      return parsed.toString();
    } catch {
      return null;
    }
  }

  function formatDisplayHost(urlStr) {
    try {
      const u = new URL(urlStr);
      return u.host + (u.pathname && u.pathname !== "/" ? u.pathname : "");
    } catch {
      return urlStr;
    }
  }

  function isStandalone() {
    return (
      window.matchMedia("(display-mode: standalone)").matches ||
      window.navigator.standalone === true
    );
  }

  function showToast(message) {
    const toast = document.getElementById("toast");
    toast.textContent = message;
    toast.classList.add("is-visible");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => toast.classList.remove("is-visible"), 2200);
  }

  function applyTheme(theme) {
    const root = document.documentElement;
    if (theme === "light" || theme === "dark") {
      root.setAttribute("data-theme", theme);
    } else {
      root.removeAttribute("data-theme");
    }
    document.querySelectorAll("[data-theme-choice]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.themeChoice === theme);
    });
  }

  function launchUrl(url) {
    const valid = normalizeUrl(url);
    if (!valid) {
      showToast("Please enter a valid http(s) URL");
      return;
    }
    if (state.openInNewTab) {
      window.open(valid, "_blank", "noopener,noreferrer");
    } else {
      window.location.href = valid;
    }
  }

  function renderHero() {
    const urlDisplay = document.getElementById("target-url-display");
    const launchBtn = document.getElementById("launch-btn");
    const statusBadge = document.getElementById("install-status-badge");
    const autoToggle = document.getElementById("auto-launch-toggle");

    urlDisplay.textContent = formatDisplayHost(state.targetUrl);
    launchBtn.href = state.targetUrl;
    launchBtn.target = state.openInNewTab ? "_blank" : "_self";
    autoToggle.checked = Boolean(state.autoLaunch);

    if (isStandalone()) {
      statusBadge.textContent = "Installed App";
      statusBadge.classList.add("is-installed");
    } else {
      statusBadge.textContent = "Web App";
      statusBadge.classList.remove("is-installed");
    }
  }

  function renderLinks() {
    const container = document.getElementById("quick-links-list");
    container.innerHTML = "";

    const allLinks = [...BUILTIN_LINKS, ...state.customLinks];

    allLinks.forEach((item) => {
      const row = document.createElement("a");
      row.className = "link-item";
      row.href = item.url;
      row.target = state.openInNewTab ? "_blank" : "_self";
      if (state.openInNewTab) row.rel = "noopener noreferrer";

      const main = document.createElement("div");
      main.className = "link-main";

      const title = document.createElement("span");
      title.className = "link-title";
      title.textContent = item.title;

      const sub = document.createElement("span");
      sub.className = "link-sub";
      sub.textContent = item.subtitle || formatDisplayHost(item.url);

      main.append(title, sub);

      const trailing = document.createElement("div");
      trailing.className = "link-trailing";

      if (!item.builtin) {
        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "remove-btn";
        delBtn.setAttribute("aria-label", `Remove ${item.title}`);
        delBtn.innerHTML =
          '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>';
        delBtn.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          state.customLinks = state.customLinks.filter((l) => l.id !== item.id);
          saveState();
          renderLinks();
          showToast("Shortcut removed");
        });
        trailing.appendChild(delBtn);
      }

      const chevron = document.createElement("span");
      chevron.setAttribute("aria-hidden", "true");
      chevron.innerHTML =
        '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>';
      trailing.appendChild(chevron);

      row.append(main, trailing);
      container.appendChild(row);
    });
  }

  function renderInstallCard() {
    const card = document.getElementById("install-card");
    const nativeBtn = document.getElementById("native-install-btn");
    const stepsList = document.getElementById("manual-install-steps");

    if (isStandalone()) {
      card.classList.add("is-hidden");
      return;
    }

    card.classList.remove("is-hidden");
    if (deferredInstallPrompt) {
      nativeBtn.style.display = "inline-flex";
      stepsList.style.display = "none";
    } else {
      nativeBtn.style.display = "none";
      stepsList.style.display = "flex";
    }
  }

  function startAutoLaunch(url, label) {
    const bar = document.getElementById("autolaunch-bar");
    const fill = document.getElementById("autolaunch-progress");
    const labelEl = document.getElementById("autolaunch-label");

    labelEl.textContent = label || `Opening ${formatDisplayHost(url)}…`;
    bar.classList.add("is-active");

    const durationMs = 1400;
    const startedAt = performance.now();

    function step(now) {
      const elapsed = now - startedAt;
      const pct = Math.min(100, (elapsed / durationMs) * 100);
      fill.style.width = `${pct}%`;
      if (elapsed >= durationMs) {
        autoLaunchTimer = null;
        window.location.href = url;
      } else {
        autoLaunchTimer = requestAnimationFrame(step);
      }
    }

    autoLaunchTimer = requestAnimationFrame(step);
  }

  function cancelAutoLaunch() {
    if (autoLaunchTimer) {
      cancelAnimationFrame(autoLaunchTimer);
      autoLaunchTimer = null;
    }
    document.getElementById("autolaunch-bar").classList.remove("is-active");
    showToast("Auto-launch canceled");
  }

  function handleShortcutParams() {
    const params = new URLSearchParams(window.location.search);
    const launchKey = params.get("launch");
    const noAuto = params.get("noauto") === "1";

    if (launchKey) {
      const found = BUILTIN_LINKS.find((l) => l.id === launchKey);
      if (found) {
        startAutoLaunch(found.url, `Opening ${found.title}…`);
        return;
      }
    }

    if (window.location.hash === "#settings") {
      document.getElementById("settings-panel").classList.add("is-open");
      return;
    }

    if (state.autoLaunch && !noAuto && (isStandalone() || params.get("source") === "pwa")) {
      startAutoLaunch(state.targetUrl, "Opening Antigravity…");
    }
  }

  function bindEvents() {
    const settingsPanel = document.getElementById("settings-panel");
    const settingsBtn = document.getElementById("settings-toggle-btn");
    const urlInput = document.getElementById("target-url-input");
    const saveUrlBtn = document.getElementById("save-url-btn");
    const resetUrlBtn = document.getElementById("reset-url-btn");
    const autoToggle = document.getElementById("auto-launch-toggle");
    const newTabToggle = document.getElementById("new-tab-toggle");
    const cancelBtn = document.getElementById("cancel-autolaunch-btn");
    const addLinkForm = document.getElementById("add-link-form");
    const nativeInstallBtn = document.getElementById("native-install-btn");

    urlInput.value = state.targetUrl;
    newTabToggle.checked = Boolean(state.openInNewTab);

    settingsBtn.addEventListener("click", () => {
      const open = settingsPanel.classList.toggle("is-open");
      settingsBtn.setAttribute("aria-expanded", String(open));
      if (open) {
        settingsPanel.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    });

    autoToggle.addEventListener("change", () => {
      state.autoLaunch = autoToggle.checked;
      saveState();
      showToast(
        state.autoLaunch
          ? "Auto-launch enabled for Home Screen"
          : "Auto-launch disabled"
      );
    });

    newTabToggle.addEventListener("change", () => {
      state.openInNewTab = newTabToggle.checked;
      saveState();
      renderHero();
      renderLinks();
    });

    saveUrlBtn.addEventListener("click", () => {
      const normalized = normalizeUrl(urlInput.value);
      if (!normalized) {
        showToast("Enter a valid URL (e.g. antigravity.google)");
        return;
      }
      state.targetUrl = normalized;
      urlInput.value = normalized;
      saveState();
      renderHero();
      showToast("Default URL saved");
    });

    resetUrlBtn.addEventListener("click", () => {
      state.targetUrl = DEFAULT_URL;
      urlInput.value = DEFAULT_URL;
      saveState();
      renderHero();
      showToast("Reset to antigravity.google");
    });

    cancelBtn.addEventListener("click", cancelAutoLaunch);

    document.querySelectorAll("[data-theme-choice]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.theme = btn.dataset.themeChoice;
        saveState();
        applyTheme(state.theme);
      });
    });

    addLinkForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const titleInput = document.getElementById("custom-title-input");
      const linkUrlInput = document.getElementById("custom-url-input");
      const title = titleInput.value.trim();
      const normalized = normalizeUrl(linkUrlInput.value);

      if (!title || !normalized) {
        showToast("Enter both a title and a valid URL");
        return;
      }

      state.customLinks.push({
        id: `custom-${Date.now()}`,
        title,
        subtitle: formatDisplayHost(normalized),
        url: normalized,
        builtin: false,
      });
      saveState();
      renderLinks();
      titleInput.value = "";
      linkUrlInput.value = "";
      showToast("Custom shortcut added");
    });

    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      renderInstallCard();
    });

    window.addEventListener("appinstalled", () => {
      deferredInstallPrompt = null;
      renderHero();
      renderInstallCard();
      showToast("Antigravity Launcher installed!");
    });

    nativeInstallBtn.addEventListener("click", async () => {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      const choice = await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
      renderInstallCard();
      if (choice && choice.outcome === "accepted") {
        showToast("Installing to your Home Screen…");
      }
    });
  }

  function registerServiceWorker() {
    if ("serviceWorker" in navigator) {
      window.addEventListener("load", () => {
        navigator.serviceWorker.register("./sw.js").catch(() => {
          // Service workers require HTTPS or localhost
        });
      });
    }
  }

  applyTheme(state.theme);
  renderHero();
  renderLinks();
  renderInstallCard();
  bindEvents();
  registerServiceWorker();
  handleShortcutParams();
})();
