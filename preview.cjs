// Export exactly the same national chili series as the dashboard's default chart.
const fs = require('node:fs')
const assert = require('node:assert/strict')
const {codes, dates, names, data} = require('./public/prices.json')
const k = codes.indexOf(16)
const series = data[names.indexOf('Nasional') + '-' + k]
assert(series && series.y.length === dates.length)
const actual = series.y.slice(-45).map((p,i) => [dates.at(i-45),p]).filter(([,p])=>p)
const forecast = series.fc.filter(row=>row[3]<=14).map(([p,,,days])=>[days,p])
assert(actual.length >= 2 && actual.at(-1)[0] === dates.at(-1))
assert(forecast.at(-1)[0] === 14)
for (const rows of [actual,forecast]) rows.forEach(([t,p],i)=>{
  assert(Number.isFinite(p) && p>0)
  assert(typeof t === 'string' ? Number.isFinite(Date.parse(t)) : Number.isInteger(t) && t>0)
  if(i) assert(t > rows[i-1][0])
})
fs.writeFileSync('public/portfolio.json', JSON.stringify({code:16, area:'Nasional', actual,forecast})+'\n')
console.log('Portfolio chart',actual.at(-1),forecast.at(-1))
