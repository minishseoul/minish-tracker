(() => {
  const view = document.getElementById('goalsView')
  const dateInput = document.getElementById('okrDate')
  const periods = [
    {scope:'year', label:'연도', progress:true},
    {scope:'quarter', label:'분기', progress:true},
    {scope:'month', label:'월'},
    {scope:'week', label:'주차'}
  ]
  const areas = ['Work', 'Music', 'Health']
  const symbols = {Work:'✳', Music:'♫', Health:'✿'}
  let selectedDate = null

  function monthWeekLabel(date) {
    const thursday = new Date(date.getFullYear(), date.getMonth(), date.getDate())
    thursday.setDate(thursday.getDate() + 4 - (thursday.getDay() || 7))
    const first = new Date(thursday.getFullYear(), thursday.getMonth(), 1)
    const week = Math.ceil((thursday.getDate() + (first.getDay() + 6) % 7) / 7)
    return `${thursday.getFullYear()}년 ${thursday.getMonth() + 1}월 ${week}주차`
  }

  function dateLabels(date) {
    const year = date.getFullYear(), month = date.getMonth()
    const quarter = Math.floor(month / 3) + 1
    const monthDay = day => `${day.getMonth() + 1}월 ${day.getDate()}일`
    const monday = new Date(date)
    monday.setDate(date.getDate() - (date.getDay() + 6) % 7)
    const sunday = new Date(monday)
    sunday.setDate(monday.getDate() + 6)
    const shortWeekday = day => `${monthDay(day)} (${DAY_KO[day.getDay()]})`
    const quarterStart = new Date(year, (quarter - 1) * 3, 1)
    const quarterEnd = new Date(year, quarter * 3, 0)
    const monthEnd = new Date(year, month + 1, 0)
    return {
      year:[`${year}년`, '1월 1일 ~ 12월 31일'],
      quarter:[`${year}년 ${quarter}분기`, `${monthDay(quarterStart)} ~ ${monthDay(quarterEnd)}`],
      month:[`${year}년 ${month + 1}월`, `${month + 1}월 1일 ~ ${monthDay(monthEnd)}`],
      week:[monthWeekLabel(date), `${shortWeekday(monday)} ~ ${shortWeekday(sunday)}`]
    }
  }

  function isComplete(status) {
    return status === 1 || status === 2
  }

  function progress(key) {
    const goals = areas.map(area => data.okr[key]?.areas?.[area]).filter(goal => goal?.text?.trim())
    const done = goals.filter(goal => isComplete(MinishCore.goalStatus(goal))).length
    return {total:goals.length, done, percent:goals.length ? Math.round(done / goals.length * 100) : 0}
  }

  function fitText(input) {
    if (!input.clientWidth) return
    input.style.height = 'auto'
    input.style.height = `${input.scrollHeight + input.offsetHeight - input.clientHeight}px`
  }

  function showStatus(row, goal, title) {
    const button = row.querySelector('[data-okr-status]')
    const written = Boolean(goal?.text?.trim())
    const status = written ? MinishCore.goalStatus(goal) : 0
    button.className = `goal-status goal-status-${status}`
    button.dataset.status = status
    button.disabled = !written
    button.querySelector('span').textContent = STATUS[status].label
    button.setAttribute('aria-label', `${title} ${row.dataset.okrArea} 상태 ${STATUS[status].label}, 눌러서 변경`)
  }

  function showProgress(section) {
    const summary = section.querySelector('.okr-progress')
    if (!summary) return
    const {total, done, percent} = progress(section.dataset.okrKey)
    summary.querySelector('strong').textContent = total ? `${percent}%` : '-'
    summary.querySelector('.okr-progress-count').textContent = total ? `${done} / ${total} 달성 또는 양호` : '작성한 목표 없음'
    const bar = summary.querySelector('progress')
    bar.value = percent
    bar.hidden = !total
  }

  function render() {
    const date = selectedDate || new Date()
    dateInput.value = toDK(date)
    const labels = dateLabels(date)
    for (const {scope} of periods) {
      const section = document.getElementById(`okr-${scope}`)
      const key = MinishCore.periodKey(scope, date)
      const [title, range] = labels[scope]
      section.dataset.okrKey = key
      section.querySelector('h2').textContent = title
      section.querySelector('.okr-period-range').textContent = range
      for (const row of section.querySelectorAll('[data-okr-area]')) {
        const goal = data.okr[key]?.areas?.[row.dataset.okrArea]
        const input = row.querySelector('textarea')
        const text = goal?.text || ''
        if (input.value !== text) {
          const start = input.selectionStart, end = input.selectionEnd
          input.value = text
          if (input === document.activeElement) input.setSelectionRange(start, end)
        }
        fitText(input)
        showStatus(row, goal, title)
      }
      showProgress(section)
    }
  }

  function write(row, text, status) {
    const section = row.closest('.okr-period')
    const key = section.dataset.okrKey, area = row.dataset.okrArea
    const entry = data.okr[key] ||= {}
    entry.areas ||= {}
    const goal = entry.areas[area] = {...entry.areas[area], text, status, done:isComplete(status)}
    showStatus(row, goal, section.querySelector('h2').textContent)
    showProgress(section)
    debounceSave()
  }

  const host = document.getElementById('okrPeriods')
  host.innerHTML = periods.map(({scope,label,progress}) => `
    <section class="okr-period" id="okr-${scope}" aria-labelledby="okr-${scope}-title">
      <header class="okr-period-heading">
        <div>
          <span class="okr-period-type">${label}</span>
          <h2 id="okr-${scope}-title" tabindex="-1"></h2>
          <p class="okr-period-range"></p>
        </div>
        ${progress ? `<div class="okr-progress">
          <div><span>진척도</span><strong></strong></div>
          <progress max="100" value="0" aria-label="${label} OKR 진척도"></progress>
          <p class="okr-progress-count"></p>
        </div>` : ''}
      </header>
      <div class="okr-period-fields">${areas.map(area => `
        <div class="okr-objective goal-area-${area.toLowerCase()}" data-okr-area="${area}">
          <label class="goal-area-label" id="okr-${scope}-${area}-label" for="okr-${scope}-${area}"><span class="goal-area-symbol" aria-hidden="true">${symbols[area]}</span>${area}</label>
          <textarea id="okr-${scope}-${area}" rows="2" aria-labelledby="okr-${scope}-title okr-${scope}-${area}-label" placeholder="${progress ? '목표와 달성 기준을 문장으로 적어보세요.' : '이 기간에 만들 결과를 적어보세요.'}"></textarea>
          <button type="button" class="goal-status" data-okr-status disabled><i aria-hidden="true"></i><span>기록 없음</span></button>
        </div>`).join('')}</div>
    </section>`).join('')

  host.addEventListener('input', event => {
    const input = event.target
    if (!input.matches('textarea')) return
    const row = input.closest('[data-okr-area]')
    const status = input.value.trim() ? Number(row.querySelector('[data-okr-status]').dataset.status) : 0
    write(row, input.value, status)
    fitText(input)
  })
  host.addEventListener('click', event => {
    const button = event.target.closest('[data-okr-status]')
    if (!button || button.disabled) return
    const row = button.closest('[data-okr-area]')
    write(row, row.querySelector('textarea').value, (Number(button.dataset.status) + 1) % 5)
  })
  dateInput.addEventListener('change', () => {
    if (dateInput.validity.valid && dateInput.value) selectedDate = new Date(`${dateInput.value}T12:00:00`)
    render()
  })
  document.getElementById('okrToday').addEventListener('click', () => {
    selectedDate = null
    render()
  })
  view.querySelector('.okr-jumps').addEventListener('click', event => {
    const button = event.target.closest('[data-okr-jump]')
    if (!button) return
    const section = document.getElementById(button.getAttribute('aria-controls'))
    section.scrollIntoView({block:'start'})
    section.querySelector('h2').focus({preventScroll:true})
  })
  let width = 0
  new ResizeObserver(([entry]) => {
    if (entry.contentRect.width === width) return
    width = entry.contentRect.width
    host.querySelectorAll('textarea').forEach(fitText)
  }).observe(host)

  window.MinishGoals = {areas, isComplete, monthWeekLabel, progress, render, setDate:date => { selectedDate = date }}
})()
