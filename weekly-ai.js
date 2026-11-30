// Desktop-only bridge. The authenticated app owns sync and imports reviews safely.
(() => {
  let busy=false
  const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms))
  function snapshotFor(endKey) {
    if(!isValidDateKey(endKey))throw Error('회고 날짜가 올바르지 않습니다.')
    const end=new Date(`${endKey}T12:00:00`)
    if(end.getDay()!==0)throw Error('회고 날짜는 일요일이어야 합니다.')
    const dates=Array.from({length:7},(_,i)=>{const date=new Date(end);date.setDate(end.getDate()-6+i);return date})
    const keys=dates.map(toDK),week=getWeekKey(dates[0])
    if(data.weeklyAIReviews?.[week]?.text)return {week,alreadyGenerated:true}
    const routines=data.routines.filter(r=>isRoutineVisibleInWeek(r,dates)).map(r=>{
      const eligible=getRoutineEligibleDates(r,dates),target=getWeeklyTarget(r,week)
      const done=getRoutineWeekDone(r,dates)
      return {name:r.name,target:target?Math.min(target,eligible.length):eligible.length,done:target?Math.min(done,target):done,
        statuses:eligible.map(d=>({date:toDK(d),status:(STATUS[(data.records[toDK(d)]||{})[r.id]||0]||STATUS[0]).label}))}
    })
    const wellness=keys.map(day=>{const w=data.wellness?.[day]||{};return {date:day,exercise:!!w.exercise,exerciseType:w.exerciseType||null,cleanFood:!!w.cleanFood,meditation:!!w.meditation}})
    const meals=MinishCore.mealStats(data.meals,keys)
    const goals=MinishCore.AREAS.map(area=>{const g=data.okr?.[week]?.areas?.[area]||{};return {area,text:g.text||'',status:STATUS[MinishCore.goalStatus(g)].label}}).filter(g=>g.text.trim())
    return {week,from:keys[0],to:keys[6],routines,goals,wellness,meals,finance:window.MinishFinance.weeklyReviewData(keys[0],keys[6])}
  }
  async function syncedSnapshot(endKey) {
    if(!navigator.onLine||!window.minishSync?.getSession())throw Error('앱이 온라인 상태이고 로그인되어야 합니다.')
    let synced=null
    for(let i=0;i<30&&!synced;i++){synced=await window.minishSync.syncNow();if(!synced)await delay(1000)}
    if(!synced)throw Error('체커보드 최신 기록 동기화에 실패했습니다.')
    await window.MinishFinance.syncForWeeklyReview()
    return snapshotFor(endKey)
  }
  async function poll() {
    if(busy||!window.api?.weeklyRequests)return
    busy=true
    try {
      for(const item of await window.api.weeklyPending()) {
        data.weeklyAIReviews ||= {}
        if(!data.weeklyAIReviews[item.week]?.text)data.weeklyAIReviews[item.week]={text:item.text,weekEnd:item.weekEnd,generatedAt:item.generatedAt}
        const result=await save()
        if(result?.ok){await window.api.weeklyAck(item.id);if(activeView==='review')renderReview()}
      }
      for(const request of await window.api.weeklyRequests()) {
        try{await window.api.weeklySnapshot(request.id,{ok:true,data:await syncedSnapshot(request.weekEnd)})}
        catch(error){await window.api.weeklySnapshot(request.id,{ok:false,error:String(error.message||error)})}
      }
    } catch(error) {
      // Keep pending files for a later retry; existing records are never removed.
    } finally {busy=false}
  }
  window.MinishWeeklyAI={poll,snapshotFor}
  window.addEventListener('load',()=>{setTimeout(poll,3000);setInterval(poll,5000)})
})()
