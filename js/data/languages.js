// Languages section: shows every language the character knows, flags
// pending language choices from the builder, and lets you add extras by hand.
// Persists via hidden #languagesField (generic save/load + auto-save).
(function(){
  const ALL = ['Common','Dwarvish','Elvish','Giant','Gnomish','Goblin','Halfling','Orc','Abyssal','Celestial','Draconic','Deep Speech','Infernal','Primordial','Sylvan','Undercommon',"Thieves' Cant",'Druidic','Vedalken','Sign Language'];
  const RACE_LANG = { vedalken:'Vedalken', tiefling:'Infernal', halfling:'Halfling', goliath:'Giant', hillDwarf:'Dwarvish', mountainDwarf:'Dwarvish', highElf:'Elvish', woodElf:'Elvish', darkElf:'Elvish', halfElf:'Elvish', dragonborn:'Draconic', forestGnome:'Gnomish', rockGnome:'Gnomish', halfOrc:'Orc' };
  const $ = id => document.getElementById(id);
  const esc = s => String(s==null?'':s).replace(/[&<>"]/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  let manual = [];   // [{name}]
  let built = [];    // names derived from the build (stored so they survive reloads)
  let pending = [];  // labels of unchosen language slots

  function load(){
    try { const o = JSON.parse(($('languagesField')||{}).value || '{}'); manual = o.manual || []; built = o.built || []; } catch(e){ manual = []; built = []; }
  }
  function persist(){ const f = $('languagesField'); if(f) f.value = JSON.stringify({manual, built}); }

  function sync(){
    const sels = [...document.querySelectorAll('[name^="choice_lang_"]')];
    const race = (typeof ACTIVE !== 'undefined') ? ACTIVE.race : null;
    if(!race && !sels.length) return;   // nothing built yet — keep stored values
    const out = ['Common'];
    if(race){
      const key = Object.keys(RACES).find(k=>RACES[k]===race);
      if(RACE_LANG[key]) out.push(RACE_LANG[key]);
    }
    pending = [];
    sels.forEach(s=>{
      const lbl = s.name.includes('racial') ? 'Racial' : 'Background';
      if(s.value) out.push(s.value); else pending.push(lbl + ' language');
    });
    built = [...new Set(out)];
  }

  function known(){
    const seen = new Set(); const rows = [];
    built.forEach(n=>{ if(!seen.has(n.toLowerCase())){ seen.add(n.toLowerCase()); rows.push({name:n, locked:true}); } });
    manual.forEach((m,i)=>{ if(!seen.has(m.name.toLowerCase())){ seen.add(m.name.toLowerCase()); rows.push({name:m.name, idx:i}); } });
    return rows;
  }

  function render(){
    const el = $('languagesBody'); if(!el) return;
    const rows = known();
    const have = new Set(rows.map(r=>r.name.toLowerCase()));
    const opts = ALL.filter(l=>!have.has(l.toLowerCase()));
    el.innerHTML = `
      <div style="display:flex; flex-wrap:wrap; gap:5px; margin-bottom:6px;">
        ${rows.map(r=>`<span style="display:inline-flex; align-items:center; gap:4px; padding:2px 9px; border-radius:99px; border:1px solid var(--line); background:${r.locked?'var(--surface-2)':'var(--highlight)'}; font-size:12.5px;" title="${r.locked?'From your build':'Added manually'}">${esc(r.name)}${r.locked?'':`<button type="button" data-rm="${r.idx}" style="border:none;background:none;cursor:pointer;color:var(--ink-soft);padding:0;">✕</button>`}</span>`).join('') || '<i style="font-size:12px;color:var(--ink-soft)">None yet.</i>'}
      </div>
      ${pending.length ? `<div style="font-size:11.5px; color:var(--ink-soft); margin-bottom:6px;">⏳ Unchosen: ${pending.map(esc).join(', ')} — pick in <b>Build choices</b>, then Confirm.</div>` : ''}
      <div style="display:flex; gap:4px; flex-wrap:wrap;">
        <select class="plain-input" id="langPick" style="flex:1; min-width:120px;"><option value="">+ Add language…</option>${opts.map(o=>`<option>${esc(o)}</option>`).join('')}<option value="__other">Other (type)…</option></select>
        <input class="plain-input" id="langOther" placeholder="Language name" style="display:none; flex:1; min-width:120px;">
        <button type="button" class="btn small" id="langAdd">Add</button>
      </div>`;
    el.querySelectorAll('[data-rm]').forEach(b=> b.onclick = ()=>{ manual.splice(parseInt(b.dataset.rm,10),1); persist(); render(); });
    const pick = $('langPick'), other = $('langOther');
    pick.onchange = ()=>{ other.style.display = pick.value==='__other' ? '' : 'none'; if(pick.value && pick.value!=='__other') add(pick.value); };
    $('langAdd').onclick = ()=>{ const v = pick.value==='__other' ? other.value.trim() : pick.value; if(v) add(v); };
    other.onkeydown = e=>{ if(e.key==='Enter'){ e.preventDefault(); $('langAdd').click(); } };
  }
  function add(name){ manual.push({name}); persist(); render(); }

  function refresh(){ sync(); persist(); render(); }
  function init(){
    load(); render();
    refresh();
    ['btnApplyBuild','btnConfirmChoices'].forEach(id=>{ const b=$(id); if(b) b.addEventListener('click', ()=>setTimeout(refresh,50)); });
    document.addEventListener('change', e=>{ if(e.target && e.target.name && e.target.name.indexOf('choice_lang_')===0) setTimeout(refresh,0); });
    const fi = $('fileInput');
    if(fi) fi.addEventListener('change', ()=> setTimeout(()=>{ load(); render(); }, 450));
    const nb = $('btnNew'); if(nb) nb.addEventListener('click', ()=> setTimeout(()=>{ manual=[]; built=[]; pending=[]; persist(); render(); }, 100));
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
