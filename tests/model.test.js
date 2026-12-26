import { test } from 'node:test';
import assert from 'node:assert/strict';
import {seed, metrics, savePatient, deletePatient, saveAppointment, deleteAppointment, assignBed, releaseBed, loadState, persist, localDate, bedStatus, setReadiness, wardReport, providerReport, filterBedLog, toCsv} from '../model.js';
test('seed uses sample records and has valid references',()=>{
  const s=seed(); assert.equal(s.version,1);assert.equal(s.patients.length,8);
  assert.ok(s.patients.every(p=>p.label.startsWith('Demo Patient ')));
  assert.ok(s.appointments.every(a=>s.patients.some(p=>p.id===a.patientId)));
  assert.deepEqual(metrics(s),{patients:8,scheduled:3,checkedIn:1,completed:1,today:5,occupied:6,beds:16});
});
test('directory create, edit, delete and labels',()=>{
  let s=seed(); const start=s.patients.length;
  assert.throws(()=>savePatient(s,{label:'Actual name',department:'General Services'}),/sample label/);
  s=savePatient(s,{label:'Demo Patient X',department:'General Services'});
  const newPatient=s.patients.at(-1); assert.equal(s.patients.length,start+1);
  s=savePatient(s,{label:'Demo Patient Y',department:'Outpatient Services'},newPatient.id);
  assert.equal(s.patients.at(-1).label,'Demo Patient Y');
  assert.throws(()=>deletePatient(s,'PT-1001'),/appointments/);
  s=deletePatient(s,newPatient.id);assert.equal(s.patients.length,start);
});
test('appointment creation rejects provider and patient slot collisions',()=>{
  let s=seed(); const a={patientId:'PT-1007',providerId:'PR-01',date:localDate(),time:'16:30',kind:'Routine visit',status:'Scheduled'};
  const s2=saveAppointment(s,a);assert.equal(s2.appointments.length,s.appointments.length+1);
  assert.throws(()=>saveAppointment(s2,{...a,patientId:'PT-1008'}),/provider is already booked/);
  assert.throws(()=>saveAppointment(s2,{...a,providerId:'PR-02'}),/patient already has a booking/);
  assert.throws(()=>saveAppointment(s,{...a,time:'16:10'}),/30-minute/);
  assert.throws(()=>saveAppointment(s,{...a,date:'2026-02-30'}),/valid appointment date/);
});
test('edit cancellation frees slot and deletion works',()=>{
  let s=seed(), a=s.appointments[0];
  s=saveAppointment(s,{...a,status:'Cancelled'},a.id);
  assert.equal(s.appointments[0].status,'Cancelled');
  s=saveAppointment(s,{...a,status:'Scheduled'});
  assert.equal(s.appointments.length,10);
  s=deleteAppointment(s,a.id);assert.equal(s.appointments.some(x=>x.id===a.id),false);
});
test('bed assignment validates capacity and one bed per patient',()=>{
  let s=seed();assert.throws(()=>assignBed(s,'A-1','PT-1007'),/already occupied/);
  assert.throws(()=>assignBed(s,'A-4','PT-1001'),/already has a bed/);
  s=assignBed(s,'A-4','PT-1007');assert.equal(metrics(s).occupied,7);
  s=releaseBed(s,'A-4');assert.equal(metrics(s).occupied,6);
  assert.throws(()=>releaseBed(s,'A-4'),/no current assignment/);
});
test('local persistence, corrupt storage, and disabled storage',()=>{
  const memory=new Map(); const store={getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)};
  const s=savePatient(seed(),{label:'Demo Patient Z',department:'General Services'});
  assert.equal(persist(s,store),true); assert.deepEqual(loadState(store),s);
  assert.equal(loadState({getItem:()=>'{'}).patients.length,8);
  assert.equal(persist(s,{setItem:()=>{throw Error('not available')}}),false);
});

test('release sets turnover, readiness blocks assignment, and occupied beds cannot be edited',()=>{
  let s=seed();
  assert.equal(bedStatus(s,'A-1'),'Occupied');
  assert.throws(()=>setReadiness(s,'A-1','Maintenance'),/Release/);
  assert.throws(()=>assignBed(s,'B-6','PT-1007'),/not ready/);
  s=releaseBed(s,'A-1');assert.equal(bedStatus(s,'A-1'),'Turnover');
  assert.throws(()=>assignBed(s,'A-1','PT-1007'),/not ready/);
  s=setReadiness(s,'A-1','Available');s=assignBed(s,'A-1','PT-1007');
  assert.equal(bedStatus(s,'A-1'),'Occupied');assert.equal(s.readiness['A-1'],undefined);
  assert.throws(()=>setReadiness(s,'A-4','Other'),/valid readiness/);
  assert.deepEqual(filterBedLog(s,{bedId:'A-1'}).map(r=>r.action),['Assigned','Available','Released']);
  assert.ok(filterBedLog(s).every(r=>!Object.hasOwn(r,'patientId')));
});
test('ward report reconciles total beds and provider report matches visit statuses by date',()=>{
  const s=seed();const ward=wardReport(s);
  assert.equal(ward.reduce((n,r)=>n+r.total,0),16);
  assert.equal(ward.reduce((n,r)=>n+r.occupied,0),6);
  assert.equal(ward.reduce((n,r)=>n+r.turnover+r.maintenance,0),2);
  for(const r of ward)assert.equal(r.total,r.occupied+r.available+r.turnover+r.maintenance);
  const p=providerReport(s,localDate());
  assert.equal(p.reduce((n,r)=>n+r.booked,0),5);
  assert.equal(p.reduce((n,r)=>n+r.checkedIn,0),1);
  assert.throws(()=>providerReport(s,'2026-02-31'),/valid report date/);
});
test('legacy state adds empty history/readiness without inventing past events',()=>{
  const old=seed();delete old.readiness;delete old.bedLog;
  const loaded=loadState({getItem:()=>JSON.stringify(old)});
  assert.deepEqual(loaded.patients,old.patients);assert.deepEqual(loaded.assignments,old.assignments);
  assert.deepEqual(loaded.bedLog,[]);assert.deepEqual(loaded.readiness,{});
  assert.equal(bedStatus(loaded,'B-6'),'Available');
});
test('repeat readiness updates do not duplicate events and CSV is spreadsheet safe',()=>{
  let s=seed();const length=s.bedLog.length;s=setReadiness(s,'B-6','Maintenance');assert.equal(s.bedLog.length,length);
  const csv=toCsv(["Name","Value"],[["a,b",'say "yes"'],["formula","=NOW()"]]); assert.equal(csv.split("\r\n")[0],'"Name","Value"'); assert.equal(csv.split("\r\n")[1],'"a,b","say ""yes"""'); assert.equal(csv.split("\r\n")[2], '"formula","'+String.fromCharCode(39)+'=NOW()"');
});
