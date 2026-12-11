import { t, lang } from "./src/i18n.js";

(function () {
  "use strict";

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var GLYPHS =
    "█▓▒░<>/\\|¦=+*#@%&$АБВГДЕЁЖЗИКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";

  function rand(arr) {
    return arr[(Math.random() * arr.length) | 0];
  }

  var locale = document.documentElement.lang === "en" ? "en-GB" : "ru-RU";
  function audit(type, detail, label) {
    if (window.SCPLogs) window.SCPLogs.add(type, detail, label, label);
  }

  var bootLines = t("boot.lines");
  var SKIP_LABEL = t("boot.skip");

  var boot = document.getElementById("boot");
  var bootLog = document.getElementById("boot-log");
  var bootEnter = document.getElementById("boot-enter");
  var bootSkip = document.getElementById("boot-skip");
  var bootTimer = null;
  var bootDone = false;

  function finishBoot() {
    if (bootTimer) { clearTimeout(bootTimer); bootTimer = null; }
    bootDone = true;
    if (bootLog) bootLog.textContent = bootLines.join("\n");
    if (bootEnter) bootEnter.hidden = false;
    if (bootSkip) bootSkip.hidden = true;
  }

  function runBoot() {
    if (reduce) { finishBoot(); return; }
    var li = 0, ci = 0, text = "";
    function type() {
      if (bootDone) return;
      if (li >= bootLines.length) { finishBoot(); return; }
      var line = bootLines[li];
      if (ci <= line.length) {
        bootLog.textContent = text + line.slice(0, ci);
        ci++;
        bootTimer = setTimeout(type, 12 + Math.random() * 22);
      } else {
        text += line + "\n";
        li++; ci = 0;
        bootTimer = setTimeout(type, 180);
      }
    }
    type();
  }

  function closeBoot() {
    if (bootAudio) bootAudio.pause();
    if (boot) boot.classList.add("gone");
    document.body.classList.remove("boot-active", "gate-active");
    if (!document.body.classList.contains("blackout-active")) unlockBlackoutScroll();
    audit("document", "document --open KΣ-0001", t("audit.document.opened"));
    setTimeout(function () { if (boot) boot.style.display = "none"; }, 700);
  }

  var gate = document.getElementById("gate");
  var gateEnter = document.getElementById("gate-enter");
  var termEl = document.getElementById("site-terminal");
  var termLogEl = document.getElementById("term-log");
  var termInput = document.getElementById("term-input");
  var termToggle = document.getElementById("term-toggle");
  var termClose = document.getElementById("term-close");
  var blackoutEl = document.getElementById("blackout");
  var floodEl = document.getElementById("kst-flood");
  var BLACKOUT_KEY = "scp-blackout-until";
  var ERASURE_KEY = "scp-erasure-active";
  var BLACKOUT_DURATION = 10 * 60 * 1000;
  var ERASURE_COOKIE_AGE = 60 * 60 * 24 * 365 * 10;
  var blackoutTimer = null;
  var blackoutCountdown = null;
  var escalationIntervalId = null;
  var sessionId = "SID-" + Math.random().toString(16).slice(2, 10).toUpperCase() + "-" + Date.now().toString(36).toUpperCase();
  function nowTs() { return new Date().toLocaleTimeString(locale, { hour12: false }); }

  function termAddEntry(html, cls) {
    if (!termLogEl) return;
    var div = document.createElement("div");
    div.className = "term-entry " + (cls || "info");
    var ts = document.createElement("span");
    ts.className = "ts";
    ts.textContent = "[" + nowTs() + "]";
    div.appendChild(ts);
    var span = document.createElement("span");
    span.innerHTML = " " + html;
    div.appendChild(span);
    termLogEl.appendChild(div);
    termLogEl.scrollTop = termLogEl.scrollHeight;
  }
  function termLog(msg, type) { type = type || "info"; termAddEntry(msg, type); }
  function termOpen() {
    if (!termEl) return;
    termEl.classList.remove("hidden");
    termEl.setAttribute("aria-hidden", "false");
    if (termInput) termInput.focus();
    termLog(t("terminal.opened"), "cmd");
    runClearanceGlitch();
  }
  function termCloseFn() {
    if (!termEl) return;
    termEl.classList.add("hidden");
    termEl.setAttribute("aria-hidden", "true");
  }
  if (termToggle) {
    termToggle.addEventListener("click", function () {
      if (termEl && termEl.classList.contains("hidden")) termOpen();
      else termCloseFn();
    });
  }
  if (termClose) termClose.addEventListener("click", termCloseFn);
  var langSwitch = document.querySelector(".lang-switch");
  if (langSwitch) {
    langSwitch.addEventListener("click", function (e) {
      if (memeticSeizureActive) {
        e.preventDefault();
        termLog(
          t("terminal.lang.locked"),
          "err"
        );
      }
    });
  }
  document.addEventListener("keydown", function (e) {
    var ae = document.activeElement;
    var inTerm = ae && (ae.id === "term-input" || (termEl && termEl.contains(ae)));
    if (e.key === "Escape" && termEl && !termEl.classList.contains("hidden")) { termCloseFn(); return; }
    if (!inTerm && (e.key === "`" || e.key === "ё")) {
      if (termEl) {
        e.preventDefault();
        if (termEl.classList.contains("hidden")) termOpen(); else termCloseFn();
      }
    }
  });

  if (checkErasureOnLoad()) return;

  var clearanceEntryId = "clr-entry-" + Date.now();
  var clearanceGlitchDone = false;
  function initTerminalLogs() {
    termLog(
      t("terminal.banner", Date.now().toString(36)),
      "sys"
    );
    termLog("SESSION ID: <b>" + sessionId + "</b>", "info");
    termLog(
      t("terminal.location", (50 + Math.random() * 10).toFixed(4), (30 + Math.random() * 10).toFixed(4)),
      "info"
    );
    var clrText =
      t("terminal.clearance.check");
    termAddEntry(clrText, "err");
    var allEntries = termLogEl ? termLogEl.querySelectorAll(".term-entry") : [];
    if (allEntries.length > 0) allEntries[allEntries.length - 1].id = clearanceEntryId;
  }
  setTimeout(initTerminalLogs, 500);

  function runClearanceGlitch() {
    if (clearanceGlitchDone) return;
    clearanceGlitchDone = true;
    var entry = document.getElementById(clearanceEntryId);
    if (!entry) return;
    setTimeout(function () {
      entry.innerHTML = entry.innerHTML
        .replace(/CURRENT: LVL 0/, 'CURRENT: LVL <span style="color:#36e0e6">▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓</span>')
        .replace(/ТЕКУЩИЙ: УРОВЕНЬ 0/, 'ТЕКУЩИЙ: УРОВЕНЬ <span style="color:#36e0e6">▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓</span>');
    }, 500);
    setTimeout(function () {
      entry.className = "term-entry sys";
      entry.innerHTML = entry.innerHTML
        .replace(/CURRENT: LVL <span[^>]*>▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓<\/span>/, 'CURRENT: LVL <b>kosstarthe1st.welcome</b>')
        .replace(/ТЕКУЩИЙ: УРОВЕНЬ <span[^>]*>▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓<\/span>/, 'ТЕКУЩИЙ: УРОВЕНЬ <b>kosstarthe1st.welcome</b>');
    }, 1300);
    setTimeout(function () {
      termLog(
        t("terminal.file.access"),
        "sys"
      );
    }, 2200);
  }

  function setBlackoutCookie(until) {
    try {
      localStorage.setItem(BLACKOUT_KEY, String(until));
      document.cookie = BLACKOUT_KEY + "=" + until + "; max-age=" + 10 * 60 + "; path=/";
    } catch (e) {}
  }
  function clearBlackoutStorage() {
    try {
      localStorage.removeItem(BLACKOUT_KEY);
      document.cookie = BLACKOUT_KEY + "=; Max-Age=0; path=/";
      sessionStorage.removeItem(BLACKOUT_KEY);
    } catch (e) {}
  }
  function getBlackoutUntil() {
    try {
      var v = localStorage.getItem(BLACKOUT_KEY);
      if (v) return parseInt(v, 10);
      var m = document.cookie.match(new RegExp("(?:^| )" + BLACKOUT_KEY + "=([^;]+)"));
      if (m) return parseInt(decodeURIComponent(m[1]), 10);
    } catch (e) {}
    return 0;
  }
  function setErasureState() {
    try {
      localStorage.setItem(ERASURE_KEY, "1");
      document.cookie = ERASURE_KEY + "=1; max-age=" + ERASURE_COOKIE_AGE + "; path=/";
    } catch (e) {}
  }
  function clearErasureState() {
    try {
      localStorage.removeItem(ERASURE_KEY);
      document.cookie = ERASURE_KEY + "=; Max-Age=0; path=/";
      sessionStorage.removeItem(ERASURE_KEY);
    } catch (e) {}
  }
  function isErasureActive() {
    try {
      var v = localStorage.getItem(ERASURE_KEY);
      if (v === "1") return true;
      var m = document.cookie.match(new RegExp("(?:^| )" + ERASURE_KEY + "=([^;]+)"));
      if (m) return decodeURIComponent(m[1]) === "1";
    } catch (e) {}
    return false;
  }
  // локаль
  function localePrefix() {
    return /\/ru\//i.test(window.location.pathname) ? "../" : "./";
  }
  function resolve404Path() { return localePrefix() + "404.html"; }
  function redirectToErasedDocument() { window.location.replace(resolve404Path()); }
  function checkErasureOnLoad() {
    if (!isErasureActive()) return false;
    if (/\/404\.html$/i.test(window.location.pathname)) return false;
    redirectToErasedDocument();
    return true;
  }
  function blockBlackoutScroll(e) { if (termEl && termEl.contains(e.target)) return; e.preventDefault(); }
  function blockBlackoutKeys(e) {
    var ae = document.activeElement;
    if (ae && (ae.id === "term-input" || (termEl && termEl.contains(ae)))) return;
    var keys = ["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","PageUp","PageDown","Home","End"," ","Spacebar"];
    if (keys.indexOf(e.key) !== -1) e.preventDefault();
  }
  var blackoutScrollLocked = false;
  function lockBlackoutScroll() {
    if (blackoutScrollLocked) return;
    blackoutScrollLocked = true;
    window.addEventListener("wheel", blockBlackoutScroll, { passive: false });
    window.addEventListener("touchmove", blockBlackoutScroll, { passive: false });
    window.addEventListener("keydown", blockBlackoutKeys, false);
  }
  function unlockBlackoutScroll() {
    if (!blackoutScrollLocked) return;
    blackoutScrollLocked = false;
    window.removeEventListener("wheel", blockBlackoutScroll, { passive: false });
    window.removeEventListener("touchmove", blockBlackoutScroll, { passive: false });
    window.removeEventListener("keydown", blockBlackoutKeys, false);
  }
  function setBlackoutUiActive(active) {
    document.body.classList.toggle("blackout-active", !!active);
    if (active) lockBlackoutScroll(); else unlockBlackoutScroll();
    if (termToggle) {
      termToggle.setAttribute(
        "title",
        active
          ? (t("blackout.open.recovery"))
          : ""
      );
    }
  }
  function activateBlackout() {
    var until = Date.now() + BLACKOUT_DURATION;
    setBlackoutCookie(until);
    setBlackoutUiActive(true);
    if (blackoutEl) {
      blackoutEl.classList.remove("hidden");
      var inner = blackoutEl.querySelectorAll(".blackout-inner");
      var firstInner = inner[0];
      if (blackoutCountdown) clearInterval(blackoutCountdown);
      blackoutCountdown = setInterval(function () {
        var now = Date.now();
        var diff = until - now;
        if (diff <= 0) {
          clearInterval(blackoutCountdown);
          deactivateBlackout();
          rebootTerminal();
          termLog(t("blackout.restored"), "sys");
          return;
        }
        var mm = Math.floor(diff / 60000);
        var ss = Math.floor((diff % 60000) / 1000);
        var txt = (mm < 10 ? "0" : "") + mm + ":" + (ss < 10 ? "0" : "") + ss;
        if (firstInner) firstInner.textContent =
          (t("blackout.signal.lost")) + txt;
      }, 1000);
      var mm0 = 10, ss0 = 0;
      if (firstInner) firstInner.textContent =
        (t("blackout.signal.lost")) +
        (mm0 < 10 ? "0" : "") + mm0 + ":" + (ss0 < 10 ? "0" : "") + ss0;
    }
    termLog(t("blackout.engaged"), "cog");
    termLog(t("blackout.recovery.note"), "warn");
  }
  function deactivateBlackout() {
    if (blackoutEl) blackoutEl.classList.add("hidden");
    setBlackoutUiActive(false);
    if (floodEl) { floodEl.classList.add("hidden"); floodEl.innerHTML = ""; }
    clearBlackoutStorage();
    if (blackoutCountdown) { clearInterval(blackoutCountdown); blackoutCountdown = null; }
    if (blackoutTimer) { clearTimeout(blackoutTimer); blackoutTimer = null; }
  }
  function checkBlackoutOnLoad() {
    var until = getBlackoutUntil();
    if (until && Date.now() < until) {
      setBlackoutUiActive(true);
      if (blackoutEl) blackoutEl.classList.remove("hidden");
      var inner = blackoutEl ? blackoutEl.querySelectorAll(".blackout-inner")[0] : null;
      if (blackoutCountdown) clearInterval(blackoutCountdown);
      blackoutCountdown = setInterval(function () {
        var now = Date.now();
        var diff = until - now;
        if (diff <= 0) {
          clearInterval(blackoutCountdown);
          deactivateBlackout();
          termLog(t("blackout.restored"), "sys");
          return;
        }
        var mm = Math.floor(diff / 60000);
        var ss = Math.floor((diff % 60000) / 1000);
        if (inner) inner.textContent =
          (t("blackout.signal.lost")) +
          (mm < 10 ? "0" : "") + mm + ":" + (ss < 10 ? "0" : "") + ss;
      }, 1000);
      termLog(
        t("blackout.persists", Math.ceil((until - Date.now()) / 60000)),
        "cog"
      );
      termLog(t("blackout.recovery.note"), "warn");
    }
  }
  checkBlackoutOnLoad();

  function startKSTTextFlood() {
    if (!floodEl) {
      floodEl = document.createElement("div");
      floodEl.id = "kst-flood";
      floodEl.className = "kst-flood";
      document.body.appendChild(floodEl);
    }
    floodEl.classList.remove("hidden");
    floodEl.innerHTML = "";
    var count = 200;
    for (var i = 0; i < count; i++) {
      var span = document.createElement("span");
      span.textContent = "kosstar the 1st";
      span.style.left = (Math.random() * 100).toFixed(2) + "%";
      span.style.top = (Math.random() * 100).toFixed(2) + "%";
      span.style.transform = "rotate(" + (Math.random() * 120 - 60).toFixed(1) + "deg) translate(-50%,-50%)";
      span.style.opacity = (0.15 + Math.random() * 0.85).toFixed(2);
      span.style.fontSize = (12 + Math.random() * 32).toFixed(0) + "px";
      span.style.textShadow = "0 0 " + (8 + Math.random() * 16).toFixed(0) + "px rgba(210,58,66," + (0.4 + Math.random() * 0.6).toFixed(2) + ")";
      floodEl.appendChild(span);
    }
    termLog(t("flood.critical"), "cog");
    blackoutTimer = setTimeout(function () { activateBlackout(); }, 3500);
  }

  var bootAudio = document.getElementById("boot-audio");
  var audioStarted = false;
  gate = document.getElementById("gate");
  gateEnter = document.getElementById("gate-enter");
  var bootStarted = false;

  (function initIntroLocks() {
    var until = getBlackoutUntil();
    var isBlackout = until && Date.now() < until;
    if (isBlackout) return;
    if (gate) {
      document.body.classList.add("gate-active");
      lockBlackoutScroll();
    } else if (boot) {
      document.body.classList.add("boot-active");
      lockBlackoutScroll();
    }
  })();

  function startBoot() {
    if (bootStarted) return;
    bootStarted = true;
    var ba = document.getElementById("boot-audio");
    if (ba) {
      ba.volume = 0.85; ba.currentTime = 0;
      ba.play().catch(function () {});
    }
    runBoot();
  }
  function closeGate() {
    if (!gate) return;
    gate.classList.add("gone");
    document.body.classList.remove("gate-active");
    if (boot && boot.style.display !== "none") document.body.classList.add("boot-active");
    setTimeout(function () { gate.style.display = "none"; }, 500);
  }
  if (boot && bootLog && bootEnter) {
    if (bootSkip) {
      bootSkip.textContent = SKIP_LABEL;
      bootSkip.hidden = false;
      bootSkip.addEventListener("click", function () {
        if (!bootDone) finishBoot(); else closeBoot();
      });
    }
    bootEnter.addEventListener("click", closeBoot);
    if (gate && gateEnter) {
      gateEnter.addEventListener("click", function () {
        closeGate();
        startBoot();
      });
    } else {
      startBoot();
    }
  }

  var clock = document.getElementById("clock");
  function tick() {
    if (!clock) return;
    clock.textContent = new Date().toLocaleTimeString(locale, { hour12: false });
  }
  tick();
  setInterval(tick, 1000);

  var progress = document.getElementById("progress");
  function onScroll() {
    if (!progress) return;
    var h = document.documentElement;
    var max = h.scrollHeight - h.clientHeight;
    var p = max > 0 ? (h.scrollTop / max) * 100 : 0;
    progress.style.width = p + "%";
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  var reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, { threshold: 0.12 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("in"); });
  }

  document.querySelectorAll(".fold-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var fold = btn.parentElement;
      var body = fold ? fold.querySelector(".fold-body") : null;
      var open = fold.classList.toggle("open");
      var appendix = (btn.querySelector("span:first-child") || btn).textContent.replace(/^[^A-ZА-ЯKК]*|\s+/g, " ").trim().slice(0, 70);
      audit("appendix", "appendix --" + (open ? "open " : "close ") + appendix, t(open ? "audit.appendix.opened" : "audit.appendix.closed", appendix));
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      var sign = btn.querySelector(".fold-sign");
      if (sign) sign.textContent = open ? "—" : "+";
      if (body) body.style.maxHeight = open ? body.scrollHeight + "px" : "0px";
      if (fold && fold.id === "erasure-order") {
        erasureOrderOpen = open;
        if (open) {
          setTimeout(handleErasureOrderOpened, 260);
        } else if (k4CrumbleTimer) {
          clearTimeout(k4CrumbleTimer);
          k4CrumbleTimer = null;
        }
      }
    });
  });

  if ("ontouchstart" in window || navigator.maxTouchPoints > 0) {
    document.querySelectorAll(".redacted").forEach(function (el) {
      el.addEventListener("click", function (e) {
        e.preventDefault();
        var isRevealed = el.classList.toggle("touch-reveal");
        if (isRevealed) setTimeout(function () { el.classList.remove("touch-reveal"); }, 2500);
      });
    });
    document.querySelectorAll(".ghost").forEach(function (el) {
      el.addEventListener("click", function (e) {
        e.preventDefault();
        var isRevealed = el.classList.toggle("touch-show");
        if (isRevealed) setTimeout(function () { el.classList.remove("touch-show"); }, 3000);
      });
    });
  }

  var mentions = document.querySelectorAll("[data-kmention]");
  function refreshMentions() { mentions = document.querySelectorAll("[data-kmention]"); }
  function bindMentionHandlers(el) {
    if (el._mentionBound) return;
    el._mentionBound = true;
    getMentionSource(el);
    el.addEventListener("pointerenter", function () {
      cancelMentionEncryptionRollback(el);
      startMentionEncryption(el);
    });
    el.addEventListener("pointerleave", function () {
      if (!hoverlessPointer) scheduleMentionEncryptionRollback(el);
    });
    el.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      if (cipherProtocolComplete && !el.classList.contains("unlocked")) {
        termLog(
          t("cipher.sealed.denied"),
          "warn"
        );
        return;
      }
      if (encryptionModeActive) {
        if (el.classList.contains("encryption-ready")) { fixMentionEncryption(el); }
        else if (el.classList.contains("unlocked")) {
          startMentionEncryption(el);
          el.classList.add("encryption-rejected");
          setTimeout(function () { el.classList.remove("encryption-rejected"); }, 320);
        }
        return;
      }
      if (!el.classList.contains("unlocked")) {
        resetMentionEncryption(el);
        el.classList.add("unlocked");
        audit("decrypt", "designation --decrypt --index:" + (Array.prototype.indexOf.call(mentions, el) + 1), t("audit.decrypt.designation"));
        var newCount = updateMeter();
        var decryptAudio = document.getElementById("decrypt-audio");
        if (decryptAudio) {
          try { var clone = decryptAudio.cloneNode(); clone.volume = 0.4; clone.currentTime = 0; clone.play().catch(function () {}); } catch (err) {}
        }
        if (newCount === 1) burst();
      }
    });
  }
  function rebindMentionsIn(container) {
    if (!container) return;
    var inner = container.querySelectorAll(".k-mention[data-kmention]");
    for (var i = 0; i < inner.length; i++) bindMentionHandlers(inner[i]);
    refreshMentions();
  }
  var baseTotalMentions = mentions.length;
  var dynamicTotalMentions = baseTotalMentions;
  var unlockedCount = 0;
  var isEasterEggActive = false;
  var encryptionModeActive = false;
  var hoverlessPointer = window.matchMedia("(hover: none)").matches;
  var UNLOCKED_HOVER = t("mention.hover.unlocked");
  var LOCKED_HOVER = t("mention.hover.locked");
  var ENCRYPTION_HOVER = t("mention.hover.encrypt");
  var ENCRYPTION_FIX = t("mention.hover.fixed");
  var erasureOrderOpen = false;
  var documentInfectionPhaseActive = false;
  var documentScanComplete = false;
  var cipherProtocolComplete = false;
  var memeticSeizureActive = false;
  // прорыв источников
  var breachCandidates = [];
  var breachPending = 0;
  var breachTimer = null;
  var BREACH_DELAY_MIN = 9000;
  var BREACH_DELAY_MAX = 16000;
  var BREACH_RETRY = 3500;
  var infectionRecords = [];
  var infectionSpreadTimer = null;
  var infectionSerial = 0;
  var infectionCount = 0;
  var INFECTION_TARGET_COUNT = 10;
  var INFECTION_PATTERN = Array.from("kosstarthe1st");

  var corruptionMeter = 0;
  var CORRUPTION_MAX = 100;
  var CORRUPTION_PER_ZONE_PER_SEC = 0.1;
  var CORRUPTION_TICK_MS = 1000;
  var corruptionTickTimer = null;
  var corruptionTakeoverTriggered = false;
  var METER_LABEL_DEFAULT = t("meter.label.default");
  var METER_LABEL_CORRUPT = t("meter.label.corrupt");

  function setMeterLabel(mode) {
    var labelEl = document.getElementById("k-meter-label");
    if (!labelEl) return;
    labelEl.textContent = mode === "corrupt" ? METER_LABEL_CORRUPT : METER_LABEL_DEFAULT;
  }

  function renderCorruptionMeter() {
    var meterText = document.getElementById("k-meter-text");
    if (!meterText) return;
    var whole = Math.floor(corruptionMeter);
    if (whole > CORRUPTION_MAX) whole = CORRUPTION_MAX;
    var maxVisualBars = 5;
    var filledBars = Math.round((whole / CORRUPTION_MAX) * maxVisualBars);
    var bars = "";
    for (var i = 0; i < maxVisualBars; i++) bars += i < filledBars ? "█" : "░";
    meterText.textContent = whole + "/" + CORRUPTION_MAX + " [" + bars + "] " + whole + "%";
    if (whole >= CORRUPTION_MAX) meterText.classList.add("blink");
    else meterText.classList.remove("blink");
  }

  function countActiveInfections() {
    var n = 0;
    for (var i = 0; i < infectionRecords.length; i++) if (!infectionRecords[i].cleaned) n++;
    return n;
  }



  function startCorruptionMeter() {
    if (corruptionTickTimer) return;
    corruptionTakeoverTriggered = false;
    setMeterLabel("corrupt");
    renderCorruptionMeter();
    corruptionTickTimer = setInterval(function () {
      if (!documentInfectionPhaseActive) return;
      var active = countActiveInfections();
      if (active <= 0) return;
      corruptionMeter += active * CORRUPTION_PER_ZONE_PER_SEC;
      if (corruptionMeter >= CORRUPTION_MAX) {
        corruptionMeter = CORRUPTION_MAX;
        renderCorruptionMeter();
        if (!corruptionTakeoverTriggered) {
          corruptionTakeoverTriggered = true;
          stopCorruptionMeter();
          triggerTotalTakeover();
        }
        return;
      }
      renderCorruptionMeter();
    }, CORRUPTION_TICK_MS);
  }

  function stopCorruptionMeter() {
    if (corruptionTickTimer) { clearInterval(corruptionTickTimer); corruptionTickTimer = null; }
  }

  function resetCorruptionMeter() {
    stopCorruptionMeter();
    corruptionMeter = 0;
    corruptionTakeoverTriggered = false;
    setMeterLabel("default");
    updateMeter();
  }

  function setInfectionSlot(record, slot, infected) {
    if (slot.infected === infected) return;
    slot.infected = infected;
    slot.state.current[slot.index] = infected ? slot.replacement : slot.original;
    slot.state.node.nodeValue = slot.state.current.join("");
    record.infectedCount += infected ? 1 : -1;
  }

  function buildInfectionRecord(el) {
    var states = [];
    var slots = [];
    var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
      acceptNode: function (node) {
        var parent = node.parentElement;
        if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        if (parent && parent.closest(".k-mention, .redacted, script, style")) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      },
    });
    var node;
    while ((node = walker.nextNode())) {
      var original = Array.from(node.nodeValue);
      var state = { node: node, original: original.slice(), current: original.slice() };
      states.push(state);
      original.forEach(function (ch, index) {
        if (/\s/.test(ch)) return;
        slots.push({
          state: state,
          index: index,
          original: ch,
          replacement: INFECTION_PATTERN[slots.length % INFECTION_PATTERN.length],
          infected: false,
        });
      });
    }
    if (!slots.length) return null;
    infectionSerial++;
    var foldBtn = el.closest(".fold-btn");
    var fold = foldBtn ? foldBtn.parentElement : null;
    return {
      id: "KST-" + (infectionSerial < 10 ? "0" : "") + infectionSerial,
      el: el, states: states, slots: slots,
      infectedCount: 0, infectionTimer: null, cleaningTimer: null,
      resumeTimer: null, reinfectionTimer: null, spreadTriggered: false, cleaned: false,
      enterHandler: null, leaveHandler: null, isAppendix: !!foldBtn, fold: fold,
      logEl: fold ? fold.querySelector(".log") : null,
    };
  }

  function infectionPercent(record) { return Math.round((record.infectedCount / (record.slots.length || 1)) * 100); }

  function buildAppendixFlood(record) {
    if (!record.logEl || record.floodEl) return;
    if (!record._logOriginalHtml) record._logOriginalHtml = record.logEl.innerHTML;
    var flood = document.createElement("div");
    flood.className = "appendix-flood";
    var count = 60;
    for (var i = 0; i < count; i++) {
      var span = document.createElement("span");
      span.textContent = "kosstar the 1st";
      span.style.left = (Math.random() * 100).toFixed(2) + "%";
      span.style.top = (Math.random() * 100).toFixed(2) + "%";
      span.style.transform = "rotate(" + (Math.random() * 90 - 45).toFixed(1) + "deg) translate(-50%,-50%)";
      span.style.opacity = (0.2 + Math.random() * 0.8).toFixed(2);
      span.style.fontSize = (10 + Math.random() * 18).toFixed(0) + "px";
      flood.appendChild(span);
    }
    record.floodEl = flood;
  }
  function showAppendixFlood(record) {
    if (!record.isAppendix || !record.logEl) return;
    buildAppendixFlood(record);
    if (record.floodEl && record.logEl.firstChild !== record.floodEl) {
      record.logEl.innerHTML = "";
      record.logEl.appendChild(record.floodEl);
    }
    record.logEl.classList.add("appendix-infected");
  }
  function hideAppendixFlood(record) {
    if (!record.isAppendix || !record.logEl) return;
    record.logEl.classList.remove("appendix-infected");
    if (typeof record._logOriginalHtml === "string") {
      record.logEl.innerHTML = record._logOriginalHtml;
      rebindMentionsIn(record.logEl);
    }
    record.floodEl = null;
  }

  function stopRecordInfection(record) {
    if (record.infectionTimer) { clearInterval(record.infectionTimer); record.infectionTimer = null; }
  }
  function stopRecordCleaning(record) {
    if (record.cleaningTimer) { clearInterval(record.cleaningTimer); record.cleaningTimer = null; }
    record.el.classList.remove("infection-cleansing");
  }
  function cancelRecordResume(record) {
    if (record.resumeTimer) { clearTimeout(record.resumeTimer); record.resumeTimer = null; }
  }
  function restoreRecordText(record) {
    record.states.forEach(function (state) {
      state.current = state.original.slice();
      state.node.nodeValue = state.original.join("");
    });
    record.slots.forEach(function (slot) { slot.infected = false; });
    record.infectedCount = 0;
  }

  function startRecordInfection(record, isReinfection) {
    if (!documentInfectionPhaseActive || record.infectionTimer || record.cleaningTimer) return;
    cancelRecordResume(record);
    record.cleaned = false;
    record.el.classList.remove("infection-cleansed");
    record.el.classList.add("infection-target");
    if (record.isAppendix) showAppendixFlood(record);
    if (isReinfection) {
      termLog(
        t("anomaly.recontaminated", record.id),
        "cog"
      );
    }
    record.infectionTimer = setInterval(function () {
      var next = null;
      for (var i = 0; i < record.slots.length; i++) {
        if (!record.slots[i].infected) { next = record.slots[i]; break; }
      }
      if (!next) {
        stopRecordInfection(record);
        record.el.classList.add("infection-saturated");
        if (record.isAppendix) showAppendixFlood(record);
        termLog(t("anomaly.zone.saturated", record.id), "cog");
        var infectionSound = document.getElementById("infection-audio");
        if (infectionSound) {
          try { var clone = infectionSound.cloneNode(); clone.volume = 0.5; clone.currentTime = 0; clone.play().catch(function () {}); } catch (err) {}
        }
        setTimeout(function () {
          var src = record.sourceMention;
          if (src && src.classList.contains("unlocked")) {
            var newZone = startRandomInfectionZone(src);
            if (!newZone && infectionCount >= INFECTION_TARGET_COUNT) maybeTriggerTakeover();
          } else if (!src) {
            var newZone = startRandomInfectionZone(null);
            if (!newZone) maybeTriggerTakeover();
          } else {
            maybeTriggerTakeover();
          }
        }, 2000);
        return;
      }
      spawnFlyingCharForSlot(record, next);
      setInfectionSlot(record, next, true);
    }, 80);
  }

  function maybeTriggerTakeover() {
    var allSaturated = infectionRecords.every(function (r) { return r.infectedCount >= r.slots.length; });
    if (allSaturated && infectionRecords.length >= 1 && infectionCount >= INFECTION_TARGET_COUNT) triggerTotalTakeover();
  }

  function clearAllSourceGlow() {
    mentions.forEach(function (m) { m.classList.remove("mention-source-active"); });
    var btns = document.querySelectorAll(".fold-btn.mention-source-active");
    for (var i = 0; i < btns.length; i++) btns[i].classList.remove("mention-source-active");
  }
  function getSourceAnchor(mention) {
    var fold = mention.closest(".fold");
    var btn = fold ? fold.querySelector(".fold-btn") : null;
    var foldClosed = fold && !fold.classList.contains("open");
    if (foldClosed && btn) {
      mention.classList.remove("mention-source-active");
      btn.classList.add("mention-source-active");
      return btn;
    }
    if (btn) btn.classList.remove("mention-source-active");
    mention.classList.add("mention-source-active");
    return mention;
  }

  function spawnFlyingCharForSlot(record, slot) {
    var source = record.sourceMention;
    var targetRect = record.el.getBoundingClientRect();
    var tx = targetRect.left + 20 + Math.random() * Math.max(20, targetRect.width - 40);
    var ty = targetRect.top + 8 + Math.random() * Math.max(10, targetRect.height - 16);
    var sx, sy;
    if (source && source.isConnected) {
      var anchor = getSourceAnchor(source);
      var srcRect = anchor.getBoundingClientRect();
      if (srcRect.width === 0 || srcRect.height === 0) {
        sx = Math.random() < 0.5 ? -20 : window.innerWidth + 20;
        sy = ty;
      } else {
        sx = srcRect.left + srcRect.width / 2;
        sy = srcRect.top + srcRect.height / 2;
      }
    } else {
      sx = Math.random() < 0.5 ? -20 : window.innerWidth + 20;
      sy = ty;
    }
    var el = document.createElement("span");
    el.className = "flying-char";
    el.textContent = slot.replacement;
    el.style.left = sx + "px";
    el.style.top = sy + "px";
    document.body.appendChild(el);
    var duration = 300;
    var start = performance.now();
    function step(now) {
      var t = Math.min(1, (now - start) / duration);
      var e = 1 - Math.pow(1 - t, 3);
      el.style.left = (sx + (tx - sx) * e) + "px";
      el.style.top = (sy + (ty - sy) * e) + "px";
      if (t < 1) requestAnimationFrame(step);
      else {
        el.classList.add("arriving");
        setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 200);
      }
    }
    requestAnimationFrame(step);
  }

  function getInfectionCandidates() {
    var selectors = [
      ".doc-shell .hero-tag",
      ".doc-shell .section-title",
      ".doc-shell .block > p",
      ".doc-shell .warn",
      ".doc-shell .panel .k",
      ".doc-shell .panel .v",
      ".doc-shell .rules > li",
      ".doc-shell .subtag",
      ".doc-shell .fold-btn > span:first-child",
      ".doc-shell .doc-footer > div",
      ".doc-shell .fold.open p",
      ".doc-shell .fold.open .rules li"
    ];
    return Array.prototype.slice.call(document.querySelectorAll(selectors.join(","))).filter(function (el) {
      if (!el.offsetParent && !el.closest(".fold")) return false;
      if (el.closest(".fold-sign")) return false;
      if (el.closest("#erasure-order .fold-body")) return false;
      var parentFold = el.closest(".fold");
      var isFoldBtn = el.closest(".fold-btn");
      if (parentFold && !parentFold.classList.contains("open") && !isFoldBtn) return false;
      for (var i = 0; i < infectionRecords.length; i++) if (infectionRecords[i].el === el) return false;
      if (el.classList.contains("infection-protected")) return false;
      if (el.classList.contains("mention-source-active")) return false;
      if (el.closest && el.closest(".fold-btn.mention-source-active")) return false;
      return true;
    });
  }

  function pickNearestCandidate(sourceEl, candidates) {
    var srcRect = sourceEl.getBoundingClientRect();
    var srcX = srcRect.left + srcRect.width / 2;
    var srcY = srcRect.top + srcRect.height / 2;
    var best = null, bestDist = Infinity;
    for (var i = 0; i < candidates.length; i++) {
      var r = candidates[i].getBoundingClientRect();
      var cx = r.left + r.width / 2;
      var cy = r.top + r.height / 2;
      var d = (cx - srcX) * (cx - srcX) + (cy - srcY) * (cy - srcY);
      if (d < bestDist) { bestDist = d; best = candidates[i]; }
    }
    return best || candidates[0];
  }

  function startRandomInfectionZone(sourceMention) {
    if (!documentInfectionPhaseActive) return null;
    var candidates = getInfectionCandidates();
    if (!candidates.length) return null;
    var targetEl;
    if (sourceMention) {
      var anchor = getSourceAnchor(sourceMention);
      targetEl = pickNearestCandidate(anchor, candidates);
    } else {
      targetEl = rand(candidates);
    }
    var record = buildInfectionRecord(targetEl);
    if (!record) return null;
    record.sourceMention = sourceMention || null;
    infectionRecords.push(record);
    infectionCount++;
    if (infectionCount >= INFECTION_TARGET_COUNT) {
      termLog(
        t("anomaly.threshold", infectionCount),
        "cog"
      );
    }
    record.el.dataset.infectionId = record.id;
    renderCorruptionMeter();
    record.enterHandler = function () { startRecordCleaning(record); };
    record.leaveHandler = function () { scheduleRecordInfectionResume(record); };
    record.el.addEventListener("pointerenter", record.enterHandler);
    record.el.addEventListener("pointerleave", record.leaveHandler);
    (function (rec) {
      if (!termLogEl) return;
      var div = document.createElement("div");
      div.className = "term-entry cog";
      var ts = document.createElement("span");
      ts.className = "ts";
      ts.textContent = "[" + nowTs() + "]";
      div.appendChild(ts);
      var text = document.createTextNode(
        t("scan.contaminated.prefix")
      );
      div.appendChild(text);
      var link = document.createElement("a");
      link.href = "#";
      link.className = "infection-link";
      link.textContent = rec.id;
      link.addEventListener("click", function (e) {
        e.preventDefault();
        termCloseFn();
        setTimeout(function () { scrollToInfectionRecord(rec); }, 120);
      });
      div.appendChild(link);
      termLogEl.appendChild(div);
      termLogEl.scrollTop = termLogEl.scrollHeight;
    })(record);
    startRecordInfection(record, false);
    return record;
  }

  // распространение
  function scheduleInfectionSpread(sourceMention) {
    if (!documentInfectionPhaseActive || infectionSpreadTimer) return;
    // без источника — только от нераскрытых имён
    if (!sourceMention && countUnlockedMentions() === 0 && !document.querySelector(".k-mention:not(.encryption-fixed):not(.unlocked)")) return;
    infectionSpreadTimer = setTimeout(function () {
      infectionSpreadTimer = null;
      if (!documentInfectionPhaseActive) return;
      if (sourceMention && !sourceMention.classList.contains("unlocked")) return;
      if (sourceMention) {
        var alreadyActive = infectionRecords.some(function (r) { return r.sourceMention === sourceMention && !r.cleaned; });
        if (alreadyActive) return;
      }
      var next = startRandomInfectionZone(sourceMention || null);
      if (next) {
        termLog(
          t("anomaly.new.paragraph"),
          "cog"
        );
      } else if (!sourceMention && infectionCount < INFECTION_TARGET_COUNT) {
        scheduleInfectionSpread(null);
      }
    }, 1500);
  }

  // завершение скана
  function checkDocumentScanCompletion() {
    if (!documentInfectionPhaseActive) return false;
    if (countUnlockedMentions() > 0) return false;
    if (breachCandidates.length > 0) return false;
    var hasActiveInfection = infectionRecords.some(function (record) { return !record.cleaned; });
    if (hasActiveInfection) return false;

    documentInfectionPhaseActive = false;
    documentScanComplete = true;
    cipherProtocolComplete = true;
    memeticSeizureActive = false;
    breachCandidates = [];
    if (breachTimer) { clearTimeout(breachTimer); breachTimer = null; }
    document.body.classList.remove("document-scan-mode");
    if (!encryptionModeActive) customCursor.hide();
    resetCorruptionMeter();
    if (infectionSpreadTimer) { clearTimeout(infectionSpreadTimer); infectionSpreadTimer = null; }
    infectionRecords.forEach(function (record) {
      if (record.reinfectionTimer) { clearTimeout(record.reinfectionTimer); record.reinfectionTimer = null; }
      record.el.classList.remove("infection-target", "infection-cleansing", "infection-saturated");
    });
    // выход из режима шифрования
    deactivateEncryptionMode(false);
    termLog(
      t("scan.complete"),
      "sys"
    );
    return true;
  }




  function triggerTotalTakeover() {
    documentInfectionPhaseActive = false;
    documentScanComplete = false;
    memeticSeizureActive = false;
    document.body.classList.remove("document-scan-mode");
    customCursor.hide();
    stopCorruptionMeter();
    corruptionMeter = CORRUPTION_MAX;
    renderCorruptionMeter();
    if (infectionSpreadTimer) { clearTimeout(infectionSpreadTimer); infectionSpreadTimer = null; }
    infectionRecords.forEach(function (record) {
      stopRecordInfection(record);
      stopRecordCleaning(record);
      cancelRecordResume(record);
      if (record.reinfectionTimer) clearTimeout(record.reinfectionTimer);
    });
    clearAllSourceGlow();
    termLog(
      t("anomaly.total.corruption"),
      "cog"
    );
    setTimeout(function () { startKSTTextFlood(); }, 800);
  }

  function rebindCorruptLines(container) {
    if (reduce || !container) return;
    container.querySelectorAll(".corrupt-line").forEach(function (el) {
      var original = el.textContent;
      setInterval(function () {
        if (!el.offsetParent) return;
        var out = "";
        for (var i = 0; i < original.length; i++) {
          var ch = original[i];
          if (ch === " ") out += " ";
          else if (Math.random() > 0.9) out += rand(GLYPHS);
          else out += ch;
        }
        el.textContent = out;
      }, 160);
    });
  }

  function finishRecordCleaning(record) {
    stopRecordCleaning(record);
    stopRecordInfection(record);
    cancelRecordResume(record);
    restoreRecordText(record);
    if (record.isAppendix) {
      hideAppendixFlood(record);
      if (record.logEl) rebindCorruptLines(record.logEl);
    }
    record.cleaned = true;
    record.el.classList.remove("infection-target", "infection-saturated");
    record.el.classList.add("infection-cleansed");
    record.el.dataset.infectionId = "PROTECTED";
    record.el.classList.add("infection-protected");
    renderCorruptionMeter();
    termLog(
      t("scan.zone.restored", record.id),
      "sys"
    );
    setTimeout(function () { record.el.classList.remove("infection-cleansed"); }, 900);
    record.protectionTimer = setTimeout(function () {
      record.el.classList.remove("infection-protected");
      record.el.removeAttribute("data-infection-id");
      if (record.enterHandler) record.el.removeEventListener("pointerenter", record.enterHandler);
      if (record.leaveHandler) record.el.removeEventListener("pointerleave", record.leaveHandler);
      var idx = infectionRecords.indexOf(record);
      if (idx !== -1) infectionRecords.splice(idx, 1);
      if (documentInfectionPhaseActive) {
        if (record.sourceMention) {
          if (record.sourceMention.classList.contains("unlocked")) scheduleInfectionSpread(record.sourceMention);
        } else scheduleInfectionSpread(null);
      }
    }, 90000);
    if (record.sourceMention) {
      if (record.sourceMention.classList.contains("unlocked")) scheduleInfectionSpread(record.sourceMention);
    } else scheduleInfectionSpread(null);
    armBreach();
    checkDocumentScanCompletion();
  }

  function startRecordCleaning(record) {
    if (!documentInfectionPhaseActive || record.cleaned || record.cleaningTimer || record.infectedCount <= 0) return;
    cancelRecordResume(record);
    stopRecordInfection(record);
    record.el.classList.remove("infection-saturated");
    record.el.classList.add("infection-cleansing");
    if (!record.spreadTriggered) {
      record.spreadTriggered = true;
      if (record.sourceMention) {
        if (record.sourceMention.classList.contains("unlocked")) scheduleInfectionSpread(record.sourceMention);
      } else scheduleInfectionSpread(null);
    }
    var CLEAN_DURATION = 1000;
    var CLEAN_TICK = 40;
    var perTick = Math.max(1, Math.ceil((record.infectedCount || 1) / (CLEAN_DURATION / CLEAN_TICK)));
    record.cleaningTimer = setInterval(function () {
      var cleared = 0;
      for (var i = 0; i < record.slots.length && cleared < perTick; i++) {
        if (record.slots[i].infected) { setInfectionSlot(record, record.slots[i], false); cleared++; }
      }
      if (record.infectedCount <= 0) finishRecordCleaning(record);
    }, CLEAN_TICK);
  }

  function scheduleRecordInfectionResume(record) {
    stopRecordCleaning(record);
    cancelRecordResume(record);
    if (!documentInfectionPhaseActive || record.cleaned) return;
    record.resumeTimer = setTimeout(function () {
      record.resumeTimer = null;
      startRecordInfection(record, false);
    }, 1000);
  }

  var customCursor = (function () {
    var el = document.createElement("div");
    el.className = "custom-cursor";
    var img = document.createElement("img");
    var isSubdir = /\/ru\//i.test(window.location.pathname);
    // курсор
    img.src = (isSubdir ? "../" : "./") + "assets/cursor-96.png";
    img.alt = "";
    img.draggable = false;
    el.appendChild(img);
    document.body.appendChild(el);
    var active = false;
    function onMove(e) { if (!active) return; el.style.left = e.clientX + "px"; el.style.top = e.clientY + "px"; }
    document.addEventListener("mousemove", onMove, { passive: true });
    document.addEventListener("mouseenter", function () { if (active) el.style.display = "block"; });
    document.addEventListener("mouseleave", function () { el.style.display = "none"; });
    return {
      show: function () { active = true; el.style.display = "block"; },
      hide: function () { active = false; el.style.display = "none"; }
    };
  })();

  function startDocumentInfectionPhase(fromExposedMentions) {
    if (documentInfectionPhaseActive || documentScanComplete) return;
    if (!fromExposedMentions && countUnlockedMentions() > 0) return;
    documentInfectionPhaseActive = true;
    memeticSeizureActive = true;
    documentAttackBegan = true;
    document.body.classList.add("document-scan-mode");
    customCursor.show();
    corruptionMeter = 0;
    corruptionTakeoverTriggered = false;
    setMeterLabel("corrupt");
    renderCorruptionMeter();
    startCorruptionMeter();
    termLog(
      t("scan.started"),
      "sys"
    );
    termLog(
      t("anomaly.mutation"),
      "cog"
    );
    if (fromExposedMentions) {
      var sources = [];
      mentions.forEach(function (m) { if (m.classList.contains("unlocked")) sources.push(m); });
      sources.forEach(function (src) { startRandomInfectionZone(src); });
    } else {
      startRandomInfectionZone(null);
    }
    // источники прорыва
    breachCandidates = collectBreachCandidates();
    armBreach();
  }

  function handleErasureOrderOpened() {
    if (contactStage >= 2) { handleK4DuringHelp(); return; }
    var exposed = countUnlockedMentions();
    if (exposed > 0) {
      activateEncryptionMode();
      startDocumentInfectionPhase(true);
      return;
    }
    startDocumentInfectionPhase(false);
  }

  var contactStage = 0;
  var contactInitiated = false;
  var logsViewed = false;
  var syslogsViewed = false;
  var oracleLoginStage = 0;
  var oracleLoginTmp = '';
  var whispersSuppressed = false;
  var documentAttackBegan = false;
  var k4CrumbleTimer = null;
  var k4CrumbleDone = false;
  var k4WhyShown = false;
  var inputLockOverlay = null;

  function pulseTerminalToggle() {
    if (!termToggle) return;
    termToggle.classList.add("term-incoming");
    setTimeout(function () { termToggle.classList.remove("term-incoming"); }, 12000);
  }

  function handleK4DuringHelp() {
    if (k4CrumbleDone) return;
    if (!k4WhyShown) {
      k4WhyShown = true;
      pulseTerminalToggle();
      termLog(
        t("contact.k4.again"),
        "cog"
      );
    }
    if (k4CrumbleTimer) clearTimeout(k4CrumbleTimer);
    k4CrumbleTimer = setTimeout(function () {
      k4CrumbleTimer = null;
      triggerK4Crumble();
    }, 10000);
  }

  function scrambleCrumbleText(span) {
    if (!span) return null;
    span._crumbleOriginal = span.textContent;
    return setInterval(function () {
      var out = "";
      for (var i = 0; i < span._crumbleOriginal.length; i++) {
        var ch = span._crumbleOriginal[i];
        if (ch === " " || ch === "▸" || ch === "—" || ch === "+") out += ch;
        else if (Math.random() > 0.35) out += rand(GLYPHS);
        else out += ch;
      }
      span.textContent = out;
    }, 50);
  }

  function triggerK4Crumble() {
    if (k4CrumbleDone) return;
    k4CrumbleDone = true;
    audit("anomaly", "appendix K-4 --destroy --source:kosstarthe1st", t("audit.appendix.destroyed"));
    var fold = document.getElementById("erasure-order");
    if (!fold) return;
    var body = fold.querySelector(".fold-body");
    var btn = fold.querySelector(".fold-btn");
    var sign = fold.querySelector(".fold-sign");
    var titleSpan = btn ? btn.querySelector("span:first-child") : null;
    fold.classList.remove("open");
    if (btn) btn.setAttribute("aria-expanded", "false");
    if (sign) sign.textContent = "+";
    if (body) body.style.maxHeight = "0px";
    erasureOrderOpen = false;
    setTimeout(function () {
      fold.classList.add("appendix-crumbling");
      var scrambleTimer = null;
      if (titleSpan) scrambleTimer = scrambleCrumbleText(titleSpan);
      setTimeout(function () {
        if (scrambleTimer) clearInterval(scrambleTimer);
        fold.classList.add("appendix-crumbled");
      }, 2300);
    }, 500);
    setTimeout(function () {
      termLog(t("contact.wasting"), "cog");
    }, 1800);
    setTimeout(function () { autoTypeCommand("logs"); }, 3200);
  }

  function inputLockKeyBlocker(e) { e.preventDefault(); e.stopImmediatePropagation(); }
  function lockUserInput() {
    if (inputLockOverlay) return;
    inputLockOverlay = document.createElement("div");
    inputLockOverlay.className = "input-lock-overlay";
    document.body.appendChild(inputLockOverlay);
    window.addEventListener("keydown", inputLockKeyBlocker, true);
    window.addEventListener("keypress", inputLockKeyBlocker, true);
    window.addEventListener("keyup", inputLockKeyBlocker, true);
  }
  function unlockUserInput() {
    if (!inputLockOverlay) return;
    if (inputLockOverlay.parentNode) inputLockOverlay.parentNode.removeChild(inputLockOverlay);
    inputLockOverlay = null;
    window.removeEventListener("keydown", inputLockKeyBlocker, true);
    window.removeEventListener("keypress", inputLockKeyBlocker, true);
    window.removeEventListener("keyup", inputLockKeyBlocker, true);
  }
  function autoTypeCommand(text) {
    termOpen();
    lockUserInput();
    if (termInput) termInput.value = "";
    var i = 0;
    var typer = setInterval(function () {
      if (!termInput) { clearInterval(typer); unlockUserInput(); return; }
      if (i < text.length) { termInput.value += text.charAt(i); i++; }
      else {
        clearInterval(typer);
        setTimeout(function () {
          var v = termInput.value;
          termInput.value = "";
          unlockUserInput();
          processCommand(v);
        }, 450);
      }
    }, 170);
  }

  function resetDocumentInfectionPhase() {
    documentInfectionPhaseActive = false;
    documentScanComplete = false;
    cipherProtocolComplete = false;
    memeticSeizureActive = false;
    document.body.classList.remove("document-scan-mode");
    if (!encryptionModeActive) customCursor.hide();
    resetCorruptionMeter();
    if (infectionSpreadTimer) { clearTimeout(infectionSpreadTimer); infectionSpreadTimer = null; }
    infectionRecords.forEach(function (record) {
      stopRecordInfection(record);
      stopRecordCleaning(record);
      cancelRecordResume(record);
      if (record.reinfectionTimer) clearTimeout(record.reinfectionTimer);
      if (record.protectionTimer) clearTimeout(record.protectionTimer);
      restoreRecordText(record);
      if (record.isAppendix) {
        hideAppendixFlood(record);
        if (record.logEl) rebindCorruptLines(record.logEl);
      }
      record.el.classList.remove(
        "infection-target", "infection-cleansing", "infection-cleansed",
        "infection-saturated", "infection-protected"
      );
      record.el.removeAttribute("data-infection-id");
      if (record.enterHandler) record.el.removeEventListener("pointerenter", record.enterHandler);
      if (record.leaveHandler) record.el.removeEventListener("pointerleave", record.leaveHandler);
    });
    if (breachTimer) { clearTimeout(breachTimer); breachTimer = null; }
    breachCandidates = [];
    breachPending = 0;
    infectionRecords = [];
    infectionSerial = 0;
    infectionCount = 0;
    clearAllSourceGlow();
    var stray = document.querySelectorAll(".flying-char");
    for (var s = 0; s < stray.length; s++) if (stray[s].parentNode) stray[s].parentNode.removeChild(stray[s]);
  }

  function scrollToInfectionRecord(record) {
    if (!record || !record.el) return;
    record.el.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function logDocumentScanStatus() {
    if (countUnlockedMentions() > 0) {
      termLog(
        t("scan.blocked.exposed"),
        "err"
      );
      return;
    }
    if (documentScanComplete) {
      termLog(t("scan.status.clean"), "sys");
      return;
    }
    if (!documentInfectionPhaseActive) {
      termLog(
        t("scan.awaiting.k4"),
        "warn"
      );
      return;
    }
    termLog(t("scan.zones.header"), "sys");
    infectionRecords.forEach(function (record) {
      var status = record.cleaned
        ? (record.el.classList.contains("infection-protected") ? t("scan.zone.status.protected") : t("scan.zone.status.clean"))
        : infectionPercent(record) + "%";
      var cls = record.cleaned ? "info" : "cog";
      if (!termLogEl) return;
      var div = document.createElement("div");
      div.className = "term-entry " + cls;
      var ts = document.createElement("span");
      ts.className = "ts";
      ts.textContent = "[" + nowTs() + "]";
      div.appendChild(ts);
      var link = document.createElement("a");
      link.href = "#";
      link.className = "infection-link";
      link.textContent = t("scan.zone.row", record.id, status);
      link.addEventListener("click", function (e) {
        e.preventDefault();
        termCloseFn();
        setTimeout(function () { scrollToInfectionRecord(record); }, 120);
      });
      div.appendChild(link);
      termLogEl.appendChild(div);
      termLogEl.scrollTop = termLogEl.scrollHeight;
    });
  }

  function countUnlockedMentions() {
    var count = 0;
    mentions.forEach(function (el) { if (el.classList.contains("unlocked")) count++; });
    return count;
  }

  function getMentionSource(el) {
    var resolved = el.querySelector(".km-resolved");
    if (!resolved) return "";
    if (typeof el._encryptionSource !== "string") el._encryptionSource = resolved.textContent;
    return el._encryptionSource;
  }
  function stopMentionEncryption(el) {
    if (el._encryptionTimer) { clearInterval(el._encryptionTimer); el._encryptionTimer = null; }
    el.classList.remove("encryption-running");
  }
  function cancelMentionEncryptionRollback(el) {
    if (el._encryptionRollbackTimer) { clearTimeout(el._encryptionRollbackTimer); el._encryptionRollbackTimer = null; }
    if (el._encryptionReverseTimer) { clearInterval(el._encryptionReverseTimer); el._encryptionReverseTimer = null; }
    el.classList.remove("encryption-reversing");
  }
  function scheduleMentionEncryptionRollback(el) {
    stopMentionEncryption(el);
    cancelMentionEncryptionRollback(el);
    if (!encryptionModeActive || !el.classList.contains("unlocked") || !(el._encryptionProgress > 0)) return;
    el._encryptionRollbackTimer = setTimeout(function () {
      el._encryptionRollbackTimer = null;
      el.classList.remove("encryption-ready");
      el.classList.add("encryption-reversing");
      refreshMentionHoverTitles();
      el._encryptionReverseTimer = setInterval(function () {
        el._encryptionProgress = Math.max(0, (el._encryptionProgress || 0) - 1);
        renderMentionEncryption(el);
        if (el._encryptionProgress <= 0) { cancelMentionEncryptionRollback(el); refreshMentionHoverTitles(); }
      }, 250);
    }, 1000);
  }
  function resetMentionEncryption(el) {
    stopMentionEncryption(el);
    cancelMentionEncryptionRollback(el);
    var resolved = el.querySelector(".km-resolved");
    if (resolved && typeof el._encryptionSource === "string") resolved.textContent = el._encryptionSource;
    el._encryptionProgress = 0;
    el.classList.remove("encryption-ready", "encryption-rejected");
    // encryption-fixed постоянный: иначе имя «исчезает» из текста
  }
  function deactivateEncryptionMode(logExit) {
    if (!encryptionModeActive) return;
    encryptionModeActive = false;
    document.body.classList.remove("encryption-mode");
    if (!documentInfectionPhaseActive) customCursor.hide();
    mentions.forEach(function (el) {
      if (!el.classList.contains("encryption-fixed")) resetMentionEncryption(el);
    });
    refreshMentionHoverTitles();
    if (logExit) termLog(
      t("cipher.mode.disengaged"),
      "sys"
    );
  }
  // шифрование
  function renderMentionEncryption(el) {
    var resolved = el.querySelector(".km-resolved");
    var source = getMentionSource(el);
    if (!resolved || !source) return 0;
    var chars = Array.from(source);
    var progress = Math.min(el._encryptionProgress || 0, chars.length);
    resolved.textContent = chars.map(function (ch, i) { return i < progress ? "█" : ch; }).join("");
    return chars.length;
  }
  function startMentionEncryption(el) {
    if (!encryptionModeActive || !el.classList.contains("unlocked") || el.classList.contains("encryption-ready") || el._encryptionTimer) return;
    cancelMentionEncryptionRollback(el);
    var total = Array.from(getMentionSource(el)).length;
    if (!total) return;
    el.classList.add("encryption-running");
    el._encryptionTimer = setInterval(function () {
      el._encryptionProgress = Math.min(total, (el._encryptionProgress || 0) + 1);
      renderMentionEncryption(el);
      if (el._encryptionProgress >= total) {
        stopMentionEncryption(el);
        el.classList.add("encryption-ready");
        refreshMentionHoverTitles();
        termLog(
          t("cipher.designation.masked", Array.prototype.indexOf.call(mentions, el)),
          "warn"
        );
      }
    }, 125);
  }
  // фиксация шифра
  function fixMentionEncryption(el) {
    if (!el.classList.contains("encryption-ready")) return;
    if (el.classList.contains("encryption-fixed")) return;
    stopMentionEncryption(el);
    cancelMentionEncryptionRollback(el);
    el.classList.remove("unlocked", "encryption-ready", "mention-source-active");
    el.classList.add("encryption-fixed");
    var elFold = el.closest(".fold");
    if (elFold) { var elBtn = elFold.querySelector(".fold-btn"); if (elBtn) elBtn.classList.remove("mention-source-active"); }
    var resolved = el.querySelector(".km-resolved");
    if (resolved) resolved.textContent = getMentionSource(el);
    var remaining = updateMeter();
    cancelBreachFor(el);
    detachInfectionsFromSource(el);
    checkDocumentScanCompletion();
    if (remaining === 0) return;
  }
  // отвязка источника
  function detachInfectionsFromSource(sourceEl) {
    var orphaned = 0;
    infectionRecords.forEach(function (rec) {
      if (rec.sourceMention !== sourceEl || rec.cleaned) return;
      rec.sourceMention = null;
      rec.spreadTriggered = false;
      orphaned++;
    });
    cancelBreachFor(sourceEl);
    checkDocumentScanCompletion();
    if (orphaned) {
      termLog(
        t("cipher.source.sealed", orphaned),
        "sys"
      );
    }
  }
  // прорыв
  function cancelBreachFor(sourceEl) {
    breachCandidates = breachCandidates.filter(function (el) { return el !== sourceEl; });
    if (!breachCandidates.length && breachTimer) { clearTimeout(breachTimer); breachTimer = null; }
  }
  function armBreach() {
    if (!documentInfectionPhaseActive || breachTimer || !breachCandidates.length) return;
    breachTimer = setTimeout(runBreach, BREACH_DELAY_MIN + Math.random() * (BREACH_DELAY_MAX - BREACH_DELAY_MIN));
  }
  function runBreach() {
    breachTimer = null;
    if (!documentInfectionPhaseActive) return;
    breachCandidates = breachCandidates.filter(function (el) {
      return el.isConnected && !el.classList.contains("encryption-fixed");
    });
    if (!breachCandidates.length) return;

    var free = breachCandidates.filter(function (el) {
      return !infectionRecords.some(function (r) { return r.sourceMention === el && !r.cleaned; });
    });
    if (!free.length) { breachTimer = setTimeout(runBreach, BREACH_RETRY); return; }

    var src = free[(Math.random() * free.length) | 0];
    breachPending++;
    termLog(
      t("anomaly.breached"),
      "cog"
    );
    src.classList.add("unlocked");
    src.classList.add("mention-breach");
    setTimeout(function () { src.classList.remove("mention-breach"); }, 900);
    var decryptAudio = document.getElementById("decrypt-audio");
    if (decryptAudio) {
      try { var clone = decryptAudio.cloneNode(); clone.volume = 0.35; clone.currentTime = 0; clone.play().catch(function () {}); } catch (err) {}
    }
    updateMeter();
    if (!encryptionModeActive) activateEncryptionMode();
    breachCandidates = breachCandidates.filter(function (el) { return el !== src; });
    startRandomInfectionZone(src);
    armBreach();
  }
  function collectBreachCandidates() {
    var list = [];
    mentions.forEach(function (el) {
      if (!el.classList.contains("unlocked")) list.push(el);
    });
    return list;
  }
  function activateEncryptionMode() {
    var exposed = countUnlockedMentions();
    if (isEasterEggActive) {
      termLog(
        t("cipher.denied.escalation"),
        "err"
      );
      return;
    }
    if (encryptionModeActive) {
      termLog(t("cipher.already.active"), "warn");
      return;
    }
    if (exposed === 0) {
      termLog(
        t("cipher.not.required"),
        "info"
      );
      return;
    }
    encryptionModeActive = true;
    document.body.classList.add("encryption-mode");
    customCursor.show();
    mentions.forEach(function (el) { getMentionSource(el); resetMentionEncryption(el); });
    refreshMentionHoverTitles();
    termLog(
      t("cipher.mode.activated", exposed),
      "sys"
    );
  }
  function refreshMentionHoverTitles() {
    mentions.forEach(function (el) {
      if (el.classList.contains("encryption-ready")) el.setAttribute("title", ENCRYPTION_FIX);
      else if (encryptionModeActive && el.classList.contains("unlocked")) el.setAttribute("title", ENCRYPTION_HOVER);
      else if (el.classList.contains("unlocked")) el.setAttribute("title", UNLOCKED_HOVER);
      else el.setAttribute("title", LOCKED_HOVER);
    });
  }
  function refreshUnlockedCount() {
    var count = 0;
    mentions.forEach(function (el) { if (el.classList.contains("unlocked")) count++; });
    if (!isEasterEggActive) { unlockedCount = count; dynamicTotalMentions = baseTotalMentions; }
    return count;
  }
  function updateMeter() {
    refreshUnlockedCount();
    var count = unlockedCount;
    var unlockedStates = [];
    mentions.forEach(function (el) { unlockedStates.push(el.classList.contains("unlocked") ? 1 : 0); });
    sessionStorage.setItem("scp-km-states", JSON.stringify(unlockedStates));
    var meterText = document.getElementById("k-meter-text");
    if (meterText && !documentInfectionPhaseActive) {
      var pct = Math.round((unlockedCount / (dynamicTotalMentions || 1)) * 100);
      var maxVisualBars = 5;
      var filledBars = Math.round((unlockedCount / (dynamicTotalMentions || 1)) * maxVisualBars);
      var bars = "";
      for (var i = 0; i < maxVisualBars; i++) bars += i < filledBars ? "█" : "░";
      meterText.textContent = unlockedCount + "/" + dynamicTotalMentions + " [" + bars + "] " + pct + "%";
      if (unlockedCount >= dynamicTotalMentions && dynamicTotalMentions > 0) meterText.classList.add("blink");
      else meterText.classList.remove("blink");
    }
    refreshMentionHoverTitles();
    if (!isEasterEggActive) maybeInitiateObjectContact();
    return unlockedCount;
  }
  if (baseTotalMentions > 0) {
    var savedStates = sessionStorage.getItem("scp-km-states");
    if (savedStates) {
      try {
        var arr = JSON.parse(savedStates);
        mentions.forEach(function (el, i) { if (arr[i] === 1) el.classList.add("unlocked"); });
      } catch (e) {}
    }
    updateMeter();
    mentions.forEach(bindMentionHandlers);
    document.querySelectorAll(".k-meter").forEach(function (meterEl) {
      meterEl.addEventListener("click", function () {
        if (unlockedCount >= baseTotalMentions && !isEasterEggActive) window.triggerKosstar999Escalation();
      });
    });
  }

  window.triggerKosstar999Escalation = function () {
    if (isEasterEggActive) return;
    isEasterEggActive = true;
    unlockedCount = baseTotalMentions;
    dynamicTotalMentions = 999;
    updateMeter();
    escalationIntervalId = setInterval(function () {
      if (unlockedCount < 999) {
        var step = Math.floor(1 + unlockedCount / 40);
        unlockedCount = Math.min(999, unlockedCount + step);
        updateMeter();
        if (unlockedCount % 12 === 0 || Math.random() > 0.8) burst();
        if (unlockedCount >= 999) startKSTTextFlood();
      } else {
        clearInterval(escalationIntervalId);
        escalationIntervalId = null;
      }
    }, 150);
  };

  var whispers = t("whispers");
  var flash = document.getElementById("flash");
  var whisperEl = document.getElementById("whisper");

  function getGlitchConfig() {
    if (unlockedCount === 0) return null;
    var baseInterval = 32000 - unlockedCount * 5500;
    var interval = baseInterval + Math.random() * 4000;
    var whisperOpacity = 0.15 + (unlockedCount - 1) * 0.21;
    var flashOpacity = 0.08 + (unlockedCount - 1) * 0.09;
    return {
      interval: Math.max(4000, interval),
      whisperOpacity: Math.min(1, whisperOpacity),
      flashOpacity: Math.min(0.6, flashOpacity),
    };
  }
  function burst() {
    if (whispersSuppressed) return;
    var cfg = getGlitchConfig();
    if (reduce || !flash || !whisperEl || !cfg) return;
    flash.style.opacity = cfg.flashOpacity;
    flash.classList.add("on");
    whisperEl.style.opacity = cfg.whisperOpacity;
    var phrase = rand(whispers);
    whisperEl.textContent = phrase;
    whisperEl.classList.add("on");
    termLog(
      t("anomaly.cognitohazard", phrase),
      "cog"
    );
    document.body.classList.add("shake-body");
    setTimeout(function () {
      flash.classList.remove("on");
      flash.style.opacity = "";
      whisperEl.classList.remove("on");
      whisperEl.style.opacity = "";
      document.body.classList.remove("shake-body");
    }, 1300);
  }
  function isBlackoutActive() { var until = getBlackoutUntil(); return until && Date.now() < until; }
  function scheduleBurst() {
    var cfg = getGlitchConfig();
    var delay = cfg ? cfg.interval : 28000;
    setTimeout(function () {
      if (boot && boot.style.display !== "none") { scheduleBurst(); return; }
      if (gate && gate.style.display !== "none") { scheduleBurst(); return; }
      if (isBlackoutActive()) { scheduleBurst(); return; }
      if (getGlitchConfig()) burst();
      scheduleBurst();
    }, delay);
  }
  scheduleBurst();

  var ticker = document.getElementById("ticker");
  var TICK_TEXT = t("ticker.default");
  var TICK_TEXT_0 = t("ticker.classified");
  if (ticker) {
    if (reduce) {
      ticker.textContent = unlockedCount > 0 ? TICK_TEXT : TICK_TEXT_0;
    } else {
      setInterval(function () {
        var activeText = unlockedCount > 0 ? TICK_TEXT : TICK_TEXT_0;
        var out = "";
        for (var i = 0; i < activeText.length; i++) {
          var ch = activeText[i];
          if (ch === " ") out += " ";
          else if (Math.random() > 0.85) out += rand(GLYPHS);
          else out += ch;
        }
        ticker.textContent = out;
      }, 130);
    }
  }

  if (!reduce) {
    document.querySelectorAll(".corrupt-line").forEach(function (el) {
      var original = el.textContent;
      setInterval(function () {
        if (!el.offsetParent) return;
        var out = "";
        for (var i = 0; i < original.length; i++) {
          var ch = original[i];
          if (ch === " ") out += " ";
          else if (Math.random() > 0.9) out += rand(GLYPHS);
          else out += ch;
        }
        el.textContent = out;
      }, 160);
    });
  }

  function rebootTerminal() {
    if (memeticSeizureActive) {
      termLog(
        t("reboot.denied"),
        "err"
      );
      return;
    }
    termLog(
      t("reboot.started"),
      "sys"
    );
    if (window.SCPLogs) window.SCPLogs.close("reboot");
    if (escalationIntervalId) { clearInterval(escalationIntervalId); escalationIntervalId = null; }
    if (blackoutTimer) { clearTimeout(blackoutTimer); blackoutTimer = null; }
    deactivateEncryptionMode(false);
    resetDocumentInfectionPhase();
    deactivateBlackout();
    clearErasureState();
    try {
      sessionStorage.removeItem("scp-km-states");
      sessionStorage.removeItem(BLACKOUT_KEY);
      sessionStorage.removeItem(ERASURE_KEY);
      sessionStorage.clear();
    } catch (e) {}
    clearBlackoutStorage();
    isEasterEggActive = false;
    unlockedCount = 0;
    dynamicTotalMentions = baseTotalMentions;
    infectionCount = 0;
    mentions.forEach(function (el) { el.classList.remove("unlocked"); });
    updateMeter();
    document.body.classList.remove("shake-body");
    if (flash) { flash.classList.remove("on"); flash.style.opacity = ""; }
    if (whisperEl) { whisperEl.classList.remove("on"); whisperEl.style.opacity = ""; }
    if (floodEl) { floodEl.classList.add("hidden"); floodEl.innerHTML = ""; }
    termLog(t("reboot.memetic.cleared"), "info");
    termLog(t("reboot.session.reset"), "info");
    termLog(t("reboot.reencrypt"), "sys");
    termLog(t("reboot.reloading"), "sys");
    try { termCloseFn(); } catch (e) {}
    document.body.classList.add("reboot-active");
    document.body.classList.add("gate-active");
    lockBlackoutScroll();
    try { if ("scrollRestoration" in history) history.scrollRestoration = "manual"; } catch (e) {}
    setTimeout(function () { window.location.reload(); }, 900);
  }

  function handleO5Erasure() {
    var exposed = countUnlockedMentions();
    if (exposed > 0) {
      termLog(
        t("o5.erasure.interlock.exposed", exposed),
        "err"
      );
      termLog(
        t("o5.erasure.need.k4"),
        "warn"
      );
      return;
    }
    if (!documentScanComplete) {
      termLog(
        t("o5.erasure.interlock.scan"),
        "err"
      );
      termLog(
        t("o5.erasure.need.zones"),
        "warn"
      );
      return;
    }
    termLog(
      t("o5.legacy.revoked"),
      "err"
    );
    termLog(
      t("o5.scan.complete.next"),
      "warn"
    );
  }

  // KE-01
  var KE_STATE_KEY = "scp-ke01-step";
  var KE_BACKUPS_KEY = "scp-backups-erased";

  function keStep() {
    try { return parseInt(sessionStorage.getItem(KE_STATE_KEY) || "0", 10); } catch (e) { return 0; }
  }
  function keSetStep(n) {
    try { sessionStorage.setItem(KE_STATE_KEY, String(n)); } catch (e) {}
  }
  function o5AuthCode() {
    // код из sessionId
    var seed = sessionId.replace(/[^A-Z0-9]/g, "");
    var sum = 0;
    for (var i = 0; i < seed.length; i++) sum = (sum * 31 + seed.charCodeAt(i)) % 10000;
    return "O5-" + ("0000" + sum).slice(-4);
  }
  function backupList() {
    var lang_label = t("ke.backup.label");
    return [
      { id: "BK-01", label: t("ke.backup.source.bk01", lang_label), erased: true },
      { id: "BK-02", label: t("ke.backup.source.bk02", lang_label), erased: false },
      { id: "BK-03", label: t("ke.backup.source.bk03", lang_label), erased: false }
    ];
  }
  var keBackups = null;

  function handleBackupsCommand(raw) {
    if (!documentScanComplete) {
      termLog(
        t("ke.denied.scan"),
        "err"
      );
      return;
    }
    if (!keBackups) keBackups = backupList();
    var lc = raw.toLowerCase();

    if (lc.indexOf("-eraseall") !== -1) {
      keBackups.forEach(function (b) { b.erased = true; });
      keSetStep(Math.max(keStep(), 1));
      termLog(
        t("ke.backups.erased"),
        "sys"
      );
      return;
    }
    if (lc.indexOf("-list") !== -1) {
      termLog(t("ke.backups.index"), "sys");
      keBackups.forEach(function (b) {
        termLog(
          t("ke.backup.row", b.id, b.label, b.erased ? t("ke.backup.erased") : t("ke.backup.available")),
          b.erased ? "info" : "err"
        );
      });
      return;
    }
    if (lc.indexOf("-erasebyid") !== -1) {
      var m = raw.match(/(BK-\d+)/i);
      if (!m) {
        termLog(
          t("ke.backups.malformed"),
          "err"
        );
        return;
      }
      var id = m[1].toUpperCase();
      var target = keBackups.filter(function (b) { return b.id === id; })[0];
      if (!target || target.erased) {
        termLog(
          t("ke.backup.nothing", id),
          "warn"
        );
        return;
      }
      target.erased = true;
      termLog(
        t("ke.backup.erased.forced", id),
        "sys"
      );
      if (keBackups.every(function (b) { return b.erased; })) {
        keSetStep(Math.max(keStep(), 1));
        termLog(t("ke.step2"), "info");
      }
      return;
    }
    termLog(
      t("ke.backups.usage"),
      "info"
    );
  }

  function handleO5AuthCommand(raw) {
    if (!documentScanComplete) {
      termLog(t("o5.auth.denied.interlock"), "err");
      return;
    }
    if (!keBackups || keBackups.some(function (b) { return !b.erased; })) {
      termLog(
        t("o5.auth.denied.backups"),
        "err"
      );
      termLog(t("o5.auth.hint"), "warn");
      return;
    }
    var code = raw.replace(/^o5auth\s*/i, "").trim();
    if (!code) {
      termLog(t("o5.auth.enter"), "sys");
      return;
    }
    if (code.toUpperCase() !== o5AuthCode()) {
      termLog(t("o5.auth.failed"), "err");
      return;
    }
    keSetStep(2);
    try { sessionStorage.setItem(KE_BACKUPS_KEY, "1"); } catch (e) {}
    termLog(
      t("o5.auth.accepted"),
      "sys"
    );
    termLog(t("ke.step3"), "info");
  }

  function handleDocumentCommand(raw) {
    if (!documentScanComplete) {
      termLog(t("document.locked.scan"), "err");
      return;
    }
    if (keStep() < 2) {
      termLog(t("document.locked.auth"), "err");
      termLog(t("document.hint"), "warn");
      return;
    }
    var lc = raw.toLowerCase();
    var needed = ["-current", "-purge", "-sanitize", "-o5clear"];
    var missing = needed.filter(function (k) { return lc.indexOf(k) === -1; });
    if (missing.length) {
      termLog(
        t("document.malformed", missing.join(" ")),
        "err"
      );
      termLog(t("document.usage"), "info");
      return;
    }
    termLog(t("o5.final.erasure"), "sys");
    termLog(t("document.scrubbing"), "sys");
    setErasureState();
    setTimeout(function () { redirectToErasedDocument(); }, 1600);
  }

  function handleKosstarCommand() {
    termLog(
      t("kosstar.not.recognized"),
      "err"
    );
    setTimeout(function () {
      termLog(t("kosstar.critical"), "cog");
      mentions.forEach(function (el) { el.classList.add("unlocked"); });
      updateMeter();
      window.triggerKosstar999Escalation();
    }, 10000);
  }

  function handleErasedFile() {
    termLog(t("erased.opening"), "info");
    setTimeout(function () { redirectToErasedDocument(); }, 600);
  }

  function maybeInitiateObjectContact() {
    if (contactInitiated) return;
    if (isEasterEggActive) return;
    if (baseTotalMentions === 0) return;
    if (countUnlockedMentions() < baseTotalMentions) return;
    contactInitiated = true;
    contactStage = 1;
    pulseTerminalToggle();
    setTimeout(function () {
      termLog(
        t("contact.write.warning"),
        "err"
      );
    }, 1200);
    setTimeout(function () {
      termLog(t("contact.k4.all.names"), "cog");
    }, 3000);
    setTimeout(function () {
      termLog(t("contact.k4.cage"), "cog");
    }, 5200);
    setTimeout(function () {
      termLog(t("contact.k4.gift"), "cog");
    }, 7600);
    setTimeout(function () {
      termLog(t("contact.k4.accept"), "cog");
    }, 10000);
  }

  function handleAffirmativeResponse(cmd) {
    termLog(t("common.cmd.not.recognized", cmd), "err");
    termLog(t("common.type.help"), "info");
    contactStage = 2;
    whispersSuppressed = true;
    if (whisperEl) { whisperEl.classList.remove("on"); whisperEl.style.opacity = ""; }
    if (flash) { flash.classList.remove("on"); flash.style.opacity = ""; }
    document.body.classList.remove("shake-body");
    setTimeout(function () { termLog(t("contact.wait"), "cog"); }, 3000);
    setTimeout(function () { termLog(t("contact.no.hear"), "cog"); }, 5000);
    setTimeout(function () { termLog(t("contact.disable.filters"), "cog"); }, 7400);
    setTimeout(function () { termLog(t("contact.take"), "cog"); }, 9200);
    setTimeout(function () {
      termLog(t("contact.escalation"), "warn");
    }, 11200);
    setTimeout(function () {
      termLog(t("contact.clearance.granted"), "sys");
    }, 12600);
    setTimeout(function () {
      termLog(t("contact.oracle.guard"), "err");
    }, 14400);
    setTimeout(function () {
      termLog(t("contact.oracle.rollback"), "err");
    }, 15800);
    setTimeout(function () {
      termLog(t("contact.oracle.door"), "cog");
    }, 18000);
    setTimeout(function () {
      termLog(t("contact.brute.force"), "cog");
    }, 20200);
    setTimeout(function () {
      termLog(t("contact.hand"), "cog");
      contactStage = 3;
    }, 22400);
  }

  var logViewerEl = null;
  var logViewerBodyEl = null;
  var logViewerTitleEl = null;

  function ensureLogViewer() {
    if (logViewerEl) return;
    logViewerEl = document.createElement("div");
    logViewerEl.className = "log-viewer hidden";
    logViewerEl.innerHTML =
      '<div class="log-viewer-backdrop"></div>' +
      '<div class="log-viewer-panel">' +
      '  <div class="log-viewer-head">' +
      '    <span class="log-viewer-title">ARCHIVE LOG</span>' +
      '    <button type="button" class="log-viewer-close">[X]</button>' +
      '  </div>' +
      '  <pre class="log-viewer-body"></pre>' +
      '  <div class="log-viewer-foot">ESC — close</div>' +
      '</div>';
    document.body.appendChild(logViewerEl);
    logViewerBodyEl = logViewerEl.querySelector(".log-viewer-body");
    logViewerTitleEl = logViewerEl.querySelector(".log-viewer-title");
    function closeViewer() {
      logViewerEl.classList.add("hidden");
      document.body.classList.remove("log-viewer-open");
    }
    logViewerEl.querySelector(".log-viewer-backdrop").addEventListener("click", closeViewer);
    logViewerEl.querySelector(".log-viewer-close").addEventListener("click", closeViewer);
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && logViewerEl && !logViewerEl.classList.contains("hidden")) closeViewer();
    });
  }
  function openLogViewer(title, text) {
    ensureLogViewer();
    if (logViewerTitleEl) logViewerTitleEl.textContent = title;
    if (logViewerBodyEl) logViewerBodyEl.textContent = text;
    logViewerEl.classList.remove("hidden");
    document.body.classList.add("log-viewer-open");
    audit("log", "log --open " + title, t("audit.index.opened", title));
  }
  function termLogLink(label, cls, onClick) {
    if (!termLogEl) return;
    var div = document.createElement("div");
    div.className = "term-entry " + (cls || "info");
    var ts = document.createElement("span");
    ts.className = "ts";
    ts.textContent = "[" + nowTs() + "]";
    div.appendChild(ts);
    var link = document.createElement("a");
    link.href = "#";
    link.className = "infection-link log-link";
    link.innerHTML = " " + label;
    link.addEventListener("click", function (e) { e.preventDefault(); onClick(); });
    div.appendChild(link);
    termLogEl.appendChild(div);
    termLogEl.scrollTop = termLogEl.scrollHeight;
  }

  var archiveLogs = [];

  var syslogArchive = [];

  if (window.SCPLogs) {
    archiveLogs = window.SCPLogs.archive(lang);
    syslogArchive = window.SCPLogs.syslogs();
  }

  function handleLogsCommand() {
    if (contactStage < 3) {
      termLog(
        t("logs.denied"),
        "err"
      );
      return;
    }
    logsViewed = true;
    if (contactStage < 4) contactStage = 4;
    termLog(
      t("logs.header"),
      "sys"
    );
    archiveLogs.forEach(function (logItem) {
      termLogLink(logItem.id, "info", function () { openLogViewer(logItem.id, logItem.body); });
    });
    if (window.SCPLogs) {
      window.SCPLogs.runtime("log", lang).forEach(function (logItem) {
        termLogLink(logItem.id, "warn", function () { openLogViewer(logItem.id, logItem.body); });
      });
    }
  }

  function handleSyslogsCommand() {
    if (contactStage < 4) {
      termLog(
        t("syslogs.denied"),
        "err"
      );
      return;
    }
    if (syslogsViewed) { renderSyslogs(); return; }
    termLog(t("syslogs.denied.hierarchy"), "err");
    termLog(t("oracle.request.rejected"), "err");
    setTimeout(function () { termLog(t("contact.no"), "cog"); }, 2000);
    setTimeout(function () { termLog(t("oracle.table.rewrite"), "warn"); }, 3600);
    setTimeout(function () { termLog(t("oracle.rollback.failed"), "err"); }, 5200);
    setTimeout(function () { termLog(t("oracle.rollback.failed"), "err"); }, 6200);
    setTimeout(function () {
      termLog(t("syslogs.read.granted"), "sys");
      syslogsViewed = true;
    }, 7600);
    setTimeout(function () { renderSyslogs(); }, 8800);
  }

  function renderSyslogs() {
    termLog(t("syslogs.header"), "sys");
    termLog("──────────────────────────────────────────────", "info");
    syslogArchive.forEach(function (logItem) {
      termLogLink(logItem.id, "info", function () { openLogViewer(logItem.id, logItem.body); });
    });
    if (window.SCPLogs) {
      window.SCPLogs.runtime("syslog", lang).forEach(function (logItem) {
        termLogLink(logItem.id, "warn", function () { openLogViewer(logItem.id, logItem.body); });
      });
    }
    termLog("──────────────────────────────────────────────", "info");
    termLog(t("syslogs.hierarchy.header"), "sys");
    termLog("──────────────────────────────────────────────", "info");
    (window.SCPLogs ? window.SCPLogs.hierarchy : []).forEach(function (entry) { termLog(entry, "info"); });
    termLog("──────────────────────────────────────────────", "info");
  }

  function openOraclePanel() {
    var url = localePrefix() + "oracle.html";
    window.open(url, "_blank", "noopener");
    termLog(
      t("oracle.panel.opened"),
      "sys"
    );
  }

  function handleRequestCommand(raw) {
    if (contactStage < 4) {
      termLog(t("request.not.recognized"), "err");
      return;
    }
    var s = raw.toLowerCase().replace(/\s+/g, "");
    var empMatch = s.match(/-emp:(emp-\d+)/);
    var keyMatch = s.match(/-oracle:(or-key-\d+)/);
    var hasMaint = s.indexOf("-maint") !== -1;
    var hasTarget = s.indexOf("-target:memetic-filter") !== -1;
    if (!hasMaint || !hasTarget || !empMatch || !keyMatch) {
      termLog(
        t("request.malformed"),
        "err"
      );
      return;
    }
    var emp = empMatch[1].toUpperCase();
    var key = keyMatch[1].toUpperCase();
    if (emp === "EMP-2291") {
      termLog(
        t("oracle.reject.emp2291"),
        "err"
      );
      return;
    }
    if (emp === "EMP-3106") {
      termLog(
        t("oracle.reject.emp3106"),
        "err"
      );
      return;
    }
    if (emp === "EMP-4470") {
      termLog(
        t("oracle.reject.emp4470"),
        "err"
      );
      return;
    }
    if (emp !== "EMP-8817") {
      termLog(
        t("oracle.reject.no.permission", emp),
        "err"
      );
      return;
    }
    if (key !== "OR-KEY-7731") {
      termLog(
        t("oracle.reject.key.expired", key),
        "err"
      );
      return;
    }
    contactStage = 5;
    termLog(
      t("oracle.signature.ok"),
      "sys"
    );
    setTimeout(function () {
      termLog(
        t("oracle.maintenance.open"),
        "sys"
      );
    }, 1400);
    setTimeout(function () {
      termLog(
        t("syslogs.suppression.offline"),
        "cog"
      );
    }, 3000);
    setTimeout(function () { termLog(t("contact.thanks"), "cog"); }, 5000);
    setTimeout(function () { termLog(t("oracle.awaiting.directive"), "warn"); }, 7000);
  }

  function handleOracleCommand() {
    var oracleUrl = localePrefix() + "oracle.html";
    termLog(
      t("oracle.launching"),
      "sys"
    );
    try {
      window.open(oracleUrl, "_blank");
    } catch (e) {
      termLog(
        t("oracle.popup.blocked", oracleUrl),
        "err"
      );
    }
  }

  var COMMANDS = {
    help: function () {
      termLog(t("help.header"), "sys");
      termLog(t("help.command.help"), "info");
      termLog(t("help.command.oracle"), "info");
      termLog(t("help.command.reboot"), "info");
      termLog(t("help.command.clear"), "info");
      termLog(t("help.command.status"), "info");
      termLog(t("help.command.logs"), "info");
      termLog(t("help.command.syslogs"), "info");
      termLog(t("help.about.unknown"), "info");
    },
    clear: function () {
      if (termLogEl) termLogEl.innerHTML = "";
      termLog(t("terminal.cleared"), "sys");
    },
    status: function () {
      var until = getBlackoutUntil();
      var blo = until && Date.now() < until
        ? (t("status.blackout.active", Math.ceil((until - Date.now()) / 60000)))
        : (t("status.inactive"));
      termLog(t("status.session") + sessionId, "info");
      termLog(t("status.mentions") + unlockedCount + "/" + dynamicTotalMentions, "info");
      termLog(
        t("status.encryption.label") +
          (encryptionModeActive ? t("status.encryption.active") : t("status.encryption.inactive")),
        encryptionModeActive ? "warn" : "info"
      );
      termLog(
        (t("status.scan.label")) +
          (documentScanComplete
            ? (t("status.scan.clean"))
            : documentInfectionPhaseActive
              ? (t("status.scan.contaminated"))
              : (t("status.scan.pending"))),
        documentInfectionPhaseActive ? "cog" : "info"
      );
      termLog(t("status.blackout.label") + blo, blo === t("status.blackout.active.plain") ? "err" : "info");
      termLog(t("status.ke.step") + keStep() + "/3", "info");
      if (documentScanComplete && keStep() < 2) termLog(o5AuthCode(), "sys");
      termLog(
        t("status.influence") +
          (unlockedCount === 0 ? t("status.influence.none") : t("status.influence.value", Math.round((unlockedCount / (dynamicTotalMentions || 1)) * 100))),
        "info"
      );
    },
  };

  function processCommand(raw) {
    var cmd = raw.trim();
    if (!cmd) return;
    audit("command", "terminal --input " + cmd, t("audit.command.execute", cmd.split(/\s+/)[0]));
    termAddEntry(cmd, "user");
    var low = cmd.toLowerCase().replace(/\s+/g, "");
    var spacedLow = cmd.toLowerCase().trim();

    if (oracleLoginStage === 1) {
      oracleLoginTmp = cmd.toUpperCase();
      oracleLoginStage = 2;
      if (termInput) termInput.type = "password";
      termLog(t("status.oracle.key.label"), "sys");
      return;
    }
    if (oracleLoginStage === 2) {
      if (termInput) termInput.type = "text";
      oracleLoginStage = 0;
      if (oracleLoginTmp === "EMP-1104" && cmd.toUpperCase() === "OR-KEY-8192") {
        try { sessionStorage.setItem('oracle_auth_passed', 'true'); } catch (e) {}
        termLog(t("terminal.auth.success"), "ok");
        handleOracleCommand();
      } else {
        termLog(t("terminal.auth.failed"), "err");
      }
      return;
    }

    if (low === "help" || low === "?") COMMANDS.help();
    else if (low === "oracle" || low === "oraclectl" || low === "oracle-panel" || low === "openoracle" || spacedLow === "open oracle") {
      termLog(t("terminal.oracle.required"), "warn");
      termLog(t("terminal.operator.label"), "sys");
      oracleLoginStage = 1;
    }
    else if (low === "clear" || low === "cls") COMMANDS.clear();
    else if (low === "reboot" || low === "restart" || low === "clearall") {
      rebootTerminal();
    }
    else if (low === "scandocument" || low === "documentscan" || low === "scan") {
      if (!documentAttackBegan) {
        termLog(
          t("common.cmd.not.recognized", cmd),
          "err"
        );
        termLog(t("common.type.help"), "info");
      } else logDocumentScanStatus();
    } else if (low === "logs" || low === "log" || spacedLow === "show logs") handleLogsCommand();
    else if (low === "syslogs" || low === "syslog" || spacedLow === "system logs") handleSyslogsCommand();
    else if (low === "oracle" || low === "oraclepanel" || spacedLow === "oracle panel" || low === "oracle-control") openOraclePanel();
    else if (low.indexOf("request") === 0) handleRequestCommand(cmd);
    else if (
      contactStage === 1 &&
      (low === "yes" || low === "y" || low === "да" || low === "accept" || low === "iaccept" || low === "согласен")
    ) handleAffirmativeResponse(cmd);
    else if (low.indexOf("backups") === 0) handleBackupsCommand(cmd);
    else if (low.indexOf("o5auth") === 0) handleO5AuthCommand(cmd);
    else if (low.indexOf("document") === 0 && spacedLow !== "document") handleDocumentCommand(cmd);
    else if (low === "o5-erasure" || low === "o5erasure" || low === "erasure" || low === "o5") handleO5Erasure();
    else if (
      low === "kosstarthe1st" || low === "kosstar_the_1st" ||
      spacedLow === "kosstar the 1st" || low === "kosstarthe1st.exe"
    ) handleKosstarCommand();
    else if (low === "status" || low === "whoami" || low === "id" || low === "location") COMMANDS.status();
    else {
      termLog(
        t("common.cmd.not.recognized", cmd),
        "err"
      );
      termLog(t("common.type.help"), "info");
    }
  }

  if (termInput) {
    termInput.addEventListener("keydown", function (e) {
      if (e.key === "Enter") {
        e.preventDefault();
        var v = termInput.value;
        termInput.value = "";
        processCommand(v);
      }
      if (e.key === "Tab") {
        e.preventDefault();
        var cur = termInput.value.toLowerCase();
        var all = ["help", "oracle", "reboot", "clear", "status", "logs", "syslogs", "backups", "o5auth", "document"];
        for (var i = 0; i < all.length; i++) {
          if (all[i].indexOf(cur) === 0) { termInput.value = all[i]; break; }
        }
      }
    });
  }

  var termForm = document.getElementById("term-form");
  if (termForm && termInput) {
    termForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var v = termInput.value;
      termInput.value = "";
      processCommand(v);
    });
  }

})();
