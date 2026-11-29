// Presentation for the existing goal editor. Goal data and persistence stay in renderer.js.
(() => {
  function monthWeekLabel(date) {
    const thursday = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    thursday.setDate(thursday.getDate() + 4 - (thursday.getDay() || 7));
    const first = new Date(thursday.getFullYear(), thursday.getMonth(), 1);
    const offset = (first.getDay() + 6) % 7;
    const week = Math.ceil((thursday.getDate() + offset) / 7);
    return `${thursday.getFullYear()}년 ${thursday.getMonth() + 1}월 ${week}주차`;
  }
  window.MinishGoals = { monthWeekLabel };

  function setup() {
    const view = document.getElementById('goalsView');
    const panel = view?.querySelector('.okr-panel');
    const fields = document.getElementById('goalAreaFields');
    if (!view || !panel || !fields) return;
    // Keep ISO week keys for existing records, but display a calendar-month label.
    const periodLabel = document.getElementById('okrPeriodLabel');
    const reviewTitle = document.getElementById('reviewWeekTitle');
    function updatePeriodLabel() {
      if (typeof activePeriod !== 'undefined' && activePeriod === 'week') {
        const label = monthWeekLabel(getPeriodDate('week'));
        if (periodLabel.textContent !== label) periodLabel.textContent = label;
      }
    }
    function updateReviewTitle() {
      if (typeof weekOffset === 'undefined') return;
      const label = `${monthWeekLabel(getWeekDates(weekOffset)[0])} 대시보드`;
      if (reviewTitle.textContent !== label) reviewTitle.textContent = label;
    }
    if (periodLabel) new MutationObserver(updatePeriodLabel).observe(periodLabel, {childList:true});
    if (reviewTitle) new MutationObserver(updateReviewTitle).observe(reviewTitle, {childList:true});
    updatePeriodLabel();
    updateReviewTitle();
    const intro = document.createElement('header');
    intro.className = 'goals-intro';
    intro.innerHTML = '<div><span class="goals-eyebrow">YOUR DIRECTION</span><h1>목표를 향해, 한 걸음씩</h1><p>기간과 분야를 골라 나에게 중요한 일을 적어보세요.</p></div><div class="goals-progress" aria-live="polite"><strong>0 / 0</strong><span>목표 달성</span><div class="goals-progress-track"><i></i></div></div>';
    panel.prepend(intro);
    function updateProgress() {
      const inputs = [...fields.querySelectorAll('[data-goal-area]')];
      const written = inputs.filter(input => input.value.trim());
      const done = written.filter(input => fields.querySelector(`[data-goal-check="${input.dataset.goalArea}"]`)?.checked).length;
      intro.querySelector('strong').textContent = `${done} / ${written.length}`;
      intro.querySelector('.goals-progress span').textContent = written.length ? '이 기간의 목표 달성' : '목표를 적으면 진행률이 보여요';
      intro.querySelector('.goals-progress-track i').style.width = `${written.length ? done / written.length * 100 : 0}%`;
    }
    fields.addEventListener('input', updateProgress);
    fields.addEventListener('change', updateProgress);
    new MutationObserver(updateProgress).observe(fields, { childList: true });
    updateProgress();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setup, {once:true});
  else setup();
})();
