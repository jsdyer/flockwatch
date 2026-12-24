const day=86400000
const iso=t=>new Date(t).toISOString().slice(0,10)
export const unique=arr=>[...new Set(arr)].sort()
export const years=y=>y+'–'+String(Number(y)+1).slice(-2)
export const label=dt=>new Date(dt+'T12:00:00Z').toLocaleDateString('en-CA',{month:'short',day:'numeric',timeZone:'UTC'})
// Monday of ISO week 27 opens each comparison year. This can be in June.
export function firstMonday(y){
  const d=new Date(Date.UTC(y,0,4))
  return +d+(26*7-(d.getUTCDay()+6)%7)*day
}
export function season(dt) {
  const year=Number(dt.slice(0,4))
  return Date.parse(dt)>=firstMonday(year)?year:year-1
}
export function weeks(year,through) {
  const items=[], end=firstMonday(year+1)
  for(let start=firstMonday(year);start<end;start+=7*day) {
    const sunday=iso(start+6*day)
    items.push({start:iso(start),end:sunday,complete:sunday<=through,count:0})
  }
  return items
}
export function series(rows,year,through) {
  const items=weeks(year,through)
  for(const row of rows) {
    const i=Math.floor((Date.parse(row.date)-firstMonday(year))/(7*day))
    if(items[i]) items[i].count++
  }
  return items
}
export function asOf(records,stamp) {
  return Object.values(records).map(versions=>versions.filter(r=>r.captured<=stamp).at(-1)).filter(Boolean)
    .sort((a,b)=>b.date.localeCompare(a.date)||a.id.localeCompare(b.id))
}
export function subset(rows,province,kind,virus) {
  return rows.filter(r=>(province==='Canada'||r.province===province)&&(kind==='All types'||kind===r.type)&&
    (virus==='all'||(virus==='lpai')===r.classification.includes('lpai')))
}
export function summary(bins,n) {
  const part=bins.slice(0,n),peak=Math.max(0,...part.map(b=>b.count))
  return {total:part.reduce((s,b)=>s+b.count,0),peak,position:peak?part.findIndex(b=>b.count===peak):-1,first:part.findIndex(b=>b.count)}
}
export function changes(versions,stamp) {
  const seen=versions.filter(v=>v.captured<=stamp)
  return seen.filter((v,i)=>['zone','status','quarantine'].some(key=>v[key]!==seen[i-1]?.[key]))
}
export function download(rows){
  const fields=['id','date','province','place','type','classification','zone','status','quarantine','captured']
  const quote=s=>'"'+s.replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"'
  return [fields.join(','),...rows.map(r=>fields.map(f=>quote(r[f])).join(','))].join('\r\n')
}
