// ============================================================================
// Session Tracker — for characters in play (not creation):
//   • Turn tracker: Action / Bonus / Reaction / Movement / Object, round counter, "New turn"
//   • Hit Dice: spend one to roll (die + Con mod) and heal; Long Rest regains half (min 1)
//   • Limited-use features (Channel Divinity, Second Wind, Rage, Warding Flare, Portent…)
//     auto-listed from your class / race / level, with Short / Long rest recharge
//   • Custom resources (potion charges, ki, bardic dice… anything) with their own recharge
// Persists via hidden #playToolsField (generic save/load + autosave).
// ============================================================================
(function(){
  const $ = id => document.getElementById(id);
  const q = n => document.querySelector('[name="'+n+'"]');
  const num = (v,d=0) => { const n = parseFloat(v); return isNaN(n) ? d : n; };
  const esc = s => String(s==null?'':s).replace(/[&<>"]/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const TURN = [['action','Action'],['bonus','Bonus'],['reaction','Reaction'],['move','Movement'],['object','Free object']];
  let st = { round:1, used:{}, hdSpent:0, res:{}, custom:[] };
  let hdMsg = '';

  function mod(a){ const el = document.querySelector('[data-mod="'+a+'"]'); const m = el && /-?\d+/.exec(el.textContent.replace('\u2212','-')); return m ? parseInt(m[0],10) : 0; }
  function pb(){ const v = (q('classLevel')||{}).value || ''; return (typeof profBonusFor === 'function') ? profBonusFor(v) : 2; }
  function feats(){ return ((q('features')||{}).value || ''); }

  // [id, name, max, rest]  rest: 'short' | 'long'
  function autoResources(){
    const A = (typeof ACTIVE !== 'undefined') ? ACTIVE : {}; const out = [];
    const cls = A.cls ? A.cls.name : ''; const race = A.race ? A.race.name : ''; const L = A.level || 1; const ft = feats();
    const add = (id,name,max,rest)=>{ if(max > 0) out.push([id,name,max,rest]); };
    if(cls === 'Cleric'){
      add('cd','Channel Divinity', L>=18?3:L>=6?2:L>=2?1:0, 'short');
      add('di','Divine Intervention', L>=10?1:0, 'long');
      if(/Warding Flare/.test(ft)) add('wf','Warding Flare', Math.max(1,mod('wis')), 'long');
      if(/War Priest/.test(ft)) add('wp','War Priest attack', Math.max(1,mod('wis')), 'long');
    }
    if(cls === 'Fighter'){
      add('sw','Second Wind', 1, 'short');
      add('as','Action Surge', L>=17?2:L>=2?1:0, 'short');
      add('in','Indomitable', L>=17?3:L>=13?2:L>=9?1:0, 'long');
    }
    if(cls === 'Barbarian'){
      add('rage','Rage', L>=17?6:L>=12?5:L>=6?4:L>=3?3:2, 'long');
    }
    if(cls === 'Rogue'){ add('sl','Stroke of Luck', L>=20?1:0, 'short'); }
    if(cls === 'Wizard'){
      add('ar','Arcane Recovery', 1, 'long');
      if(/Portent/.test(ft)) add('po','Portent dice', L>=14?3:2, 'long');
      if(/Overchannel/.test(ft) && L>=14) add('oc','Overchannel (free use)', 1, 'long');
    }
    if(cls === 'Artificer'){
      if(L>=7) add('fg','Flash of Genius', Math.max(1,mod('int')), 'long');
      add('mt','Magical Tinkering', Math.max(1,mod('int')), 'long');
    }
    if(race === 'Goliath') add('se',"Stone's Endurance", 1, 'short');
    if(race === 'Vampire') add('vb','Vampiric Bite', Math.max(1,pb()), 'long');
    if(race === 'Dragonborn') add('bw','Breath Weapon', 1, 'short');
    if(race === 'Half-Orc') add('re','Relentless Endurance', 1, 'long');
    if(race === 'Dark Elf (Drow)'){ add('dm1','Faerie Fire (Drow)', L>=3?1:0, 'long'); add('dm2','Darkness (Drow)', L>=5?1:0, 'long'); }
    if(race === 'Tiefling'){ add('hr','Hellish Rebuke (racial)', L>=3?1:0, 'long'); add('dk','Darkness (racial)', L>=5?1:0, 'long'); }
    if(race === 'Halfling' ) {}
    return out;
  }
  function allResources(){
    return autoResources().map(([id,name,max,rest])=>({id,name,max,rest,auto:true}))
      .concat(st.custom.map(c=>({id:c.id,name:c.name,max:c.max,rest:c.rest,auto:false})));
  }

  function hd(){
    const m = /(\d+)\s*d\s*(\d+)/i.exec((q('hitDice')||{}).value || '');
    if(m) return {n:parseInt(m[1],10), die:parseInt(m[2],10)};
    const A = (typeof ACTIVE !== 'undefined') ? ACTIVE : {};
    return A.cls ? {n:A.level||1, die:A.cls.hitDie} : {n:0, die:0};
  }

  function persist(){ const f = $('playToolsField'); if(f) f.value = JSON.stringify(st); }
  function load(){
    try { const o = JSON.parse(($('playToolsField')||{}).value || ''); if(o && typeof o === 'object') st = Object.assign({ round:1, used:{}, hdSpent:0, res:{}, custom:[] }, o); } catch(e){}
  }

  const css = document.createElement('style');
  css.textContent = `
    #playCard .pt-row{display:flex; flex-wrap:wrap; gap:5px; align-items:center; margin:5px 0;}
    #playCard .pt-turn{padding:4px 9px; border-radius:99px; border:1.5px solid var(--gold); background:var(--surface-t); cursor:pointer; font-size:12px; color:var(--ink);}
    #playCard .pt-turn.used{background:var(--track); color:var(--ink-soft); text-decoration:line-through; border-style:dashed;}
    #playCard .pt-res{display:flex; align-items:center; gap:6px; padding:3px 0; border-bottom:1px dashed var(--line); font-size:13px;}
    #playCard .pt-res .nm{flex:1;}
    #playCard .pt-res .tag{font-size:9.5px; text-transform:uppercase; letter-spacing:.05em; color:var(--ink-soft);}
    #playCard .pip{width:16px; height:16px; border-radius:50%; border:2px solid var(--burgundy); background:var(--burgundy); cursor:pointer; display:inline-block;}
    #playCard .pip.spent{background:transparent;}
    #playCard h4{margin:10px 0 2px; font-size:11px; text-transform:uppercase; letter-spacing:.07em; color:var(--ink-soft);}
    #playCard input.pt-in{padding:3px 6px;}
  `;
  document.head.appendChild(css);

  function render(){
    const el = $('playBody'); if(!el) return;
    const h = hd(); const left = Math.max(0, h.n - st.hdSpent);
    const res = allResources();
    el.innerHTML = `
      <div class="pt-row"><b style="font-size:13px;">Round</b>
        <button type="button" class="btn small secondary" data-a="rm">−</button><b id="ptRound" style="min-width:18px; text-align:center;">${st.round}</b><button type="button" class="btn small secondary" data-a="rp">+</button>
        <button type="button" class="btn small" data-a="nt">▶ New turn</button></div>
      <div class="pt-row">${TURN.map(([k,l])=>`<span class="pt-turn ${st.used[k]?'used':''}" data-turn="${k}">${l}</span>`).join('')}</div>

      <h4>Hit Dice</h4>
      <div class="pt-row"><b>${left}/${h.n}</b> <span>d${h.die||'?'}</span>
        <button type="button" class="btn small" data-a="hd" ${left<1||!h.die?'disabled':''}>🎲 Spend 1 (heal)</button>
        <span id="ptHdMsg" style="font-size:12px; color:var(--ink-soft);">${esc(hdMsg)}</span></div>

      <h4>Limited-use features</h4>
      ${res.length ? res.map(r=>{
        const used = Math.min(r.max, st.res[r.id] || 0);
        return `<div class="pt-res"><span class="nm">${esc(r.name)}</span>${Array.from({length:r.max},(_,i)=>`<span class="pip ${i<used?'spent':''}" data-pip="${esc(r.id)}" data-i="${i}"></span>`).join('')}<span class="tag">${r.rest==='short'?'short':r.rest==='long'?'long':'manual'}</span>${r.auto?'':`<button type="button" class="btn small danger" data-rmres="${esc(r.id)}">✕</button>`}</div>`;
      }).join('') : '<i style="font-size:12px; color:var(--ink-soft);">None for your class/race yet — add your own below.</i>'}
      <div class="pt-row" style="margin-top:6px;">
        <input class="plain-input pt-in" id="ptName" placeholder="Custom (e.g. Ki points)" style="flex:1; min-width:120px;">
        <input class="plain-input pt-in" id="ptMax" type="number" min="1" max="12" value="3" style="width:56px;">
        <select class="plain-input pt-in" id="ptRest"><option value="long">Long rest</option><option value="short">Short rest</option><option value="manual">Manual</option></select>
        <button type="button" class="btn small" data-a="addres">+ Add</button>
      </div>
      <div class="pt-row" style="margin-top:8px;">
        <button type="button" class="btn small secondary" data-a="sr">☀️ Short Rest</button>
        <button type="button" class="btn small secondary" data-a="lr">🌙 Long Rest</button>
      </div>`;
  }

  function clickRest(id){ const b = $(id); if(b) b.click(); }
  function onClick(e){
    const t = e.target;
    const turn = t.closest('[data-turn]'); if(turn){ st.used[turn.dataset.turn] = !st.used[turn.dataset.turn]; persist(); render(); return; }
    const pip = t.closest('[data-pip]'); if(pip){
      const id = pip.dataset.pip, i = parseInt(pip.dataset.i,10), cur = st.res[id] || 0;
      st.res[id] = (i < cur) ? i : i + 1;   // click a filled pip to un-spend from there, empty pip to spend through it
      persist(); render(); return;
    }
    const rm = t.closest('[data-rmres]'); if(rm){ st.custom = st.custom.filter(c=>c.id !== rm.dataset.rmres); persist(); render(); return; }
    const a = t.closest('[data-a]'); if(!a) return;
    switch(a.dataset.a){
      case 'rp': st.round++; break;
      case 'rm': st.round = Math.max(1, st.round-1); break;
      case 'nt': st.round++; st.used = {}; break;
      case 'hd': {
        const h = hd(); if(st.hdSpent >= h.n || !h.die) return;
        const roll = Math.floor(Math.random()*h.die) + 1, con = mod('con'), heal = Math.max(1, roll + con);
        st.hdSpent++;
        const cur = q('hpCurrent'), max = num((q('hpMax')||{}).value);
        if(cur){ cur.value = max > 0 ? Math.min(max, num(cur.value) + heal) : (num(cur.value) + heal); cur.dispatchEvent(new Event('input',{bubbles:true})); cur.dispatchEvent(new Event('change',{bubbles:true})); }
        hdMsg = `d${h.die}: ${roll}${con>=0?' +':' −'}${Math.abs(con)} = healed ${heal}`;
        break; }
      case 'addres': {
        const name = ($('ptName').value || '').trim(); if(!name) return;
        st.custom.push({id:'c'+Date.now().toString(36), name, max:Math.max(1,Math.min(12,parseInt($('ptMax').value,10)||1)), rest:$('ptRest').value});
        break; }
      case 'sr': clickRest('btnShortRest'); return;
      case 'lr': clickRest('btnLongRest'); return;
    }
    persist(); render();
  }

  function recharge(kind){
    allResources().forEach(r=>{ if(r.rest === 'short' || (kind === 'long' && r.rest === 'long')) st.res[r.id] = 0; });
    if(kind === 'long'){
      const h = hd(); st.hdSpent = Math.max(0, st.hdSpent - Math.max(1, Math.floor(h.n/2)));
      st.used = {}; st.round = 1; hdMsg = '';
    }
    persist(); render();
  }

  function build(){
    if($('playCard')) return;
    const hp = q('hpMax'); const host = hp && hp.closest('.card'); if(!host) return;
    const card = document.createElement('div'); card.className = 'card'; card.id = 'playCard';
    card.innerHTML = '<h2>Session Tracker <span style="font-size:10px; letter-spacing:0; text-transform:none; opacity:.8;">turns · hit dice · limited-use features</span></h2><div id="playBody"></div>';
    host.parentNode.insertBefore(card, host.nextSibling);
    card.addEventListener('click', onClick);
  }

  function init(){
    build(); load(); render();
    const sr = $('btnShortRest'), lr = $('btnLongRest');
    if(sr) sr.addEventListener('click', ()=> setTimeout(()=>recharge('short'), 0));
    if(lr) lr.addEventListener('click', ()=> setTimeout(()=>recharge('long'), 0));
    const fi = $('fileInput'); if(fi) fi.addEventListener('change', ()=> setTimeout(()=>{ load(); render(); }, 500));
    const nb = $('btnNew'); if(nb) nb.addEventListener('click', ()=> setTimeout(()=>{ st = { round:1, used:{}, hdSpent:0, res:{}, custom:[] }; persist(); render(); }, 100));
    // Refresh when the build changes (class/level/race update the auto list)
    ['btnApplyBuild','btnConfirmChoices'].forEach(id=>{ const b = $(id); if(b) b.addEventListener('click', ()=> setTimeout(render, 150)); });
    ['classLevel','hitDice','features'].forEach(n=>{ const e = q(n); if(e) e.addEventListener('change', render); });
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
