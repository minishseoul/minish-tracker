/* Wellness uses the existing per-field cloud sync and meal records. */
(() => {
  let date = new Date();
  let followsToday = true;
  const weekdays = ['일', '월', '화', '수', '목', '금', '토'];
  const exerciseGoal = 3;
  const types = [['gym','헬스'],['home','홈트'],['run','런닝'],['yoga','요가']];
  const meals = [['breakfast','아침','☀️'],['lunch','점심','🍴'],['dinner','저녁','🌙']];
  const tips = window.MinishWellnessTips;
  let currentTip = null;
  let previousTipIndex = -1;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const key = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  const monthDay = d => `${d.getMonth() + 1}/${d.getDate()}`;
  const dateLabel = d => `${d.getMonth() + 1}월 ${d.getDate()}일`;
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
  function header(dates, todayKey) {
    const cells = dates.map(d => {
      const dayKey = key(d);
      const weekday = weekdays[d.getDay()];
      const isToday = dayKey === todayKey;
      return `<button type="button" data-well-date="${dayKey}" aria-label="${d.getFullYear()}년 ${dateLabel(d)} ${weekday}요일" aria-pressed="${dayKey === selected()}"${isToday ? ' aria-current="date"' : ''}>
        <span class="well-calendar-day">${weekday}</span><time datetime="${dayKey}">${monthDay(d)}</time>
        <span class="well-calendar-today" aria-hidden="true">${isToday ? '오늘' : ''}</span>
      </button>`;
    }).join('');
    return `<section class="well-calendar" aria-label="기록 날짜">
      <div class="well-header">
        <h2><time datetime="${selected()}"><span>${dateLabel(date)}</span> <span class="well-heading-weekday">${weekdays[date.getDay()]}요일</span></time></h2>
        <div class="well-nav"><button type="button" data-well-move="-1" aria-label="이전 날">‹</button><button type="button" data-well-today>오늘</button><button type="button" data-well-move="1" aria-label="다음 날">›</button></div>
      </div>
      <div class="well-calendar-grid" role="group" aria-label="주간 날짜 선택">${cells}</div>
    </section>`;
  }
  function exerciseSummary(dates, todayKey) {
    const weekDays = dates.map(d => ({ date: d, exercised: Boolean(data.wellness?.[key(d)]?.exercise) }));
    const count = weekDays.filter(day => day.exercised).length;
    const currentWeek = dates.some(d => key(d) === todayKey);
    const days = weekDays.map(({date: d, exercised}) => `<li>
      <span class="well-exercise-weekday">${weekdays[d.getDay()]}</span>
      <span class="well-exercise-mark${exercised ? ' done' : ''}" role="img" aria-label="${dateLabel(d)} ${exercised ? '운동함' : '운동 기록 없음'}">${exercised ? '✓' : ''}</span>
    </li>`).join('');
    return `<section class="well-card well-exercise-summary" aria-labelledby="well-exercise-title">
      <div class="well-exercise-head">
        <div><h3 id="well-exercise-title">${currentWeek ? '이번 주 운동' : '주간 운동'}</h3><p class="well-exercise-range">${monthDay(dates[0])} ~ ${monthDay(dates[6])}</p></div>
        <div class="well-exercise-total">${count >= exerciseGoal ? '<span class="well-exercise-met">목표 달성</span>' : ''}<span><strong>${count}</strong> / ${exerciseGoal}회</span></div>
      </div>
      <progress class="well-exercise-progress" value="${Math.min(count, exerciseGoal)}" max="${exerciseGoal}" aria-label="주간 운동 목표"></progress>
      <ul class="well-exercise-days" role="list">${days}</ul>
    </section>`;
  }
  function renderWellness() {
    const host = document.getElementById('wellnessContent'); if(!host) return;
    const today = new Date();
    if (followsToday) date = today;
    const todayKey = key(today);
    const isToday = selected() === todayKey;
    const mealScroll=host.querySelector('.well-meals')?.scrollLeft||0;
    const state=day(), dates=week();
    host.innerHTML = `${header(dates, todayKey)}<section class="well-tip-card"><div class="well-tip-copy" role="status" aria-live="polite"><p class="well-tip-text" data-well-tip-text>${currentTip ? esc(currentTip.text) : ''}</p><p class="well-tip-source" data-well-tip-source>${currentTip ? `${esc(currentTip.source)} / 발췌해 우리말로 옮김` : ''}</p></div><button class="well-tip-button" type="button" data-well-tip>${currentTip ? '다른 문장' : '문장 보기'}</button></section>
      <section class="well-card"><h3>${isToday ? '오늘의 웰니스' : '웰니스 기록'}</h3><div class="well-checks">${[['exercise','운동','💪'],['cleanFood','식단','🥗'],['meditation','명상','🧘']].map(([k,label,icon])=>{const checked=Boolean(state[k]);return `<button class="well-check${checked?' checked':''}" data-well-check="${k}" aria-pressed="${checked}" type="button"><span class="well-check-icon" aria-hidden="true">${icon}</span><span class="well-check-label">${label}</span><span class="well-check-state" aria-hidden="true">${checked?'✓':'○'}</span></button>`}).join('')}</div>
      ${state.exercise?`<div class="well-type"><span>운동 유형</span>${types.map(([k,label])=>`<button type="button" data-well-type="${k}" class="${state.exerciseType===k?'selected':''}" aria-pressed="${state.exerciseType===k}">${label}</button>`).join('')}</div>`:''}</section>
      <section class="well-card"><div class="well-section-head"><div><h3>${isToday ? '오늘의 식사' : '식사 기록'}</h3></div></div><div class="well-meals">${meals.map(([k,label,icon])=>{const m=data.meals?.[selected()]?.[k]||{};const options=(field,items)=>items.map(([value,text,mark])=>`<button type="button" class="well-meal-choice ${m[field]===value?'selected':''}" data-meal-choice="${k}" data-meal-field="${field}" data-meal-value="${value}" aria-pressed="${m[field]===value}" aria-label="${label} ${text}"><span aria-hidden="true">${mark}</span>${text}</button>`).join('');return `<div class="well-meal"><strong><span class="well-meal-icon" aria-hidden="true">${icon}</span>${label}</strong><div class="well-meal-body"><input data-well-meal="${k}" value="${esc(m.dish||'')}" placeholder="먹은 메뉴" aria-label="${label} 메뉴"><div class="well-meal-options" role="group" aria-label="${label} 식단 상태">${options('rating',[['healthy','건강함','🥗'],['normal','보통','🍚'],['fast','패스트푸드','🍔']])}</div><div class="well-meal-options" role="group" aria-label="${label} 먹은 방식">${options('place',[['home','집밥','🏠'],['out','외식','🍽️'],['delivery','배달','🛵']])}</div></div></div>`}).join('')}</div></section>
      ${exerciseSummary(dates, todayKey)}`;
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
    function selectDate(nextDate, focusSelector) {
      date = nextDate;
      followsToday = selected() === key(new Date());
      render(view);
      host.querySelector(focusSelector)?.focus({ preventScroll: true });
    }
    host.addEventListener('click', event=>{
      const b=event.target.closest('button'); if(!b)return;
      if(b.hasAttribute('data-well-tip')){const item=chooseTip(),output=host.querySelector('[data-well-tip-text]'),source=host.querySelector('[data-well-tip-source]');if(output)output.textContent=item.text;if(source)source.textContent=`${item.source} / 발췌해 우리말로 옮김`;b.textContent='다른 문장'}
      else if (b.dataset.wellDate) selectDate(new Date(`${b.dataset.wellDate}T00:00:00`), '[data-well-date][aria-pressed="true"]');
      else if (b.dataset.wellMove) {
        const next = new Date(date);
        next.setDate(next.getDate() + Number(b.dataset.wellMove));
        selectDate(next, `[data-well-move="${b.dataset.wellMove}"]`);
      }
      else if (b.hasAttribute('data-well-today')) selectDate(new Date(), '[data-well-today]');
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
