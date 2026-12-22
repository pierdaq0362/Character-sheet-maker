// ============================================================================
// Summon stat block library
// Add new creatures here — nothing else needs to change to make them
// available from the "+ Add Summon" picker.
// Ability scores are raw 5e SRD scores; toHit/dc are already-computed
// bonuses from the stat block (not derived from the character sheet).
// ============================================================================

// ---------------------------------------------------------------------------
// Level-scaled summons: an entry may carry dynamic(ctx) which returns overrides
// (hp, ac, traits, actions…). ctx comes from the sheet (Artificer level, Int mod,
// proficiency bonus, spell save DC / attack). resolveSummonDef() is used everywhere
// the stat block is read.
// ---------------------------------------------------------------------------
function summonSheetCtx(){
  const txt = (document.querySelector('[name="classLevel"]')||{}).value || '';
  const m = txt.match(/artificer\D*(\d+)/i) || txt.match(/(\d+)/);
  let level = m ? parseInt(m[1],10) : 0;
  if(!level && typeof ACTIVE !== 'undefined' && ACTIVE.level) level = ACTIVE.level;
  level = Math.max(1, level || 1);
  let intMod = 0; try { intMod = currentAbilityMod('int'); } catch(e){}
  const prof = parseInt(((document.getElementById('profBonus')||{}).textContent||'+2').replace('+',''),10) || 2;
  return { level, intMod, prof, dc: 8 + prof + intMod, atk: prof + intMod };
}
function resolveSummonDef(libId){
  const base = SUMMON_LIBRARY[libId]; if(!base) return base;
  if(typeof base.dynamic !== 'function') return base;
  return Object.assign({}, base, base.dynamic(summonSheetCtx(), base));
}
window.resolveSummonDef = resolveSummonDef;

function cannonDynamic(c, base){
  const x = c.level >= 9 ? '3d8' : '2d8';   // Explosive Cannon (9th): +1d8
  const acts = [], traits = [
    { name:"Immunities", text:"Immune to poison and psychic damage." },
    { name:"Command (bonus action)", text:"On your turn, use a bonus action to command it (within 60 ft). It then takes ONE action of its type, or the Dodge action. If you don't command it, it only Dodges. It can move 15 ft as part of the command. Lasts 1 hour or until destroyed/dismissed." },
    { name:"Create / Dismiss", text:"Created as an action (once per long rest, or by spending a spell slot) with Tinker's Tools within 5 ft; it can be dismissed at any time (no action). You can have only one (two at 15th)." }
  ];
  if(c.level >= 15) traits.push({ name:"Fortified Position (15th)", text:"You and allies within 10 ft of the cannon have half cover." });
  if(base.cannon === 'flame') acts.push({ name:"Flamethrower", save:{ ability:"Dex", dc:c.dc }, damage:x, type:"fire", text:`15-ft cone. Each creature makes a Dexterity save (DC ${c.dc}) or takes ${x} fire damage, half on a success. Flammable objects not worn/carried ignite.` });
  if(base.cannon === 'ballista') acts.push({ name:"Force Ballista", toHit:c.atk, damage:x, type:"force", text:`Ranged spell attack, range 120 ft. On a hit: ${x} force damage and the target is pushed up to 5 ft away from the cannon.` });
  if(base.cannon === 'protector') acts.push({ name:"Protector", damage:`1d8+${Math.max(1,c.intMod)}`, type:"temp HP", text:"Emits a burst of positive energy: it and each creature of your choice within 10 ft gain temporary hit points equal to 1d8 + your Int modifier (min +1)." });
  if(c.level >= 9) acts.push({ name:"Detonate (9th)", save:{ ability:"Dex", dc:c.dc }, damage:"3d8", type:"force", text:`Use your action (within 60 ft) to destroy it: each creature in a 20-ft radius makes a Dexterity save (DC ${c.dc}) or takes 3d8 force damage, half on a success.` });
  return { hp: 5*c.level, hitDice: `5 × Artificer level (${c.level})`, traits, actions: acts, senses: "—" };
}

const SUMMON_LIBRARY = {
  cannonFlamethrower: {
    name: "Eldritch Cannon – Flamethrower",
    size: "Small or Tiny", type: "construct", alignment: "unaligned", cr: "—",
    ac: 18, hp: 5, hitDice: "5 × Artificer level", speed: "15 ft. (move up to 15 ft. as part of your bonus-action command)",
    abilities: { str:10, dex:10, con:10, int:10, wis:10, cha:10 },
    skills: "—",
    senses: "—",
    languages: "—",
    cannon: "flame",
    dynamic: cannonDynamic,
    traits: [], actions: []
  },
  cannonBallista: {
    name: "Eldritch Cannon – Force Ballista",
    size: "Small or Tiny", type: "construct", alignment: "unaligned", cr: "—",
    ac: 18, hp: 5, hitDice: "5 × Artificer level", speed: "15 ft. (move up to 15 ft. as part of your bonus-action command)",
    abilities: { str:10, dex:10, con:10, int:10, wis:10, cha:10 },
    skills: "—",
    senses: "—",
    languages: "—",
    cannon: "ballista",
    dynamic: cannonDynamic,
    traits: [], actions: []
  },
  cannonProtector: {
    name: "Eldritch Cannon – Protector",
    size: "Small or Tiny", type: "construct", alignment: "unaligned", cr: "—",
    ac: 18, hp: 5, hitDice: "5 × Artificer level", speed: "15 ft. (move up to 15 ft. as part of your bonus-action command)",
    abilities: { str:10, dex:10, con:10, int:10, wis:10, cha:10 },
    skills: "—",
    senses: "—",
    languages: "—",
    cannon: "protector",
    dynamic: cannonDynamic,
    traits: [], actions: []
  },
  brassweaver: {
    name: "Brassweaver – The Lockpicker",
    size: "Tiny", type: "construct", alignment: "unaligned", cr: "—",
    ac: 16, hp: 25, hitDice: "—", speed: "30 ft., climb 20 ft.",
    abilities: { str:4, dex:18, con:12, int:10, wis:10, cha:1 },
    skills: "Sleight of Hand +8 (lock-picking), Thieves' Tools proficiency",
    senses: "darkvision 30 ft., passive Perception 10",
    languages: "understands its owner's commands but can't speak",
    traits: [
      { name:"Autonomous Movement", text:"Follows its owner, explores nearby areas, and performs simple instructions." },
      { name:"Master Locksmith", text:"Proficient with Thieves' Tools; +8 to Dexterity (Sleight of Hand) checks made to pick locks." },
      { name:"Eight-Legged Escape", text:"Advantage on checks to escape restraints; can move through spaces as narrow as 1 inch without squeezing." },
      { name:"Self-Repair", text:"Regains 5 HP after a long rest if it has at least 1 HP remaining." },
      { name:"Master Key (1/long rest)", text:"Automatically unlocks one nonmagical locked door or mechanism. Doesn't work on magical locks or seals." }
    ],
    actions: [
      { name:"Lockbreaker", text:"Attempts to unlock a nonmagical lock (Dexterity (Sleight of Hand) +8). Complex locks may require a check." }
    ]
  },
  pseudodragon: {
    name: "Pseudodragon",
    size: "Tiny", type: "dragon", alignment: "neutral good", cr: "1/4",
    ac: 13, hp: 7, hitDice: "2d4+2", speed: "15 ft., fly 60 ft.",
    abilities: { str:6, dex:15, con:13, int:10, wis:12, cha:10 },
    skills: "Perception +5, Stealth +4",
    senses: "blindsight 10 ft., darkvision 60 ft., passive Perception 15",
    languages: "understands Common and Draconic but can't speak",
    traits: [
      { name:"Keen Senses", text:"Advantage on Wisdom (Perception) checks that rely on sight, hearing, or smell." },
      { name:"Magic Resistance", text:"Advantage on saving throws against spells and other magical effects." },
      { name:"Limited Telepathy", text:"Can telepathically share simple ideas, emotions, and images with a creature within 100 ft. that can understand a language." }
    ],
    actions: [
      { name:"Bite", toHit:4, damage:"1d4+2", type:"piercing", text:"Melee Weapon Attack, reach 5 ft., one target." },
      { name:"Sting", toHit:4, damage:"1d4+2", type:"poison", text:"Melee Weapon Attack, reach 5 ft., one creature." },
      { name:"Sting — Poison Save", save:{ ability:"Con", dc:11 }, text:"On a hit from Sting, target must succeed or be poisoned 1 hour (unconscious too if it fails by 5+)." }
    ]
  },
  desertPseudodragon: {
    name: "Desert Pseudodragon",
    size: "Tiny", type: "dragon", alignment: "neutral good", cr: "1/4",
    ac: 13, hp: 7, hitDice: "2d4+2", speed: "15 ft., fly 60 ft.",
    abilities: { str:6, dex:15, con:13, int:10, wis:12, cha:10 },
    skills: "Perception +5, Stealth +6",
    senses: "blindsight 10 ft., darkvision 60 ft., passive Perception 15",
    languages: "understands Common and Draconic but can't speak",
    traits: [
      { name:"Variant note", text:"Desert variant — no poison stinger. Sandy-colored scales in place of the standard Pseudodragon's coloring." },
      { name:"Keen Senses", text:"Advantage on Wisdom (Perception) checks that rely on sight, hearing, or smell." },
      { name:"Magic Resistance", text:"Advantage on saving throws against spells and other magical effects." },
      { name:"Limited Telepathy", text:"Can telepathically share simple ideas, emotions, and images with a creature within 100 ft. that can understand a language." },
      { name:"Desert Camouflage", text:"Advantage on Dexterity (Stealth) checks made to hide in sandy or rocky terrain." }
    ],
    actions: [
      { name:"Bite", toHit:4, damage:"1d4+2", type:"piercing", text:"Melee Weapon Attack, reach 5 ft., one target." }
    ]
  },
  imp: {
    name: "Imp",
    size: "Tiny", type: "fiend (devil, shapechanger)", alignment: "lawful evil", cr: "1",
    ac: 13, hp: 10, hitDice: "3d4+3", speed: "20 ft., fly 40 ft.",
    abilities: { str:6, dex:17, con:13, int:11, wis:12, cha:14 },
    skills: "Deception +4, Insight +3, Persuasion +4, Stealth +5",
    senses: "darkvision 120 ft., passive Perception 11",
    languages: "Infernal, Common",
    traits: [
      { name:"Shapechanger", text:"Can polymorph into a rat, raven, or spider, or back into its true form (a bonus action). Stats stay the same in each form except as noted." },
      { name:"Devil's Sight", text:"Magical darkness doesn't impede its darkvision." },
      { name:"Magic Resistance", text:"Advantage on saving throws against spells and other magical effects." }
    ],
    actions: [
      { name:"Sting (bite in beast form)", toHit:5, damage:"1d4+3", type:"piercing", text:"Melee Weapon Attack, reach 5 ft., one target." },
      { name:"Sting — Poison", damage:"3d6", type:"poison", text:"On a hit from Sting, add this poison damage." },
      { name:"Invisibility", text:"The imp and anything it's wearing/carrying turn invisible until it attacks, or as a bonus action to end it." }
    ]
  },
  homunculusServant: {
    name: "Homunculus Servant",
    size: "Tiny", type: "construct", alignment: "neutral", cr: "—",
    ac: 13, hp: 5, hitDice: "Artificer level + Int mod", speed: "20 ft., fly 30 ft.",
    abilities: { str:4, dex:15, con:12, int:10, wis:10, cha:7 },
    skills: "Perception +4 (adds your proficiency bonus), Stealth +4",
    senses: "darkvision 60 ft., passive Perception 10",
    languages: "understands the languages you know",
    dynamic: function(c){
      return {
        hp: Math.max(1, c.level + c.intMod), hitDice: `Artificer level ${c.level} + Int mod ${c.intMod}`,
        traits: [
          { name:"Evasion", text:"If it is subjected to an effect that allows a Dexterity save for half damage, it takes no damage on a success and half on a failure." },
          { name:"Telepathic Bond", text:"While within 120 ft. of you, you can communicate telepathically and, as a bonus action, see/hear through its senses." }
        ],
        actions: [
          { name:"Force Strike", toHit:c.atk, damage:`1d4+${c.prof}`, type:"force", text:`Ranged spell attack, range 30 ft. (uses your spell attack bonus). 1d4 + your proficiency bonus force damage. It acts only when you command it (bonus action), or it Dodges.` }
        ]
      };
    },
    traits: [], actions: []
  },
  giantSpider: {
    name: "Giant Spider",
    size: "Large", type: "beast", alignment: "unaligned", cr: "1",
    ac: 14, hp: 26, hitDice: "4d10+4", speed: "30 ft., climb 30 ft.",
    abilities: { str:14, dex:16, con:12, int:2, wis:11, cha:4 },
    skills: "Stealth +7",
    senses: "blindsight 10 ft., darkvision 60 ft., passive Perception 10",
    languages: "—",
    traits: [
      { name:"Spider Climb", text:"Can climb difficult surfaces, including upside down on ceilings, without needing an ability check." },
      { name:"Web Sense", text:"While in contact with a web, knows the exact location of any other creature in contact with the same web." },
      { name:"Web Walker", text:"Ignores movement restrictions caused by webbing." }
    ],
    actions: [
      { name:"Bite", toHit:5, damage:"1d8+3", type:"piercing", text:"Melee Weapon Attack, reach 5 ft., one creature." },
      { name:"Bite — Poison Save", save:{ ability:"Con", dc:11 }, damage:"2d8", type:"poison", text:"On a hit from Bite, target makes this save; on a fail it takes this poison damage and is poisoned (half damage and no poisoned condition on a success)." },
      { name:"Web (recharge 5–6)", save:{ ability:"Dex", dc:13 }, text:"Ranged, 60/120 ft., one creature. On a failed save the target is restrained by webbing (repeatable escape DC 13 Str check or by dealing 5 damage to the web, AC 10)." }
    ]
  }
};

// ============================================================================
// Summons section UI — active-summons list, add picker, and a stat-block
// drawer with roll buttons. Self-contained like js/data/spells.js: doesn't
// touch js/app.js. Persistence rides on the sheet's existing generic
// [name]-field save/load via the hidden #activeSummonsField input.
// ============================================================================

(function(){

  function _d(nSides){ return 1 + Math.floor(Math.random() * nSides); }

  function rollDiceExpression(expr){
    if(!expr) return null;
    const terms = expr.match(/[+-]?[^+-]+/g) || [];
    let total = 0;
    const parts = [];
    terms.forEach(raw=>{
      const trimmed = raw.trim();
      const sign = trimmed.startsWith('-') ? -1 : 1;
      const term = trimmed.replace(/^[+-]/, '').trim();
      const diceMatch = term.match(/^(\d+)d(\d+)$/i);
      if(diceMatch){
        const n = parseInt(diceMatch[1],10), s = parseInt(diceMatch[2],10);
        const rolls = [];
        for(let i=0;i<n;i++) rolls.push(_d(s));
        const sum = rolls.reduce((a,b)=>a+b,0);
        total += sign*sum;
        parts.push(`${sign<0?'-':''}${n}d${s} [${rolls.join('+')}]`);
      } else if(/^\d+$/.test(term)){
        const val = parseInt(term,10);
        total += sign*val;
        parts.push(`${sign<0?'-':'+'}${val}`);
      } else if(term){
        parts.push(term);
      }
    });
    return { total, breakdown: parts.join(' ') };
  }

  function abilityMod(score){ return Math.floor((score-10)/2); }
  function fmtMod(n){ return (n>=0?'+':'') + n; }

  // ---------------------------------------------------------------------
  // Active-summons state (persisted via the hidden #activeSummonsField
  // input, which the sheet's own generic save/load already picks up)
  // ---------------------------------------------------------------------
  function readActive(){
    const field = document.getElementById('activeSummonsField');
    if(!field || !field.value) return [];
    try {
      const arr = JSON.parse(field.value);
      return Array.isArray(arr) ? arr : [];
    } catch(e){ return []; }
  }
  function writeActive(list){
    const field = document.getElementById('activeSummonsField');
    if(field) field.value = JSON.stringify(list);
  }

  function addSummon(libId){
    const def = resolveSummonDef(libId);
    if(!def) return;
    const list = readActive();
    const maxHp = typeof def.hp === 'number' ? def.hp : null;
    list.push({ id: `${libId}_${Date.now()}`, libId, currentHp: maxHp });
    writeActive(list);
    renderSummonsList();
    if(typeof showToast === 'function') showToast(`${def.name} added to Summons.`);
  }
  function removeSummon(instanceId){
    const gone = readActive().find(s => s.id === instanceId);
    if(gone && gone.equip && window.InventoryAPI) Object.values(gone.equip).forEach(it=> window.InventoryAPI.give(it));
    const list = readActive().filter(s => s.id !== instanceId);
    writeActive(list);
    renderSummonsList();
  }
  function updateSummonHp(instanceId, hp){
    const list = readActive();
    const entry = list.find(s => s.id === instanceId);
    if(entry){ entry.currentHp = hp; writeActive(list); }
  }

  // ---------------------------------------------------------------------
  // Main-page summons list
  // ---------------------------------------------------------------------
  // ---------------------------------------------------------------------
  // Equipment slots for summons
  // ---------------------------------------------------------------------
  const SUMMON_SLOTS = [
    ['head','Head','🪖'],['neck','Neck','📿'],['back','Back','🧥'],['body','Body / barding','🦺'],
    ['main','Main hand','🗡️'],['off','Off hand','🛡️'],['feet','Feet / paws','🥾'],['trinket','Trinket','✨']
  ];
  const _esc = t => String(t==null?'':t).replace(/[&<>"]/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  function gearAc(entry){
    let b = 0;
    Object.values((entry && entry.equip) || {}).forEach(it=>{
      b += (parseFloat(it.acBonus) || 0);
      if(it.cat === 'armor' && it.armorType === 'Shield') b += (parseFloat(it.ac) || 2);
    });
    return b;
  }
  function acText(def, entry){
    const g = gearAc(entry);
    return g ? `${def.ac + g} (${def.ac}${g>0?'+':''}${g} gear)` : `${def.ac}`;
  }
  function slotsHtml(entry){
    const eq = entry.equip || {};
    return `<div class="statblock-section-title">Equipment slots</div>
      <div id="smSlots" style="display:grid; grid-template-columns:repeat(2,1fr); gap:6px; margin:6px 0 10px;">
      ${SUMMON_SLOTS.map(([k,l,i])=>{
        const it = eq[k];
        return `<div class="sm-slot" data-slot="${k}" style="border:1.5px ${it?'solid var(--gold)':'dashed var(--line)'}; border-radius:8px; padding:5px 7px; min-height:48px; cursor:pointer; background:${it?'var(--highlight)':'var(--surface-t)'}; position:relative; font-size:12px;">
          <div style="font-size:9px; text-transform:uppercase; letter-spacing:.06em; color:var(--ink-soft);">${i} ${l}</div>
          ${it ? `<b>${_esc(it.name)}</b>${it.acBonus?` <span style="color:var(--ink-soft)">(+${_esc(it.acBonus)} AC)</span>`:''}${it.note?`<div style="font-size:10.5px;color:var(--ink-soft)">${_esc(it.note)}</div>`:''}<button type="button" class="sm-x" title="Unequip" style="position:absolute;top:1px;right:4px;border:none;background:none;cursor:pointer;color:var(--ink-soft);">✕</button>`
                 : `<span style="color:var(--ink-soft)">empty</span>`}
        </div>`;
      }).join('')}
      </div>`;
  }
  function wireSlots(instanceId){
    const body = document.getElementById('summonDrawerBody');
    body.querySelectorAll('.sm-slot').forEach(el=>{
      const slot = el.dataset.slot;
      el.addEventListener('click', e=>{
        if(e.target.classList.contains('sm-x')){
          const list = readActive(); const en = list.find(s=>s.id===instanceId);
          if(en && en.equip && en.equip[slot]){
            if(window.InventoryAPI) window.InventoryAPI.give(en.equip[slot]);
            delete en.equip[slot]; writeActive(list); openSummonDrawer(instanceId); renderSummonsList();
          }
          return;
        }
        openSlotPicker(instanceId, slot);
      });
    });
  }
  function openSlotPicker(instanceId, slot){
    const old = document.getElementById('smPicker'); if(old) old.remove();
    const label = SUMMON_SLOTS.find(x=>x[0]===slot)[1];
    const inv = window.InventoryAPI ? window.InventoryAPI.list() : [];
    const o = document.createElement('div');
    o.id = 'smPicker';
    o.style.cssText = 'position:fixed; inset:0; background:rgba(0,0,0,.5); z-index:320; display:flex; align-items:center; justify-content:center; padding:16px;';
    o.innerHTML = `<div style="background:var(--surface); color:var(--ink); border-radius:10px; padding:14px; width:min(420px,100%); max-height:80vh; overflow:auto;">
      <div style="display:flex; align-items:center; margin-bottom:8px;"><b style="flex:1">Equip: ${_esc(label)}</b><button type="button" id="smPickX" class="btn small">✕</button></div>
      <div style="font-size:11px; color:var(--ink-soft); margin-bottom:4px;">From your inventory (moves the item to the summon)</div>
      <div id="smInv" style="display:flex; flex-direction:column; gap:3px; margin-bottom:10px;">
        ${inv.length ? inv.map(i=>`<button type="button" class="btn small" data-id="${_esc(i.id)}" style="text-align:left;">${_esc(i.name)}${i.qty>1?' ×'+i.qty:''}</button>`).join('') : '<i style="font-size:12px;color:var(--ink-soft)">No unequipped items in your inventory.</i>'}
      </div>
      <div style="font-size:11px; color:var(--ink-soft); margin-bottom:4px;">Or a custom item</div>
      <input class="plain-input" id="smName" placeholder="Name (e.g. Leather collar)" style="width:100%; margin-bottom:4px;">
      <div style="display:flex; gap:4px; margin-bottom:6px;">
        <input class="plain-input" id="smAc" type="number" placeholder="AC bonus" style="width:90px;">
        <input class="plain-input" id="smNote" placeholder="Note / effect" style="flex:1;">
      </div>
      <button type="button" class="btn small" id="smAdd">Equip custom item</button>
    </div>`;
    document.body.appendChild(o);
    const close = ()=>o.remove();
    const equip = item=>{
      const list = readActive(); const en = list.find(s=>s.id===instanceId); if(!en) return close();
      en.equip = en.equip || {};
      if(en.equip[slot] && window.InventoryAPI) window.InventoryAPI.give(en.equip[slot]);
      en.equip[slot] = item; writeActive(list); close(); openSummonDrawer(instanceId); renderSummonsList();
    };
    o.addEventListener('click', e=>{ if(e.target===o) close(); });
    o.querySelector('#smPickX').onclick = close;
    o.querySelectorAll('#smInv button').forEach(b=> b.onclick = ()=>{
      const it = window.InventoryAPI.take(b.dataset.id);
      if(it) equip(it);
    });
    o.querySelector('#smAdd').onclick = ()=>{
      const name = o.querySelector('#smName').value.trim(); if(!name) return;
      equip({name, cat:'gear', acBonus: parseFloat(o.querySelector('#smAc').value) || 0, note: o.querySelector('#smNote').value.trim()});
    };
  }

  function renderSummonsList(){
    const container = document.getElementById('summonsList');
    if(!container) return;
    const list = readActive();
    if(!list.length){
      container.innerHTML = `<div class="summons-empty">No summons yet — click "+ Add Summon" (familiar, pet, construct, whatever your table calls it).</div>`;
      return;
    }
    container.innerHTML = list.map(s=>{
      const def = resolveSummonDef(s.libId);
      if(!def) return '';
      const hpText = (typeof def.hp === 'number') ? `${s.currentHp!=null?s.currentHp:def.hp}/${def.hp} HP` : 'HP varies';
      return `<div class="summon-chip" data-id="${s.id}">
        <div>
          <div class="sc-name">${_esc(s.nickname || def.name)}</div>
          <div class="sc-meta">${s.nickname ? _esc(def.name)+' · ' : ''}${hpText} · AC ${acText(def, s)}${Object.keys(s.equip||{}).length?` · 🎒${Object.keys(s.equip).length}`:''}</div>
        </div>
        <button type="button" class="sc-remove" title="Remove">✕</button>
      </div>`;
    }).join('');

    container.querySelectorAll('.summon-chip').forEach(chip=>{
      const id = chip.dataset.id;
      chip.addEventListener('click', (e)=>{
        if(e.target.classList.contains('sc-remove')) return;
        openSummonDrawer(id);
      });
      chip.querySelector('.sc-remove').addEventListener('click', (e)=>{
        e.stopPropagation();
        removeSummon(id);
      });
    });
  }

  // ---------------------------------------------------------------------
  // "+ Add Summon" picker
  // ---------------------------------------------------------------------
  function openSummonPicker(){
    const listEl = document.getElementById('summonPickerList');
    listEl.innerHTML = Object.keys(SUMMON_LIBRARY).map(id=>[id, resolveSummonDef(id)]).map(([id, def])=>`
      <div class="summon-picker-item" data-id="${id}">
        <span class="sp-name">${def.name}</span>
        <span class="sp-meta">${def.size} ${def.type} · CR ${def.cr}</span>
      </div>`).join('');
    listEl.querySelectorAll('.summon-picker-item').forEach(item=>{
      item.addEventListener('click', ()=>{
        addSummon(item.dataset.id);
        closeSummonPicker();
      });
    });
    document.getElementById('summonPickerOverlay').style.display = 'flex';
  }
  function closeSummonPicker(){
    document.getElementById('summonPickerOverlay').style.display = 'none';
  }

  // ---------------------------------------------------------------------
  // Stat block drawer + rolling
  // ---------------------------------------------------------------------
  function buildActionRollHtml(def, action){
    let html = '';
    if(action.toHit != null){
      const roll = _d(20);
      const total = roll + action.toHit;
      html += `<div class="roll-line">Attack roll: <span class="roll-total">${total}</span> (d20: ${roll} + ${action.toHit})</div>`;
    }
    if(action.save){
      html += `<div class="roll-line">Target makes a <strong>${action.save.ability} saving throw</strong> (DC ${action.save.dc}).</div>`;
    }
    if(action.damage){
      const result = rollDiceExpression(action.damage);
      if(result){
        html += `<div class="roll-line">Damage (${action.damage}${action.type?`, ${action.type}`:''}): <span class="roll-total">${result.total}</span><br><span class="roll-note" style="margin-top:0;">${result.breakdown}</span></div>`;
      }
    }
    if(action.text) html += `<div class="roll-note">${action.text}</div>`;
    return html || `<div class="desc-text">${action.text || 'No roll needed for this.'}</div>`;
  }

  function renderStatBlock(def, instanceId){
    const abilities = ['str','dex','con','int','wis','cha'];
    const hpRow = (typeof def.hp === 'number')
      ? `<div class="statblock-hp-row">HP:
          <input type="number" id="summonHpInput" min="0" value="${(readActive().find(s=>s.id===instanceId)||{}).currentHp ?? def.hp}">
          / ${def.hp}
        </div>`
      : `<div class="statblock-hp-row">HP: ${def.hp}</div>`;

    return `
      <div class="statblock-head">
        <div class="sb-type">${def.size} ${def.type}, ${def.alignment}</div>
      </div>
      <div class="statblock-core">
        <div><strong>AC</strong> ${acText(def, readActive().find(s=>s.id===instanceId))}</div>
        <div><strong>Speed</strong> ${def.speed}</div>
        <div><strong>CR</strong> ${def.cr}</div>
      </div>
      ${hpRow}
      <div class="statblock-abilities">
        ${abilities.map(a=>`<div><div class="ab-label">${a}</div><div class="ab-score">${def.abilities[a]} (${fmtMod(abilityMod(def.abilities[a]))})</div></div>`).join('')}
      </div>
      <div class="statblock-core" style="flex-direction:column; gap:3px;">
        <div><strong>Skills</strong> ${def.skills}</div>
        <div><strong>Senses</strong> ${def.senses}</div>
        <div><strong>Languages</strong> ${def.languages}</div>
      </div>
      <div class="statblock-section-title">Traits</div>
      ${def.traits.map(t=>`<div class="statblock-trait"><strong>${t.name}.</strong> ${t.text}</div>`).join('')}
      <div class="statblock-section-title">Actions</div>
      ${def.actions.map((a,i)=>`
        <div class="statblock-action" data-action-idx="${i}">
          <div class="sa-info">
            <div class="sa-name">${a.name}${a.toHit!=null?` <span style="font-weight:400;color:var(--ink-soft);">(${fmtMod(a.toHit)} to hit)</span>`:''}${a.save?` <span style="font-weight:400;color:var(--ink-soft);">(DC ${a.save.dc} ${a.save.ability})</span>`:''}</div>
            <div class="sa-text">${a.text||''}</div>
          </div>
          <button type="button" class="sa-roll" title="Roll">🎲</button>
        </div>`).join('')}
    `;
  }

  function openSummonDrawer(instanceId){
    const list = readActive();
    const entry = list.find(s => s.id === instanceId);
    if(!entry) return;
    const def = resolveSummonDef(entry.libId);
    if(!def) return;

    document.getElementById('summonDrawerTitle').textContent = entry.nickname || def.name;
    const body = document.getElementById('summonDrawerBody');
    body.innerHTML = `<div style="display:flex; align-items:center; gap:6px; margin-bottom:8px;"><label for="summonNick" style="font-size:12px; color:var(--ink-soft);">Nickname</label><input class="plain-input" id="summonNick" maxlength="40" placeholder="${_esc(def.name)}" value="${_esc(entry.nickname||'')}" style="flex:1;"></div>` + renderStatBlock(def, instanceId) + slotsHtml(entry);
    const nick = document.getElementById('summonNick');
    nick.addEventListener('input', ()=>{
      const l = readActive(); const en = l.find(x=>x.id===instanceId); if(!en) return;
      en.nickname = nick.value.trim(); writeActive(l);
      document.getElementById('summonDrawerTitle').textContent = en.nickname || def.name;
      renderSummonsList();
    });
    wireSlots(instanceId);

    const hpInput = document.getElementById('summonHpInput');
    if(hpInput){
      hpInput.addEventListener('input', ()=>{
        updateSummonHp(instanceId, parseInt(hpInput.value,10) || 0);
        renderSummonsList();
      });
    }
    body.querySelectorAll('.statblock-action').forEach(row=>{
      const idx = parseInt(row.dataset.actionIdx, 10);
      row.querySelector('.sa-roll').addEventListener('click', ()=>{
        openSpellStyleModal(def.name, buildActionRollHtml(def, def.actions[idx]));
      });
    });

    document.getElementById('summonDrawerOverlay').style.display = 'flex';
  }
  function closeSummonDrawer(){
    document.getElementById('summonDrawerOverlay').style.display = 'none';
    renderSummonsList();
  }

  // Reuses the same modal overlay the Spellbook uses (js/data/spells.js
  // wires #spellModalOverlay's close/backdrop/escape behavior already;
  // this just fills and shows it, same as that file's openSpellModal).
  function openSpellStyleModal(title, bodyHtml){
    const overlay = document.getElementById('spellModalOverlay');
    if(!overlay) return;
    document.getElementById('spellModalKicker').textContent = 'Roll';
    document.getElementById('spellModalTitle').textContent = title;
    document.getElementById('spellModalBody').innerHTML = bodyHtml;
    overlay.style.display = 'flex';
  }

  // ---------------------------------------------------------------------
  // Wiring
  // ---------------------------------------------------------------------
  function init(){
    renderSummonsList();

    const addBtn = document.getElementById('btnAddSummon');
    const pickerClose = document.getElementById('summonPickerClose');
    const pickerOverlay = document.getElementById('summonPickerOverlay');
    if(addBtn) addBtn.addEventListener('click', openSummonPicker);
    if(pickerClose) pickerClose.addEventListener('click', closeSummonPicker);
    if(pickerOverlay) pickerOverlay.addEventListener('click', (e)=>{ if(e.target===pickerOverlay) closeSummonPicker(); });

    const drawerOverlay = document.getElementById('summonDrawerOverlay');
    const drawerClose = document.getElementById('btnCloseSummonDrawer');
    if(drawerClose) drawerClose.addEventListener('click', closeSummonDrawer);
    if(drawerOverlay) drawerOverlay.addEventListener('click', (e)=>{ if(e.target===drawerOverlay) closeSummonDrawer(); });

    document.addEventListener('keydown', (e)=>{
      if(e.key !== 'Escape') return;
      closeSummonPicker();
      closeSummonDrawer();
    });

    // Load File doesn't fire input/change events on restored fields, so
    // re-render shortly after a file is chosen to pick up loaded summons.
    const fileInput = document.getElementById('fileInput');
    if(fileInput) fileInput.addEventListener('change', ()=> setTimeout(renderSummonsList, 400));
  }

  if(document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
