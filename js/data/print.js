// Improved "Download as PDF": print options dialog (paper size, sections, compact),
// clean print layout (hides builder/UI chrome, no empty rows, no split cards), and
// supplement pages generated from the sheet: inventory & slots, spell list with
// descriptions, summon stat blocks. Uses the browser's Print → Save as PDF.
(function(){
  const $ = id => document.getElementById(id);
  const esc = s => String(s==null?'':s).replace(/[&<>"]/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const num = (v,d=0) => { const n = parseFloat(v); return isNaN(n) ? d : n; };
  const KEY = 'sheetPrintOpts';
  const DEF = { paper:'letter', compact:false, inv:true, invDesc:true, spells:true, spellDesc:true, summons:true };
  function loadOpts(){ try { return Object.assign({}, DEF, JSON.parse(localStorage.getItem(KEY)||'{}')); } catch(e){ return Object.assign({}, DEF); } }
  function saveOpts(o){ try { localStorage.setItem(KEY, JSON.stringify(o)); } catch(e){} }

  const css = document.createElement('style');
  css.textContent = `
    #printSupplement{display:none;}
    #printDlg{position:fixed; inset:0; background:rgba(0,0,0,.55); z-index:900; display:none; align-items:center; justify-content:center; padding:14px;}
    #printDlg .box{background:var(--surface); color:var(--ink); border-radius:10px; padding:16px; width:min(380px,100%); max-height:90vh; overflow:auto;}
    #printDlg label.row{display:flex; gap:8px; align-items:center; margin:6px 0; font-size:14px;}
    #printDlg h3{margin:0 0 8px;}
    @media print{
      body.printing{ background:#fff !important; }
      body.printing #toolbar, body.printing .builder-card, body.printing #builderCollapsedBar, body.printing #choicesCard,
      body.printing .spellbook-overlay, body.printing .spell-modal-overlay, body.printing .dm-mode-overlay, body.printing #printDlg,
      body.printing .btn, body.printing .row-actions, body.printing #autosaveStamp, body.printing footer.hint,
      body.printing #actionsCollapsedBar, body.printing .profile-pic-remove, body.printing #hpTools .btn,
      body.printing [id^="dice"], body.printing .toast, body.printing #toast{ display:none !important; }
      body.printing .card{ break-inside:avoid; page-break-inside:avoid; margin-bottom:8px; }
      body.printing .grid{ display:flex !important; gap:8px; margin-top:8px; align-items:flex-start; }
      body.printing .grid > div{ min-width:0; flex:1 1 0; }
      body.printing .grid > div:nth-child(1){ flex:0 0 230px; }
      body.printing .grid > div:nth-child(3){ flex:0 0 300px; }
      body.printing #sheet{ max-width:none !important; padding:0 !important; margin:0 !important; }
      body.printing .card{ background:#fff !important; border:1px solid #888 !important; padding:8px !important; }
      body.printing .card h2{ margin:-8px -8px 6px !important; padding:4px 8px !important; font-size:10.5px !important; }
      body.printing .stat-box, body.printing .prof-block, body.printing .deathsaves, body.printing .seal{ background:#fff !important; }
      body.printing textarea, body.printing .print-textarea{ background:#fff !important; font-size:11px !important; }
      body.printing input, body.printing select{ border:none !important; border-bottom:1px solid #aaa !important; background:transparent !important; -webkit-appearance:none; appearance:none; box-shadow:none !important; }
      body.printing input[type=checkbox]{ -webkit-appearance:checkbox; appearance:auto; border:none !important; }
      body.printing .table-scroll{ overflow:visible !important; }
      body.printing #spellsTable th:nth-child(4), body.printing #spellsTable td:nth-child(4), body.printing #spellsTable th:nth-child(6), body.printing #spellsTable td:nth-child(6){ display:none !important; }
      body.printing #summonsCard, body.printing #playCard{ display:none !important; }
      body.printing tr.print-empty{ display:none !important; }
      body.printing .spell-name-custom:not([value]), body.printing .spell-name-custom[style*="display:none"]{ display:none !important; }
      body.printing #sheet{ zoom:.74; }
      body.print-compact #sheet{ zoom:.64; }
      body.printing #printSupplement{ display:block; }
      #printSupplement .ps-page{ break-before:page; page-break-before:always; font-family:'EB Garamond',serif; color:#000; font-size:11.5px; }
      #printSupplement h2{ background:#000; color:#fff; font-size:13px; letter-spacing:.08em; text-transform:uppercase; margin:0 0 6px; padding:4px 8px; }
      #printSupplement h3{ font-size:12px; margin:10px 0 3px; border-bottom:1.5px solid #000; text-transform:uppercase; letter-spacing:.06em; }
      #printSupplement table{ width:100%; border-collapse:collapse; }
      #printSupplement th{ text-align:left; font-size:10px; text-transform:uppercase; border-bottom:1.5px solid #000; padding:2px 4px; }
      #printSupplement td{ padding:2px 4px; border-bottom:1px solid #ccc; vertical-align:top; }
      #printSupplement tr{ break-inside:avoid; }
      #printSupplement .sm{ font-size:10px; color:#444; }
      #printSupplement .sumblock{ border:1.5px solid #000; border-radius:4px; padding:6px 8px; margin-bottom:8px; break-inside:avoid; }
      #printSupplement .abil{ display:flex; gap:12px; margin:3px 0; }
    }`;
  document.head.appendChild(css);

  function readJSON(id, d){ try { const v = ($(id)||{}).value; return v ? JSON.parse(v) : d; } catch(e){ return d; } }
  const SL = {head:'Head',neck:'Neck',back:'Back',body:'Body',main:'Main hand',hands:'Hands',off:'Off hand',ring1:'Ring',belt:'Belt',ring2:'Ring',trinket1:'Trinket',feet:'Feet',trinket2:'Trinket'};
  const sg = n => (n>=0?'+':'−') + Math.abs(n);

  function itemDetail(it){
    const s = [];
    if(it.inProgress) s.push('In progress');
    if(it.cat === 'weapon'){ const b = num(it.bonus); s.push(`${esc(it.dmg||'—')}${b?' '+sg(b):''} ${esc(it.dmgType||'')}`.trim()); if(it.props) s.push(esc(it.props)); }
    else if(it.cat === 'armor'){
      if(it.armorType === 'Shield') s.push(`+${num(it.ac,2)+num(it.acBonus)} AC`);
      else s.push(`${esc(it.armorType||'Light')} · AC ${num(it.ac,10)+num(it.acBonus)}`);
    } else {
      if(it.rarity) s.push(esc(it.rarity));
      if(it.attune) s.push(it.attuned ? 'Attuned' : 'Requires attunement');
      if(num(it.chargesMax)) s.push(`${num(it.charges)}/${num(it.chargesMax)} charges`);
    }
    return s.join(' · ');
  }

  function invHtml(o){
    const st = readJSON('inventoryField', {items:[]}); const items = st.items || [];
    if(!items.length) return '';
    const eq = items.filter(i=>i.slot);
    const total = items.reduce((s,i)=>s + num(i.weight)*Math.max(0,num(i.qty,1)), 0);
    return `<div class="ps-page"><h2>Inventory &amp; Equipment</h2>
      ${eq.length ? `<h3>Equipped</h3><table><tr><th>Slot</th><th>Item</th><th>Details</th></tr>${eq.map(i=>`<tr><td>${esc(SL[i.slot]||i.slot)}</td><td><b>${esc(i.name)}</b>${i.attuned?' ✦':''}</td><td>${itemDetail(i)}</td></tr>`).join('')}</table>` : ''}
      <h3>Carried (${Math.round(total*10)/10} lb. + coins)</h3>
      <table><tr><th>Item</th><th>Qty</th><th>Wt.</th><th>Details</th></tr>
      ${items.map(i=>`<tr><td><b>${esc(i.name)}</b>${i.slot?' <span class="sm">('+esc(SL[i.slot]||'')+')</span>':''}${o.invDesc && i.desc ? `<div class="sm">${esc(String(i.desc).slice(0,400))}</div>` : ''}</td><td>${num(i.qty,1)}</td><td>${num(i.weight)||''}</td><td>${itemDetail(i)}</td></tr>`).join('')}</table></div>`;
  }

  function spellsHtml(o){
    const rows = [...document.querySelectorAll('#spellsTable tbody tr')].map(tr=>{
      const custom = tr.querySelector('.spell-name-custom');
      const sel = tr.querySelector('.spell-name-select');
      const name = (custom && custom.style.display !== 'none' && custom.value) ? custom.value : (sel ? sel.value : '');
      return { lvl: parseInt(tr.querySelector('.spell-level').value,10)||0, name: (name === (typeof CUSTOM_SPELL!=='undefined'?CUSTOM_SPELL:'__custom__') ? (custom?custom.value:'') : name),
        prep: !!(tr.querySelector('.spell-prep')||{}).checked, notes: (tr.querySelector('.spell-notes')||{}).value || '' };
    }).filter(r=>r.name);
    if(!rows.length) return '';
    const slots = [1,2,3,4,5,6,7,8,9].map(l=>{ const e = document.querySelector(`[name="slotTotal_${l}"]`); return e && e.value ? `L${l}: ${esc(e.value)}` : ''; }).filter(Boolean).join(' &nbsp;·&nbsp; ');
    const byLvl = {}; rows.forEach(r=>(byLvl[r.lvl] = byLvl[r.lvl] || []).push(r));
    const D = (typeof SPELL_DESCRIPTIONS !== 'undefined') ? SPELL_DESCRIPTIONS : {};
    return `<div class="ps-page"><h2>Spell List</h2>${slots ? `<div class="sm" style="margin-bottom:4px;">Spell slots — ${slots}</div>` : ''}
      ${Object.keys(byLvl).sort((a,b)=>a-b).map(l=>`<h3>${l==0?'Cantrips':'Level '+l}</h3><table>${byLvl[l].map(r=>`<tr><td style="width:14px">${r.prep?'◆':'◇'}</td><td style="width:26%"><b>${esc(r.name)}</b>${r.notes?`<div class="sm">${esc(r.notes)}</div>`:''}</td><td class="sm" style="color:#000">${o.spellDesc ? esc(D[r.name]||'') : ''}</td></tr>`).join('')}</table>`).join('')}
      <div class="sm" style="margin-top:6px;">◆ prepared / always prepared &nbsp; ◇ known</div></div>`;
  }

  function summonsHtml(){
    const list = readJSON('activeSummonsField', []);
    if(!Array.isArray(list) || !list.length || typeof SUMMON_LIBRARY === 'undefined') return '';
    const blocks = list.map(s=>{
      const d = (window.resolveSummonDef ? window.resolveSummonDef(s.libId) : SUMMON_LIBRARY[s.libId]); if(!d) return '';
      let g = 0; Object.values(s.equip||{}).forEach(it=>{ g += num(it.acBonus); if(it.cat==='armor' && it.armorType==='Shield') g += num(it.ac,2); });
      const ab = ['str','dex','con','int','wis','cha'].map(a=>`<span><b>${a.toUpperCase()}</b> ${d.abilities[a]} (${sg(Math.floor((d.abilities[a]-10)/2))})</span>`).join('');
      const gear = Object.entries(s.equip||{}).map(([k,it])=>`${esc(SL[k]||k)}: ${esc(it.name)}${it.acBonus?` (+${esc(it.acBonus)} AC)`:''}`).join(' · ');
      return `<div class="sumblock"><b style="font-size:13px;">${esc(s.nickname || d.name)}</b>${s.nickname?` <span class="sm">(${esc(d.name)})</span>`:''}
        <div class="sm">${esc(d.size)} ${esc(d.type)}, ${esc(d.alignment)}</div>
        <div><b>AC</b> ${d.ac + g}${g?` (${d.ac} +${g} gear)`:''} &nbsp; <b>HP</b> ${s.currentHp!=null?s.currentHp:d.hp}/${esc(d.hp)} &nbsp; <b>Speed</b> ${esc(d.speed)} &nbsp; <b>CR</b> ${esc(d.cr)}</div>
        <div class="abil">${ab}</div>
        <div class="sm" style="color:#000"><b>Skills</b> ${esc(d.skills)} · <b>Senses</b> ${esc(d.senses)} · <b>Languages</b> ${esc(d.languages)}</div>
        ${(d.traits||[]).map(t=>`<div><b><i>${esc(t.name)}.</i></b> ${esc(t.text)}</div>`).join('')}
        ${(d.actions||[]).map(a=>`<div><b>${esc(a.name)}.</b> ${a.toHit!=null?`${sg(a.toHit)} to hit. `:''}${esc(a.text||'')}</div>`).join('')}
        ${gear ? `<div class="sm" style="color:#000"><b>Equipment:</b> ${gear}</div>` : ''}</div>`;
    }).join('');
    return `<div class="ps-page"><h2>Summons &amp; Companions</h2>${blocks}</div>`;
  }

  function buildSupplement(o){
    let el = $('printSupplement');
    if(!el){ el = document.createElement('div'); el.id = 'printSupplement'; document.body.appendChild(el); }
    el.innerHTML = (o.inv ? invHtml(o) : '') + (o.spells ? spellsHtml(o) : '') + (o.summons ? summonsHtml() : '');
  }

  let pageStyle = null;
  function doPrint(o){
    saveOpts(o);
    pageStyle = document.createElement('style');
    pageStyle.textContent = `@page{ size:${o.paper === 'a4' ? 'A4' : 'letter'}; margin:9mm; }`;
    document.head.appendChild(pageStyle);
    document.body.classList.toggle('print-compact', !!o.compact);
    if(typeof prepareForPrint === 'function') prepareForPrint();
    // hide empty attack / spell rows so the page isn't full of blanks
    document.querySelectorAll('#attacksTable tbody tr').forEach(tr=>{ if(![...tr.querySelectorAll('input')].some(i=>i.value)) tr.classList.add('print-empty'); });
    document.querySelectorAll('#spellsTable tbody tr').forEach(tr=>{ const n = tr.querySelector('.spell-name-select'), c = tr.querySelector('.spell-name-custom'); if(!(n && n.value) && !(c && c.value)) tr.classList.add('print-empty'); });
    buildSupplement(o);
    setTimeout(()=>window.print(), 50);
  }
  function after(){
    document.body.classList.remove('print-compact');
    document.querySelectorAll('.print-empty').forEach(t=>t.classList.remove('print-empty'));
    const s = $('printSupplement'); if(s) s.innerHTML = '';
    if(pageStyle){ pageStyle.remove(); pageStyle = null; }
  }
  window.addEventListener('afterprint', after);

  function openDlg(){
    const o = loadOpts();
    let d = $('printDlg');
    if(!d){ d = document.createElement('div'); d.id = 'printDlg'; document.body.appendChild(d); }
    const cb = (k,l)=>`<label class="row"><input type="checkbox" data-k="${k}" ${o[k]?'checked':''}> ${l}</label>`;
    d.innerHTML = `<div class="box"><h3>🖨 Print / Save as PDF</h3>
      <label class="row">Paper <select class="plain-input" data-k="paper"><option value="letter" ${o.paper==='letter'?'selected':''}>US Letter</option><option value="a4" ${o.paper==='a4'?'selected':''}>A4</option></select></label>
      ${cb('compact','Compact (fit more on a page)')}
      ${cb('inv','Add Inventory &amp; Equipment page')}${cb('invDesc','…with item descriptions')}
      ${cb('spells','Add Spell List page')}${cb('spellDesc','…with spell descriptions')}
      ${cb('summons','Add Summons stat blocks')}
      <div style="font-size:11.5px; color:var(--ink-soft); margin:8px 0;">In the print window choose <b>Save as PDF</b> as the destination.</div>
      <div style="display:flex; gap:6px; justify-content:flex-end;"><button type="button" class="btn secondary" id="prCancel">Cancel</button><button type="button" class="btn" id="prGo">Print / Save PDF</button></div></div>`;
    d.style.display = 'flex';
    const close = ()=>{ d.style.display = 'none'; };
    d.onclick = e=>{ if(e.target === d) close(); };
    $('prCancel').onclick = close;
    $('prGo').onclick = ()=>{
      const n = Object.assign({}, DEF);
      d.querySelectorAll('[data-k]').forEach(el=>{ n[el.dataset.k] = el.type === 'checkbox' ? el.checked : el.value; });
      close(); doPrint(n);
    };
  }
  function init(){
    const b = $('btnPdf'); if(!b) return;
    b.onclick = openDlg;
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
