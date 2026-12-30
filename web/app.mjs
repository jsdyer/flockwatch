import {unique,years,label,season,weeks,series,summary,asOf,subset,changes,download} from './model.mjs'
const $=id=>document.getElementById(id)
const make=(tag,text,cls)=>{
  const node=document.createElement(tag)
  if(text!==undefined) node.textContent=text
  if(cls) node.className=cls
  return node
}
function choices(id,values,preferred,format=x=>x) {
  $(id).replaceChildren(...values.map(value=>new Option(format(value),value)))
  if(values.map(String).includes(String(preferred))) $(id).value=preferred
  $(id).disabled=values.length===1
}
const params=new URLSearchParams(location.hash.slice(1))
const stamp=s=>s.replace('T',' ').replace('Z','')
const timeline=b=>label(b.start)+' – '+label(b.end)
let config,book,status,edition,rows,places,periods,primary,other,n,page,matches
function selectEdition(init=false){
  edition=book.editions.find(r=>r.captured===$('edition').value)
  rows=asOf(book.records,edition.captured)
  places=['Canada',...unique(rows.map(r=>r.province))]
  periods=[]
  const start=season(rows.at(-1).date)+1
  for(let y=season(edition.modified);y>=start;y--) if(weeks(y,edition.modified)[0].complete) periods.push(y)
  choices('province',places,init?(params.get('province')||config.initialProvince):$('province').value)
  choices('type',['All types',...unique(rows.map(r=>r.type))],init?(params.get('type')||config.initialType):$('type').value)
  choices('season',periods,init?params.get('season'):$('season').value,years)
  $('check').textContent=edition.rows+' records · Latest detection '+rows[0].date+' · Checked '+status.checked_at.slice(0,10)
  chooseOther(init)
}
function chooseOther(init=false) {
  const year=Number($('season').value)
  choices('other',periods.filter(y=>y!==year),init?params.get('other'):$('other').value,years)
  setup(init?(params.get('week')||config.initialWeeks):'latest')
}
function setup(through){
  const filtered=subset(rows,$('province').value,$('type').value,$('virus').value)
  primary=series(filtered,Number($('season').value),edition.modified)
  other=series(filtered,Number($('other').value),edition.modified)
  const count=Math.min(...[primary,other].map(bins=>bins.filter(b=>b.complete).length))
  $('week').max=count
  $('week').value=Number(through)>0?Math.min(count,Number(through)):count
  render()
}
function stat(title,value,note,cls){
  const node=make('div',undefined,cls)
  node.append(make('b',title),make('strong',value),make('small',note))
  return node
}
function bars() {
  const y1=years($('season').value),y2=years($('other').value)
  const a=summary(primary,n),b=summary(other,n)
  const period=bins=>label(bins[0].start)+' to '+label(bins[n-1].end)
  $('stats').replaceChildren(
    stat(y1+' · '+$('province').value,a.total,period(primary),'one'),
    stat(y2+' · same span',b.total,period(other),'two'),
    stat('Difference',String(a.total>b.total?'+':'')+(a.total-b.total),'over '+n+(n===1?' week':' weeks')),
    stat('Peak week · '+y1,a.peak,a.position>=0?timeline(primary[a.position]):'No detections'))
  $('key').replaceChildren(make('span',y1,'one'),make('span',y2,'two'))
  const peak=Math.max(1,...primary.concat(other).filter(b=>b.complete).map(b=>b.count))
  const nodes=[]
  const len=Math.max(primary.length,other.length)
  for(let i=0;i<len;i++){
    const item=make('button',undefined,'column'+(i+1>n?' faded':''))
    item.type='button';item.tabIndex=-1
    item.setAttribute('aria-pressed',i+1===n)
    item.disabled=i>=Number($('week').max)
    const text=[]
    for (const [bins,cls,y] of [[primary,'one',y1],[other,'two',y2]]) {
      const bin=bins[i],bar=make('span',undefined,cls)
      if (bin?.complete) {
        bar.style.height=(100*bin.count/peak)+'%'
        text.push(y+' · '+timeline(bin)+' · '+bin.count)
      } else {bar.classList.add('missing');text.push(y+' unavailable')}
      item.append(bar)
    }
    item.title=text.join(' / ')
    item.setAttribute('aria-label','Week '+(i+1)+'. '+item.title)
    if(i%9===0) item.append(make('small',label((primary[i]||other[i]).start)))
    item.onclick=()=>{$('week').value=i+1;render();$('week').focus({preventScroll:true})}
    nodes.push(item)
  }
  const scale=make('span',undefined,'scale')
  scale.append(make('b',peak),make('b','0'))
  $('chart').replaceChildren(scale,...nodes)
  $('focus').textContent='Week '+n+'  ·  '+timeline(primary[n-1])+' ('+y1+')  ·  '+primary[n-1].count+' detections   /   '+timeline(other[n-1])+' ('+y2+')  ·  '+other[n-1].count+' detections'
  $('week').setAttribute('aria-valuetext',$('focus').textContent)
  $('prev').disabled=n===1
  $('latest').disabled=$('next').disabled=n===Number($('week').max)
}
function compare(id,values,selected,callback){
  const max=Math.max(1,...values.map(x=>x.total))
  $(id).replaceChildren(...values.map(v=>{
    const button=make('button',undefined,'rank'),line=make('span'),bar=make('i')
    button.setAttribute('aria-pressed',v.key===selected)
    bar.style.width=(100*v.total/max)+'%'
    line.append(bar)
    button.append(make('span',v.name),line,make('b',v.total))
    button.onclick=()=>{callback(v.key);$('stats').scrollIntoView({block:'center'})}
    return button
  }))
}
function comparisons(){
  const group=subset(rows,'Canada',$('type').value,$('virus').value)
  const covered=group.filter(r=>r.date>=primary[0].start && r.date<=primary[n-1].end)
  const totals=places.map(p=>({key:p,name:p,total:p==='Canada'?covered.length:covered.filter(r=>r.province===p).length}))
  const kind=$('type').value+' · '+$('virus').selectedOptions[0].text
  $('regions').textContent=kind+' · '+primary[0].start+' to '+primary[n-1].end
  compare('list',totals.sort((a,b)=>b.total-a.total),$('province').value,v=>{$('province').value=v;setup(n)})
  const local=subset(group,$('province').value,'All types','all')
  const totalsByYear=periods.map(y=>{
    const bins=series(local,y,edition.modified),s=summary(bins,n)
    return bins[n-1]?.complete?{key:y,name:years(y)+(s.first<0?'':' · first in week '+(s.first+1)),total:s.total}:null
  }).filter(Boolean)
  $('years').textContent=$('province').value+' · '+kind+' · first '+n+' weeks'
  compare('seasons',totalsByYear,Number($('season').value),y=>{const cutoff=n;$('season').value=y;chooseOther();setup(cutoff)})
}
function entry(r){
  const detail=make('details'),head=make('summary')
  head.append(make('b',r.date),make('span',r.id),make('strong',r.place+', '+r.province),make('span',r.type),make('span',r.zone))
  detail.append(head,make('p','WOAH classification · '+r.classification+'   /   Last version first seen '+stamp(r.captured)+' UTC'))
  const versions=book.records[r.id.replace(/-IP0+/,'-IP')]
  const history=changes(versions,edition.captured)
  detail.append(make('b','Order and quarantine observations'))
  for(const v of history) detail.append(make('p',stamp(v.captured)+' UTC · '+v.zone+' · '+v.status+' · '+v.quarantine))
  return detail
}
function records(reset=true){
  if(reset) page=0
  const range=$('range').value,bins=range==='prior'?other:primary
  const q=$('search').value.trim().toLowerCase()
  matches=subset(rows,$('province').value,$('type').value,$('virus').value)
    .filter(r=>range==='archive'||(r.date>=bins[range==='week'?n-1:0].start && r.date<=bins[n-1].end))
    .filter(r=>r.status.startsWith($('order').value) && [r.id,r.place,r.zone,r.province,r.status].some(t=>t.toLowerCase().includes(q)))
  const size=config.rowsPerPage
  const quantity=matches.length===1?'1 record':matches.length+' records'
  $('count').textContent=quantity+' · '+$('province').value+' · '+(range==='archive'?'All dates':bins[range==='week'?n-1:0].start+' through '+bins[n-1].end)
  $('ledger').replaceChildren(...matches.slice(page*size,(page+1)*size).map(entry))
  if(!matches.length) $('ledger').append(make('p','No matches. Broaden the date range or clear a filter.'))
  $('csv').disabled=!matches.length
  $('pager').hidden=matches.length<=size
  $('back').disabled=!page
  $('pages').textContent=(page+1)+' of '+Math.ceil(matches.length/size)
  $('more').disabled=(page+1)*size>=matches.length
}
function link(){
  const query=new URLSearchParams()
  for (const key of ['season','other','week','province','type','virus','edition']) query.set(key,$(key).value)
  history.replaceState(null,'','#'+query)
}
function render(){
  n=Number($('week').value)
  bars();comparisons();records()
  if(!moving)link()
}
let moving=false
async function read(path){
  const result=await fetch(path)
  if(!result.ok)throw Error(path)
  return result.json()
}
try{
  ;[config,book,status]=await Promise.all(['./config.json','./data/archive.json','./data/status.json'].map(read))
  choices('edition',book.editions.map(e=>e.captured).reverse(),params.get('edition'),t=>book.editions.find(e=>e.captured===t).modified+' · '+stamp(t))
  if(['hpai','lpai'].includes(params.get('virus'))) $('virus').value=params.get('virus')
  selectEdition(true)
  $('edition').onchange=()=>selectEdition()
  $('season').onchange=()=>chooseOther()
  $('other').onchange=()=>setup(n)
  for (const key of ['type','province','virus']) $(key).onchange=()=>setup(n)
  $('week').oninput=()=>{moving=true;render();moving=false}
  $('week').onchange=link
  for (const key of ['prev','next','latest']) $(key).onclick=()=>{
    $('week').value=key==='latest'?$('week').max:n+(key==='next'?1:-1)
    render()
  }
  $('share').onclick=async()=>{
    try{link();await navigator.clipboard.writeText(location.href);$('share').textContent='Copied'}
    catch{$('share').textContent='Copy address bar'}
    setTimeout(()=>$('share').textContent='Copy link',2500)
  }
  for(const key of ['range','search','order']) $(key).oninput=()=>records()
  for(const key of ['more','back']) $(key).onclick=()=>{page+=key==='more'?1:-1;records(false);$('count').scrollIntoView()}
  $('csv').onclick=()=>{
    const a=make('a')
    a.href=URL.createObjectURL(new Blob([download(matches)],{type:'text/csv;charset=utf-8'}))
    a.download='flock-watch-'+edition.modified+'.csv'
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
  }
  $('loading').hidden=true;$('app').hidden=false
}catch(error){
  $('loading').textContent='Could not load the local archive. Reload or use the CFIA source link below.'
  console.error(error)
}
