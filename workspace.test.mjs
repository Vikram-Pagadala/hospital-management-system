import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const script=readFileSync(new URL('./workspace.js',import.meta.url),'utf8');
const html=readFileSync(new URL('./index.html',import.meta.url),'utf8');
const appScript=readFileSync(new URL('./app.js',import.meta.url),'utf8');
const css=readFileSync(new URL('./styles.css',import.meta.url),'utf8');
function harness(persisted=new Map(),storageBlocked=false) {
 const events = [];
 const els = new Map();
 const account = html.match(/data-account="([^"]+)"/)[1];
 const schedule = html.match(/data-schedule="([^"]+)"/)[1];
 const overview = html.match(/data-overview="([^"]+)"/)[1];
 const el = id => {
   if (!els.has(id)) els.set(id,{hidden:false,disabled:true,value:'',dataset:{account,schedule,overview},listeners:{},attrs:{},focus(){this.focused=true},scrollIntoView(){this.scrolled=true},addEventListener(e,f){this.listeners[e]=f},setAttribute(k,v){this.attrs[k]=v},reset(){el('workspace-email').value='';el('workspace-password').value=''}});
   return els.get(id);
 };
 const app = [{hidden:true},{hidden:true}];
 const window = {scrollTo(){},dispatchEvent(e){events.push(e.type)}};
 const location={hash:''};
 const doc={getElementById:id=>els.has(id)||id!=='site-tour-panel'?el(id):null,querySelectorAll:sel=>sel==='[data-workspace]'?app:[],querySelector:()=>el('skip')};
 const sessionStorage={getItem:k=>{if(storageBlocked)throw Error();return persisted.get(k)},setItem:(k,v)=>{if(storageBlocked)throw Error();persisted.set(k,v)},removeItem:k=>{if(storageBlocked)throw Error();persisted.delete(k)}};
 const ctx={document:doc,window,location,sessionStorage,Event:class{constructor(type){this.type=type}}};
 vm.runInNewContext(script,ctx);
 return {el,app,events,location,persisted,account,schedule,overview};
}
test('landing page uses safe public access and never claims authentication',()=>{
 assert.match(html,/id="workspace-login-form"/);
 assert.match(html,/id="workspace-email" name="email" disabled/);
 assert.match(html,/id="workspace-password" name="password" disabled/);
 assert.match(html,/not secure authentication/);
 assert.match(html,/No (real appointments|bookings or payments)/);
 assert.match(html,/id="workspace-logout"/);
 assert.match(html,/data-workspace hidden/);
});
test('public sample sign-in validates exact password and case-insensitive email; sign-out clears state',()=>{
 const h=harness();
 assert.equal(h.el('workspace-login').hidden,false);
 assert.ok(h.app.every(node=>node.hidden));
 const form=h.el('workspace-login-form');
 const email=h.el('workspace-email'),password=h.el('workspace-password'),error=h.el('workspace-login-error');
 h.el('workspace-book').listeners.click();
 assert.equal(h.location.hash,h.schedule);
 email.value='not@sample.test';password.value='Admin#9999';
 form.listeners.submit({preventDefault(){}});
 assert.equal(error.hidden,false);assert.ok(h.app.every(node=>node.hidden));
 email.value=h.account.toUpperCase();password.value='wrong';
 form.listeners.submit({preventDefault(){}});
 assert.equal(error.hidden,false);assert.ok(h.app.every(node=>node.hidden));
 password.value='Admin#3696';form.listeners.submit({preventDefault(){}});assert.equal(error.hidden,false);assert.ok(h.app.every(node=>node.hidden));
 password.value='Admin#9999';form.listeners.submit({preventDefault(){}});
 assert.equal(h.el('workspace-login').hidden,true);
 assert.ok(h.app.every(node=>!node.hidden));
 assert.equal(password.value,'');assert.deepEqual(h.events,['workspace-opened']);
 assert.equal([...h.persisted.values()][0],'1');
 assert.equal(harness(h.persisted).el('workspace-login').hidden,true);
 h.el('workspace-logout').listeners.click();
 assert.equal(h.location.hash,h.overview);
 assert.ok(h.app.every(node=>node.hidden));
 assert.equal(h.persisted.size,0);
});
test('storage denial does not prevent local sign in, and map/workflow routes are present',()=>{
 const h=harness(new Map(),true);
 h.el('workspace-email').value=h.account;h.el('workspace-password').value='Admin#9999';
 h.el('workspace-login-form').listeners.submit({preventDefault(){}});
 assert.equal(h.el('workspace-login').hidden,true);
 assert.match(html,/href="#locations" data-view="locations"/);
 assert.match(appScript,/locations:locationView/);
 assert.match(appScript,/function operationsFlow\(\)/);
 assert.match(appScript,/Illustrative (facility|club) layout/);
 assert.match(css,/@media\(max-width:850px\).*workspace-welcome-grid\{grid-template-columns:minmax\(0,1fr\)/);
 assert.match(css,/@media\(max-width:560px\).*min-height:44px/);
});

test('actual app routes render workflow dashboard and linked floor plan', async()=>{
 const elements=new Map(),events={};
 const el=id=>{if(!elements.has(id))elements.set(id,{addEventListener(){},setAttribute(){},removeAttribute(){},innerHTML:'',textContent:'',scrollIntoView(){}});return elements.get(id)};
 globalThis.document={getElementById:el,querySelectorAll:()=>[],title:''};
 globalThis.location={hash:html.match(/data-overview="([^"]+)"/)[1]};
 globalThis.window={localStorage:{getItem:()=>null,setItem(){}},addEventListener:(type,callback)=>events[type]=callback,scrollTo(){}};
 try{
   await import('./app.js?workspace-routes');
   assert.match(el('content').innerHTML,/Operations workflow/);
   location.hash='#locations';events.hashchange();
   assert.match(el('content').innerHTML,/Central corridor/);
   assert.match(el('content').innerHTML,/Illustrative (facility|club) layout/);
   assert.match(el('content').innerHTML,/Open workspace/);
   location.hash=html.match(/data-schedule="([^"]+)"/)[1];events.hashchange();
   assert.match(el('content').innerHTML,/data-action="new(Appointment|Booking)"/);
 }finally{delete globalThis.document;delete globalThis.location;delete globalThis.window}
});


test('shared account card fills masked login fields but does not submit',()=>{
 const h=harness();const fill=h.el('workspace-account-fill');assert.equal(fill.disabled,false);assert.match(html,/Open sample workspace →<\/button>/);assert.match(html,/<div class="workspace-account"><strong>Shared sample account<\/strong><code>[^<]+<\/code><code>Admin#9999<\/code><button type="button" id="workspace-account-fill" disabled>Fill account details<\/button>/);
 h.el('workspace-login-error').hidden=false;fill.listeners.click();assert.equal(h.el('workspace-email').value,h.account);assert.equal(h.el('workspace-password').value,'Admin#9999');assert.equal(h.el('workspace-login-error').hidden,true);assert.equal(h.el('workspace-login').hidden,false);assert.equal(h.events.length,0);assert.ok(h.app.every(n=>n.hidden));
});


test('password visibility is accessible and resets to masked after successful access',()=>{const h=harness();const toggle=h.el('workspace-password-toggle'),password=h.el('workspace-password');assert.equal(toggle.disabled,false);assert.match(html,/id="workspace-password-toggle" aria-controls="workspace-password" aria-pressed="false"/);toggle.listeners.click();assert.equal(password.type,'text');assert.equal(toggle.attrs['aria-pressed'],'true');assert.equal(toggle.textContent,'Hide password');toggle.listeners.click();assert.equal(password.type,'password');assert.equal(toggle.attrs['aria-pressed'],'false');toggle.listeners.click();h.el('workspace-account-fill').listeners.click();h.el('workspace-login-form').listeners.submit({preventDefault(){}});assert.equal(password.type,'password');assert.equal(toggle.textContent,'Show password');assert.equal(h.el('workspace-login').hidden,true)});
