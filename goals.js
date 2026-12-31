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
  const krRatio = result => Number(result.actual) / Number(result.target)
  function score(goal) {
    const results = Object.values(goal?.results || {}).filter(r=>r.name.trim() && Number(r.target)>0)
    if (results.length) return {measured:true, value:average(results.map(krRatio))}
    if (goal?.text?.trim()) return {measured:false,value:Number(isComplete(MinishCore.goalStatus(goal)))}
    return null
  }
  function progress(key) {
    const scores = areas.map(area=>score(data.okr[key]?.areas?.[area])).filter(Boolean)
    return {total:scores.length,done:scores.filter(s=>s.value>=1).length,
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
    keyword.previousElementSibling.textContent=keyword.value||keyword.placeholder
    const record=data.okr[keyword.dataset.year] ||= {}
    record.keyword=keyword.value
    debounceSave()
  }
  function timeline(d) {
    const year=d.getFullYear(), month=d.getMonth()
    keyword.dataset.year=year
    const value=data.okr[year]?.keyword || ""
    if(keyword.value!==value) keyword.value=value
    keyword.previousElementSibling.textContent=value||keyword.placeholder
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
    refreshMap()
    const date=selectedDate || new Date()
    Array.from(host.querySelectorAll('.period-meter')).forEach((panel,i)=>{
      const key=MinishCore.periodKey(periods[i][0],date)
      const {total,percent,measured}=progress(key)
      panel.querySelector('strong').textContent=total?percent+'%':'미입력'
      const bar=panel.querySelector('progress')
      bar.max=Math.max(100,percent)
      bar.value=percent
      bar.setAttribute('aria-valuetext',total?percent+'%':'미입력')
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
      row.querySelector('strong').textContent=result.target>0 && result.name.trim()?Math.round(100*krRatio(result))+'%':''
    })
  }
  function render() {
    const d=selectedDate || new Date()
    timeline(d)
    const labels=dateLabels(d)
    const captions=[d.getFullYear()+'년',Math.ceil((d.getMonth()+1)/3)+'분기',(d.getMonth()+1)+'월',labels.week[0].split('년 ')[1]]
    Array.from(host.children).forEach(card=>{
      const i=periods.findIndex(([scope])=>scope===card.dataset.period)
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
  editor.onclose=()=>{if(!host.hidden)return;refreshMap()}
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
    for(const {section:parent} of slots.filter(n=>areas[n.area]===section.dataset.area)){
      if(parent===section)break
      const text=getGoal(parent).text
      if(!text?.trim())continue
      const p=document.createElement('p')
      p.textContent=parent.dataset.caption+'   '+text
      context.append(p)
    }
    const current=slots.find(n=>n.section===section)
    for(const n of adjacent(current)){
      if(n.area===current.area&&n.level<current.level)continue
      const line=document.createElement('p')
      line.textContent=n.title+'   '+n.text
      context.append(line)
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
  const atlas=document.createElement('div')
  atlas.className='atlas'
  const fullMap=document.createElement('dialog')
  fullMap.className='full-map'
  fullMap.setAttribute('aria-label','목표 연결 지도')
  fullMap.oncancel=e=>{e.preventDefault();atlas.querySelector('[data-act=wide]').click()}
  document.body.append(fullMap)
  host.before(atlas)
  atlas.innerHTML=`
    <div class="map-tools">
      <div class="map-tabs"><button data-mode="map" aria-pressed="true">연결 지도</button><button data-mode="sheet" aria-pressed="false">목표 시트</button></div>
      <button data-act="ai" title="현재 목표와 핵심 결과를 Mac의 Codex로 분석합니다. Astra Light 사용량이 차감됩니다.">✧ AI 매핑</button>
      <button data-act="wide" aria-label="지도 크게 보기" title="크게 보기">⛶</button><input type="search" aria-label="현재 기간 목표 검색" placeholder="목표 검색">
      <button data-act="back" disabled>← 이전</button><button data-act="fit">전체 보기</button>
    </div>
    <div class="ai-notice" role="status"></div><div class="map-layout">
      <div class="sky">
        <button class="empty-map" data-act="new">＋ 첫 목표 작성</button><div class="space"><svg aria-hidden="true"></svg></div>
        <div class="map-zoom"><button data-act="new">＋ 목표</button><button data-act="minus" aria-label="축소">−</button><button data-act="plus" aria-label="확대">＋</button></div>
        <div class="map-key"><span>직접 연결</span><button data-act="suggest" aria-pressed="true" title="같은 분야 점선 표시 전환">같은 분야</button></div>
      </div>
      <aside class="inspector"></aside>
    </div>`
  const sky=atlas.querySelector('.sky'),space=sky.querySelector('.space'),svg=space.firstElementChild
  const inspector=atlas.querySelector('aside'),search=atlas.querySelector('input')
  const colors=['#255cd3','#078369','#8052cc','#b45b16']
  const slots=Array.from(host.querySelectorAll('section')).map((section,i)=>{
    const area=i%4,level=Math.floor(i/4)
    const el=document.createElement('button')
    el.className='star'
    el.style.setProperty('--tone',colors[area])
    el.dataset.node=i
    el.innerHTML='<i></i><small></small><span></span>'
    space.append(el)
    return {section,area,level,el,i}
  })
  let suggest=true
  let active,local=false,linking=false,scale=1,panX=0,panY=0,history=[],periodId='',edges=[]
  // Sheet reading order is independent of period keys and graph levels.
  const jumps=document.createElement('nav')
  jumps.className='sheet-jumps'
  jumps.setAttribute('aria-label','목표 시트 바로가기')
  const sheets=Array.from(host.children)
  for(const i of sheets.keys()){
    const card=sheets[i]
    const b=document.createElement('button')
    b.textContent=names[i]
    b.onclick=()=>{
      card.scrollIntoView({block:'start'})
      const heading=card.querySelector('h2')
      heading.tabIndex=-1
      heading.focus({preventScroll:true})
    }
    jumps.append(b)
  }
  atlas.querySelector('.map-tools').append(jumps)
  const positions=new Map()
  const positionKey='minish.map.positions.v1'
  try{
    for(const [id,pt] of JSON.parse(localStorage.getItem(positionKey)||'[]')){
      if(Number.isFinite(pt.x)&&Number.isFinite(pt.y))positions.set(id,pt)
    }
  }catch{}
  function persistPositions(){
    try{localStorage.setItem(positionKey,JSON.stringify([...positions].slice(-512)))}catch{}
  }
  const snapshot=()=>({active,local,scale,panX,panY})
  const remember=()=>{history.push(snapshot());if(history.length>30)history.shift()}
  function resetCamera(){
    scale=1;panX=panY=0;local=false;linking=false
    search.value=''
  }
  function center(n){
    panX=sky.clientWidth/2-n.x*scale
    panY=sky.clientHeight/2-n.y*scale
  }
  const aiButton=atlas.querySelector('[data-act=ai]')
  const notice=atlas.querySelector('.ai-notice')
  let working=false
  const currentDate=()=>MinishCore.dateKey(selectedDate||new Date())
  const mapKey=date=>date.slice(0,7)+'_'+MinishCore.weekKey(new Date(date+'T12:00:00'))
  function rowsFor(date){
    const day=new Date(date+'T12:00:00')
    return slots.flatMap(n=>{
      const key=MinishCore.periodKey(periods[n.level][0],day)
      const goal=data.okr[key]?.areas?.[areas[n.area]]
      if(!goal?.text?.trim())return []
      const results=Object.values(goal.results||{}).filter(r=>r.name?.trim()).map(({name,actual,target})=>({name,actual,target}))
      return [{id:n.i,period:key,area:areas[n.area],text:goal.text.trim(),results}]
    })
  }
  // Change detector for goal text and metrics. Never save a second copy of goal text.
  function revision(rows){
    let a=17,b=31
    for(const c of JSON.stringify(rows)){
      a=Math.imul(31,a)+c.codePointAt(0)|0
      b=Math.imul(137,b)+c.codePointAt(0)|0
    }
    return a+':'+b
  }
  function pending(job){
    return job&&['waiting','running'].includes(job.state)&&Date.now()-job.time<180000
  }
  function aiState(){
    const date=currentDate(),key=mapKey(date),job=data.okrAiJob
    const rows=rowsFor(date),result=data.okrAiMaps?.[key]
    const fresh=result?.revision===revision(rows)
    aiButton.disabled=!!pending(job)||working||rows.length<2
    aiButton.textContent=pending(job)?(job.state==='running'?'분석 중…':'Mac 대기 중…'):'✧ AI 매핑'
    let msg=rows.length<2?'목표를 두 개 이상 작성하면 분석할 수 있어요.':''
    if(result)msg=fresh?'Astra Light / AI 연결 '+result.links.filter(e=>relation(slots[e.a],slots[e.b]).choice==null).length+'개':'목표가 바뀌었어요. AI 매핑을 다시 실행하세요.'
    if(job?.key===key){
      if(pending(job))msg=job.state==='running'?'Astra Light가 목표와 핵심 결과를 분석하고 있어요.':'Mac에서 앱을 열어 두세요. 3분 안에 연결되면 분석합니다.'
      else if(job.state==='error')msg=job.error
      else if(job.state!=='done')msg='요청 시간이 지났어요. 다시 실행하세요.'
    }
    if(!window.api?.mapGoals&&!msg)msg='Mac 앱을 열어 두면 로그인된 Codex로 분석합니다.'
    notice.textContent=msg
    return fresh?result.links:null
  }
  function requestMap(){
    if(working||pending(data.okrAiJob))return
    const date=currentDate(),rows=rowsFor(date)
    if(rows.length<2)return
    data.okrAiJob={id:crypto.randomUUID(),date,key:mapKey(date),revision:revision(rows),time:Date.now(),state:'waiting'}
    aiState()
    save()
    processMap()
  }
  async function processMap(){
    const job=data.okrAiJob
    if(working||!window.api?.mapGoals||job?.state!=='waiting'||!pending(job)||
      !MinishCore.validDate(job.date)||job.key!==mapKey(job.date)||job.time>Date.now()+30000)return
    const rows=rowsFor(job.date)
    working=true
    try{
      if(rows.length<2||revision(rows)!==job.revision)throw Error('목표가 변경됐어요. 동기화 후 다시 실행하세요.')
      data.okrAiJob={...job,state:'running',time:Date.now()}
      if(activeView==='goals')aiState()
      save()
      const response=await window.api.mapGoals(rows)
      if(data.okrAiJob?.id!==job.id)return
      if(response?.error)throw Error(response.error)
      if(revision(rowsFor(job.date))!==job.revision)throw Error('분석 중 목표가 변경됐어요. 다시 실행하세요.')
      const ids=new Set(rows.map(r=>r.id)),seen=new Set(),links=[]
      for(const {a,b,reason} of response.links){
        const pair=[a,b].sort((x,y)=>x-y).join(':')
        if(a===b||!ids.has(a)||!ids.has(b)||seen.has(pair)||typeof reason!=='string'||!reason.trim())continue
        seen.add(pair)
        links.push({a,b,reason:reason.trim().slice(0,200)})
        if(links.length===16)break
      }
      if(response.links.length&&!links.length)throw Error('분석 결과를 확인하지 못했어요.')
      data.okrAiMaps??={}
      data.okrAiMaps[job.key]={revision:job.revision,links}
      data.okrAiJob={...job,state:'done'}
      if(mapKey(currentDate())===job.key&&links.length){
        active=slots[links[0].a];resetCamera()
      }
    }catch(err){
      if(data.okrAiJob?.id===job.id)data.okrAiJob={...job,state:'error',error:err.message.slice(0,140)}
    }finally{
      working=false
      save()
      if(activeView==='goals')refreshMap()
    }
  }
  window.addEventListener('minish-data-replaced',()=>setTimeout(processMap,0))
  setInterval(()=>{
    if(window.api?.mapGoals)processMap()
    if(activeView==='goals'&&data.okrAiJob)aiState()
  },4000)
  function relation(a,b){
    const [parent,child]=a.i<b.i?[a,b]:[b,a]
    return {parent,child,choice:getGoal(child.section).connections?.[parent.id]}
  }
  function refreshMap(){
    if(!host.firstElementChild.querySelector('section').dataset.key)return
    const key=slots.map(n=>n.section.dataset.key).join('/')
    if(key!==periodId){
      periodId=key;active=null;history=[];resetCamera()
    }
    for(const n of slots){
      n.id=n.section.dataset.key+':'+areas[n.area]
      n.text=getGoal(n.section).text?.trim()||''
      n.title=areas[n.area]+' / '+names[n.level]
      n.el.querySelector('small').textContent=n.title
      n.el.querySelector('span').textContent=n.text||'＋ 작성'
      n.el.title=n.title+'  '+n.text
      n.el.classList.toggle('vacant',!n.text)
      n.el.classList.toggle('complete',isComplete(MinishCore.goalStatus(getGoal(n.section))))
    }
    if(!active||(!active.text&&!editor.open))active=slots.find(n=>n.text&&n.level===3)||slots.find(n=>n.text)||slots[0]
    const inferred=aiState()
    edges=[]
    for(const child of slots.filter(n=>n.text)){
      const parents=slots.filter(n=>n.text&&n.level<child.level)
      const nearest=parents.filter(n=>n.area===child.area).at(-1)
      for(const parent of slots.filter(n=>n.text&&n.i<child.i)){
        const edge=relation(parent,child)
        const match=inferred?.find(l=>(l.a===parent.i&&l.b===child.i)||(l.a===child.i&&l.b===parent.i))
        if(edge.choice===true)edges.push(edge)
        else if(edge.choice!==false&&match)edges.push({...edge,reason:match.reason})
        else if(edge.choice!==false&&!inferred&&suggest&&parent===nearest)edges.push(edge)
      }
    }
    const keyButton=atlas.querySelector('[data-act=suggest]')
    keyButton.hidden=!!inferred
    atlas.querySelector('.map-key').classList.toggle('has-ai',!!inferred)
    layout()
    details()
  }
  const visibleNodes=()=>slots.filter(n=>n.text&&(!local||n===active||adjacent(active).includes(n)))
  function layout(){
    const w=sky.clientWidth,h=sky.clientHeight
    if(!w||!h)return
    const nodes=visibleNodes()
    sky.classList.toggle('empty',!nodes.length)
    const cols=Math.max(2,Math.ceil(nodes.length/Math.max(1,Math.floor((h-70)/65))))
    const size=Math.min(202,(w-12)/cols-10)
    space.style.setProperty('--node-width',size+'px')
    const clamp=(n,lo,hi)=>Math.max(lo,Math.min(n,hi))
    const links=edges.filter(e=>nodes.includes(e.parent)&&nodes.includes(e.child))
    for(const n of nodes){
      const angle=n.i*2.4+.7
      n.x=w/2+Math.cos(angle)*w*.36
      n.y=h*.44+Math.sin(angle)*h*.32
      if(local&&n===active){n.x=w/2;n.y=h*.44}
    }
    // Deterministic spring layout. Relax label bounds after the links settle.
    for(let step=0;step<150;step++){
      if(step<100){
        for(const n of nodes){
          n.x+=(w/2-n.x)*.012
          n.y+=(h*.44-n.y)*.012
        }
        for(const {parent:a,child:b} of links){
          const dx=b.x-a.x,dy=b.y-a.y
          const pull=.09*(1-Math.min(w*.32,185)/Math.max(1,Math.hypot(dx,dy)))
          a.x+=dx*pull;a.y+=dy*pull;b.x-=dx*pull;b.y-=dy*pull
        }
      }
      for(const a of nodes){
        for(const b of nodes){
          if(a.i>=b.i)continue
          const dx=b.x-a.x,dy=b.y-a.y
          const d2=dx*dx+dy*dy+10
          const force=step<100?Math.min(.3,470/d2):0
          a.x-=dx*force;b.x+=dx*force;a.y-=dy*force;b.y+=dy*force
          const x=size+5-Math.abs(dx),y=65-Math.abs(dy)
          if(x>0&&y>0){
            if(x<y*2){const shift=Math.sign(dx||1)*x*.51;a.x-=shift;b.x+=shift}
            else{const shift=Math.sign(dy||1)*y*.51;a.y-=shift;b.y+=shift}
          }
        }
        a.x=clamp(a.x,size/2+4,w-size/2-4)
        a.y=clamp(a.y,28,h-115)
      }
    }
    // Dense screens use a staggered fallback rather than obscuring a label.
    if(nodes.some(a=>nodes.some(b=>a!==b&&Math.abs(a.x-b.x)<size&&Math.abs(a.y-b.y)<58))){
      const rows=Math.ceil(nodes.length/cols)
      nodes.sort((a,b)=>a.y-b.y).forEach((n,i)=>{
        n.x=w*((i%cols)+.5)/cols
        n.y=23+(Math.floor(i/cols)+.5)*(h-130)/rows
      })
    }
    for(const n of nodes){
      const saved=positions.get(n.id)
      if(saved&&!local){n.x=clamp(saved.x*w,size/2,w-size/2);n.y=clamp(saved.y*h,26,h-110)}
    }
    paint()
  }
  function adjacent(n){
    return edges.filter(e=>e.parent===n||e.child===n).map(e=>e.parent===n?e.child:e.parent)
  }
  function paint(){
    space.style.transform='translate('+panX+'px,'+panY+'px) scale('+scale+')'
    sky.style.backgroundPosition=panX+'px '+panY+'px'
    const nearby=adjacent(active)
    const q=search.value.toLowerCase().trim()
    for(const n of slots){
      const match=(n.title+' '+n.text).toLowerCase().includes(q)
      const visible=!local||active===n||nearby.includes(n)||linking
      n.el.hidden=!visible||!n.text
      n.el.style.left=n.x+'px';n.el.style.top=n.y+'px'
      n.el.classList.toggle('picked',n===active)
      n.el.classList.toggle('related',nearby.includes(n))
      n.el.classList.toggle('muted',!match||(linking&&n!==active&&(!n.text||n===active)))
      n.el.setAttribute('aria-pressed',String(n===active))
    }
    svg.replaceChildren()
    for(const {parent:a,child:b,choice,reason} of edges){
      if(a.el.hidden||b.el.hidden)continue
      const line=document.createElementNS('http://www.w3.org/2000/svg','path')
      const x=(a.x+b.x)/2,y=(a.y+b.y)/2
      const horizontal=Math.abs(a.x-b.x)>Math.abs(a.y-b.y)
      const bend=horizontal?[x,a.y-34,x,b.y-34]:[a.x-36,y,b.x-36,y]
      line.setAttribute('d','M '+a.x+' '+a.y+' C '+bend.join(' ')+' '+b.x+' '+b.y)
      const lit=a===active||b===active
      line.setAttribute('stroke',lit?colors[active.area]:'#96aaca')
      line.setAttribute('stroke-width',lit?'2.6':'1.6')
      line.dataset.nodes=' '+a.i+' '+b.i+' '
      if(reason){
        line.setAttribute('stroke',lit?'#7535d5':'#a889db')
        line.setAttribute('stroke-dasharray','10 3 2 3')
      }else if(!choice)line.setAttribute('stroke-dasharray','5 5')
      svg.append(line)
    }
  }
  function details(){
    atlas.querySelector('[data-act=back]').disabled=!history.length
    const n=active
    const goal=getGoal(n.section)
    inspector.style.setProperty('--tone',colors[n.area])
    inspector.innerHTML='<div class="map-caption"></div><h3></h3><div class="node-actions"><button data-act="edit"></button><button data-act="focus"></button><button data-act="link"></button></div><div class="neighbors"></div>'
    inspector.querySelector('.map-caption').textContent=areas[n.area]+' / '+n.section.dataset.caption
    inspector.querySelector('h3').textContent=n.text||n.section.querySelector('textarea').placeholder
    inspector.querySelector('[data-act=edit]').textContent=n.text?'편집':'작성'
    inspector.querySelector('[data-act=focus]').textContent=local?'전체 보기':'집중 보기'
    const link=inspector.querySelector('[data-act=link]')
    link.textContent=linking?'연결 종료':'연결 관리'
    link.disabled=!n.text
    const list=inspector.lastElementChild
    const title=text=>{const p=document.createElement('p');p.textContent=text;list.append(p)}
    function item(other,prefix,action){
      const b=document.createElement('button')
      b.dataset[action]=other.i
      const small=document.createElement('small')
      small.textContent=prefix+'  '+other.title
      b.append(small,document.createTextNode(other.text))
      list.append(b)
    }
    const q=search.value.trim().toLowerCase()
    if(q){
      const matches=slots.filter(o=>o.text&&(o.title+' '+o.text).toLowerCase().includes(q))
      title('검색 결과 '+matches.length)
      matches.forEach(o=>item(o,'','go'))
    }else if(linking){
      title('다른 목표를 눌러 연결하거나 해제하세요.')
      for(const o of slots.filter(o=>o!==n&&o.text)){
        const {choice}=relation(n,o)
        item(o,choice?'연결 해제':adjacent(n).includes(o)?'연결 확정':'＋ 연결','toggle')
        if(!choice&&adjacent(n).includes(o))item(o,'추천 숨기기','hide')
      }
      if(list.childElementCount===1)title('다른 목표를 먼저 작성하세요.')
    }else{
      for(const r of Object.values(goal.results||{}))if(r.name)title(r.name+'   '+(r.actual||0)+' / '+(r.target||'미설정')+(r.target>0?' ('+Math.round(100*krRatio(r))+'%)':''))
      const neighbors=adjacent(n)
      for(const o of neighbors){
        const edge=edges.find(e=>[e.parent,e.child].includes(o)&&[e.parent,e.child].includes(n))
        const prefix=o.level===n.level?'관련':o.level<n.level?'상위':'하위'
        item(o,edge.reason?'AI '+prefix:prefix+(edge.choice?'':' 추천'),'go')
        if(edge.reason)title(edge.reason)
      }
      if(!neighbors.length)title(n.text?'연결된 목표가 없습니다.':'목표를 작성하면 여기에 연결이 표시됩니다.')
    }
    if(n.text&&!q&&!linking){
      const status=document.createElement('button')
      status.dataset.act='status'
      status.textContent='상태 / '+STATUS[MinishCore.goalStatus(goal)].label
      inspector.querySelector('.node-actions').append(status)
    }
    const sheet=document.createElement('button')
    sheet.dataset.act='sheet'
    sheet.textContent='시트에서 열기 ↗'
    inspector.append(sheet)
  }
  function mode(sheet){
    host.hidden=!sheet
    atlas.classList.toggle('sheet-mode',sheet)
    for(const b of atlas.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed',String((b.dataset.mode==='sheet')===sheet))
    if(sheet)host.querySelectorAll('textarea').forEach(fitText)
    else refreshMap()
  }
  function toggle(o,hide=false){
    if(!o.text||!active.text||o===active)return
    const {child,parent,choice}=relation(active,o)
    saveGoal(child.section,{connections:{...getGoal(child.section).connections,[parent.id]:!hide&&!choice}})
  }
  function selectNode(n,move){
    if(linking){toggle(n);return}
    if(!n.text)return
    remember()
    search.value=''
    active=n
    layout();if(move&&!local)center(n)
    inspector.scrollTop=0
    if(!atlas.classList.contains("immersive")&&inspector.getBoundingClientRect().top>innerHeight-200)inspector.scrollIntoView({block:"center"})
    paint();details()
  }
  function zoom(f,x=sky.clientWidth/2,y=sky.clientHeight/2){
    const next=Math.max(.65,Math.min(2.5,scale*f))
    panX=x-(x-panX)*next/scale;panY=y-(y-panY)*next/scale
    scale=next;paint()
  }
  atlas.onclick=e=>{
    const b=e.target.closest('button')
    if(!b)return
    const d=b.dataset
    if(d.mode){
      if(atlas.classList.contains('immersive'))atlas.querySelector('[data-act=wide]').click()
      return mode(d.mode==='sheet')
    }
    if(d.node!=null)return selectNode(slots[d.node],false)
    if(d.go!=null)return selectNode(slots[d.go],true)
    if(d.toggle!=null||d.hide!=null)return toggle(slots[d.toggle??d.hide],d.hide!=null)
    switch(d.act){
      case 'ai':requestMap();return
      case 'suggest':
        suggest=!suggest
        b.setAttribute('aria-pressed',String(suggest))
        refreshMap()
        return
      case 'wide':{
        const on=atlas.classList.toggle('immersive')
        if(on){fullMap.append(atlas);fullMap.showModal()}
        else{fullMap.close();host.before(atlas)}
        b.textContent=on?'닫기':'⛶'
        b.setAttribute('aria-label',on?'크게 보기 닫기':'지도 크게 보기')
        b.title=b.getAttribute('aria-label')
        resetPosition();break
      }
      case 'new':{
        const picker=document.createElement('dialog')
        picker.className='goal-picker'
        picker.innerHTML='<header>목표 추가<button>닫기</button></header>'
        picker.querySelector('button').onclick=()=>picker.close()
        for(const [i,label] of names.entries()){
          const row=document.createElement('div')
          row.textContent=label
          for(const n of slots.filter(n=>n.level===i)){
            const btn=document.createElement('button')
            btn.textContent=areas[n.area]
            btn.disabled=!!n.text
            btn.onclick=()=>{picker.close();active=n;resetCamera();expand(n.section)}
            row.append(btn)
          }
          picker.append(row)
        }
        picker.onclose=()=>picker.remove()
        atlas.append(picker)
        picker.showModal()
        return
      }
      case 'status':active.section.querySelector('[data-okr-status]').click();return
      case 'edit':return expand(active.section)
      case 'sheet':if(atlas.classList.contains('immersive'))atlas.querySelector('[data-act=wide]').click();mode(true);active.section.scrollIntoView({block:'center'});active.section.querySelector('textarea').focus({preventScroll:true});return
      case 'plus':return zoom(1.2)
      case 'minus':return zoom(1/1.2)
      case 'back':
        if(history.length)({active,local,scale,panX,panY}=history.pop())
        linking=false;search.value='';break
      case 'fit':remember();resetCamera();slots.forEach(n=>positions.delete(n.id));persistPositions();layout();break
      case 'focus':
        remember()
        if(local)resetCamera()
        else{local=true;linking=false;resetPosition()}
        break
      case 'link':linking=!linking;local=false;resetPosition();break
    }
    layout();details()
  }
  function resetPosition(){scale=1;panX=panY=0}
  search.oninput=()=>{linking=false;local=false;resetPosition();layout();details()}
  search.onkeydown=e=>{if(e.key==='Enter')inspector.querySelector('[data-go]')?.click()}
  let drag
  for(const n of slots){
    n.el.onpointerenter=e=>{
      if(drag||e.pointerType!=='mouse'||linking)return
      const near=adjacent(n)
      for(const other of slots)other.el.classList.toggle('ghost',other!==n&&!near.includes(other))
      for(const path of svg.children)path.style.opacity=path.dataset.nodes.includes(' '+n.i+' ')?'1':'.13'
    }
    n.el.onpointerleave=()=>{
      for(const other of slots)other.el.classList.remove('ghost')
      for(const path of svg.children)path.style.opacity=''
    }
  }
  sky.onpointerdown=e=>{
    suppress=false
    if(e.button!==0||e.target.closest('.map-zoom,.empty-map,.map-key'))return
    const b=e.target.closest('.star'),n=b?slots[b.dataset.node]:null
    drag={id:e.pointerId,n,x:e.clientX,y:e.clientY,x0:n?n.x:panX,y0:n?n.y:panY}
    ;(b||sky).setPointerCapture(e.pointerId)
  }
  sky.onpointermove=e=>{
    if(!drag||e.pointerId!==drag.id)return
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    if(!drag.moved&&Math.hypot(dx,dy)<5)return
    if(!drag.moved&&!drag.n)remember()
    drag.moved=true
    if(drag.n){
      const n=drag.n
      n.x=drag.x0+dx/scale;n.y=drag.y0+dy/scale
      positions.set(n.id,{x:n.x/sky.clientWidth,y:n.y/sky.clientHeight})
    }else{panX=drag.x0+dx;panY=drag.y0+dy}
    paint()
  }
  sky.onpointerup=sky.onpointercancel=e=>{
    suppress=!!drag?.moved
    if(drag?.moved&&drag.n)persistPositions()
    if(drag?.moved)details()
    drag=null
  }
  sky.addEventListener('click',e=>{
    if(suppress){e.stopPropagation();suppress=false}
  },true)
  let suppress=false

  sky.addEventListener('wheel',e=>{
    if(!e.ctrlKey&&!e.metaKey)return
    e.preventDefault()
    const r=sky.getBoundingClientRect()
    zoom(Math.exp(-e.deltaY*.008),e.clientX-r.left,e.clientY-r.top)
  },{passive:false})
  new ResizeObserver(()=>{if(active)layout()}).observe(sky)
  host.hidden=true
  host.addEventListener('focusin',e=>{
    const row=e.target.closest('section')
    if(row)active=slots.find(n=>n.section===row)
  })
  window.MinishGoals={areas,isComplete,monthWeekLabel,progress,render,setDate:date=>{selectedDate=date}}
})()
