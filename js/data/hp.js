// ============================================================================
// HP tools + conditions + concentration — a panel under the HP boxes:
//   • Damage / Heal buttons (temp HP absorbs damage first; HP can't go below 0
//     or above max), with a death-save prompt at 0 HP
//   • Concentration toggle — taking damage shows the Con save DC to beat
//   • Condition chips (tap to toggle; 5e conditions + Exhaustion level)
//   • Long Rest restores HP, clears temp HP/death saves, and lowers Exhaustion by 1
// Persists via hidden #hpToolsField (generic save/load + auto-save).
// Self-contained: doesn't touch js/app.js.
// ============================================================================
(function(){
  const CONDITIONS = {
    Blinded:"Can't see; auto-fail sight checks. Attacks against you have advantage; your attacks have disadvantage.",
    Charmed:"Can't attack the charmer or target them with harmful effects. The charmer has advantage on social checks against you.",
    Deafened:"Can't hear; auto-fail hearing checks.",
    Frightened:"Disadvantage on checks and attacks while the source is in line of sight. Can't willingly move closer to it.",
    Grappled:"Speed is 0. Ends if the grappler is incapacitated or you're moved out of reach.",
    Incapacitated:"Can't take actions or reactions.",
    Invisible:"Can't be seen without magic. Attacks against you have disadvantage; yours have advantage.",
    Paralyzed:"Incapacitated, can't move or speak. Auto-fail Str/Dex saves. Attacks have advantage; melee hits within 5 ft are crits.",
    Petrified:"Turned to stone: incapacitated, unaware, resistance to all damage, immune to poison and disease.",
    Poisoned:"Disadvantage on attack rolls and ability checks.",
    Prone:"Can only crawl. Disadvantage on your attacks. Melee attacks against you have advantage; ranged have disadvantage.",
    Restrained:"Speed 0. Attacks against you have advantage; yours have disadvantage. Disadvantage on Dex saves.",
    Stunned:"Incapacitated, can't move, speaks falteringly. Auto-fail Str/Dex saves. Attacks against you have advantage.",
    Unconscious:"Incapacitated, can't move or speak, unaware. Drop what you hold and fall prone. Auto-fail Str/Dex saves. Melee hits within 5 ft are crits."
  };
  const EXHAUSTION = ["","Disadvantage on ability checks.","Speed halved.","Disadvantage on attacks and saving throws.","Hit point maximum halved.","Speed reduced to 0.","Death."];
  let state = { conds:[], exh:0, conc:false };

  const $ = id => document.getElementById(id);
  const q = n => document.querySelector(`[name="${n}"]`);
  const num = v => { const n = parseInt(String(v).replace(/[^\d-]/g,''),10); return isNaN(n) ? 0 : n; };
  const toast = (m,v)=>{ if(typeof showToast === 'function') showToast(m, v); };
  const field = () => $('hpToolsField');
  function persist(){ const f = field(); if(f) f.value = JSON.stringify(state); }
  function load(){
    try { const s = JSON.parse((field()||{}).value || ''); state = { conds:Array.isArray(s.conds)?s.conds:[], exh:num(s.exh), conc:!!s.conc }; }
    catch(e){ state = { conds:[], exh:0, conc:false }; }
  }
  function fire(el){ el.dispatchEvent(new Event('input', {bubbles:true})); }
  function setVal(name, v){ const el = q(name); if(el){ el.value = v; fire(el); } }

  const css = document.createElement('style');
  css.textContent = `
    .hp-tools{background:var(--parchment); border:1px solid var(--line); border-radius:5px; padding:10px 12px; margin-bottom:12px;}
    .hp-tools .row{display:flex; flex-wrap:wrap; gap:6px; align-items:center; margin-bottom:8px;}
    .hp-tools input[type=number]{width:84px;}
    .hp-bar{height:10px; background:var(--track); border-radius:6px; overflow:hidden; margin-bottom:8px;}
    .hp-bar>div{height:100%; background:#6b8f3c; transition:width .2s;}
    .hp-bar.mid>div{background:#d09a22;} .hp-bar.low>div{background:var(--burgundy);}
    .hp-note{font-size:12.5px; padding:6px 9px; border-radius:6px; margin-bottom:8px; background:var(--highlight); border:1px solid var(--gold);}
    .hp-note.bad{background:var(--bad-bg); border-color:var(--burgundy);}
    .chips{display:flex; flex-wrap:wrap; gap:5px;}
    .chip{border:1px solid var(--line); background:var(--surface); color:var(--ink); border-radius:14px; padding:3px 10px; font-size:12px; cursor:pointer; font-family:'EB Garamond',serif;}
    .chip.on{background:var(--burgundy); color:#f1e6ce; border-color:var(--burgundy);}
    .hp-tools .lbl{font-family:'Cinzel',serif; font-size:10.5px; text-transform:uppercase; color:var(--ink-soft); margin:6px 0 4px;}
    .hp-tools .desc{font-size:12px; color:var(--ink-soft); margin-top:6px; min-height:16px;}
  `;
  document.head.appendChild(css);

  function build(){
    const anchor = document.querySelector('.deathsaves'); if(!anchor || $('hpTools')) return;
    const box = document.createElement('div'); box.id = 'hpTools'; box.className = 'hp-tools';
    box.innerHTML = `
      <div class="hp-bar" id="hpBar"><div></div></div>
      <div id="hpNotes"></div>
      <div class="row">
        <input type="number" id="hpAmt" class="plain-input" min="0" placeholder="Amount">
        <button type="button" class="btn small" id="hpDmg">⚔ Damage</button>
        <button type="button" class="btn small secondary" id="hpHeal">💚 Heal</button>
        <button type="button" class="btn small secondary" id="hpTemp">🛡 Add temp HP</button>
      </div>
      <div class="row"><label style="font-size:13px;"><input type="checkbox" id="hpConc"> 🧠 Concentrating</label></div>
      <div class="lbl">Conditions <span style="text-transform:none; letter-spacing:normal;">(tap to toggle, hold for rules)</span></div>
      <div class="chips" id="hpChips"></div>
      <div class="row" style="margin-top:8px;"><span style="font-size:13px;">Exhaustion</span>
        <button type="button" class="btn small secondary" id="exhDown">−</button><b id="exhVal">0</b>
        <button type="button" class="btn small secondary" id="exhUp">+</button></div>
      <div class="desc" id="hpDesc"></div>`;
    anchor.parentNode.insertBefore(box, anchor.nextSibling);

    $('hpDmg').addEventListener('click', ()=> apply('dmg'));
    $('hpHeal').addEventListener('click', ()=> apply('heal'));
    $('hpTemp').addEventListener('click', ()=> apply('temp'));
    $('hpAmt').addEventListener('keydown', e=>{ if(e.key === 'Enter') apply('dmg'); });
    $('hpConc').addEventListener('change', e=>{ state.conc = e.target.checked; persist(); render(); });
    $('exhDown').addEventListener('click', ()=>{ state.exh = Math.max(0, state.exh-1); persist(); render(); });
    $('exhUp').addEventListener('click', ()=>{ state.exh = Math.min(6, state.exh+1); persist(); render(); if(state.exh === 6) toast('Exhaustion 6 — your character dies.', 'warn'); });
    $('hpChips').addEventListener('click', e=>{
      const c = e.target.closest('.chip'); if(!c) return;
      const n = c.dataset.c;
      state.conds = state.conds.includes(n) ? state.conds.filter(x=>x!==n) : state.conds.concat(n);
      $('hpDesc').textContent = state.conds.includes(n) ? `${n}: ${CONDITIONS[n]}` : '';
      persist(); render();
    });
    ['hpMax','hpCurrent','hpTemp'].forEach(n=>{ const el = q(n); if(el) el.addEventListener('input', renderBar); });
  }

  function apply(kind){
    const amt = Math.abs(num($('hpAmt').value));
    if(!amt){ toast('Enter an amount first.', 'warn'); return; }
    const max = num((q('hpMax')||{}).value), cur = num((q('hpCurrent')||{}).value), temp = num((q('hpTemp')||{}).value);
    if(kind === 'temp'){ setVal('hpTemp', Math.max(temp, amt)); toast(`Temp HP: ${Math.max(temp, amt)} (they don't stack — the higher value stays).`); }
    else if(kind === 'heal'){
      const to = max ? Math.min(max, cur + amt) : cur + amt;
      setVal('hpCurrent', to);
      if(cur <= 0 && to > 0){ ['ds_s1','ds_s2','ds_s3','ds_f1','ds_f2','ds_f3'].forEach(n=>{ const c = q(n); if(c && c.checked){ c.checked = false; fire(c); } }); state.conds = state.conds.filter(x=>x!=='Unconscious'); persist(); }
      toast(`Healed ${to - cur} HP.`);
    } else {
      let left = amt, newTemp = temp;
      if(temp > 0){ const a = Math.min(temp, left); newTemp = temp - a; left -= a; setVal('hpTemp', newTemp || ''); }
      const to = Math.max(0, cur - left);
      setVal('hpCurrent', to);
      let msg = `Took ${amt} damage` + (temp ? ` (${amt-left} absorbed by temp HP)` : '') + '.';
      if(to === 0 && cur > 0){
        msg += left - cur >= max && max ? ' Massive damage — instant death if the leftover ≥ max HP!' : ' Dropped to 0 — unconscious; make death saves.';
        if(!state.conds.includes('Unconscious')){ state.conds.push('Unconscious'); }
        state.conc = false;
      } else if(left > 0 && state.conc){
        const dc = Math.max(10, Math.floor(left/2));
        msg += ` 🧠 Concentration check: Con save DC ${dc}.`;
        setConcNote(dc);
      }
      persist(); toast(msg, to === 0 ? 'warn' : undefined);
    }
    $('hpAmt').value = '';
    render();
  }
  let concDC = 0;
  function setConcNote(dc){ concDC = dc; }

  function renderBar(){
    const bar = $('hpBar'); if(!bar) return;
    const max = num((q('hpMax')||{}).value), cur = num((q('hpCurrent')||{}).value);
    const pct = max > 0 ? Math.max(0, Math.min(100, cur/max*100)) : 0;
    bar.className = 'hp-bar' + (pct <= 25 ? ' low' : pct <= 60 ? ' mid' : '');
    bar.firstElementChild.style.width = pct + '%';
    const notes = $('hpNotes'); let h = '';
    if(max > 0 && cur <= 0) h += `<div class="hp-note bad">💀 At 0 HP — make a death save each turn (tick successes/failures below). Damage while down = 1 failure; a crit = 2.</div>`;
    if(concDC && state.conc) h += `<div class="hp-note">🧠 Last hit: concentration save DC <b>${concDC}</b> (Con save).</div>`;
    if(state.exh >= 4 && state.exh < 6) h += `<div class="hp-note bad">Exhaustion ${state.exh}: your HP maximum is halved (${Math.floor(max/2)}).</div>`;
    notes.innerHTML = h;
  }

  function render(){
    const chips = $('hpChips'); if(!chips) return;
    chips.innerHTML = Object.keys(CONDITIONS).map(n=>`<button type="button" class="chip ${state.conds.includes(n)?'on':''}" data-c="${n}" title="${CONDITIONS[n].replace(/"/g,'&quot;')}">${n}</button>`).join('');
    $('exhVal').textContent = state.exh;
    if(state.exh) $('hpDesc').textContent = `Exhaustion ${state.exh}: ` + EXHAUSTION.slice(1, state.exh+1).join(' ');
    $('hpConc').checked = state.conc;
    if(!state.conc) concDC = 0;
    renderBar();
  }

  function longRest(){
    const max = num((q('hpMax')||{}).value);
    if(max > 0) setVal('hpCurrent', max);
    setVal('hpTemp', '');
    ['ds_s1','ds_s2','ds_s3','ds_f1','ds_f2','ds_f3'].forEach(n=>{ const c = q(n); if(c && c.checked){ c.checked = false; fire(c); } });
    state.conds = state.conds.filter(x=>x!=='Unconscious'); state.conc = false;
    if(state.exh > 0) state.exh--;
    persist(); render();
  }

  function init(){
    build(); load(); render();
    const lr = $('btnLongRest'); if(lr) lr.addEventListener('click', ()=> setTimeout(longRest, 0));
    const fi = $('fileInput'); if(fi) fi.addEventListener('change', ()=> setTimeout(()=>{ load(); render(); }, 400));
    const nb = $('btnNew'); if(nb) nb.addEventListener('click', ()=>{
      const n = q('charName'); if(n && n.value === ''){ state = { conds:[], exh:0, conc:false }; persist(); render(); }
    });
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
