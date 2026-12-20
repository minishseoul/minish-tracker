(() => {
  const view = document.getElementById('goalsView')
  const periods = [
    ['year','연간 목표','올해 이루고 싶은 변화'],
    ['quarter','분기 목표','이번 분기에 만들 성과'],
    ['month','월간 계획','이번 달에 끝낼 일'],
    ['week','주간 실행','이번 주에 할 일']
  ]
  const areas = MinishCore.AREAS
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

  function fitText(input) {
    if (input.nextElementSibling?.classList.contains('sentence')) {
      const line=input.nextElementSibling
      const text=input.value.trim().replace(/\s+/g,' ')
      if (line.textContent!==text) {
        line.textContent=text
        line.title=text
        line.scrollLeft=0
      }
      if(!input.matches(':focus')) {
        line.style.fontSize=''
        if(line.clientWidth && line.scrollWidth>line.clientWidth) {
          const size=parseFloat(getComputedStyle(line).fontSize)
          line.style.fontSize=Math.max(15,Math.floor(size*line.clientWidth/line.scrollWidth*10)/10)+'px'
        }
        return
      }
    }
    if (!input.clientWidth) return
    input.style.height = 'auto'
    input.style.height = `${input.scrollHeight + input.offsetHeight - input.clientHeight}px`
  }

  const host = document.getElementById('okrPeriods')
  const nav = document.getElementById('okrNav')
  const names=['연간','분기','월간','주간']
  const average = values => values.reduce((a,b)=>a+b,0) / (values.length || 1)
  function score(goal) {
    const results = Object.values(goal?.results || {}).filter(r=>r.name.trim() && Number(r.target)>0)
    if (results.length) return {measured:true, value:average(results.map(r=>Math.min(1,Number(r.actual)/Number(r.target))))}
    if (goal?.text?.trim()) return {measured:false,value:Number(isComplete(MinishCore.goalStatus(goal)))}
    return null
  }
  function progress(key) {
    const scores = areas.map(area=>score(data.okr[key]?.areas?.[area])).filter(Boolean)
    return {total:scores.length,done:scores.filter(s=>s.value===1).length,
      measured:scores.some(s=>s.measured),percent:Math.round(100*average(scores.map(s=>s.value)))}
  }

  nav.innerHTML = periods.map(([scope,label],i)=>`
    <div data-step="${i}"><button aria-label="이전 ${label}">‹</button>
    <select aria-label="${label} 기간"></select><button aria-label="다음 ${label}">›</button></div>`).join('')
  host.innerHTML = periods.map(([scope,label,hint],i)=>`
    <article class="period-sheet" data-period="${scope}" aria-labelledby="heading-${scope}">
      <div class="period-head">
        <div><h2 id="heading-${scope}">${names[i]}</h2><span class="period-date"></span></div>
        ${i<2?' <div class="period-meter"><strong></strong><progress max="100" aria-label="'+names[i]+' 진척도"></progress></div>':'<span class="period-range"></span>'}
      </div>
      ${areas.map(area=>`
        <section data-scope="${scope}" data-area="${area}">
          <header><label for="okr-${scope}-${area}"><i aria-hidden="true"></i>${area}</label>
          ${i<2?'<button class="add-kr">＋ 핵심 결과</button>':''}<button class="expand-goal" title="넓게 쓰기" aria-label="${area} ${label} 넓게 쓰기"><svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M11 3h6v6M17 3l-6 6M9 17H3v-6m0 6 6-6"/></svg></button><button class="goal-status" data-okr-status><i></i><span></span></button></header>
          <textarea rows="1" id="okr-${scope}-${area}" aria-label="${area} ${label}" placeholder="${hint}"></textarea><label class="sentence" aria-hidden="true" for="okr-${scope}-${area}"></label>
          ${i<2?'<div class="results"></div>':''}
        </section>`).join('')}
    </article>`).join('')

  function changePeriod(i,value,relative) {
    const d = new Date(selectedDate || new Date())
    const day = d.getDate()
    if(i===3) d.setDate(day+(relative?value*7:value-day))
    else {
      d.setDate(1)
      if(i===0) d.setFullYear(relative?d.getFullYear()+value:value)
      if(i===1) d.setMonth(relative?d.getMonth()+3*value:value*3+d.getMonth()%3)
      if(i===2) d.setMonth(relative?d.getMonth()+value:value)
      d.setDate(Math.min(day,new Date(d.getFullYear(),d.getMonth()+1,0).getDate()))
    }
    if(d.getFullYear()<1900 || d.getFullYear()>9999) return
    selectedDate=d
    render()
  }
  nav.onclick = e=>{
    const b=e.target.closest('button')
    if(b) changePeriod(+b.parentNode.dataset.step,b.previousElementSibling?1:-1,true)
  }
  nav.onchange = e=>changePeriod(+e.target.parentNode.dataset.step,+e.target.value,false)
  document.getElementById('okrToday').onclick=()=>{selectedDate=null;render()}
  const keyword=document.getElementById("annualKey")
  keyword.oninput=()=>{
    const record=data.okr[keyword.dataset.year] ||= {}
    record.keyword=keyword.value
    debounceSave()
  }
  function timeline(d) {
    const year=d.getFullYear(), month=d.getMonth()
    keyword.dataset.year=year
    const value=data.okr[year]?.keyword || ""
    if(keyword.value!==value) keyword.value=value
    document.getElementById('okrTitle').textContent=year+'년 연간 OKR'
    const selects=nav.querySelectorAll('select')
    selects.forEach(s=>s.replaceChildren())
    for(let y=Math.max(1900,year-10);y<=Math.min(9999,year+10);y++) selects[0].add(new Option(y+'년',y,false,y===year))
    for(let q=0;q<4;q++) selects[1].add(new Option((q+1)+'분기',q,false,q===Math.floor(month/3)))
    for(let m=0;m<12;m++) selects[2].add(new Option((m+1)+'월',m,false,m===month))
    for(let n=1;n<=new Date(year,month+1,0).getDate();n++){
      const t=new Date(year,month,n)
      if(n!==1 && t.getDay()!==1) continue
      const match=MinishCore.weekKey(t)===MinishCore.weekKey(d)
      selects[3].add(new Option(dateLabels(t).week[1],n,false,match))
    }
  }
  function summary() {
    const date=selectedDate || new Date()
    Array.from(host.querySelectorAll('.period-meter')).forEach((panel,i)=>{
      const key=MinishCore.periodKey(periods[i][0],date)
      const {total,percent,measured}=progress(key)
      panel.querySelector('strong').textContent=total?percent+'%':'미입력'
      panel.querySelector('progress').value=percent
      panel.title=measured?'영역별 평균 (핵심 결과가 없으면 달성 또는 양호 기준)':'작성한 목표 중 달성 또는 양호 비율'
    })
  }
  function getGoal(section) {
    return data.okr[section.dataset.key]?.areas?.[section.dataset.area] || {}
  }
  function saveGoal(section,patch) {
    const record=data.okr[section.dataset.key] ||= {}
    record.areas ||= {}
    record.areas[section.dataset.area]={...getGoal(section),...patch}
    refresh(section)
    summary()
    debounceSave()
  }
  function refresh(section) {
    const goal=getGoal(section)
    const btn=section.querySelector('[data-okr-status]')
    btn.disabled=!goal.text?.trim()
    section.classList.toggle('unwritten',btn.disabled && !Object.keys(goal.results || {}).length)
    const status=btn.disabled?0:MinishCore.goalStatus(goal)
    btn.dataset.status=status
    btn.className='goal-status goal-status-'+status
    btn.querySelector('span').textContent=STATUS[status].label
    btn.setAttribute('aria-label',section.dataset.area+' '+section.dataset.caption+' 상태 변경, '+STATUS[status].label)
    const list=section.querySelector('.results')
    if(!list) return
    const results=goal.results || {}
    for(const row of Array.from(list.children)) if(!results[row.dataset.id]) row.remove()
    Object.entries(results).forEach(([id,result],i)=>{
      let row=Array.from(list.children).find(item=>item.dataset.id===id)
      if(!row) {
        row=document.createElement('div')
        row.dataset.id=id
        row.innerHTML=`<div><b></b><textarea data-field="name" aria-label="핵심 결과" rows="1" placeholder="측정 항목과 단위"></textarea><button aria-label="핵심 결과 삭제">×</button></div>
          <div><label>실적<input type="number" min="0" step="any" inputmode="decimal" data-field="actual"></label>
          <label>목표<input type="number" min="0" step="any" inputmode="decimal" data-field="target"></label><strong></strong></div>`
        list.append(row)
      }
      row.querySelector('b').textContent='KR '+(i+1)
      row.querySelectorAll('[data-field]').forEach(el=>{
        const value=result[el.dataset.field]
        if(el.value!==String(value)) el.value=value
        if(el.tagName==='TEXTAREA') fitText(el)
      })
      row.querySelector('strong').textContent=result.target>0 && result.name.trim()?Math.min(100,Math.round(100*result.actual/result.target))+'%':''
    })
  }
  function render() {
    const d=selectedDate || new Date()
    timeline(d)
    const labels=dateLabels(d)
    const captions=[d.getFullYear()+'년',Math.ceil((d.getMonth()+1)/3)+'분기',(d.getMonth()+1)+'월',labels.week[0].split('년 ')[1]]
    Array.from(host.children).forEach((card,i)=>{
      card.querySelector('.period-date').textContent=captions[i]
      if(i>=2)card.querySelector('.period-range').textContent=labels[periods[i][0]][1]
    })
    host.querySelectorAll('section').forEach(section=>{
      const scope=section.dataset.scope
      section.dataset.key=MinishCore.periodKey(scope,d)
      section.dataset.caption=names[periods.findIndex(p=>p[0]===scope)]+' '+labels[scope][0]
      const el=section.querySelector('textarea')
      const value=getGoal(section).text || ''
      if(el.value!==value) el.value=value
      fitText(el)
      refresh(section)
    })
    summary()
  }
  host.addEventListener('focusin',event=>{
    if(event.target.matches('textarea'))fitText(event.target)
  })
  host.addEventListener("focusout", event => {
    if (event.target.matches("textarea")) fitText(event.target)
  })
  host.oninput=e=>{
    const el=e.target, section=el.closest('section')
    if(el.tagName==='TEXTAREA') fitText(el)
    if(el.dataset.field) {
      if(!el.validity.valid) return
      const results={...getGoal(section).results}
      const id=el.closest('[data-id]').dataset.id
      results[id]={...results[id],[el.dataset.field]:el.value}
      saveGoal(section,{results})
    } else {
      const status=el.value.trim()?MinishCore.goalStatus(getGoal(section)):0
      saveGoal(section,{text:el.value,status,done:isComplete(status)})
    }
  }
  const editor=document.createElement('dialog')
  editor.className='okr-editor'
  editor.setAttribute('aria-labelledby','editorLabel')
  editor.innerHTML='<header><h2 id="editorLabel"></h2><button>완료</button></header><div></div><textarea aria-labelledby="editorLabel" spellcheck="false"></textarea>'
  view.append(editor)
  const draft=editor.querySelector('textarea')
  let source
  editor.querySelector('button').onclick=()=>editor.close()
  draft.oninput=()=>{
    source.value=draft.value
    source.dispatchEvent(new Event('input',{bubbles:true}))
  }
  editor.onkeydown=e=>{
    e.stopPropagation()
    if(e.key==='Enter' && (e.metaKey||e.ctrlKey) && !e.isComposing)editor.close()
  }
  function expand(section){
    source=section.querySelector('textarea')
    editor.querySelector('h2').textContent=section.dataset.area+' / '+section.dataset.caption
    const context=editor.querySelector('div')
    context.replaceChildren()
    for(const parent of host.querySelectorAll('section[data-area="'+section.dataset.area+'"]')){
      if(parent===section)break
      const text=getGoal(parent).text
      if(!text?.trim())continue
      const p=document.createElement('p')
      p.textContent=parent.dataset.caption+'   '+text
      context.append(p)
    }
    draft.value=source.value
    draft.placeholder=source.placeholder
    editor.showModal()
    draft.focus()
    draft.setSelectionRange(draft.value.length,draft.value.length)
  }
  host.onclick=e=>{
    const b=e.target.closest('button')
    if(!b) return
    const section=b.closest('section')
    if(b.matches('.expand-goal')) return expand(section)
    if(b.hasAttribute('data-okr-status')){
      const status=(Number(b.dataset.status)+1)%5
      saveGoal(section,{status,done:isComplete(status)})
      return
    }
    const results={...getGoal(section).results}
    if(b.matches('.add-kr')){
      results[crypto.randomUUID()]={name:'',actual:'',target:''}
      saveGoal(section,{results})
      section.querySelector('.results').lastElementChild.querySelector('textarea').focus()
    }else{
      const id=b.closest('[data-id]').dataset.id
      if(Object.values(results[id]).some(Boolean) && !confirm('이 핵심 결과를 삭제할까요?')) return
      delete results[id]
      saveGoal(section,{results})
    }
  }
  new ResizeObserver(()=>requestAnimationFrame(()=>host.querySelectorAll('textarea').forEach(fitText))).observe(host)
  window.MinishGoals={areas,isComplete,monthWeekLabel,progress,render,setDate:date=>{selectedDate=date}}
})()
