(() => {
  const calendar = window.MinishChallengeCalendar
  const view = document.getElementById('challengeView')
  const content = document.getElementById('challengeContent')
  const dialog = document.getElementById('challengeEditor')
  const form = dialog.querySelector('form')
  const $ = id => document.getElementById(id)
  const escape = value => String(value ?? '').replace(/[&<>"']/g, letter =>
    ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[letter])
  let selected = null
  let shownMonth = ''
  let draftId = null
  let opener = null
  let renderedDay = ''

  function projects() { return data.challengeProjects || {} }
  function completedDays(project) {
    return Object.entries(project.checks || {}).filter(([key, done]) =>
      done === true && calendar.inPeriod(project, key) && key <= calendar.today()).length
  }
  function progress(project) {
    const completed = completedDays(project)
    const time = calendar.timeline(project, calendar.today())
    if (!time) return `<span class="challenge-progress"><strong>${completed}일 완료</strong></span>`
    return `<span class="challenge-progress"><span class="challenge-progress-top"><strong>${time.elapsed} / ${project.durationDays}일 경과</strong><span class="challenge-countdown">${time.status}</span></span><progress max="${project.durationDays}" value="${time.elapsed}" aria-label="기간 진행률 ${time.percent}%"></progress><span class="challenge-check-count">완료 ${completed}일</span></span>`
  }
  function projectList() {
    const items = Object.entries(projects()).sort(([, a], [, b]) => b.createdAt - a.createdAt)
    content.innerHTML = `<header class="challenge-head"><h1>챌린지</h1><button class="add-btn" type="button" data-challenge-action="new">+ 챌린지 추가</button></header>
      <div class="challenge-list">${items.length ? items.map(([id, project]) => {
        const todayDone = project.checks?.[calendar.today()] === true
        return `<button class="challenge-card" type="button" data-challenge-open="${escape(id)}"><span class="challenge-mark" aria-hidden="true">⚑</span><span class="challenge-card-body"><strong>${escape(project.name)}</strong><span class="challenge-card-meta">${calendar.cadenceLabel(project)}${todayDone ? ' / 오늘 완료' : ''}</span>${progress(project)}</span><span class="challenge-arrow" aria-hidden="true">›</span></button>`
      }).join('') : '<div class="challenge-empty"><span class="challenge-mark" aria-hidden="true">⚑</span><strong>아직 챌린지가 없어요.</strong><span>직접 만들고 달력에 완료한 날을 체크해 보세요.</span></div>'}</div>`
  }
  function dateCell(day, project, today) {
    if (!day) return '<span class="challenge-blank" aria-hidden="true"></span>'
    const inPeriod = calendar.inPeriod(project, day.key)
    const checked = inPeriod && project.checks?.[day.key] === true
    const locked = !inPeriod || day.key > today
    const active = calendar.planned(project, day.key)
    const labels = [`${day.key.replaceAll('-', '.')} ${calendar.weekdays[day.weekday]}요일`]
    if (day.holiday) labels.push(day.holiday)
    if (day.key < project.startDate) labels.push('시작 전')
    else if (!inPeriod) labels.push('기간 종료 후')
    else if (day.key > today) labels.push('미래 날짜')
    else if (checked) labels.push('완료')
    else labels.push(active ? '미완료' : '예정 없음')
    return `<button type="button" class="challenge-day${day.weekday === 0 || day.holiday ? ' holiday' : day.weekday === 6 ? ' saturday' : ''}${checked ? ' checked' : ''}${day.key === today ? ' today' : ''}${active ? '' : ' off-plan'}" data-challenge-date="${day.key}" aria-pressed="${checked}" ${day.key === today ? 'aria-current="date"' : ''} ${locked ? 'disabled' : ''} aria-label="${labels.join(', ')}"><span>${day.day}</span><span class="challenge-day-symbol" aria-hidden="true">${checked ? '✓' : ''}</span>${day.holiday ? `<span class="challenge-holiday" aria-hidden="true">${day.holiday}</span>` : ''}</button>`
  }
  function detail(project) {
    const today = calendar.today()
    const [year, month] = shownMonth.split('-').map(Number)
    const week = calendar.weekProgress(project, today)
    const monthLabel = `${year}년 ${month}월`
    const end = calendar.endDate(project)
    const period = end ? `${project.startDate.replaceAll('-', '.')} ~ ${end.replaceAll('-', '.')}` : `${project.startDate.replaceAll('-', '.')} 시작`
    content.innerHTML = `<button class="challenge-back" type="button" data-challenge-action="list">‹ 챌린지 목록</button>
      <header class="challenge-detail-head"><span class="challenge-mark" aria-hidden="true">⚑</span><div class="challenge-detail-name"><h1>${escape(project.name)}</h1><p>${calendar.cadenceLabel(project)} <span>/</span> ${period}</p></div><button class="today-btn" type="button" data-challenge-action="edit">설정</button>${progress(project)}${week.target ? `<p class="challenge-week-progress">이번 주 ${week.done} / ${week.target}일</p>` : ''}</header>
      <section class="challenge-calendar" aria-label="챌린지 달력"><div class="challenge-calendar-head"><h2>${monthLabel}</h2><div class="challenge-month-nav"><button type="button" class="nav-btn" data-challenge-action="prev" aria-label="이전 달">‹</button><button type="button" class="today-btn" data-challenge-action="today">오늘</button><button type="button" class="nav-btn" data-challenge-action="next" aria-label="다음 달">›</button></div></div>
      <div class="challenge-calendar-grid" role="group" aria-label="${monthLabel} 날짜">${calendar.weekdays.map(day => `<span class="challenge-weekday">${day}</span>`).join('')}${calendar.calendar(year, month).map(day => dateCell(day, project, today)).join('')}</div><div class="challenge-calendar-foot"><span>날짜를 눌러 완료를 기록하거나 취소할 수 있어요.</span>${[2026, 2027].includes(year) ? '' : '<span>공휴일 자료는 2026~2027년을 표시해요.</span>'}</div></section>`
  }
  function render() {
    renderedDay = calendar.today()
    if (selected && projects()[selected]) detail(projects()[selected])
    else { selected = null; projectList() }
  }
  function navigate(id) {
    selected = id
    shownMonth = calendar.today().slice(0, 7)
    render()
    view.scrollTop = 0
    if (matchMedia('(max-width: 760px)').matches) window.scrollTo(0, 0)
    content.querySelector(id ? '[data-challenge-action="list"]' : '[data-challenge-action="new"]')?.focus({preventScroll:true})
  }
  function setEditorCadence() {
    const cadence = $('challengeCadence').value
    $('challengeDaySettings').hidden = cadence !== 'days'
    $('challengeWeeklySettings').hidden = cadence !== 'weekly'
  }
  function updateEditorEnd() {
    const startDate = $('challengeStart').value
    const durationDays = $('challengeDuration').valueAsNumber
    const end = startDate && Number.isInteger(durationDays) && durationDays >= 1 && durationDays <= 9999
      ? calendar.endDate({startDate, durationDays}) : ''
    $('challengeDurationHint').textContent = end ? `종료일 ${end.replaceAll('-', '.')}` : '시작일을 1일차로 계산해요.'
  }
  function openEditor(id, button) {
    const project = id ? projects()[id] : null
    draftId = id
    opener = button
    form.reset()
    $('challengeEditorTitle').textContent = project ? '챌린지 설정' : '새 챌린지'
    $('challengeName').value = project?.name || ''
    $('challengeStart').value = project?.startDate || calendar.today()
    $('challengeCadence').value = project?.cadence || 'daily'
    $('challengeWeeklyTarget').value = project?.target || 3
    $('challengeDuration').value = project?.durationDays || ''
    const days = project?.days || [1, 3, 5]
    form.querySelectorAll('[name="challengeDay"]').forEach(input => { input.checked = days.includes(Number(input.value)) })
    $('challengeEditorError').textContent = ''
    setEditorCadence()
    updateEditorEnd()
    dialog.showModal()
  }
  form.addEventListener('submit', event => {
    event.preventDefault()
    const name = $('challengeName').value.trim()
    const startDate = $('challengeStart').value
    const cadence = $('challengeCadence').value
    const days = [...form.querySelectorAll('[name="challengeDay"]:checked')].map(input => Number(input.value))
    if (!name || !/^\d{4}-\d\d-\d\d$/.test(startDate)) {
      $('challengeEditorError').textContent = '이름과 시작일을 입력해 주세요.'
      return
    }
    if (cadence === 'days' && !days.length) {
      $('challengeEditorError').textContent = '요일을 하나 이상 선택해 주세요.'
      return
    }
    const id = draftId || crypto.randomUUID()
    const original = projects()[id]
    data.challengeProjects ||= {}
    data.challengeProjects[id] = {
      ...original, name, startDate, cadence, days,
      target:Number($('challengeWeeklyTarget').value),
      durationDays:Number($('challengeDuration').value) || 0,
      createdAt:original?.createdAt || Date.now()
    }
    save()
    dialog.close()
    if (original) render()
    else navigate(id)
  })
  $('challengeCadence').addEventListener('change', setEditorCadence)
  $('challengeStart').addEventListener('input', updateEditorEnd)
  $('challengeDuration').addEventListener('input', updateEditorEnd)
  $('challengeCancel').addEventListener('click', () => dialog.close())
  dialog.addEventListener('close', () => { if (opener?.isConnected) opener.focus({preventScroll:true}) })
  content.addEventListener('click', event => {
    const button = event.target.closest('button')
    if (!button) return
    if (button.dataset.challengeOpen) { navigate(button.dataset.challengeOpen); return }
    if (button.dataset.challengeDate) {
      const project = projects()[selected]
      const date = button.dataset.challengeDate
      if (!project || button.disabled || !calendar.inPeriod(project, date) || date > calendar.today()) return
      project.checks ||= {}
      project.checks[date] = project.checks[date] !== true
      save()
      render()
      content.querySelector(`[data-challenge-date="${date}"]`)?.focus({preventScroll:true})
      return
    }
    switch (button.dataset.challengeAction) {
      case 'new': openEditor(null, button); break
      case 'edit': openEditor(selected, button); break
      case 'list': navigate(null); break
      case 'today':
      case 'prev':
      case 'next': {
        const [year, month] = shownMonth.split('-').map(Number)
        const action = button.dataset.challengeAction
        const offset = action === 'prev' ? -1 : 1
        shownMonth = action === 'today' ? calendar.today().slice(0, 7) : new Date(Date.UTC(year, month - 1 + offset, 1)).toISOString().slice(0, 7)
        render()
        content.querySelector(`[data-challenge-action="${action}"]`)?.focus({preventScroll:true})
        break
      }
    }
  })
  window.MinishChallenges = {render}
  window.addEventListener('focus', () => {
    if (view.classList.contains('active') && renderedDay !== calendar.today()) render()
  })
})()
