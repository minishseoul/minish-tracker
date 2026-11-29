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
    const weekRange = document.createElement('div');
    weekRange.className = 'goals-week-range';
    periodLabel.after(weekRange);
    function updatePeriodLabel() {
      if (typeof activePeriod !== 'undefined' && activePeriod === 'week') {
        const label = monthWeekLabel(getPeriodDate('week'));
        if (periodLabel.textContent !== label) periodLabel.textContent = label;
        const dates = getWeekDates(weekOffset);
        const format = day => `${day.getMonth()+1}월 ${day.getDate()}일 (${DAY_KO[day.getDay()]})`;
        weekRange.textContent = `${format(dates[0])} ~ ${format(dates[6])}`;
        weekRange.hidden = false;
      } else {
        weekRange.hidden = true;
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
    intro.innerHTML = '<div class="goals-title-group"><span class="goals-title-mark" aria-hidden="true"><i></i><i></i><i></i></span><h1>목표</h1></div><div class="goals-progress-wrap"><div class="goals-progress-ring" aria-hidden="true"></div><div class="goals-progress" aria-live="polite"><strong>0 / 0</strong><span>목표 달성</span><div class="goals-progress-track"><i></i></div></div></div>';
    panel.prepend(intro);
    function updateProgress() {
      const inputs = [...fields.querySelectorAll('[data-goal-area]')];
      const written = inputs.filter(input => input.value.trim());
      const done = written.filter(input => [1,2].includes(Number(fields.querySelector(`[data-goal-check="${input.dataset.goalArea}"]`)?.dataset.status))).length;
      intro.querySelector('strong').textContent = `${done} / ${written.length}`;
      intro.querySelector('.goals-progress span').textContent = '목표 달성';
      intro.querySelector('.goals-progress-track i').style.width = `${written.length ? done / written.length * 100 : 0}%`;
      intro.querySelector('.goals-progress-ring').style.setProperty('--goal-progress', `${written.length ? done / written.length * 100 : 0}%`);
    }
    fields.addEventListener('input', updateProgress);
    fields.addEventListener('change', updateProgress);
    new MutationObserver(updateProgress).observe(fields, { childList: true });
    updateProgress();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setup, {once:true});
  else setup();
})();
