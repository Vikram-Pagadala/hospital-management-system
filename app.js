import {validRange,periodLabel,printReport} from './report-tools.mjs?v=20270104-reports';
import {PROVIDERS, DEPARTMENTS, BEDS, KINDS, STATUSES, timeSlots, localDate, seed, loadState, persist, savePatient, deletePatient, saveAppointment, deleteAppointment, assignBed, releaseBed, metrics, READINESS, bedStatus, setReadiness, wardReport, providerReport, filterBedLog, toCsv} from './model.js?v=20270104-reports';
const $ = id => document.getElementById(id);
const escape = value => String(value ?? '').replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icons = {
  users:'<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3"/><path d="M2 20v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2M17 5a3 3 0 0 1 0 6m1 3a4 4 0 0 1 4 4v2"/></svg>',
  calendar:'<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-13 5h3m3 0h3"/></svg>',
  check:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/></svg>',
  bed:'<svg viewBox="0 0 24 24"><path d="M3 18v3m18-3v3M3 8v10h18V9h-9v9M3 14h18"/><circle cx="8" cy="10" r="2"/></svg>'
};
const storage = {getItem:k=>window.localStorage.getItem(k),setItem:(k,v)=>window.localStorage.setItem(k,v)};
let state = loadState(storage), view = '', activeSubmit = null, filters = {query:'',date:'',status:'',bedId:''};
window.workspaceSearchRecords=()=>[...state.patients.map(r=>({label:r.label+' · '+r.id,route:'#patients'})),...state.appointments.map(r=>({label:r.id+' · '+r.date+' '+r.time+' · '+r.kind,route:'#appointments'}))];
const today=()=>localDate();
const labelDate = d => new Date(d+'T00:00:00').toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'});
const longDate = d=>new Date(d+'T00:00:00').toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'});
const patient = id=>state.patients.find(p=>p.id===id);
const provider = id=>PROVIDERS.find(p=>p.id===id);
const sortAppointments = arr=>arr.slice().sort((a,b)=>(a.date+a.time+a.id).localeCompare(b.date+b.time+b.id));
const badge = s=>'<span class="role-pill pill-'+escape(s.replaceAll(' ','-'))+'">'+escape(s)+'</span>';
const header=(title, subtitle, action = '', actionLabel='') => '<section class="header"><div><p class="eyebrow">HOSPITAL ADMINISTRATION</p><h1>'+title+'</h1><p>'+subtitle+'</p></div>'+(action?'<button class="button primary" data-action="'+action+'">+ '+actionLabel+'</button>':'')+'</section>';
const metric = (title,value,sub,icon)=>'<article class="metric"><span>'+title+'</span><strong>'+value+'</strong><small>'+sub+'</small><div class="metric-icon" aria-hidden="true">'+icons[icon]+'</div></article>';
const rowAction=(name,action,id,danger=false)=>'<button class="row-action'+(danger?' remove':'')+'" data-action="'+action+'" data-id="'+escape(id)+'">'+name+'</button>';
function appointmentsTable(records, actions=true) {
  if(!records.length) return '<div class="empty">No appointments match your selection.</div>';
  return '<div class="table-wrap" tabindex="0" role="region" aria-label="Scrollable report or records"><table><thead><tr><th scope="col">Time / Date</th><th scope="col">Patient</th><th scope="col">Provider</th><th scope="col">Visit type</th><th scope="col">Status</th>'+(actions?'<th scope="col">Actions</th>':'')+'</tr></thead><tbody>'+
    records.map(a=>'<tr><td class="td-name">'+escape(a.time)+'<small>'+escape(labelDate(a.date))+'</small></td><td class="td-name">'+escape(patient(a.patientId)?.label || a.patientId)+'<small>'+escape(a.patientId)+'</small></td><td>'+escape(provider(a.providerId)?.name)+'<small>'+escape(provider(a.providerId)?.department)+'</small></td><td>'+escape(a.kind)+'</td><td>'+badge(a.status)+'</td>'+(actions?'<td><div class="actions">'+rowAction('Edit','editAppointment',a.id)+rowAction('Delete','deleteAppointment',a.id,true)+'</div></td>':'')+'</tr>').join('')+'</tbody></table></div>';
}
const wardNames = [...new Set(BEDS.map(b=>b.ward))];
function wardProgress(ward) {
  const beds = BEDS.filter(b=>b.ward===ward), occupied=beds.filter(b=>state.assignments[b.id]).length;
  return '<div class="progress-group"><div class="stat-row"><strong>'+escape(ward)+'</strong><span>'+occupied+' / '+beds.length+' occupied</span></div><div class="progress" role="progressbar" aria-label="'+escape(ward)+' occupancy" aria-valuemin="0" aria-valuemax="'+beds.length+'" aria-valuenow="'+occupied+'"><span style="width:'+occupied/beds.length*100+'%"></span></div></div>';
}
function workflowPanel(){
  const actions=[
    ['01','Add sample patient','newPatient'],['02','Search & edit directory','#patients'],
    ['03','Delete unused patient','#patients'],['04','Book appointment','newAppointment'],
    ['05','Filter & reschedule visits','#appointments'],['06','Check in / complete / cancel','#appointments'],
    ['07','Assign / release a bed','#beds'],['08','Manage bed readiness','#beds'],
    ['09','Review bed history','#operations'],['10','Report & export operations','#reports']
  ];
  return '<article class="panel workflows"><div class="panel-header"><div><h2>10 core workflows</h2><p>Administrative actions, grouped in their working views.</p></div></div><div class="workflow-grid">'+actions.map(([number,label,target])=>{
    const body='<span>'+number+'</span>'+escape(label);
    return target.startsWith('#')?'<a class="workflow" href="'+target+'">'+body+'</a>':'<button class="workflow" data-action="'+target+'">'+body+'</button>';
  }).join('')+'</div></article>';
}
function overviewChart(title,caption,rows,max) {
  return '<article class="panel overview-chart"><div class="panel-header"><div><h2>'+escape(title)+'</h2><p>'+escape(caption)+'</p></div></div><div class="panel-body">'+rows.map(([label,value,color])=>'<div class="chart-row"><div class="chart-label"><span>'+escape(label)+'</span><strong>'+escape(value)+'</strong></div><div class="chart-track" aria-hidden="true"><span class="chart-fill '+escape(color)+'" style="width:'+(max?Math.min(100,Math.max(0,100*value/max)):0)+'%"></span></div></div>').join('')+'</div></article>';
}
function historyChart(records){return '<article class="panel apple-history"><div class="panel-header"><h2>Appointment trends</h2></div><div class="panel-body">'+Array.from({length:7},(_,i)=>{const d=new Date(today()+'T12:00:00');d.setDate(d.getDate()-6+i);const key=localDate(d);return '<div class="chart-row"><span>'+key+'</span><strong>'+records.filter(r=>r.date===key).length+'</strong></div>'}).join('')+'</div></article>';}
function overviewCharts(){
 const visits=state.appointments.filter(a=>a.date===today()),wards=wardReport(state);
 const readiness=['available','occupied','turnover','maintenance'];
 const readinessLabels=['Available','Occupied','Turnover','Maintenance'];
 const statusChart=overviewChart('Today’s appointment status','Administrative counts by current visit status.',STATUSES.map((x,i)=>[x,visits.filter(a=>a.status===x).length,['teal','blue','gold','slate'][i%4]]),visits.length);
 const wardChart=overviewChart('Occupied beds by ward','Assigned sample beds; not clinical guidance.',wards.map(x=>[x.ward,x.occupied,'teal']),BEDS.length);
 const readyChart=overviewChart('Bed readiness','Current readiness snapshot across sample inventory.',readiness.map((x,i)=>[readinessLabels[i],wards.reduce((n,w)=>n+w[x],0),['teal','blue','gold','slate'][i]]),BEDS.length);
 return '<section aria-label="Administrative operations charts" class="overview-charts">'+statusChart+wardChart+readyChart+'</section>';
}
function welcomePanel(){
 return '<section class="ward-welcome"><div><span class="welcome-kicker">WARDLINE • ADMINISTRATION WORKSPACE</span><h2>Welcome to the<br><em>administrative desk.</em></h2><p>Explore sample patient records, appointment scheduling, room readiness and local administrative reports. No clinical or production use.</p><a href="#patients" class="welcome-link">Explore patient directory →</a></div><svg class="ward-art" viewBox="0 0 240 200" aria-hidden="true"><rect x="40" y="36" width="160" height="135" rx="16" fill="#254955" stroke="#9bb9aa" stroke-width="2"/><path d="M64 130h112M64 146h112" stroke="#b5cdbe" stroke-width="2"/><rect x="55" y="57" width="42" height="50" rx="5" fill="#315e66" stroke="#b5cdbe"/><path d="M76 67v26M63 80h26" stroke="#ead6a1" stroke-width="6" stroke-linecap="round"/><rect x="110" y="57" width="75" height="50" rx="5" fill="#315e66" stroke="#b5cdbe"/><path d="M119 81h13l6-9 9 17 7-8h20" fill="none" stroke="#ead6a1" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M29 171h182" stroke="#9bb9aa" stroke-width="3" stroke-linecap="round"/></svg></section>';
}
function communityPanel(){
 return '<section class="community-callout"><div><span class="welcome-kicker">OPEN SOURCE COMMUNITY</span><h2>Improve Wardline together.</h2><p>Suggest administrative workflows, usability improvements and contribution ideas.</p></div><a class="community-link" href="https://github.com/Vikram-Pagadala/hospital-management-system/discussions" target="_blank" rel="noopener noreferrer">Join GitHub Discussions ↗</a></section>';
}
function dashboard() {
  const m=metrics(state), todays=sortAppointments(state.appointments.filter(a=>a.date===today()));
  const occup=Math.round(100*m.occupied/m.beds);
  const previous=new Date(today()+'T12:00:00');previous.setDate(previous.getDate()-1);const prior=localDate(previous);const previousCount=state.appointments.filter(a=>a.date===prior).length;
  return header('Overview','Operational snapshot · '+escape(longDate(today())),'newAppointment','New appointment')+welcomePanel()+
  '<section class="grid4" aria-label="Operational metrics">'+metric('Patients',m.patients,'Sample patient directory','users')+metric('Today’s visits',m.today,m.scheduled+' scheduled · '+m.checkedIn+' checked in · '+previousCount+' yesterday','calendar')+metric('Completed today',m.completed,'Administrative visit status','check')+metric('Bed occupancy',occup+'%',m.occupied+' of '+m.beds+' beds assigned','bed')+'</section>'+historyChart(state.appointments)+overviewCharts()+operationsFlow()+workflowPanel()+communityPanel()+
  '<section class="split"><article class="panel"><div class="panel-header"><div><h2>Today’s schedule</h2><p>Appointments for '+escape(labelDate(today()))+'</p></div><a class="text-link" href="#appointments">View all →</a></div>'+appointmentsTable(todays,false)+'</article><div><article class="panel"><div class="panel-header"><div><h2>Ward occupancy</h2><p>Distribution by ward</p></div><a class="text-link" href="#beds">Details →</a></div><div class="panel-body">'+wardNames.map(wardProgress).join('')+'</div></article><article class="info-card" style="margin-top:17px"><small>APPOINTMENT DESK</small><h2>Manage appointments with confidence.</h2><p>Explore scheduling, patient management, and bed assignments with sample records. No data is transmitted.</p><a href="#appointments">Review appointments →</a></article></div></section>'+
  '<article class="panel"><div class="panel-header"><div><h2>Provider directory</h2><p>Sample provider schedules by department</p></div></div><div class="panel-body ward-grid">'+PROVIDERS.map(p=>'<div class="provider-row"><span class="avatar">'+p.initials+'</span><div class="provider-text">'+p.name+'<small>'+p.department+'</small></div><span class="role-pill">'+state.appointments.filter(a=>a.providerId===p.id&&a.date===today()&&a.status!=='Cancelled').length+' visits</span></div>').join('')+'</div></article>';
}
function directoryRows() {
  const q=filters.query.trim().toLowerCase();
  const list=state.patients.filter(p=>(p.label+' '+p.id+' '+p.department).toLowerCase().includes(q));
  if(!list.length) return '<div class="empty">No patients match your search.</div>';
  return '<div class="table-wrap" tabindex="0" role="region" aria-label="Scrollable report or records"><table><thead><tr><th scope="col">Patient label</th><th scope="col">Department</th><th scope="col">Appointments</th><th scope="col">Bed</th><th scope="col">Actions</th></tr></thead><tbody>'+
    list.map(p=>'<tr><td class="td-name">'+escape(p.label)+'<small>'+escape(p.id)+'</small></td><td>'+escape(p.department)+'</td><td>'+state.appointments.filter(a=>a.patientId===p.id).length+'</td><td>'+escape(Object.keys(state.assignments).find(b=>state.assignments[b]===p.id)||'Not assigned')+'</td><td><div class="actions">'+rowAction('Edit','editPatient',p.id)+rowAction('Book','bookPatient',p.id)+rowAction('Delete','deletePatient',p.id,true)+'</div></td></tr>').join('')+'</tbody></table></div>';
}
function patientsView() {
  return header('Patient directory','Manage sample patient labels and administrative records.','newPatient','Add patient')+
    '<article class="panel"><div class="panel-header"><div><h2>Directory</h2><p>'+state.patients.length+' synthetic patients</p></div></div><div class="toolbar"><label for="search">Search patients</label><input type="search" id="search" placeholder="Search ID, label or department" value="'+escape(filters.query)+'"></div><div id="results">'+directoryRows()+'</div></article>';
}
function appointmentsRows(){
  const q=filters.query.toLowerCase().trim();
  return appointmentsTable(sortAppointments(state.appointments.filter(a=>
    (!filters.date||a.date===filters.date)&&(!filters.status||a.status===filters.status)&&
    (!q||[a.id,a.patientId,patient(a.patientId)?.label,provider(a.providerId)?.name,a.kind].some(v=>String(v||'').toLowerCase().includes(q))))));
}
function appointmentsView(){
  return header('Appointments','Create, edit, check in, complete or cancel 30-minute visits.','newAppointment','New appointment')+
    '<article class="panel"><div class="panel-header"><div><h2>Schedule</h2><p>'+state.appointments.length+' appointment records</p></div></div><div class="toolbar"><label for="search">Search</label><input id="search" type="search" placeholder="Patient, provider or appointment ID" value="'+escape(filters.query)+'"><label for="date-filter">Date</label><input type="date" id="date-filter" value="'+escape(filters.date)+'"><label for="status-filter">Status</label><select id="status-filter">'+option('', 'All statuses', filters.status)+STATUSES.map(s=>option(s,s,filters.status)).join('')+'</select><button class="button secondary" id="clear-filters">Clear filters</button></div><div id="results">'+appointmentsRows()+'</div></article>';
}
function bedsView(){
  const m=metrics(state), totals=wardReport(state).reduce((a,b)=>({available:a.available+b.available,turnover:a.turnover+b.turnover,maintenance:a.maintenance+b.maintenance}),{available:0,turnover:0,maintenance:0});
  return header('Bed management','Assign or release a sample bed; release creates a turnover status.')+
    '<section class="grid4" aria-label="Bed summary">'+metric('Total beds',m.beds,'Across three wards','bed')+metric('Occupied',m.occupied,'Current assignments','users')+metric('Available',totals.available,'Ready for sample assignment','check')+metric('Not ready',totals.turnover+totals.maintenance,totals.turnover+' turnover · '+totals.maintenance+' maintenance','bed')+'</section>'+
    '<section class="bed-area" style="margin-top:20px">'+wardNames.map(ward=>{
      const beds=BEDS.filter(b=>b.ward===ward);
      return '<article class="panel"><div class="panel-header"><div><h2>'+ward+'</h2><p>'+beds.filter(b=>state.assignments[b.id]).length+' / '+beds.length+' assigned</p></div></div><div class="panel-body ward-grid">'+beds.map(b=>{
        const assigned=state.assignments[b.id],status=bedStatus(state,b.id);return '<div class="bed'+(assigned?' occupied':status!=='Available'?' not-ready':'')+'">'+icons.bed+'<div class="bed-id">'+b.id+'</div>'+badge(status)+'<small>'+escape(assigned?patient(assigned)?.label||assigned:status==='Available'?'Ready for sample assignment':status==='Turnover'?'Awaiting readiness update':'Unavailable for assignment')+'</small>'+
          (assigned?rowAction('Release','releaseBed',b.id):(status==='Available'?rowAction('Assign','assignBed',b.id):'')+rowAction('Readiness','bedReadiness',b.id))+'</div>';
      }).join('')+'</div></article>';
    }).join('')+'</section>';
}
function bedHistoryRows(){
  const records=filterBedLog(state,{bedId:filters.bedId,date:filters.date});
  if(!records.length)return '<div class="empty">No bed events match these filters.</div>';
  return '<div class="table-wrap" tabindex="0" role="region" aria-label="Scrollable report or records"><table><thead><tr><th scope="col">Date / time</th><th scope="col">Bed</th><th scope="col">Event</th></tr></thead><tbody>'+records.map(r=>'<tr><td>'+escape(r.date)+' '+escape(r.time)+'</td><td>'+escape(r.bedId)+'</td><td>'+badge(r.action)+'</td></tr>').join('')+'</tbody></table></div>';
}
function operationsView(){
  return header('Bed history','Local administrative events for sample beds. No patient details in the log.')+
    '<article class="panel"><div class="panel-header"><div><h2>Bed event log</h2><p>Assignments, releases and readiness changes in recorded order</p></div><button class="button secondary" data-action="exportHistory">Export matching CSV</button></div><div class="toolbar"><label for="bed-filter">Bed</label><select id="bed-filter">'+option('','All beds',filters.bedId)+BEDS.map(b=>option(b.id,b.id,filters.bedId)).join('')+'</select><label for="history-date">Date</label><input type="date" id="history-date" value="'+escape(filters.date)+'"><button class="button secondary" data-action="clearHistory">Clear history filters</button></div><div id="history-results">'+bedHistoryRows()+'</div></article>';
}
function reportTable(headers,rows){
  return '<div class="table-wrap" tabindex="0" role="region" aria-label="Scrollable report or records"><table><thead><tr>'+headers.map(h=>'<th scope="col">'+escape(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map((v,i)=>'<td data-column="'+escape(headers[i])+'">'+escape(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
}
let reportDate=localDate(), reportEnd=reportDate;
const wardHeaders=['Ward','Total','Occupied','Available','Turnover','Maintenance'];
const providerHeaders=['Provider','Department','Scheduled','Checked in','Completed','Cancelled','Non-cancelled'];
function providerResults(){
 const rows=providerReport(state,reportDate,reportEnd),count=rows.reduce((a,r)=>a+r.scheduled+r.checkedIn+r.completed+r.cancelled,0),total=k=>rows.reduce((a,r)=>a+r[k],0);
 return '<p class="report-period">Period: '+escape(periodLabel(reportDate,reportEnd))+' (inclusive)</p><div class="report-summary">'+[['Visits',count],['Completed',total('completed')],['Checked in',total('checkedIn')],['Cancelled',total('cancelled')]].map(([label,n])=>'<div>'+label+'<strong>'+n+'</strong></div>').join('')+'</div>'+(count?reportTable(providerHeaders,rows.map(Object.values)):'<p class="empty">No visits match this date range. Choose another range.</p>');
}
function reportsView(){
 return header('Reports &amp; exports','Current bed readiness and date-based appointment counts. No clinical data.')+
 '<article class="panel"><div class="panel-header"><div><h2>Provider visit report</h2><p>Counts by selected dates; not a measurement of staffing or care capacity.</p></div><div class="report-tools"><button class="button secondary" data-action="exportProviders">Export CSV</button><button class="button secondary" data-action="printProviders">Print / Save as PDF</button></div></div><div class="toolbar report-tools"><label for="report-date">From</label><input id="report-date" type="date" required value="'+escape(reportDate)+'"><label for="report-end">To</label><input id="report-end" type="date" required value="'+escape(reportEnd)+'"><button class="button secondary" data-action="resetReport">Reset range</button></div><div id="provider-report" aria-live="polite">'+providerResults()+'</div></article>'+
 '<article class="panel" style="margin-top:17px"><div class="panel-header"><div><h2>Current ward readiness</h2><p>Snapshot now, independent of appointment report dates.</p></div><div class="report-tools"><button class="button secondary" data-action="exportWards">Export CSV</button><button class="button secondary" data-action="printWards">Print / Save as PDF</button></div></div><div id="ward-report"><p class="report-period">Current snapshot · '+escape(localDate())+'</p>'+reportTable(wardHeaders,wardReport(state).map(Object.values))+'</div></article>';
}
function operationsFlow(){return "<section class=\"flow-card\"><h2>Operations workflow</h2><p>Navigate the end-to-end workflow using the available records and tools.</p><ol class=\"flow-steps\"><li><a href=\"#patients\"><span>1</span>Register</a></li><li><a href=\"#appointments\"><span>2</span>Schedule</a></li><li><a href=\"#appointments\"><span>3</span>Check in</a></li><li><a href=\"#beds\"><span>4</span>Manage bed</a></li><li><a href=\"#reports\"><span>5</span>Report</a></li></ol></section>";}
function locationView(){return header("Hospital floor plan","Illustrative facility layout \u2014 not a real hospital address or clinical navigation guide.")+"<article class=\"location-plan\"><div class=\"location-plan-grid\"><a href=\"#patients\">Reception<span>Open workspace \u2192</span></a><a href=\"#appointments\">Consultation rooms<span>Open workspace \u2192</span></a><a href=\"#beds\">Ward A / B<span>Open workspace \u2192</span></a><div class=\"map-hall\">Central corridor</div><a href=\"#operations\">Readiness desk<span>Open workspace \u2192</span></a><a href=\"#reports\">Administration<span>Open workspace \u2192</span></a><a href=\"#dashboard\">Main entrance<span>Open workspace \u2192</span></a></div><p class=\"map-caption\">Illustrative facility layout \u2014 not a real hospital address or clinical navigation guide.</p></article><div class=\"flow-card\"><h2>Ready to schedule?</h2><p>Book a local sample record from the scheduling workspace. No request reaches a real facility.</p><a class=\"button primary\" href=\"#appointments\">Book an appointment \u2192</a></div>";}
const views={dashboard,locations:locationView,patients:patientsView,appointments:appointmentsView,beds:bedsView,operations:operationsView,reports:reportsView};
const titles={dashboard:'Overview',locations:'Facility map',patients:'Patients',appointments:'Appointments',beds:'Bed management',operations:'Bed history',reports:'Reports & exports'};
function render(){
  const hash=location.hash.slice(1); const next=Object.hasOwn(views,hash)?hash:'dashboard';
  if(next!==view){ filters={query:'',date:'',status:'',bedId:''}; view=next; }
  $('crumb').textContent=titles[view]; document.title=titles[view]+' · Wardline';
  document.querySelectorAll('nav a[data-view]').forEach(a=>{if(a.dataset.view===view)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
  $('content').innerHTML=views[view]();
}
function write(next, message){
  state=next; const saved=persist(state,storage);render();
  $('notice').textContent=message+(saved?'':' Local storage is unavailable; changes persist only until you reload.');
  $('notice').hidden=false;
  globalThis.PortfolioMotion?.feedback($('notice'),saved?'success':'info');
}
function option(value, label, selected){ return '<option value="'+escape(value)+'"'+(value===selected?' selected':'')+'>'+escape(label)+'</option>'; }
function field(label,name,input,helper=''){
  return '<div class="field"><label for="'+name+'">'+label+'</label>'+input+(helper?'<small>'+helper+'</small>':'')+'</div>';
}
const select=(name,options,chosen,required=true)=>'<select id="'+name+'" name="'+name+'"'+(required?' required':'')+'>'+options.map(o=>option(o.value,o.label,chosen)).join('')+'</select>';
const input=(name,type,value,extra='')=>'<input id="'+name+'" name="'+name+'" type="'+type+'" value="'+escape(value)+'" required '+extra+'>';
const items = values=>values.map(v=>({value:v,label:v}));
function modal(title, fields, submit, button='Save', danger=false){
  $('editor-title').textContent=title;$('fields').innerHTML=fields;$('submit-editor').textContent=button;
  $('submit-editor').className='button '+(danger?'danger':'primary');$('form-error').hidden=true;
  activeSubmit=submit;$('editor').showModal();
}
function confirm(title, message, callback, button='Delete'){
  modal(title,'<p class="confirm-copy">'+escape(message)+'</p>',callback,button,true);
}
function patientEditor(id=null){
  const p=patient(id)||{label:'Demo Patient ',department:DEPARTMENTS[0]};
  modal(id?'Edit patient':'Add patient',
    field('Sample patient label','label',input('label','text',p.label,'maxlength="48"'),'Labels must begin with Demo Patient. Do not enter a real name.')+
    field('Administrative department','department',select('department',items(DEPARTMENTS),p.department)), data=>write(savePatient(state,data,id),id?'Patient updated.':'Patient added.'),id?'Save changes':'Add patient');
}
function appointmentEditor(id=null,pid=null){
  const a=state.appointments.find(a=>a.id===id)||{patientId:pid||'',providerId:'',date:today(),time:'09:00',kind:KINDS[0],status:'Scheduled'};
  modal(id?'Edit appointment':'New appointment',
    field('Sample patient','patientId',select('patientId',[{value:'',label:'Choose patient'},...state.patients.map(p=>({value:p.id,label:p.label+' · '+p.id}))],a.patientId))+
    field('Sample provider','providerId',select('providerId',[{value:'',label:'Choose provider'},...PROVIDERS.map(p=>({value:p.id,label:p.name+' · '+p.department}))],a.providerId))+
    field('Date','date',input('date','date',a.date))+
    field('Time slot','time',select('time',items(timeSlots),a.time))+
    field('Visit type','kind',select('kind',items(KINDS),a.kind))+
    field('Status','status',select('status',items(STATUSES),a.status)),
    data=>write(saveAppointment(state,data,id),id?'Appointment updated.':'Appointment created.'),id?'Save changes':'Create appointment');
}
function downloadCsv(filename,contents){
  const url=URL.createObjectURL(new Blob([contents],{type:'text/csv;charset=utf-8'}));
  const link=document.createElement('a');link.href=url;link.download=filename;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  $('notice').textContent='CSV export prepared from synthetic records.';$('notice').hidden=false;
  globalThis.PortfolioMotion?.feedback($('notice'),'success');
}
function actions(target){
  const id=target.dataset.id;
  switch(target.dataset.action){
    case 'newPatient':patientEditor();break;
    case 'editPatient':patientEditor(id);break;
    case 'newAppointment':appointmentEditor();break;
    case 'editAppointment':appointmentEditor(id);break;
    case 'bookPatient':appointmentEditor(null,id);break;
    case 'deletePatient':confirm('Delete patient','This removes the sample patient only if no visits or bed assignments refer to it.',()=>write(deletePatient(state,id),'Patient deleted.'));break;
    case 'deleteAppointment':confirm('Delete appointment','This removes the appointment record from your local workspace.',()=>write(deleteAppointment(state,id),'Appointment deleted.'));break;
    case 'assignBed': {
      const free=state.patients.filter(p=>!Object.values(state.assignments).includes(p.id));
      modal('Assign bed '+id,field('Sample patient','patientId',select('patientId',[{value:'',label: free.length?'Choose patient':'No unassigned patients'},...free.map(p=>({value:p.id,label:p.label}))],'')),
        data=>write(assignBed(state,id,data.patientId),'Bed assignment saved.'),'Assign bed');break;
    }
    case 'releaseBed':confirm('Release bed '+id,'This removes the administrative assignment and sets the sample bed to Turnover. The sample patient remains in the directory.',()=>write(releaseBed(state,id),'Bed released; readiness is Turnover.'),'Release bed');break;
    case 'bedReadiness':modal('Bed readiness '+id,field('Administrative readiness','readiness',select('readiness',items(READINESS),bedStatus(state,id)),'This does not establish real-world hygiene or safety.'),data=>write(setReadiness(state,id,data.readiness),'Readiness updated.'),'Update readiness');break;
    case 'clearHistory':filters.bedId='';filters.date='';render();break;
    case 'exportHistory':downloadCsv('wardline-bed-history.csv',toCsv(['Date','Time','Bed','Event'],filterBedLog(state,{bedId:filters.bedId,date:filters.date}).map(r=>[r.date,r.time,r.bedId,r.action])));break;
    case 'exportProviders':{const single=reportDate===reportEnd,range=single?[reportDate]:[reportDate,reportEnd];downloadCsv('wardline-provider-visits-'+reportDate+'.csv',toCsv([...(single?['Date']:['From','To']),...providerHeaders],providerReport(state,reportDate,reportEnd).map(r=>[...range,...Object.values(r)])));break;}
    case 'printProviders':printReport('Wardline · Provider visit report',$('provider-report'));break;
    case 'printWards':printReport('Wardline · Current ward readiness',$('ward-report'));break;
    case 'resetReport':reportDate=reportEnd=localDate();render();break;
    case 'exportWards':downloadCsv('wardline-ward-readiness.csv',toCsv(wardHeaders,wardReport(state).map(Object.values)));break;
  }
}
$('content').addEventListener('click',e=>{
  const button=e.target.closest('button[data-action]');
  if(button) actions(button);
  else if(e.target.id==='clear-filters'){filters={query:'',date:'',status:''};render();}
});
$('content').addEventListener('input',e=>{
  if(e.target.id==='search'){filters.query=e.target.value;$('results').innerHTML=view==='patients'?directoryRows():appointmentsRows();}
});
$('content').addEventListener('change',e=>{
  if(e.target.id==='date-filter'){filters.date=e.target.value;$('results').innerHTML=appointmentsRows();}
  if(e.target.id==='status-filter'){filters.status=e.target.value;$('results').innerHTML=appointmentsRows();}
  if(e.target.id==='bed-filter'){filters.bedId=e.target.value;$('history-results').innerHTML=bedHistoryRows();}
  if(e.target.id==='history-date'){filters.date=e.target.value;$('history-results').innerHTML=bedHistoryRows();}
  if(e.target.id==='report-date'||e.target.id==='report-end'){
    const from=$('report-date').value,to=$('report-end').value;
    try{validRange(from,to);if(!from||!to)throw Error('Choose both report dates.');reportDate=from;reportEnd=to;$('provider-report').innerHTML=providerResults();}
    catch(error){$('report-date').value=reportDate;$('report-end').value=reportEnd;$('notice').textContent=error.message;$('notice').hidden=false;}
  }
});
$('editor-form').addEventListener('submit',e=>{
  e.preventDefault();try{activeSubmit?.(Object.fromEntries(new FormData(e.target)));$('editor').close();}
  catch(error){$('form-error').textContent=error.message;$('form-error').hidden=false;}
});
$('close-dialog').addEventListener('click',()=> $('editor').close());
$('cancel-editor').addEventListener('click',()=> $('editor').close());
$('resetButton').addEventListener('click',()=>confirm('Reset sample data','This restores the original sample dataset and removes all local changes.',()=>write(seed(),'Original sample data restored.'),'Reset data'));
window.addEventListener('hashchange',()=>{render();$('main').scrollIntoView({behavior:'instant',block:'start'});});
render();
