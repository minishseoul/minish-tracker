/* Wellness uses the existing per-field cloud sync and meal records. */
(() => {
  let date = new Date();
  const types = [['gym','헬스'],['home','홈트'],['run','런닝'],['yoga','요가']];
  const meals = [['breakfast','아침','☀️'],['lunch','점심','🍴'],['dinner','저녁','🌙']];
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
    return `<div class="well-header"><div class="well-date-group"><span class="well-date-mark" aria-hidden="true"><svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="7"/><path d="M24 7v5M24 36v5M7 24h5M36 24h5M12 12l4 4M32 32l4 4M36 12l-4 4M16 32l-4 4"/></svg></span><h2>${date.getMonth()+1}월 ${date.getDate()}일</h2></div><div class="well-nav"><button type="button" data-well-move="-1" aria-label="이전 날">‹</button><button type="button" data-well-today>오늘</button><button type="button" data-well-move="1" aria-label="다음 날">›</button></div></div>`;
  }
  function renderWellness() {
    const host = document.getElementById('wellnessContent'); if(!host) return;
    const mealScroll=host.querySelector('.well-meals')?.scrollLeft||0;
    const state=day(), dates=week(), count=dates.filter(d=>data.wellness?.[key(d)]?.exercise).length;
    host.innerHTML = `${header()}<section class="well-tip-card"><div class="well-tip-copy" role="status" aria-live="polite"><p class="well-tip-text" data-well-tip-text>${currentTip ? esc(currentTip.text) : ''}</p><p class="well-tip-source" data-well-tip-source>${currentTip ? `${esc(currentTip.source)} / 발췌해 우리말로 옮김` : ''}</p></div><button class="well-tip-button" type="button" data-well-tip>${currentTip ? '다른 문장' : '문장 보기'}</button></section><section class="well-card well-progress"><div><h3>${count>=3?'이번 주 운동 목표 달성':`이번 주 운동 ${count} / 3회`}</h3></div><div class="well-dots">${dates.map(d=>`<span class="well-dot${data.wellness?.[key(d)]?.exercise?' done':''}" title="${key(d)}">${['일','월','화','수','목','금','토'][d.getDay()]}</span>`).join('')}</div></section>
      <section class="well-card"><h3>오늘의 웰니스</h3><div class="well-checks">${[['exercise','운동','💪'],['cleanFood','식단','🥗'],['meditation','명상','🧘']].map(([k,label,icon])=>{const checked=Boolean(state[k]);return `<button class="well-check${checked?' checked':''}" data-well-check="${k}" aria-pressed="${checked}" type="button"><span class="well-check-icon" aria-hidden="true">${icon}</span><span class="well-check-label">${label}</span><span class="well-check-state" aria-hidden="true">${checked?'✓':'○'}</span></button>`}).join('')}</div>
      ${state.exercise?`<div class="well-type"><span>오늘의 운동</span>${types.map(([k,label])=>`<button type="button" data-well-type="${k}" class="${state.exerciseType===k?'selected':''}" aria-pressed="${state.exerciseType===k}">${label}</button>`).join('')}</div>`:''}</section>
      <section class="well-card"><div class="well-section-head"><div><h3>오늘의 식사</h3></div></div><div class="well-meals">${meals.map(([k,label,icon])=>{const m=data.meals?.[selected()]?.[k]||{};const options=(field,items)=>items.map(([value,text,mark])=>`<button type="button" class="well-meal-choice ${m[field]===value?'selected':''}" data-meal-choice="${k}" data-meal-field="${field}" data-meal-value="${value}" aria-pressed="${m[field]===value}" aria-label="${label} ${text}"><span aria-hidden="true">${mark}</span>${text}</button>`).join('');return `<div class="well-meal"><strong><span class="well-meal-icon" aria-hidden="true">${icon}</span>${label}</strong><div class="well-meal-body"><input data-well-meal="${k}" value="${esc(m.dish||'')}" placeholder="먹은 메뉴" aria-label="${label} 메뉴"><div class="well-meal-options" role="group" aria-label="${label} 식단 상태">${options('rating',[['healthy','건강함','🥗'],['normal','보통','🍚'],['fast','패스트푸드','🍔']])}</div><div class="well-meal-options" role="group" aria-label="${label} 먹은 방식">${options('place',[['home','집밥','🏠'],['out','외식','🍽️'],['delivery','배달','🛵']])}</div></div></div>`}).join('')}</div></section>`;
    const mealRail=host.querySelector('.well-meals');
    if(mealRail)mealRail.scrollLeft=mealScroll;
  }
  function render(view) { if(view==='wellness') renderWellness(); }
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
      if(b.hasAttribute('data-well-tip')){const item=chooseTip(),output=host.querySelector('[data-well-tip-text]'),source=host.querySelector('[data-well-tip-source]');if(output)output.textContent=item.text;if(source)source.textContent=`${item.source} / 발췌해 우리말로 옮김`;b.textContent='다른 문장'}
      else if(b.dataset.wellMove){date.setDate(date.getDate()+Number(b.dataset.wellMove));render(view)}
      else if(b.hasAttribute('data-well-today')){date=new Date();render(view)}
      else if(b.dataset.wellCheck){const k=b.dataset.wellCheck;write(k,!day()[k]);render(view)}
      else if(b.dataset.wellType){write('exerciseType',b.dataset.wellType);render(view)}
      else if(b.dataset.mealChoice){const meal=b.dataset.mealChoice,field=b.dataset.mealField,value=b.dataset.mealValue;const current=data.meals?.[selected()]?.[meal]?.[field];updateMeal(meal,field,current===value?'':value);render(view)}
    });
    host.addEventListener('input',event=>{
      if(event.target.dataset.wellMeal)updateMeal(event.target.dataset.wellMeal,'dish',event.target.value);
    });
    host.addEventListener('change',event=>{if(event.target.dataset.wellPlace)updateMeal(event.target.dataset.wellPlace,'place',event.target.value); if(event.target.dataset.wellRating)updateMeal(event.target.dataset.wellRating,'rating',event.target.value); if(event.target.dataset.wellPreset){const p=(data.mealPresets||[]).find(p=>p.id===event.target.value);if(p){updateMeal(event.target.dataset.wellPreset,'dish',p.name);render(view)}}});
  }
  window.MinishWellness={render,wire:()=>{wire(document.getElementById('wellnessContent'),'wellness')},tipCount:tips.length};
})();
