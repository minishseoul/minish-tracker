/* Wellness and journal use the existing per-field cloud sync and meal records. */
(() => {
  let date = new Date();
  const types = [['gym','헬스'],['home','홈트'],['run','런닝'],['yoga','요가']];
  const meals = [['breakfast','아침'],['lunch','점심'],['dinner','저녁']];
  const tips = window.MinishWellnessTips;
  let currentTip = null;
  let previousTipIndex = -1;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const key = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  const selected = () => key(date);
  const day = () => data.wellness?.[selected()] || {};
  function write(field, value) {
    data.wellness ||= {}; data.wellness[selected()] ||= {};
    data.wellness[selected()][field] = value;
    save();
  }
  function week() {
    const start = new Date(date); start.setDate(start.getDate() - (start.getDay()+6)%7);
    return Array.from({length:7},(_,i) => {const d = new Date(start); d.setDate(d.getDate()+i); return d;});
  }
  function chooseTip() {
    let index = Math.floor(Math.random() * tips.length);
    if (tips.length > 1 && index === previousTipIndex) index = (index + 1 + Math.floor(Math.random() * (tips.length - 1))) % tips.length;
    previousTipIndex = index;
    currentTip = tips[index];
    return currentTip;
  }
  function header() {
    return `<div class="well-header"><div><h2>${date.getMonth()+1}월 ${date.getDate()}일</h2></div><div class="well-nav"><button type="button" data-well-move="-1" aria-label="이전 날">‹</button><button type="button" data-well-today>오늘</button><button type="button" data-well-move="1" aria-label="다음 날">›</button></div></div>`;
  }
  function diary(id) {
    return `<label class="well-label" for="${id}">일기</label><textarea id="${id}" data-well-journal class="well-textarea" rows="5" maxlength="2000" placeholder="오늘 있었던 일을 적어보세요.">${esc(day().journal||'')}</textarea><small class="well-muted">자동 저장</small>`;
  }
  function renderWellness() {
    const host = document.getElementById('wellnessContent'); if(!host) return;
    const state=day(), dates=week(), count=dates.filter(d=>data.wellness?.[key(d)]?.exercise).length;
    host.innerHTML = `${header()}<section class="well-tip-card"><div class="well-tip-text" data-well-tip-text role="status" aria-live="polite">${currentTip ? esc(currentTip) : ''}</div><button class="well-tip-button" type="button" data-well-tip>${currentTip ? '다른 문장' : '문장 보기'}</button></section><section class="well-card well-progress"><div><h3>${count>=3?'이번 주 운동 목표 달성':`이번 주 운동 ${count} / 3회`}</h3></div><div class="well-dots">${dates.map(d=>`<span class="well-dot${data.wellness?.[key(d)]?.exercise?' done':''}" title="${key(d)}">${['일','월','화','수','목','금','토'][d.getDay()]}</span>`).join('')}</div></section>
      <section class="well-card"><h3>오늘의 웰니스</h3><div class="well-checks">${[['exercise','운동'],['cleanFood','식단'],['journal','일기'],['meditation','명상']].map(([k,label])=>{const checked=k==='journal'?Boolean(state.journal?.trim()):Boolean(state[k]);return k==='journal'?`<button class="well-check${checked?' checked':''}" data-well-focus="journal" type="button"><span>${checked?'✓':'○'}</span>${label}</button>`:`<button class="well-check${checked?' checked':''}" data-well-check="${k}" aria-pressed="${checked}" type="button"><span>${checked?'✓':'○'}</span>${label}</button>`}).join('')}</div>
      ${state.exercise?`<div class="well-type"><span>오늘의 운동</span>${types.map(([k,label])=>`<button type="button" data-well-type="${k}" class="${state.exerciseType===k?'selected':''}" aria-pressed="${state.exerciseType===k}">${label}</button>`).join('')}</div>`:''}</section>
      <section class="well-card"><div class="well-section-head"><div><h3>오늘의 식사</h3></div></div><div class="well-meals">${meals.map(([k,label])=>{const m=data.meals?.[selected()]?.[k]||{};return `<div class="well-meal"><strong>${label}</strong><input data-well-meal="${k}" value="${esc(m.dish||'')}" placeholder="먹은 메뉴" aria-label="${label} 메뉴"><select data-well-rating="${k}" aria-label="${label} 식단 상태"><option value="">상태</option>${[['healthy','건강함'],['normal','보통'],['fast','패스트푸드']].map(([v,l])=>`<option value="${v}" ${m.rating===v?'selected':''}>${l}</option>`).join('')}</select><select data-well-place="${k}" aria-label="${label} 먹은 방식"><option value="">방식</option>${[['home','집밥'],['out','외식'],['delivery','배달']].map(([v,l])=>`<option value="${v}" ${m.place===v?'selected':''}>${l}</option>`).join('')}</select>${data.mealPresets?.length?`<select class="well-preset" data-well-preset="${k}" aria-label="${label} 저장 메뉴 선택"><option value="">저장 메뉴 선택</option>${data.mealPresets.map(p=>`<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('')}</select>`:''}</div>`}).join('')}</div></section><section class="well-card">${diary('wellnessJournalText')}</section>`;
  }
  function renderJournal() {
    const host=document.getElementById('journalContent'); if(!host)return;
    const entries=Object.entries(data.wellness||{}).filter(([,v])=>v?.journal?.trim()).sort(([a],[b])=>b.localeCompare(a));
    host.innerHTML=`${header()}<section class="well-card">${diary('diaryJournalText')}</section><section class="well-card"><h3>지난 일기</h3>${entries.length?entries.map(([d,v])=>`<button type="button" class="well-journal-entry" data-well-date="${esc(d)}"><strong>${esc(d)}</strong><span>${esc(v.journal)}</span></button>`).join(''):'<p class="well-muted">아직 일기가 없어요.</p>'}</section>`;
  }
  function render(view) { if(view==='wellness') renderWellness(); if(view==='diary') renderJournal(); }
  function updateMeal(type, field, value) {
    data.meals ||= {}; data.meals[selected()] ||= {}; data.meals[selected()][type] ||= {};
    data.meals[selected()][type][field]=value;
    if(field==='dish') data.meals[selected()][type].presetId=(data.mealPresets||[]).find(p=>p.name===value)?.id || null;
    save();
  }
  function wire(host, view) {
    if(!host || host.dataset.wellWired) return; host.dataset.wellWired='1';
    host.addEventListener('click', event=>{
      const b=event.target.closest('button'); if(!b)return;
      if(b.hasAttribute('data-well-tip')){const output=host.querySelector('[data-well-tip-text]');if(output)output.textContent=chooseTip();b.textContent='다른 문장'}
      else if(b.dataset.wellMove){date.setDate(date.getDate()+Number(b.dataset.wellMove));render(view)}
      else if(b.hasAttribute('data-well-today')){date=new Date();render(view)}
      else if(b.dataset.wellDate){date=new Date(`${b.dataset.wellDate}T12:00:00`);render(view);host.querySelector('textarea')?.focus()}
      else if(b.dataset.wellCheck){const k=b.dataset.wellCheck;write(k,!day()[k]);render(view)}
      else if(b.dataset.wellType){write('exerciseType',b.dataset.wellType);render(view)}
      else if(b.dataset.wellFocus)host.querySelector('textarea')?.focus();
    });
    host.addEventListener('input',event=>{
      if(event.target.hasAttribute('data-well-journal')){write('journal',event.target.value); const button=host.querySelector('[data-well-focus]');if(button){const yes=Boolean(event.target.value.trim());button.classList.toggle('checked',yes);button.querySelector('span').textContent=yes?'✓':'○'}}
      if(event.target.dataset.wellMeal)updateMeal(event.target.dataset.wellMeal,'dish',event.target.value);
    });
    host.addEventListener('change',event=>{if(event.target.dataset.wellPlace)updateMeal(event.target.dataset.wellPlace,'place',event.target.value); if(event.target.dataset.wellRating)updateMeal(event.target.dataset.wellRating,'rating',event.target.value); if(event.target.dataset.wellPreset){const p=(data.mealPresets||[]).find(p=>p.id===event.target.value);if(p){updateMeal(event.target.dataset.wellPreset,'dish',p.name);render(view)}}});
  }
  window.MinishWellness={render,wire:()=>{wire(document.getElementById('wellnessContent'),'wellness');wire(document.getElementById('journalContent'),'diary')},tipCount:tips.length};
})();
