export const PROVIDERS = [
  { id: 'PR-01', name: 'Demo Provider A', department: 'General Services', initials: 'A' },
  { id: 'PR-02', name: 'Demo Provider B', department: 'Outpatient Services', initials: 'B' },
  { id: 'PR-03', name: 'Demo Provider C', department: 'Specialty Services', initials: 'C' },
  { id: 'PR-04', name: 'Demo Provider D', department: 'General Services', initials: 'D' },
];
export const KINDS = ['Initial visit', 'Follow-up', 'Routine visit', 'Administrative visit'];
export const STATUSES = ['Scheduled', 'Checked in', 'Completed', 'Cancelled'];
export const BEDS = [
  ...Array.from({length: 6}, (_, i) => ({id: 'A-' + (i+1), ward: 'Ward A'})),
  ...Array.from({length: 6}, (_, i) => ({id: 'B-' + (i+1), ward: 'Ward B'})),
  ...Array.from({length: 4}, (_, i) => ({id: 'C-' + (i+1), ward: 'Ward C'})),
];
const VERSION = 1;
export function localDate(date = new Date()) {
  const y = date.getFullYear(), m = String(date.getMonth()+1).padStart(2,'0');
  return y + '-' + m + '-' + String(date.getDate()).padStart(2,'0');
}
function plusDays(offset) { const d = new Date(); d.setDate(d.getDate()+offset); return localDate(d); }
function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(value + 'T00:00:00.000Z');
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0,10) === value;
}
const validTime = value => /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
export function seed() {
  const patients = Array.from({length: 8}, (_, i) => ({
    id: 'PT-' + String(1001+i), label: 'Demo Patient ' + String(i+1).padStart(2,'0'),
    department: PROVIDERS[i%PROVIDERS.length].department,
  }));
  const appointments = [
    [0, 0, 0, '09:00', 'Initial visit', 'Completed'],
    [1, 1, 0, '09:30', 'Routine visit', 'Checked in'],
    [2, 2, 0, '10:00', 'Follow-up', 'Scheduled'],
    [3, 0, 0, '11:00', 'Routine visit', 'Scheduled'],
    [4, 3, 0, '13:30', 'Administrative visit', 'Scheduled'],
    [5, 1, 1, '10:00', 'Follow-up', 'Scheduled'],
    [6, 2, 1, '10:30', 'Initial visit', 'Scheduled'],
    [7, 3, -1, '11:00', 'Routine visit', 'Completed'],
    [1, 0, -1, '12:00', 'Follow-up', 'Cancelled'],
  ].map(([p, provider, offset, time, kind, status], i) => ({
    id: 'AP-' + String(1001+i), patientId: patients[p].id,
    providerId: PROVIDERS[provider].id, date: plusDays(offset), time, kind, status,
  }));
  return {version: VERSION, nextPatient: 1009, nextAppointment: 1010, patients, appointments,
    assignments: {'A-1': patients[0].id, 'A-2': patients[1].id, 'A-3': patients[2].id,
      'B-1': patients[3].id, 'B-3': patients[4].id, 'C-1': patients[5].id}};
}
const copy = state => JSON.parse(JSON.stringify(state));
const clean = value => String(value ?? '').trim();
export const DEPARTMENTS = [...new Set(PROVIDERS.map(p => p.department))];
function requireValue(condition, message) { if (!condition) throw new Error(message); }
export function loadState(storage) {
  try {
    const state = JSON.parse(storage.getItem('wardline-demo-v1') || 'null');
    if (state?.version === VERSION && Array.isArray(state.patients) &&
        Array.isArray(state.appointments) && state.assignments && Number.isInteger(state.nextPatient) &&
        Number.isInteger(state.nextAppointment)) return state;
  } catch { /* fallback for unavailable or invalid storage */ }
  return seed();
}
export function persist(state, storage) {
  try { storage.setItem('wardline-demo-v1', JSON.stringify(state)); return true; }
  catch { return false; }
}
export function savePatient(state, input, id = null) {
  const next = copy(state);
  const label = clean(input.label);
  requireValue(/^Demo Patient [A-Za-z0-9 -]{1,35}$/.test(label), 'Use a fictional label starting with "Demo Patient ".');
  requireValue(DEPARTMENTS.includes(input.department), 'Select a demo department.');
  requireValue(!next.patients.some(p => p.label.toLowerCase() === label.toLowerCase() && p.id !== id), 'A patient with that demo label already exists.');
  if (id) requireValue(next.patients.some(p => p.id === id), 'Unknown patient.');
  const patient = {id: id || 'PT-' + next.nextPatient++, label, department: input.department};
  if (id) next.patients = next.patients.map(p => p.id === id ? patient : p);
  else next.patients.push(patient);
  return next;
}
export function deletePatient(state, id) {
  requireValue(state.patients.some(p=>p.id===id), 'Unknown patient.');
  requireValue(!state.appointments.some(a=>a.patientId===id), 'Remove this patient’s appointments first.');
  requireValue(!Object.values(state.assignments).includes(id), 'Release this patient’s bed first.');
  const next = copy(state); next.patients = next.patients.filter(p=>p.id!==id); return next;
}
export function saveAppointment(state, input, id = null) {
  const next = copy(state);
  requireValue(next.patients.some(p => p.id === input.patientId), 'Select a demo patient.');
  requireValue(PROVIDERS.some(p=>p.id===input.providerId), 'Select a demo provider.');
  requireValue(validDate(input.date), 'Choose a valid appointment date.');
  requireValue(validTime(input.time), 'Choose a valid appointment time.');
  requireValue(KINDS.includes(input.kind), 'Select a visit type.');
  requireValue(STATUSES.includes(input.status), 'Select a valid status.');
  if (id) requireValue(next.appointments.some(a=>a.id===id), 'Unknown appointment.');
  // Each booking represents a 30-minute slot, not an arbitrary time range.
  const minutes = t => +t.slice(0,2)*60 + +t.slice(3);
  requireValue(+input.time.slice(3)%30===0 && minutes(input.time)<=1410, 'Choose a 30-minute time slot.');
  if (input.status !== 'Cancelled') {
    requireValue(!next.appointments.some(a=>a.id!==id && a.status!=='Cancelled' && a.date===input.date &&
      a.time===input.time && a.providerId===input.providerId), 'This provider is already booked in that time slot.');
    requireValue(!next.appointments.some(a=>a.id!==id && a.status!=='Cancelled' && a.date===input.date &&
      a.time===input.time && a.patientId===input.patientId), 'This demo patient already has a booking in that time slot.');
  }
  const appointment = {id: id || 'AP-' + next.nextAppointment++, patientId: input.patientId,
    providerId: input.providerId, date: input.date, time: input.time, kind: input.kind, status: input.status};
  if (id) next.appointments = next.appointments.map(a=>a.id===id ? appointment : a);
  else next.appointments.push(appointment);
  return next;
}
export function deleteAppointment(state, id) {
  requireValue(state.appointments.some(a=>a.id===id), 'Unknown appointment.');
  const next=copy(state); next.appointments=next.appointments.filter(a=>a.id!==id); return next;
}
export function assignBed(state, bedId, patientId) {
  requireValue(BEDS.some(b=>b.id===bedId), 'Unknown demo bed.');
  requireValue(state.patients.some(p=>p.id===patientId), 'Choose a demo patient.');
  requireValue(!state.assignments[bedId], 'This bed is already occupied.');
  requireValue(!Object.values(state.assignments).includes(patientId), 'This demo patient already has a bed.');
  const next=copy(state); next.assignments[bedId]=patientId; return next;
}
export function releaseBed(state, bedId) {
  requireValue(BEDS.some(b=>b.id===bedId) && state.assignments[bedId], 'This bed has no current assignment.');
  const next=copy(state); delete next.assignments[bedId]; return next;
}
export function metrics(state, today=localDate()) {
  const appointments = state.appointments.filter(a=>a.date===today);
  return {patients: state.patients.length, scheduled: appointments.filter(a=>a.status==='Scheduled').length,
    checkedIn: appointments.filter(a=>a.status==='Checked in').length,
    completed: appointments.filter(a=>a.status==='Completed').length,
    today: appointments.filter(a=>a.status!=='Cancelled').length,
    occupied: BEDS.filter(b=>state.assignments[b.id]).length, beds: BEDS.length};
}
export const timeSlots = Array.from({length:48},(_,i)=>String(Math.floor(i/2)).padStart(2,'0')+':'+(i%2?'30':'00'));
