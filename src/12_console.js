/* ============================================================================
 * 12 — KONSOL: oyun içinde T tuşuyla açılan komut paneli. Panel açıkken oyun
 * duraklatılır; DOM girişi klavye ve telefon klavyesiyle çalışır.
 * Komutlar: "ekle 100" (ya da "add 100") cüzdana 100 yaprak ekler; ESC kapatır.
 * ========================================================================== */
const ConsoleUI = (() => {
  const S = STRINGS;
  const overlay = document.getElementById('overlay');
  let root = null, inputEl = null, msgEl = null;
  let open = false, pausedByConsole = false;

  function build() {
    if (root) return;
    root = document.createElement('div');
    root.className = 'kt-console';
    root.setAttribute('aria-hidden', 'true');
    const title = document.createElement('div');
    title.className = 'kt-console-title';
    title.textContent = '> ' + S.consoleTitle + '  (' + S.consoleHint + ')';
    inputEl = document.createElement('input');
    inputEl.className = 'kt-console-input';
    inputEl.type = 'text';
    inputEl.autocomplete = 'off';
    inputEl.autocapitalize = 'off';
    inputEl.spellcheck = false;
    inputEl.setAttribute('aria-label', S.consoleTitle);
    inputEl.placeholder = 'ekle 100';
    msgEl = document.createElement('div');
    msgEl.className = 'kt-console-msg';
    root.appendChild(title);
    root.appendChild(inputEl);
    root.appendChild(msgEl);
    overlay.appendChild(root);
    root.addEventListener('pointerdown', (e) => e.stopPropagation());
    inputEl.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter') {
        e.preventDefault();
        const text = inputEl.value;
        inputEl.value = '';
        runCommand(text);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        close(true);
      }
    });
  }

  function setMsg(text, cls) {
    if (!msgEl) return;
    msgEl.textContent = text || '';
    msgEl.className = 'kt-console-msg' + (cls ? ' ' + cls : '');
  }

  /** Komutu çalıştırır; panelde sonuç mesajı gösterir. */
  function runCommand(raw) {
    const text = String(raw || '').trim();
    if (!text) return false;
    const parts = text.split(/\s+/);
    const cmd = parts[0].toLowerCase();
    if (cmd === 'ekle' || cmd === 'add') {
      const n = parseLocaleNumber(parts[1]);
      if (n === null || !(n > 0)) { setMsg(S.consoleUsage, 'err'); AudioSys.sfx('error'); return false; }
      const amount = Math.min(1000000, Math.floor(n));
      const total = State.addLeaves(amount);
      setMsg(S.consoleAdded.replace('{n}', fmtInt(amount)).replace('{total}', fmtInt(total)), 'ok');
      AudioSys.sfx('leaf');
      return true;
    }
    if (cmd === 'kapat' || cmd === 'exit' || cmd === 'quit') { close(true); return true; }
    if (cmd === 'yardim' || cmd === 'yardım' || cmd === 'help') { setMsg(S.consoleUsage, ''); return true; }
    setMsg(S.consoleUnknown, 'err');
    AudioSys.sfx('error');
    return false;
  }

  function show() {
    if (open) return;
    if (UI.screen !== 'game' || !Game.run) return;
    build();
    open = true;
    pausedByConsole = false;
    if (Game.run.phase === 'running') {
      pausedByConsole = Game.pause();
      Input.resetPresses();
    }
    root.style.display = 'block';
    root.setAttribute('aria-hidden', 'false');
    setMsg('', '');
    inputEl.value = '';
    try { inputEl.focus({ preventScroll: true }); } catch (e) { inputEl.focus(); }
  }

  /** Paneli kapatır; resume=true ise yalnız konsolun duraklattığı oyunu sürdürür. */
  function close(resume) {
    if (!open) return;
    open = false;
    if (root) { root.style.display = 'none'; root.setAttribute('aria-hidden', 'true'); }
    if (inputEl) { inputEl.blur(); inputEl.value = ''; }
    if (resume !== false && pausedByConsole && UI.screen === 'game' && Game.run && Game.run.phase === 'paused') Game.resume();
    pausedByConsole = false;
  }
  function toggle() { if (open) close(true); else show(); }

  // T: oyun içinde konsolu aç/kapat. Yakalama aşamasında dinlenir ki tuş oyuna
  // (gaz/fren/turbo) gitmesin.
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    if (open) {
      if (e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); close(true); }
      return;
    }
    if (e.code !== 'KeyT' || UI.screen !== 'game' || !Game.run) return;
    const t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
    e.preventDefault();
    e.stopPropagation();
    show();
  }, true);

  return { show, close, toggle, runCommand, get open() { return open; } };
})();
