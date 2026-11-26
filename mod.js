(function () {
  if (window.__SBM_MOD_LOADED__) return;
  window.__SBM_MOD_LOADED__ = true;

  // Request required EaglerForge ModAPI modules
  if (typeof ModAPI !== "undefined") {
    ModAPI.require("player");
    ModAPI.require("settings");
  }

  const state = {
    menuOpen: false,
    hudEnabled: true,
    keystrokesEnabled: true,
    fullbright: true,
    autoSprint: true,
    speedBoost: false,
    zoomActive: false,
    defaultFov: 70,
    fps: 0,
    frames: 0,
    lastFpsTime: performance.now(),
    clicks: []
  };

  function chat(msg) {
    if (typeof ModAPI !== "undefined" && ModAPI.displayToChat) {
      ModAPI.displayToChat({ msg: "§b[SBM Client] §r" + msg });
    }
  }

  // --- 1. TOP-LEFT TELEMETRY HUD ---
  const hud = document.createElement("div");
  hud.style.cssText = [
    "position:fixed",
    "top:12px",
    "left:12px",
    "background:rgba(7,11,20,0.84)",
    "border:1.5px solid #38bdf8",
    "border-radius:8px",
    "padding:8px 12px",
    "color:#f8fafc",
    "font-family:ui-monospace,SFMono-Regular,Menlo,monospace",
    "font-size:12px",
    "line-height:1.45",
    "z-index:99998",
    "pointer-events:none",
    "box-shadow:0 0 18px rgba(56,189,248,0.22)"
  ].join(";");
  document.body.appendChild(hud);

  // --- 2. TOP-RIGHT KEYSTROKES + CPS OVERLAY ---
  const ksWrap = document.createElement("div");
  ksWrap.style.cssText = [
    "position:fixed",
    "top:12px",
    "right:12px",
    "display:grid",
    "grid-template-columns:repeat(3,34px)",
    "gap:4px",
    "font-family:ui-monospace,monospace",
    "font-size:11px",
    "font-weight:700",
    "z-index:99998",
    "pointer-events:none"
  ].join(";");

  const keyCells = {};
  const layout = [
    { id: "", label: "" },
    { id: "KeyW", label: "W" },
    { id: "", label: "" },
    { id: "KeyA", label: "A" },
    { id: "KeyS", label: "S" },
    { id: "KeyD", label: "D" },
    { id: "Space", label: "SPACE", span: 3 },
    { id: "CPS", label: "0 CPS", span: 3 }
  ];

  layout.forEach((item) => {
    const cell = document.createElement("div");
    if (!item.id) {
      cell.style.visibility = "hidden";
    } else {
      cell.textContent = item.label;
      cell.style.cssText = [
        "background:rgba(15,23,42,0.82)",
        "border:1px solid #334155",
        "color:#cbd5e1",
        "border-radius:5px",
        "height:30px",
        "display:flex",
        "align-items:center",
        "justify-content:center",
        item.span ? `grid-column:span ${item.span}` : ""
      ].join(";");
      keyCells[item.id] = cell;
    }
    ksWrap.appendChild(cell);
  });
  document.body.appendChild(ksWrap);

  // --- 3. INTERACTIVE CLICK-GUI MENU (RIGHT SHIFT) ---
  const menu = document.createElement("div");
  menu.style.cssText = [
    "position:fixed",
    "top:50%",
    "left:50%",
    "transform:translate(-50%,-50%)",
    "width:320px",
    "background:#0b1120",
    "border:2px solid #facc15",
    "border-radius:10px",
    "padding:16px",
    "color:#f8fafc",
    "font-family:'Segoe UI',system-ui,sans-serif",
    "z-index:99999",
    "display:none",
    "box-shadow:0 0 36px rgba(0,0,0,0.85)"
  ].join(";");

  const modules = [
    { key: "hudEnabled", label: "Telemetry HUD (FPS / XYZ)" },
    { key: "keystrokesEnabled", label: "Keystrokes & CPS Overlay" },
    { key: "fullbright", label: "Fullbright (Max Gamma)" },
    { key: "autoSprint", label: "Auto-Sprint" },
    { key: "speedBoost", label: "Ground Speed Boost [V]" }
  ];

  function renderMenu() {
    menu.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
        <strong style="color:#facc15;font-size:15px;">SBM CLIENT // MOD MENU</strong>
        <span style="font-size:11px;color:#94a3b8;">[R-Shift]</span>
      </div>
      <div id="sbm-mod-list" style="display:flex;flex-direction:column;gap:8px;"></div>
      <div style="margin-top:12px;font-size:11px;color:#94a3b8;text-align:center;">
        Hold <strong>C</strong> to Zoom • Press <strong>V</strong> for Speed
      </div>
    `;
    const list = menu.querySelector("#sbm-mod-list");
    modules.forEach((m) => {
      const active = state[m.key];
      const btn = document.createElement("button");
      btn.textContent = `${m.label}: ${active ? "ON" : "OFF"}`;
      btn.style.cssText = [
        "width:100%",
        "padding:8px 12px",
        "border-radius:6px",
        "border:1px solid " + (active ? "#38bdf8" : "#334155"),
        "background:" + (active ? "rgba(56,189,248,0.18)" : "#111827"),
        "color:" + (active ? "#38bdf8" : "#94a3b8"),
        "font-weight:700",
        "font-size:12px",
        "text-align:left",
        "cursor:pointer"
      ].join(";");
      btn.onclick = () => {
        state[m.key] = !state[m.key];
        hud.style.display = state.hudEnabled ? "block" : "none";
        ksWrap.style.display = state.keystrokesEnabled ? "grid" : "none";
        chat(`${m.label} -> ${state[m.key] ? "§aENABLED" : "§cDISABLED"}`);
        renderMenu();
      };
      list.appendChild(btn);
    });
  }
  document.body.appendChild(menu);
  renderMenu();

  // --- INPUT LISTENERS ---
  function highlightKey(code, down) {
    const el = keyCells[code];
    if (!el) return;
    el.style.background = down ? "#38bdf8" : "rgba(15,23,42,0.82)";
    el.style.color = down ? "#060913" : "#cbd5e1";
  }

  window.addEventListener("mousedown", () => {
    state.clicks.push(performance.now());
  });

  window.addEventListener("keydown", (e) => {
    highlightKey(e.code, true);

    if (e.code === "ShiftRight") {
      state.menuOpen = !state.menuOpen;
      menu.style.display = state.menuOpen ? "block" : "none";
      if (state.menuOpen && document.pointerLockElement) {
        document.exitPointerLock();
      }
    } else if (e.code === "KeyV") {
      state.speedBoost = !state.speedBoost;
      renderMenu();
      chat("Speed Boost: " + (state.speedBoost ? "§aON" : "§cOFF"));
    } else if (e.code === "KeyC" && !state.zoomActive) {
      state.zoomActive = true;
      if (typeof ModAPI !== "undefined" && ModAPI.settings) {
        state.defaultFov = ModAPI.settings.fov || 70;
        ModAPI.settings.fov = 25;
        ModAPI.settings.reload();
      }
    }
  });

  window.addEventListener("keyup", (e) => {
    highlightKey(e.code, false);
    if (e.code === "KeyC" && state.zoomActive) {
      state.zoomActive = false;
      if (typeof ModAPI !== "undefined" && ModAPI.settings) {
        ModAPI.settings.fov = state.defaultFov;
        ModAPI.settings.reload();
      }
    }
  });

  // --- FPS & TICK UPDATE LOOP ---
  function frameLoop() {
    state.frames++;
    const now = performance.now();
    if (now - state.lastFpsTime >= 1000) {
      state.fps = state.frames;
      state.frames = 0;
      state.lastFpsTime = now;
    }

    // Calculate rolling 1-second CPS
    state.clicks = state.clicks.filter((t) => now - t <= 1000);
    if (keyCells.CPS) {
      keyCells.CPS.textContent = `${state.clicks.length} CPS`;
    }

    requestAnimationFrame(frameLoop);
  }
  requestAnimationFrame(frameLoop);

  if (typeof ModAPI !== "undefined") {
    ModAPI.addEventListener("update", () => {
      // Fullbright
      if (state.fullbright && ModAPI.settings && ModAPI.settings.gamma < 10) {
        ModAPI.settings.gamma = 10;
        ModAPI.settings.reload();
      }

      if (!ModAPI.player) return;

      // Auto-Sprint
      if (state.autoSprint && ModAPI.player.moveForward > 0) {
        ModAPI.player.setSprinting({ flag: true });
      }

      // Ground Speed Boost
      if (state.speedBoost && ModAPI.player.onGround) {
        ModAPI.player.motionX *= 1.16;
        ModAPI.player.motionZ *= 1.16;
      }

      // Update HUD text
      if (state.hudEnabled) {
        const x = Math.floor(ModAPI.player.posX);
        const y = Math.floor(ModAPI.player.posY);
        const z = Math.floor(ModAPI.player.posZ);
        const spd = Math.hypot(ModAPI.player.motionX, ModAPI.player.motionZ).toFixed(2);
        hud.innerHTML = [
          `<span style="color:#facc15;font-weight:800;">SBM CLIENT v1.0</span>`,
          `FPS: <strong style="color:#4ade80;">${state.fps}</strong> | SPD: <strong>${spd}</strong>`,
          `XYZ: <strong style="color:#38bdf8;">${x}, ${y}, ${z}</strong>`,
          `<span style="color:#94a3b8;font-size:10px;">Press [Right Shift] for Mod Menu</span>`
        ].join("<br>");
      }
    });
  }

  chat("Loaded! Press §eRight Shift§r to open the Mod Menu.");
})();
