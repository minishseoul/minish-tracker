;(function (root) {
  const weekdays = ['일', '월', '화', '수', '목', '금', '토']
  const dateFormat = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit'
  })
  const utcDate = key => new Date(`${key}T00:00:00Z`)
  const keyOf = date => date.toISOString().slice(0, 10)
  const today = (now = new Date()) => dateFormat.format(now)
  function addDays(key, days) {
    const date = utcDate(key)
    date.setUTCDate(date.getUTCDate() + days)
    return keyOf(date)
  }
  const daysBetween = (start, end) => (utcDate(end) - utcDate(start)) / 86400000
  const endDate = project => project.durationDays ? addDays(project.startDate, project.durationDays - 1) : ''
  function inPeriod(project, key) {
    const end = endDate(project)
    return key >= project.startDate && (!end || key <= end)
  }
  function timeline(project, key) {
    const end = endDate(project)
    if (!end) return null
    const elapsed = Math.max(0, Math.min(project.durationDays, daysBetween(project.startDate, key) + 1))
    const left = daysBetween(key, end)
    const status = elapsed === 0 ? `시작 D-${daysBetween(key, project.startDate)}` : left < 0 ? '종료' : left === 0 ? 'D-day' : `D-${left}`
    return {end, elapsed, status, percent:Math.floor(elapsed / project.durationDays * 100)}
  }

  // KASI calendar data and KASA almanac announcements, including the 2026 updates.
  const holidays = {
    2026: {
      '01-01':'신정', '02-16':'설 연휴', '02-17':'설날', '02-18':'설 연휴',
      '03-01':'삼일절', '03-02':'대체공휴일', '05-01':'노동절', '05-05':'어린이날',
      '05-24':'부처님 오신 날', '05-25':'대체공휴일', '06-03':'지방선거일', '06-06':'현충일',
      '07-17':'제헌절', '08-15':'광복절', '08-17':'대체공휴일', '09-24':'추석 연휴',
      '09-25':'추석', '09-26':'추석 연휴', '10-03':'개천절', '10-05':'대체공휴일',
      '10-09':'한글날', '12-25':'성탄절'
    },
    2027: {
      '01-01':'신정', '02-06':'설 연휴', '02-07':'설날', '02-08':'설 연휴', '02-09':'대체공휴일',
      '03-01':'삼일절', '05-01':'노동절', '05-03':'대체공휴일', '05-05':'어린이날',
      '05-13':'부처님 오신 날', '06-06':'현충일', '07-17':'제헌절', '07-19':'대체공휴일',
      '08-15':'광복절', '08-16':'대체공휴일', '09-14':'추석 연휴', '09-15':'추석',
      '09-16':'추석 연휴', '10-03':'개천절', '10-04':'대체공휴일', '10-09':'한글날',
      '10-11':'대체공휴일', '12-25':'성탄절', '12-27':'대체공휴일'
    }
  }
  function calendar(year, month) {
    const start = new Date(Date.UTC(year, month - 1, 1))
    const offset = start.getUTCDay()
    const days = new Date(Date.UTC(year, month, 0)).getUTCDate()
    return Array.from({length:Math.ceil((offset + days) / 7) * 7}, (_, index) => {
      const day = index - offset + 1
      if (day < 1 || day > days) return null
      const date = new Date(Date.UTC(year, month - 1, day))
      const key = keyOf(date)
      return {key, day, weekday:date.getUTCDay(), holiday:holidays[year]?.[key.slice(5)]}
    })
  }
  function weekDates(key) {
    const date = utcDate(key)
    const sunday = date.getUTCDate() - date.getUTCDay()
    return Array.from({length:7}, (_, index) => {
      const day = new Date(date)
      day.setUTCDate(sunday + index)
      return keyOf(day)
    })
  }
  function planned(project, key) {
    return inPeriod(project, key) && (project.cadence !== 'days' || project.days.includes(utcDate(key).getUTCDay()))
  }
  function weekProgress(project, key) {
    const keys = weekDates(key)
    const days = keys.filter(day => planned(project, day))
    const target = project.cadence === 'weekly' ? Math.min(project.target, days.length) : days.length
    const done = days.filter(day => day <= key && project.checks?.[day] === true).length
    return {keys, done, target}
  }
  const cadenceLabel = project => {
    if (project.cadence === 'weekly') return `주 ${project.target}회`
    if (project.cadence === 'days') return `매주 ${project.days.map(day => weekdays[day]).join(', ')}`
    return '매일'
  }
  const api = {weekdays, today, calendar, endDate, inPeriod, timeline, planned, weekProgress, cadenceLabel}
  if (typeof module === 'object' && module.exports) module.exports = api
  else root.MinishChallengeCalendar = api
})(typeof window === 'object' ? window : this)
