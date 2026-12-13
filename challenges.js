(() => {
  const calendar = window.MinishChallengeCalendar
  const view = document.getElementById('challengeView')
  const content = document.getElementById('challengeContent')
  const dialog = document.getElementById('challengeEditor')
  const deleteDialog = document.getElementById('challengeDeleteDialog')
  const iconDialog = document.getElementById('challengeIconDialog')
  const form = dialog.querySelector('form')
  const $ = id => document.getElementById(id)
  const escape = value => String(value ?? '').replace(/[&<>"']/g, letter =>
    ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[letter])
  let selected = null
  let shownMonth = ''
  let draftId = null
  let iconId = null
  let deleteId = null
  let opener = null
  let renderedDay = ''
  let detailLayout = ''
  let editorNote = ''
  let listMode = 'active'
  const modes = {active:'챌린지', archived:'보관함', deleted:'휴지통'}
  const emptyMessages = {active:'아직 챌린지가 없어요.', archived:'보관한 챌린지가 없어요.', deleted:'휴지통이 비어 있어요.'}
  const icons = ['⚑', '💪', '🏃', '📚', '🎵', '🧘', '🌱', '🔥']
  const graphemes = new Intl.Segmenter('ko', {granularity:'grapheme'})

  function projects() { return data.challengeProjects || {} }
  function projectStatus(project) { return project.status || 'active' }
  function iconParts(value) {
    return [...graphemes.segment(String(value || ''))].map(({segment}) => segment).filter(segment => segment.trim())
  }
  function iconPicker(id, project) {
    const symbols = iconParts(project.icon || icons[0])
    const marks = symbols.map(symbol => `<span aria-hidden="true">${escape(symbol)}</span>`).join('')
    const badge = `<span class="challenge-mark challenge-mark-stack" style="--icon-columns:${Math.min(3, symbols.length)}">${marks}</span>`
    if (projectStatus(project) === 'deleted') return badge
    return `<button class="challenge-icon-trigger" type="button" data-challenge-icon-edit="${escape(id)}" aria-label="${escape(project.name)} 이모지 변경" title="이모지 변경">${badge}</button>`
  }
  function manageButtons(id, project) {
    const status = projectStatus(project)
    const safeId = escape(id), name = escape(project.name)
    if (status === 'deleted') return `<div class="challenge-manage"><button type="button" data-challenge-restore="${safeId}" aria-label="${name} 복원">복원</button></div>`
    const archiveLabel = status === 'archived' ? '보관 해제' : '보관'
    return `<div class="challenge-manage"><button type="button" data-challenge-archive="${safeId}" aria-label="${name} ${archiveLabel}">${archiveLabel}</button><button type="button" data-challenge-delete="${safeId}" aria-label="${name} 삭제">삭제</button></div>`
  }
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
    detailLayout = ''
    const items = Object.entries(projects()).filter(([, project]) => projectStatus(project) === listMode)
      .sort(([, a], [, b]) => b.createdAt - a.createdAt)
    const modeButtons = Object.entries(modes).map(([mode, label]) => `<button type="button" data-challenge-mode="${mode}" aria-pressed="${listMode === mode}">${label}</button>`).join('')
    content.innerHTML = `<header class="challenge-head"><h1>챌린지</h1><button class="add-btn" type="button" data-challenge-action="new">+ 챌린지 추가</button></header>
      <div class="challenge-list-modes" role="group" aria-label="챌린지 목록 구분">${modeButtons}</div>
      <div class="challenge-list">${items.length ? items.map(([id, project]) => {
        const today = calendar.today()
        const todayDone = calendar.inPeriod(project, today) && project.checks?.[today] === true
        return `<article class="challenge-card" data-challenge-card="${escape(id)}">${iconPicker(id, project)}<button class="challenge-card-open" type="button" data-challenge-open="${escape(id)}"><span class="challenge-card-body"><strong>${escape(project.name)}</strong><span class="challenge-card-meta">${calendar.cadenceLabel(project)}${todayDone ? ' / 오늘 완료' : ''}</span>${progress(project)}</span><span class="challenge-arrow" aria-hidden="true">›</span></button>${manageButtons(id, project)}</article>`
      }).join('') : `<div class="challenge-empty"><span class="challenge-mark" aria-hidden="true">⚑</span><strong>${emptyMessages[listMode]}</strong>${listMode === 'active' ? '<span>직접 만들고 달력에 완료한 날을 체크해 보세요.</span>' : ''}</div>`}</div>`
  }
  function dateCell(day, project, today) {
    if (!day) return '<span class="challenge-blank" aria-hidden="true"></span>'
    const inPeriod = calendar.inPeriod(project, day.key)
    const checked = inPeriod && project.checks?.[day.key] === true
    const locked = projectStatus(project) !== 'active' || !inPeriod || day.key > today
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
    const status = projectStatus(project)
    const layout = `<button class="challenge-back" type="button" data-challenge-action="list">‹ ${listMode === 'active' ? '챌린지 목록' : modes[listMode]}</button>
      <header class="challenge-detail-head">${iconPicker(selected, project)}<div class="challenge-detail-name"><h1>${escape(project.name)}</h1><p><span>${calendar.cadenceLabel(project)}</span><span>${period}</span></p></div>${status === 'deleted' ? '' : '<button class="today-btn" type="button" data-challenge-action="edit">설정</button>'}
      ${status !== 'deleted' || project.note ? `<textarea class="challenge-note" data-challenge-note="${escape(selected)}" rows="3" aria-label="챌린지 메모" placeholder="챌린지 메모" spellcheck="false"${status === 'deleted' ? ' readonly' : ''}></textarea>` : ''}
      ${progress(project)}${week.target ? `<p class="challenge-week-progress">이번 주 ${week.done} / ${week.target}일</p>` : ''}${manageButtons(selected, project)}</header>
      <section class="challenge-calendar" aria-label="챌린지 달력"><div class="challenge-calendar-head"><h2>${monthLabel}</h2><div class="challenge-month-nav"><button type="button" class="nav-btn" data-challenge-action="prev" aria-label="이전 달">‹</button><button type="button" class="today-btn" data-challenge-action="today">오늘</button><button type="button" class="nav-btn" data-challenge-action="next" aria-label="다음 달">›</button></div></div>
      <div class="challenge-calendar-grid" role="group" aria-label="${monthLabel} 날짜">${calendar.weekdays.map(day => `<span class="challenge-weekday">${day}</span>`).join('')}${calendar.calendar(year, month).map(day => dateCell(day, project, today)).join('')}</div>
      <div class="challenge-calendar-foot">
        <span>${status === 'active' ? '날짜를 눌러 완료를 기록하거나 취소할 수 있어요.' : status === 'archived' ? '보관한 기록을 보고 있어요.' : '휴지통의 기록을 보고 있어요.'}</span>
        <div class="challenge-calendar-legend" aria-hidden="true"><span><i></i>오늘</span><span><i class="complete">✓</i>완료</span></div>
        ${[2026, 2027].includes(year) ? '' : '<span>공휴일 자료는 2026~2027년을 표시해요.</span>'}
      </div></section>`
    const focusedNote = document.activeElement?.dataset.challengeNote === selected ? document.activeElement : null
    if (layout !== detailLayout) {
      content.innerHTML = layout
      detailLayout = layout
    }
    const note = content.querySelector('[data-challenge-note]')
    if (note && note.value !== (project.note || '')) note.value = project.note || ''
    if (note && focusedNote && note !== focusedNote && !note.readOnly) {
      note.focus({preventScroll:true})
      note.setSelectionRange(focusedNote.selectionStart, focusedNote.selectionEnd, focusedNote.selectionDirection)
    }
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
  function updateIcons() {
    const current = iconParts($('challengeIcon').value)
    $('challengeIcons').querySelectorAll('button').forEach((button, index) => {
      button.setAttribute('aria-pressed', String(index === 0 ? !current.length : current.includes(icons[index])))
    })
  }
  function openEditor(id, button) {
    const project = id ? projects()[id] : null
    draftId = id
    opener = button
    form.reset()
    $('challengeEditorTitle').textContent = project ? '챌린지 설정' : '새 챌린지'
    $('challengeName').value = project?.name || ''
    editorNote = project?.note || ''
    $('challengeEditorNote').value = editorNote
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
    const note = $('challengeEditorNote').value
    data.challengeProjects ||= {}
    data.challengeProjects[id] = {
      ...original, name, startDate, cadence, days,
      target:Number($('challengeWeeklyTarget').value),
      durationDays:Number($('challengeDuration').value) || 0,
      createdAt:original?.createdAt || Date.now()
    }
    if (note !== editorNote) data.challengeProjects[id].note = note
    save()
    dialog.close()
    if (original) render()
    else { listMode = 'active'; navigate(id) }
  })
  const iconNames = ['기본 깃발', '힘', '달리기', '책', '음표', '명상', '새싹', '불꽃']
  $('challengeIcons').innerHTML = icons.map((icon, index) => `<button type="button" data-challenge-icon="${index}" aria-label="${iconNames[index]}" aria-pressed="false">${icon}</button>`).join('')
  $('challengeIcons').addEventListener('click', event => {
    const index = event.target.closest('[data-challenge-icon]')?.dataset.challengeIcon
    if (index === undefined) return
    const symbol = icons[index]
    const current = iconParts($('challengeIcon').value).filter(mark => mark !== icons[0])
    const next = index === '0' ? [] : current.includes(symbol) ? current.filter(mark => mark !== symbol) : [...current, symbol]
    if (next.length > 12) { $('challengeIconError').textContent = '이모지는 12개까지 표시할 수 있어요.'; return }
    $('challengeIconError').textContent = ''
    $('challengeIcon').value = next.join(' ')
    updateIcons()
  })
  $('challengeIcon').addEventListener('input', updateIcons)
  function openIconPicker(id) {
    const project = projects()[id]
    if (!project || projectStatus(project) === 'deleted') return
    iconId = id
    $('challengeIcon').value = iconParts(project.icon).filter(mark => mark !== icons[0]).join(' ')
    $('challengeIconError').textContent = ''
    updateIcons()
    iconDialog.showModal()
  }
  $('challengeIconCancel').addEventListener('click', () => iconDialog.close())
  iconDialog.querySelector('form').addEventListener('submit', event => {
    event.preventDefault()
    const marks = iconParts($('challengeIcon').value)
    if (marks.length > 12 || marks.some(mark => !/\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20e3/u.test(mark))) {
      $('challengeIconError').textContent = '이모지를 12개까지 입력할 수 있어요.'
      return
    }
    const project = projects()[iconId]
    iconDialog.close()
    if (!project || projectStatus(project) === 'deleted') return
    project.icon = marks.join(' ')
    save()
    render()
  })
  function changeStatus(id, status) {
    const project = projects()[id]
    if (!project) return
    const previous = projectStatus(project)
    if (status === 'deleted') project.statusBeforeDelete = previous
    project.status = status
    save()
    if (dialog.open) dialog.close()
    listMode = status === 'deleted' ? previous : status
    navigate(null)
  }
  $('challengeDeleteCancel').addEventListener('click', () => deleteDialog.close())
  $('challengeDeleteConfirm').addEventListener('click', () => {
    deleteDialog.close()
    changeStatus(deleteId, 'deleted')
  })
  $('challengeCadence').addEventListener('change', setEditorCadence)
  $('challengeStart').addEventListener('input', updateEditorEnd)
  $('challengeDuration').addEventListener('input', updateEditorEnd)
  $('challengeCancel').addEventListener('click', () => dialog.close())
  dialog.addEventListener('close', () => { if (opener?.isConnected) opener.focus({preventScroll:true}) })
  content.addEventListener('input', event => {
    const note = event.target
    const id = note.dataset.challengeNote
    if (!id || id !== selected) return
    const project = projects()[id]
    if (!project || projectStatus(project) === 'deleted') return
    project.note = note.value
    debounceSave()
  })
  content.addEventListener('click', event => {
    const button = event.target.closest('button')
    if (!button) return
    const {challengeIconEdit, challengeArchive, challengeDelete, challengeRestore} = button.dataset
    if (challengeIconEdit) { openIconPicker(challengeIconEdit); return }
    if (challengeArchive) {
      const project = projects()[challengeArchive]
      if (project) changeStatus(challengeArchive, projectStatus(project) === 'archived' ? 'active' : 'archived')
      return
    }
    if (challengeDelete) { deleteId = challengeDelete; deleteDialog.showModal(); return }
    if (challengeRestore) {
      changeStatus(challengeRestore, projects()[challengeRestore]?.statusBeforeDelete === 'archived' ? 'archived' : 'active')
      return
    }
    if (button.dataset.challengeMode) {
      listMode = button.dataset.challengeMode
      render()
      content.querySelector(`[data-challenge-mode="${listMode}"]`)?.focus({preventScroll:true})
      return
    }
    if (button.dataset.challengeOpen) { navigate(button.dataset.challengeOpen); return }
    if (button.dataset.challengeDate) {
      const project = projects()[selected]
      const date = button.dataset.challengeDate
      if (!project || projectStatus(project) !== 'active' || button.disabled || !calendar.inPeriod(project, date) || date > calendar.today()) return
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
