// Project-specific walkthrough; navigation only.
const config = {
  "brand": "Wardline",
  "steps": [
    [
      "Welcome to Wardline",
      "#dashboard",
      "#content .header",
      "Review operational metrics and ten administrative workflows. This educational workspace uses sample records only; never enter real patient information or clinical details. The tour does not modify records."
    ],
    [
      "Patient directory",
      "#patients",
      "#content .header",
      "Add a Demo Patient label and choose a department. Search, edit, or delete an unused sample record. Existing appointments and bed assignments can prevent deletion."
    ],
    [
      "Appointment scheduling",
      "#appointments",
      "#content .header",
      "Select a sample patient, provider, date and slot. Review the schedule, filter visits and check for conflicts before saving."
    ],
    [
      "Appointment status",
      "#appointments",
      "#content .toolbar",
      "Use the status and date filters. Open an appointment’s Edit action to reschedule, check in, complete or cancel the administrative visit."
    ],
    [
      "Bed management and readiness",
      "#beds",
      "#content .header",
      "Review assigned and available beds. Assign a ready bed to a sample patient; releasing one sets it to Turnover. Use Readiness to update turnover or maintenance state. These are not clinical decisions."
    ],
    [
      "Bed event history",
      "#operations",
      "#content .header",
      "Filter by bed or date to inspect assignment, release and readiness events. Export the matching administrative CSV if useful."
    ],
    [
      "Reports and local reset",
      "#reports",
      "#content .header",
      "Choose a report date for provider appointment counts, view the current ward readiness snapshot and export either CSV. Use Reset sample data in the sidebar to restore samples. No medical capacity judgments are implied."
    ]
  ]
};

(() => {
  'use strict';
  const key = config.brand.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-tour-dismissed-v1';
  let step = 0, active = false, priorFocus = null, target = null;
  const el = id => document.getElementById(id);
  const panel = document.createElement('section');
  panel.className = 'site-tour'; panel.id = 'site-tour-panel'; panel.hidden = true;
  panel.setAttribute('role', 'region'); panel.setAttribute('aria-labelledby', 'site-tour-heading');
  panel.innerHTML = '<div class="site-tour-top"><span id="site-tour-progress"></span><button type="button" id="site-tour-close" class="site-tour-close" aria-label="Close walkthrough">×</button></div><h2 tabindex="-1" id="site-tour-heading"></h2><p id="site-tour-text" aria-live="polite"></p><div class="site-tour-actions"><button type="button" id="site-tour-skip">Skip tour</button><button type="button" id="site-tour-prev">Back</button><button type="button" class="site-tour-primary" id="site-tour-next">Next</button></div>';
  document.body.append(panel);
  const opener=el('site-tour-open');
  opener.setAttribute('aria-controls', panel.id); opener.setAttribute('aria-expanded', 'false');
  function highlight() {
    if(target)target.classList.remove('site-tour-target');
    target=null;
    if(!active)return;
    const current=config.steps[step];
    if(location.hash!==current[1] && !(step===0&&!location.hash))return;
    target=document.querySelector(current[2]);
    if(target)target.classList.add('site-tour-target');
  }
  function navigate() {
    const current=config.steps[step];
    if(location.hash!==current[1])location.hash=current[1];
    // Allow the page’s own route handler to render the destination first.
    setTimeout(()=>{if(!active||config.steps[step]!==current)return;highlight();target?.scrollIntoView({block:'start',behavior:'auto'});},50);
  }
  function showStep(move) {
    const current=config.steps[step];
    el('site-tour-progress').textContent='EXPLORE · STEP '+(step+1)+' OF '+config.steps.length;
    el('site-tour-heading').textContent=current[0];
    el('site-tour-text').textContent=current[3];
    el('site-tour-prev').disabled=step===0;
    el('site-tour-next').textContent=step===config.steps.length-1?'Finish':'Next →';
    if(move)navigate();else highlight();
    el('site-tour-heading').focus({preventScroll:true});
  }
  function open(move=false) {
    if(active)return;
    priorFocus=document.activeElement;step=0;active=true;panel.hidden=false;
    document.body.classList.add('site-tour-active');opener.setAttribute('aria-expanded','true');
    showStep(move);
  }
  function close() {
    if(!active)return;
    const hadFocus=panel.contains(document.activeElement);
    active=false;panel.hidden=true;document.body.classList.remove('site-tour-active');opener.setAttribute('aria-expanded','false');
    if(target)target.classList.remove('site-tour-target');
    try{localStorage.setItem(key,'1');}catch{}
    if(hadFocus){const destination=priorFocus?.isConnected&&priorFocus!==document.body?priorFocus:opener;destination.focus({preventScroll:true});}
  }
  opener.addEventListener('click',()=>{if(active)close();else open(true);});
  el('site-tour-close').addEventListener('click',close);el('site-tour-skip').addEventListener('click',close);
  el('site-tour-prev').addEventListener('click',()=>{if(step>0){step--;showStep(true);}});
  el('site-tour-next').addEventListener('click',()=>{if(step===config.steps.length-1)close();else{step++;showStep(true);}});
  panel.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();close();}});
  window.addEventListener('hashchange',()=>setTimeout(highlight,50));
  let dismissed=false;try{dismissed=localStorage.getItem(key)==='1';}catch{}
  if(!dismissed && document.getElementById('workspace-login')?.hidden !== false)open(false);
  if(!dismissed && document.getElementById('workspace-login')?.hidden === false) window.addEventListener('workspace-opened',()=>{if(!active)open(true);},{once:true});
})();
