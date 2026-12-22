// ============================================================================
// Equipped-item effects. An item may carry   fx: { ac, ab, abAdd, abMax, hpl }
//   ac     — flat AC bonus
//   ab     — ability key ("str"…); abAdd — bonus to that score; abMax — score cap
//            (the bonus never pushes the score above the cap, and never lowers it)
//   hpl    — maximum HP per character level
// Effects apply only while the item is equipped (in a slot), not "in progress",
// and — if it requires attunement — attuned.
// Edited in the inventory item drawer ("Equipped effects") and the DM item creator.
// ============================================================================
(function(){
  const num = (v,d=0) => { const n = parseFloat(v); return isNaN(n) ? d : n; };
  const items = () => { try { const f = document.getElementById('inventoryField'); const s = JSON.parse((f && f.value) || ''); return Array.isArray(s.items) ? s.items : []; } catch(e){ return []; } };
  const active = list => (list || items()).filter(i => i && i.fx && i.equipped && !i.inProgress && (!i.attune || i.attuned));

  const Fx = {
    active,
    ac(list){ return active(list).reduce((s,i)=> s + num(i.fx.ac), 0); },
    abil(key, base, list){
      const a = active(list).filter(i => i.fx.ab === key && num(i.fx.abAdd));
      if(!a.length) return 0;
      const add = a.reduce((s,i)=> s + num(i.fx.abAdd), 0);
      const caps = a.map(i => num(i.fx.abMax, 20));
      const cap = Math.max(...caps);
      return Math.max(0, Math.min(add, cap - base));
    },
    hpl(list){ return active(list).reduce((s,i)=> s + num(i.fx.hpl), 0); },
    summary(it){
      const f = it.fx || {}, p = [];
      if(num(f.ac)) p.push(`${num(f.ac) > 0 ? '+' : ''}${num(f.ac)} AC`);
      if(f.ab && num(f.abAdd)) p.push(`${num(f.abAdd) > 0 ? '+' : ''}${num(f.abAdd)} ${String(f.ab).toUpperCase()}${f.abMax ? ' (max ' + f.abMax + ')' : ''}`);
      if(num(f.hpl)) p.push(`+${num(f.hpl)} HP/level`);
      return p.join(' · ');
    },
    sync(){
      try { if(typeof recalc === 'function') recalc(); } catch(e){}
      applyHp();
    }
  };
  window.ItemFx = Fx;

  // ---- max HP bonus (applied as a delta so manual edits to Max HP are preserved) ----
  function applyHp(){
    const maxEl = document.querySelector('[name="hpMax"]'), curEl = document.querySelector('[name="hpCurrent"]'), ap = document.querySelector('[name="fxHpApplied"]');
    if(!maxEl || !ap) return;
    const lvl = (typeof ACTIVE !== 'undefined' && ACTIVE.level) || num((document.querySelector('[name="buildLevel"]')||{}).value, 1);
    const want = Math.round(Fx.hpl() * lvl), had = num(ap.value);
    const delta = want - had;
    if(delta !== 0 && maxEl.value !== ''){
      maxEl.value = Math.max(0, num(maxEl.value) + delta);
      if(curEl && curEl.value !== ''){ curEl.value = delta > 0 ? num(curEl.value) + delta : Math.min(num(curEl.value), num(maxEl.value)); }
      [maxEl, curEl].forEach(e=>{ if(e) e.dispatchEvent(new Event('change',{bubbles:true})); });
    }
    ap.value = want;
    note(want);
  }
  function note(want){
    const el = document.querySelector('[name="hpMax"]'); if(!el) return;
    let n = document.getElementById('fxHpNote');
    if(!n){ n = document.createElement('span'); n.id = 'fxHpNote'; n.style.cssText = 'display:block;font-size:10.5px;color:var(--ink-soft);'; el.insertAdjacentElement('afterend', n); }
    n.textContent = want ? `(includes +${want} from items)` : '';
  }

  function init(){
    const cc = document.getElementById('btnConfirmChoices');
    if(cc){
      let zero = false;
      cc.addEventListener('click', ()=>{ zero = (parseInt((document.querySelector('[name="lastConfirmedLevel"]')||{}).value,10) || 0) === 0; }, true);
      cc.addEventListener('click', ()=> setTimeout(()=>{ if(zero){ const ap = document.querySelector('[name="fxHpApplied"]'); if(ap) ap.value = 0; } Fx.sync(); }, 50));
    }
    const fi = document.getElementById('fileInput'); if(fi) fi.addEventListener('change', ()=> setTimeout(()=>Fx.sync(), 700));
    ['btnApplyBuild'].forEach(id=>{ const b = document.getElementById(id); if(b) b.addEventListener('click', ()=> setTimeout(()=>Fx.sync(), 100)); });
    setTimeout(()=>Fx.sync(), 900);
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
