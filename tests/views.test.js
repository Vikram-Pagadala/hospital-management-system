import {test} from 'node:test';
import assert from 'node:assert/strict';

// Minimal DOM contract smoke check. This exercises real app.js rendering and
// navigation; it does not substitute for a real-browser interaction test.
test('application entry module renders all four views',async()=>{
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
  for(const [hash,pattern] of [['#patients',/Demo Patient 01/],['#appointments',/Schedule/],['#beds',/Bed management/]]) {
   location.hash=hash;events.hashchange();assert.match(element('content').innerHTML,pattern);
  }
 } finally {
  delete globalThis.document;delete globalThis.location;delete globalThis.window;
 }
});
