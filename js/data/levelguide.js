// ============================================================================
// Level-Up Guide — makes leveling a clear, guided, can't-skip-it process:
//   • Checklist of everything the new level needs (HP, subclass, ASI, cantrips,
//     skills…) with plain-language hints, ✅/⬜ status and "Go" buttons
//   • A banner at the top of the sheet whenever a level-up (or setup) is unfinished,
//     so reopening a half-done character shows exactly what's left
//   • "Confirm Choices" is blocked while required picks are missing
//     (with a "Confirm anyway" escape hatch)
//   • 🎲 Roll / Average buttons for each new level's hit points
// Self-contained: reads the Choices panel DOM + ACTIVE from js/app.js.
// ============================================================================
(function(){
  const $ = id => document.getElementById(id);
  const esc = s => String(s==null?'':s).replace(/[&<>"]/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  let bypass = false, shownOnLoad = false;

  const css = document.createElement('style');
  css.textContent = `
    #levelGuideBar{display:none; margin:8px auto; max-width:1500px; padding:10px 14px; border-radius:8px; border:2px solid var(--gold); background:var(--highlight); color:var(--ink); display:none; align-items:center; gap:10px; flex-wrap:wrap; font-size:14px;}
    #levelGuideBar.show{display:flex;}
    #levelGuideBar.ok{border-color:var(--forest); background:var(--good-bg);}
    #levelGuideBar .lg-txt{flex:1; min-width:200px;}
    #levelGuideOverlay .lg-step{display:flex; gap:8px; align-items:flex-start; padding:7px 0; border-bottom:1px dashed var(--line);}
    #levelGuideOverlay .lg-ic{font-size:16px; width:22px; flex-shrink:0;}
    #levelGuideOverlay .lg-t{flex:1;}
    #levelGuideOverlay .lg-t small{display:block; color:var(--ink-soft); font-size:12px; line-height:1.35;}
    #levelGuideOverlay .lg-hp{display:flex; gap:6px; align-items:center; flex-wrap:wrap; margin-top:4px;}
    .choice-group.lg-flash{outline:3px solid var(--gold); outline-offset:3px; transition:outline .3s;}
    .hp-roll-btn{margin-left:6px;}
  `;
  document.head.appendChild(css);

  const lastConfirmed = () => parseInt((document.querySelector('[name="lastConfirmedLevel"]')||{}).value, 10) || 0;
  const level = () => (typeof ACTIVE !== 'undefined' && ACTIVE.level) || 1;
  const hasChar = () => typeof ACTIVE !== 'undefined' && (ACTIVE.cls || ACTIVE.race || ACTIVE.bg);
  const visible = el => { const row = el.closest('.choice-row'); return !(row && row.style.display === 'none'); };

  function hintFor(title){
    if(/subclass|specialist|patron|domain|archetype|tradition|origin/i.test(title)) return 'Pick your subclass — it gives you new features and (often) bonus spells at this level.';
    if(/ability score/i.test(title)) return 'Raise your scores: +2 to one, +1 to two different ones, or take a feat instead.';
    if(/cantrip/i.test(title)) return 'Choose your new cantrip(s) from the dropdown.';
    if(/skill/i.test(title)) return 'Pick your skill proficiencies.';
    if(/language/i.test(title)) return 'Pick a language from the dropdown.';
    return 'Choose an option from the dropdown(s).';
  }

  function analyze(){
    const steps = [], hp = [];
    document.querySelectorAll('#choicesItems .choice-group').forEach(g=>{
      const title = ((g.querySelector('.choice-group-title')||{}).textContent || '').trim();
      const hpInputs = [...g.querySelectorAll('[name^="choice_hproll_"]')];
      if(hpInputs.length){ hpInputs.forEach(i=>hp.push(i)); return; }
      if(g.querySelector('[name="choice_goldroll"],[name="choice_equipMode"]')) return;   // optional by design
      const modes = [...g.querySelectorAll('input[type=radio][name$="_mode"]')];
      let done = true, detail = '';
      if(modes.length){
        const m = modes.find(r=>r.checked);
        if(!m){ done = false; detail = 'Choose how to spend it'; }
        else {
          const nm = m.name.replace('_mode','');
          const v = k => ((g.querySelector('[name="'+nm+'_'+k+'"]')||{}).value || '');
          if(m.value === 'two'){ if(!v('twoA0') || !v('twoA1')){ done = false; detail = 'Pick both scores'; } else if(v('twoA0') === v('twoA1')){ done = false; detail = 'Pick two different scores'; } }
          else if(m.value === 'one'){ if(!v('oneA0')){ done = false; detail = 'Pick the score'; } }
          else if(m.value === 'feat'){ if(!v('feat').trim()){ done = false; detail = 'Type the feat name'; } }
        }
      } else {
        const sels = [...g.querySelectorAll('select')].filter(visible);
        if(!sels.length) return;
        const miss = sels.filter(s=>!s.value).length;
        done = miss === 0; detail = miss ? `${miss} still to pick` : '';
      }
      steps.push({ title, done, detail, hint: hintFor(title), group: g });
    });
    return { steps, hp };
  }

  function state(){
    if(!hasChar()) return null;
    const a = analyze(); const left = a.steps.filter(s=>!s.done);
    const pending = lastConfirmed() > 0 && level() > lastConfirmed();
    return { ...a, left, pending, from: lastConfirmed(), to: level() };
  }

  function goTo(group){
    const card = $('choicesCard'); if(card) card.style.display = '';
    if(group){
      group.scrollIntoView({behavior:'smooth', block:'center'});
      group.classList.add('lg-flash'); setTimeout(()=>group.classList.remove('lg-flash'), 2200);
      const f = group.querySelector('select:not([value]), select, input[type=text]'); if(f && !f.value) setTimeout(()=>f.focus({preventScroll:true}), 400);
    } else if(card) card.scrollIntoView({behavior:'smooth', block:'start'});
  }

  function closeOverlay(){ const o = $('levelGuideOverlay'); if(o) o.remove(); }

  function confirmNow(){ bypass = true; try { $('btnConfirmChoices').click(); } finally { bypass = false; } closeOverlay(); refresh(); }

  function openOverlay(blocked){
    const st = state(); if(!st) return;
    closeOverlay();
    const cls = ACTIVE.cls ? ACTIVE.cls.name : 'Character';
    const title = st.pending ? `⬆ ${esc(cls)}: level ${st.from} → ${st.to}` : `📋 ${esc(cls)} level ${st.to} — setup`;
    const avgDie = ACTIVE.cls ? ACTIVE.cls.hitDie : 8;
    const hpHtml = st.hp.length ? `<div class="lg-step"><div class="lg-ic">❤️</div><div class="lg-t"><b>Hit points</b><small>Roll your hit die for each new level or take the average. Leaving it blank also uses the average.</small>
      ${st.hp.map(i=>{ const lv = i.name.replace('choice_hproll_',''); const avg = Math.floor(avgDie/2)+1;
        return `<div class="lg-hp"><span>Level ${lv}:</span><b data-hpval="${esc(i.name)}">${esc(i.value || ('avg '+avg))}</b>
        <button type="button" class="btn small secondary" data-hproll="${esc(i.name)}">🎲 Roll d${avgDie}</button>
        <button type="button" class="btn small secondary" data-hpavg="${esc(i.name)}">Average (${avg})</button></div>`; }).join('')}</div></div>` : '';
    const doneN = st.steps.filter(s=>s.done).length;
    const stepHtml = st.steps.map((s,i)=> s.done ? '' : `<div class="lg-step"><div class="lg-ic">⬜</div>
      <div class="lg-t"><b>${esc(s.title)}</b><small>${esc((s.detail ? s.detail + ' — ' : '') + s.hint)}</small></div>
      <button type="button" class="btn small" data-go="${i}">Go →</button></div>`).join('')
      + (st.left.length ? '' : '<div class="lg-step"><div class="lg-ic">✅</div><div class="lg-t"><b>All required picks are made</b></div></div>')
      + (doneN ? `<div class="lg-step"><div class="lg-ic">✅</div><div class="lg-t"><small>${doneN} other choice${doneN>1?'s':''} already made (skills, languages, spells…).</small></div></div>` : '');
    const o = document.createElement('div');
    o.id = 'levelGuideOverlay'; o.className = 'spell-modal-overlay'; o.style.zIndex = 340;
    o.innerHTML = `<div class="spell-modal-box">
      <button type="button" class="spell-modal-close" id="lgX" aria-label="Close">✕</button>
      <div class="spell-modal-kicker">Level-up checklist</div>
      <h3>${title}</h3>
      ${blocked ? `<div style="background:var(--bad-bg); border-radius:6px; padding:7px 10px; margin:6px 0; font-size:13px;">⚠ Finish the open steps first, then confirm. Confirming now would leave these choices blank on your sheet.</div>` : ''}
      <div class="spell-modal-body">${hpHtml}${stepHtml}
        <div style="font-size:12px; color:var(--ink-soft); margin-top:8px;">When every step is ✅, press <b>Confirm</b> — that's what adds the new features, HP and spell slots to your sheet.</div></div>
      <div style="display:flex; gap:8px; justify-content:flex-end; margin-top:12px; flex-wrap:wrap;">
        <button type="button" class="btn small secondary" id="lgLater">Close</button>
        ${st.left.length ? `<button type="button" class="btn small secondary" id="lgAnyway">Confirm anyway</button><button type="button" class="btn small" id="lgFirst">Go to first open step</button>`
                         : `<button type="button" class="btn small" id="lgConfirm">✓ Confirm level up</button>`}
      </div></div>`;
    document.body.appendChild(o);
    o.addEventListener('click', e=>{
      if(e.target === o) return closeOverlay();
      const go = e.target.closest('[data-go]'); if(go){ closeOverlay(); goTo(st.steps[+go.dataset.go].group); return; }
      const hr = e.target.closest('[data-hproll]'); const ha = e.target.closest('[data-hpavg]');
      if(hr || ha){
        const nm = (hr||ha).dataset.hproll || (hr||ha).dataset.hpavg; const inp = document.querySelector('[name="'+nm+'"]'); if(!inp) return;
        const avg = Math.floor(avgDie/2)+1;
        inp.value = hr ? String(Math.floor(Math.random()*avgDie)+1) : String(avg);
        inp.dispatchEvent(new Event('input',{bubbles:true})); inp.dispatchEvent(new Event('change',{bubbles:true}));
        const b = o.querySelector('[data-hpval="'+nm+'"]'); if(b) b.textContent = inp.value;
      }
    });
    $('lgX').onclick = closeOverlay; $('lgLater').onclick = closeOverlay;
    const f = $('lgFirst'); if(f) f.onclick = ()=>{ closeOverlay(); goTo(st.left[0].group); };
    const a = $('lgAnyway'); if(a) a.onclick = confirmNow;
    const c = $('lgConfirm'); if(c) c.onclick = confirmNow;
  }

  function bar(){
    let b = $('levelGuideBar');
    if(!b){ b = document.createElement('div'); b.id = 'levelGuideBar'; const sh = $('sheet'); if(sh) sh.parentNode.insertBefore(b, sh); else return null;
      b.addEventListener('click', e=>{
        const t = e.target.closest('[data-lg]'); if(!t) return;
        if(t.dataset.lg === 'open') openOverlay(false);
        if(t.dataset.lg === 'go'){ const st = state(); if(st && st.left[0]) goTo(st.left[0].group); else goTo(null); }
        if(t.dataset.lg === 'confirm') confirmNow();
      }); }
    return b;
  }

  function refresh(){
    const b = bar(); if(!b) return;
    const st = state();
    if(!st || (!st.left.length && !st.pending)){ b.classList.remove('show','ok'); return; }
    const names = st.left.map(s=>esc(s.title)).join(' · ');
    if(st.left.length){
      b.className = 'show';
      b.innerHTML = `<div class="lg-txt">${st.pending ? `<b>⬆ Level-up to ${st.to} not finished.</b>` : '<b>📋 Character setup not finished.</b>'} ${st.left.length} step${st.left.length>1?'s':''} left: ${names}</div>
        <button type="button" class="btn small" data-lg="go">Go to next step</button><button type="button" class="btn small secondary" data-lg="open">Checklist</button>`;
    } else {
      b.className = 'show ok';
      b.innerHTML = `<div class="lg-txt"><b>✅ All picks made for level ${st.to}.</b> Press Confirm to add the new features, HP and spell slots to your sheet.</div>
        <button type="button" class="btn small" data-lg="confirm">✓ Confirm level up</button><button type="button" class="btn small secondary" data-lg="open">Checklist</button>`;
    }
  }

  // Block Confirm while required picks are missing
  document.addEventListener('click', e=>{
    const btn = e.target.closest && e.target.closest('#btnConfirmChoices'); if(!btn || bypass) return;
    const st = state(); if(!st || !st.left.length) return;
    e.preventDefault(); e.stopImmediatePropagation();
    openOverlay(true);
  }, true);

  // 🎲 buttons next to each hit-point roll field
  function decorate(){
    document.querySelectorAll('#choicesItems [name^="choice_hproll_"]').forEach(inp=>{
      if(inp.dataset.rb) return; inp.dataset.rb = '1';
      const die = ACTIVE.cls ? ACTIVE.cls.hitDie : 8;
      const b = document.createElement('button'); b.type = 'button'; b.className = 'btn small secondary hp-roll-btn'; b.textContent = '🎲 d' + die;
      b.addEventListener('click', ()=>{ inp.value = String(Math.floor(Math.random()*die)+1); inp.dispatchEvent(new Event('input',{bubbles:true})); inp.dispatchEvent(new Event('change',{bubbles:true})); });
      inp.insertAdjacentElement('afterend', b);
    });
  }

  function afterLoad(){
    refresh(); decorate();
    const st = state();
    if(st && !st.left.length && !st.pending){ const c = $('choicesCard'); if(c) c.style.display = 'none'; }   // nothing to do → don't nag
    else if(st && !shownOnLoad){ shownOnLoad = true; openOverlay(false); }
  }

  window.LevelGuide = { open: ()=>openOverlay(false), refresh };

  function init(){
    const items = $('choicesItems');
    if(items){
      new MutationObserver(()=>{ decorate(); refresh(); }).observe(items, {childList:true, subtree:true});
      items.addEventListener('input', refresh); items.addEventListener('change', refresh);
    }
    ['btnApplyBuild','btnConfirmChoices'].forEach(id=>{ const b = $(id); if(b) b.addEventListener('click', ()=>setTimeout(refresh, 80)); });
    document.addEventListener('keydown', e=>{ if(e.key === 'Escape') closeOverlay(); });
    const fi = $('fileInput'); if(fi) fi.addEventListener('change', ()=> setTimeout(()=>{ shownOnLoad = false; afterLoad(); }, 700));
    setTimeout(afterLoad, 900);   // autosave restore on page load
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
