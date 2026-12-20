// ============================================================================
// XP → Level enforcement. When the Experience field reaches a level threshold
// above your current level, a blocking prompt makes you level up (one level at a
// time, through the normal Level Up flow), and it re-checks after each level.
//   • Shows "next level at N XP" under the Experience field
//   • Prompt reappears on load / XP change until you level up
//   • Small "My DM says not yet" snooze lasts until the page is reloaded
// ============================================================================
(function(){
  const XP = [0,300,900,2700,6500,14000,23000,34000,48000,64000,85000,100000,120000,140000,165000,195000,225000,265000,305000,355000];
  const $ = id => document.getElementById(id);
  let snoozed = false;

  const xpVal = () => { const el = document.querySelector('[name="xp"]'); const n = parseInt(((el && el.value) || '').replace(/[,\s.]/g,''), 10); return isNaN(n) ? 0 : n; };
  const levelForXp = x => { let l = 1; for(let i=0;i<XP.length;i++) if(x >= XP[i]) l = i+1; return l; };
  const lastConfirmed = () => parseInt((document.querySelector('[name="lastConfirmedLevel"]')||{}).value, 10) || 0;
  const curLevel = () => (typeof ACTIVE !== 'undefined' && ACTIVE.level) || 0;
  const hasChar = () => typeof ACTIVE !== 'undefined' && ACTIVE.cls;

  const css = document.createElement('style');
  css.textContent = `#xpNote{display:block; font-size:10.5px; color:var(--ink-soft); margin-top:2px;} #xpNote.ready{color:var(--burgundy); font-weight:700;}
    #xpForceOverlay{z-index:350;}`;
  document.head.appendChild(css);

  function close(){ const o = $('xpForceOverlay'); if(o) o.remove(); }

  function note(){
    const el = document.querySelector('[name="xp"]'); if(!el) return;
    let n = $('xpNote'); if(!n){ n = document.createElement('span'); n.id = 'xpNote'; el.insertAdjacentElement('afterend', n); }
    const x = xpVal(), L = levelForXp(x), cur = curLevel();
    if(!hasChar()){ n.textContent = ''; return; }
    if(cur && L > cur){ n.className = 'ready'; n.textContent = `Enough XP for level ${L}!`; }
    else if(cur >= 20){ n.className = ''; n.textContent = 'Max level'; }
    else { n.className = ''; const need = XP[(cur||1)]; n.textContent = `Level ${(cur||1)+1} at ${need.toLocaleString()} XP (${Math.max(0, need - x).toLocaleString()} to go)`; }
  }

  function check(){
    note();
    if(!hasChar() || snoozed) return;
    const L = levelForXp(xpVal()), cur = curLevel();
    if(L <= cur || cur >= 20) { close(); return; }
    // an unfinished level-up/setup is handled by the Level-Up Guide first
    if(lastConfirmed() > 0 && cur > lastConfirmed()) return;
    if(lastConfirmed() === 0) return;           // brand-new character still in setup
    if($('xpForceOverlay')) { const b = $('xpForceOverlay').querySelector('[data-xp-lvl]'); if(b) b.textContent = `${cur+1}`; return; }
    const o = document.createElement('div');
    o.id = 'xpForceOverlay'; o.className = 'spell-modal-overlay';
    o.innerHTML = `<div class="spell-modal-box">
      <div class="spell-modal-kicker">Experience</div>
      <h3>🎉 You have enough XP for level ${L}!</h3>
      <div class="spell-modal-body" style="line-height:1.5;">
        You're level ${cur} with <b>${xpVal().toLocaleString()} XP</b> — level ${L} needs ${XP[L-1].toLocaleString()}.
        ${L - cur > 1 ? `<br>You'll level up <b>${L - cur} times</b>, one level at a time.` : ''}
        <br>Leveling up adds your new features, hit points and spell slots to the sheet.</div>
      <div style="display:flex; gap:8px; justify-content:space-between; align-items:center; margin-top:14px; flex-wrap:wrap;">
        <a href="#" id="xpSnooze" style="font-size:12px; color:var(--ink-soft);">My DM says not yet</a>
        <button type="button" class="btn" id="xpGo">⬆ Level up to <span data-xp-lvl>${cur+1}</span></button>
      </div></div>`;
    document.body.appendChild(o);
    $('xpGo').onclick = ()=>{ close(); const b = $('btnLevelUp'); if(b) b.click(); };
    $('xpSnooze').onclick = e=>{ e.preventDefault(); snoozed = true; close(); };
  }

  function init(){
    const xp = document.querySelector('[name="xp"]');
    if(xp){ xp.addEventListener('change', ()=>{ snoozed = false; check(); }); xp.addEventListener('input', note); }
    ['btnApplyBuild','btnConfirmChoices'].forEach(id=>{ const b = $(id); if(b) b.addEventListener('click', ()=> setTimeout(check, 500)); });
    const cc = $('btnConfirmChoices'); if(cc) cc.addEventListener('click', ()=> setTimeout(check, 900));
    const fi = $('fileInput'); if(fi) fi.addEventListener('change', ()=> setTimeout(()=>{ snoozed = false; check(); }, 1200));
    setTimeout(check, 1500);     // autosave restore on page load (after the Level-Up Guide has had its turn)
    setInterval(note, 4000);
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
