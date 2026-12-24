import test from 'node:test'
import assert from 'node:assert/strict'
import {season,weeks,series,summary,asOf,changes,subset} from '../web/model.mjs'
test('week 27 opens each season and excludes partial weeks',()=>{
 assert.equal(season('2026-06-29'),2026)
 assert.equal(season('2026-06-28'),2025)
 assert.equal(weeks(2026,'2026-12-23').filter(w=>w.complete).length,25)
 assert.equal(weeks(2026,'2027-12-23').length,53)
})
test('equal-length season and year-crossing bins',()=>{
 const rows=['2025-12-30','2026-01-01','2026-03-10'].map(date=>({date}))
 const s=summary(series(rows,2025,'2026-04-30'),30)
 assert.equal(s.total,2)
 assert.equal(s.peak,2)
})
test('arbitrary new province filter and as-of order changes',()=>{
 const base={captured:'2025',province:'Other',type:'commercial',status:'Active'}
 const next={...base,captured:'2026',status:'Revoked'}
 const rows=asOf({key:[base,next]},'2025')
 assert.equal(subset(rows,'Other','All types','all')[0].status,'Active')
 assert.equal(changes([base,next],'2026').length,2)
})
