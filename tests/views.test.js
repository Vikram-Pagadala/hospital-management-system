import {test} from 'node:test';
import assert from 'node:assert/strict';

// Minimal DOM contract smoke check. This exercises real app.js rendering and
// navigation; it does not substitute for a real-browser interaction test.
test('application entry module renders all six views and ten workflow shortcuts',async()=>{
 const elements=new Map();
 function element(id) {
  if(!elements.has(id)) elements.set(id,{dataset:{},setAttribute(){},removeAttribute(){},
   addEventListener(){},scrollIntoView(){},innerHTML:'',textContent:''});
  return elements.get(id);
 }
 const events={};
 globalThis.document={getElementById:element,querySelectorAll:()=>[],title:''};
 globalThis.location={hash:'#dashboard'};
 globalThis.window={localStorage:{getItem:()=>null,setItem(){}},addEventListener:(event,fn)=>events[event]=fn};
 try {
  await import('../app.js');
  assert.match(element('content').innerHTML,/Ward occupancy/);
  assert.equal((element('content').innerHTML.match(/class="panel overview-chart"/g)||[]).length,3);
  assert.match(element('content').innerHTML,/Today’s appointment status/);
  assert.match(element('content').innerHTML,/Occupied beds by ward/);
  assert.match(element('content').innerHTML,/Bed readiness/);
  assert.match(element('content').innerHTML,/github.com\/Vikram-Pagadala\/hospital-management-system\/discussions/);
  assert.ok((element('content').innerHTML.match(/class="chart-track"/g)||[]).length>=10);
  assert.equal((element('content').innerHTML.match(/class="workflow"/g)||[]).length,10);
  for(const [hash,pattern] of [['#patients',/Demo Patient 01/],['#appointments',/Schedule/],['#beds',/Bed management/],['#operations',/Bed event log/],['#reports',/Provider visit report/]]) {
   location.hash=hash;events.hashchange();assert.match(element('content').innerHTML,pattern);
  }
 } finally {
  delete globalThis.document;delete globalThis.location;delete globalThis.window;
 }
});
