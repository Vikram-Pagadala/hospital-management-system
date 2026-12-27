const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const html=fs.readFileSync('index.html','utf8'),source=fs.readFileSync('tour.js','utf8').replace(/^export /gm,'');
function harness({seen=false,login=false,missing=false,deny=false}={}){
 const nodes=new Map(),storage=new Map(seen?[['wardline-tour-dismissed-v2','1']]:[]),event={},events=[],targetSelectors=[];
 const doc={}; class E{
  constructor(id=''){this.id=id;this.hidden=false;this.disabled=false;this.style={};this.attrs={};this.events={};this.isConnected=true;this.classList={set:new Set(),add(x){this.set.add(x)},remove(x){this.set.delete(x)},toggle(x,on){if(on)this.set.add(x);else this.set.delete(x)}}}
  setAttribute(k,v){this.attrs[k]=v}removeAttribute(k){delete this.attrs[k]}addEventListener(k,f){(this.events[k]??=[]).push(f)}click(){for(const f of this.events.click||[])f({preventDefault(){}})}focus(){doc.activeElement=this}contains(n){return n===this||n?.id.startsWith('site-tour-')}append(n){this.child=n}getClientRects(){return [1]}closest(){return null}scrollIntoView(){this.scrolled=true}getBoundingClientRect(){return {top:300,bottom:350,left:100,right:300}}
 }
 for(const m of html.matchAll(/id="([^"]+)"/g))nodes.set(m[1],new E(m[1]));
 nodes.get('site-tour-panel').hidden=true;nodes.get('workspace-login').hidden=!login;doc.body=new E('body');doc.activeElement=doc.body;doc.createElement=()=>new E();doc.getElementById=id=>nodes.get(id);const target=new E('target');target.click=()=>{throw Error('Guide must never auto-click controls')};doc.querySelectorAll=s=>{targetSelectors.push(s);return missing?[]:[target]};doc.querySelector=()=>null;doc.addEventListener=(k,f)=>event[k]=f;
 const browser={location:{hash:''},innerHeight:800,innerWidth:390,addEventListener:(k,f)=>event[k]=f,setTimeout:f=>{f();return 1},clearTimeout(){}};
 const ctx={document:doc,window:browser,localStorage:{getItem:k=>{if(deny)throw Error('blocked');return storage.get(k)},setItem:(k,v)=>{if(deny)throw Error('blocked');storage.set(k,v)}}};
 vm.runInNewContext(source+';this.guideSteps=STEPS;',ctx);return {nodes,storage,browser,target,doc,event,targetSelectors,steps:ctx.guideSteps};
}
test('first-visit guide follows real routes, outlines and locates exact controls without automatic clicks',()=>{
 const h=harness();const $=id=>h.nodes.get('site-tour-'+id);
 assert.equal(h.nodes.get('site-tour-panel').hidden,false);assert.equal(h.browser.location.hash,h.steps[0].route);assert.equal(h.targetSelectors.at(-1),h.steps[0].selector);assert.ok(h.target.classList.set.has('guide-spotlight'));assert.equal(h.target.scrolled,true);
 $('next').click();assert.equal(h.browser.location.hash,h.steps[1].route);assert.equal(h.targetSelectors.at(-1),'.apple-quick-theme');$('prev').click();assert.equal(h.browser.location.hash,h.steps[0].route);$('locate').click();assert.equal(h.doc.activeElement,h.target);
 $('skip').click();assert.equal(h.nodes.get('site-tour-panel').hidden,true);assert.equal(h.target.classList.set.has('guide-spotlight'),false);assert.equal(h.storage.get('wardline-tour-dismissed-v2'),'1');
 $('open').click();for(let i=0;i<h.steps.length;i++)$('next').click();assert.equal(h.nodes.get('site-tour-panel').hidden,true);
});
test('dismissed guide remains hidden, replay works, login defers first visit, missing controls do not mislead',()=>{
 let h=harness({seen:true});assert.ok(h.nodes.get('site-tour-panel').hidden);h.nodes.get('site-tour-open').click();assert.equal(h.nodes.get('site-tour-panel').hidden,false);
 h=harness({login:true});assert.ok(h.nodes.get('site-tour-panel').hidden);h.event['workspace-opened']();assert.equal(h.nodes.get('site-tour-panel').hidden,false);
 h=harness({missing:true,deny:true});assert.equal(h.nodes.get('site-tour-locate').disabled,true);assert.match(h.nodes.get('site-tour-status').textContent,/not available/);h.nodes.get('site-tour-skip').click();assert.ok(h.nodes.get('site-tour-panel').hidden);
});
test('guide is nonmodal and selector inventory targets concrete app/shell controls',()=>{
 assert.match(html,/tour.js\?v=20261227-guide2/);assert.match(html,/<section[^>]*id="site-tour-panel"/);assert.doesNotMatch(source,/\.showModal\(|target\.click\(/);
 const app=fs.readFileSync('app.js','utf8'),shell=fs.readFileSync('apple-shell.js','utf8');const h=harness({seen:true});
 for(const s of h.steps){assert.match(s.route,/^#/);assert.ok(s.control&&s.body);const candidate=s.selector.match(/data-action="([^"]+)"/)?.[1]||s.selector.match(/^#(.+)$/)?.[1];if(candidate)assert.ok(app.includes(candidate),s.selector);else if(s.selector.includes('apple-quick-theme'))assert.ok(shell.includes('apple-quick-theme'));else assert.ok(app.includes('location-plan-grid'));}
 const css=fs.readFileSync('apple.css','utf8');assert.match(css,/\.guide-spotlight\{outline:4px/);assert.match(css,/\.guide-panel\[hidden\]/);
});
