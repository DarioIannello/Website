const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {createHash} = require('node:crypto');
const {calendarState,huntActive,readOpened,readFound,questionFor,answerFormUrl} = require('../js/advent-core.js');
for(const [iso,expected] of [
 ['2026-11-30T22:59:59Z',0],['2026-11-30T23:00:00Z',1],['2026-12-01T23:00:00Z',2],
 ['2026-12-10T12:00:00Z',10],['2026-12-24T12:00:00Z',24],['2027-01-01T12:00:00Z',24],
 ['2025-12-24T12:00:00Z',0]
]) test('Berlin unlock '+iso,()=>assert.equal(calendarState(new Date(iso),2026).unlocked,expected));
test('hunt ends precisely at Berlin midnight after December 24',()=>{
 assert.equal(huntActive(calendarState(new Date('2026-12-24T22:59:59Z'),2026),2026),true);
 assert.equal(huntActive(calendarState(new Date('2026-12-24T23:00:00Z'),2026),2026),false);
 assert.equal(huntActive(calendarState(new Date('2027-12-03T12:00:00Z'),2026),2026),false);
});
test('demo mode opens all 24 doors before, during and after Advent',()=>{
 for(const iso of ['2025-12-24T12:00:00Z','2026-11-30T12:00:00Z','2026-12-10T12:00:00Z','2027-01-01T12:00:00Z'])
  assert.equal(calendarState(new Date(iso),2026,'Europe/Berlin',true).unlocked,24);
});
test('disabling demo mode restores daily Berlin release dates',()=>{
 for(const [iso,expected] of [['2026-11-30T12:00:00Z',0],['2026-12-10T12:00:00Z',10]])
  assert.equal(calendarState(new Date(iso),2026,'Europe/Berlin',false).unlocked,expected);
});
test('demo permits collecting clues outside Advent only when explicitly enabled',()=>{
 for(const iso of ['2026-11-30T12:00:00Z','2026-12-25T12:00:00Z','2027-12-03T12:00:00Z']){
  const state=calendarState(new Date(iso),2026);
  assert.equal(huntActive(state,2026,false),false);
  assert.equal(huntActive(state,2026,true),true);
 }
});
test('demo requires the boolean true, not a truthy configuration string',()=>{
 const now=new Date('2026-11-30T12:00:00Z');
 assert.equal(calendarState(now,2026,'Europe/Berlin','true').unlocked,0);
 assert.equal(huntActive(calendarState(now,2026),2026,'true'),false);
});
test('invalid years fail explicitly',()=>assert.throws(()=>calendarState(new Date(),NaN),RangeError));
test('opened UI state sanitizes malformed storage',()=>{
 assert.deepEqual([...readOpened('[0,1,1,24,25,"2",null]')],[1,24]);
 for(const raw of [null,'{','{}','null'])assert.equal(readOpened(raw).size,0);
});
test('inventory rejects unknown IDs and duplicates',()=>{
 assert.deepEqual([...readFound('["i01","i01","outside",1]',[{id:'i01'}])],['i01']);
 assert.equal(readFound('{',[{id:'i01'}]).size,0);
});
test('only Google Forms HTTPS targets are accepted',()=>{
 assert.equal(answerFormUrl('https://forms.gle/TestOnly'),'https://forms.gle/TestOnly');
 assert.equal(answerFormUrl('https://docs.google.com/forms/d/e/TestOnly/viewform'),'https://docs.google.com/forms/d/e/TestOnly/viewform');
 for(const url of ['','http://forms.gle/a','https://forms.gle.attacker.test/a','javascript:alert(1)','https://user:pw@forms.gle/a','https://example.com/forms/a','https://docs.google.com/document/d/a'])assert.equal(answerFormUrl(url),'');
});
test('public index has 24 dates and 14 items, without questions or locations',()=>{
 const ctx={};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../data/advent-questions.js'),'utf8'),ctx);
 const catalog=ctx.ADVENT_CATALOG;
 assert.equal(catalog.doors.length,24);assert.equal(catalog.items.length,14);
 assert.equal(new Set(catalog.items.map(i=>i.id)).size,14);
 assert.deepEqual([...readFound(JSON.stringify(Array.from({length:19},(_,i)=>'i'+String(i+1).padStart(2,'0'))),catalog.items)],Array.from(catalog.items,i=>i.id));
 for(const [index,door] of catalog.doors.entries()){
  assert.equal(door.day,index+1);assert.equal(door.unlockDate,'2026-12-'+String(index+1).padStart(2,'0'));
  for(const key of ['question','title','formUrl','answer','solution','route','anchor'])assert.equal(key in door,false);
 }
 for(const item of catalog.items)assert.deepEqual(Object.keys(item).sort(),['day','id','type']);
});
test('all 24 final questions and exact Google Forms links match the approved request',()=>{
 const expected=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures/advent-final-2026.json')));
 const hash=text=>createHash('sha256').update(text).digest('hex');
 const entries=Array.from({length:24},(_,i)=>JSON.parse(fs.readFileSync(path.join(__dirname,'../data/advent/days/d'+String(i+1).padStart(2,'0')+'.json'))));
 assert.equal(new Set(entries.map(d=>d.id)).size,24);
 assert.equal(new Set(entries.map(d=>d.design)).size,24);
 for(const entry of entries){
  assert.ok(questionFor([entry],entry.day).ready);
  assert.equal(hash(entry.question),expected[entry.day].question,`exact question ${entry.day}`);
  assert.equal(hash(entry.formUrl),expected[entry.day].formUrl,`exact form ${entry.day}`);
  assert.equal(answerFormUrl(entry.formUrl),entry.formUrl);
  for(const key of ['answer','solution','correctAnswer','location'])assert.equal(key in entry,false);
 }
 assert.equal(entries[2].itemIds.length,2);
 assert.equal(entries[5].itemIds.length,7);
 for(const day of [7,10,15]){
  assert.deepEqual(entries[day-1].itemIds,[]);
  assert.equal(entries[day-1].type,'question');
  assert.deepEqual(entries[day-1].hints,[]);
 }
 assert.equal(entries.reduce((sum,d)=>sum+d.itemIds.length,0),14);
 for(const entry of entries)assert.equal(entry.requiresItemId,[18,20].includes(entry.day)?entry.itemIds[0]:undefined);
});
test('item payloads do not contain location or solution fields',()=>{
 const folder=path.join(__dirname,'../data/advent/items');
 const files=fs.readdirSync(folder).filter(f=>f.endsWith('.json'));
 assert.equal(files.length,14);
 for(const id of ['i10','i11','i12','i13','i15'])assert.ok(!files.includes(id+'.json'));
 for(const file of files){
  const entry=JSON.parse(fs.readFileSync(path.join(folder,file)));
  assert.equal(entry.id,file.replace('.json',''));
  for(const key of ['route','anchor','solution','answer','correctOrder'])assert.equal(key in entry,false);
 }
});
test('external date simulation and URL date overrides are not referenced by product scripts',()=>{
 for(const file of fs.readdirSync(path.join(__dirname,'../js')).filter(f=>f.endsWith('.js'))){
  const source=fs.readFileSync(path.join(__dirname,'../js',file),'utf8');
  assert.doesNotMatch(source,/preview_advent|__dev|[?&]date=/);
 }
});
