export function validRange(from='',to=''){
 const valid=d=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(d))return false;const n=new Date(d+'T00:00:00Z');return !Number.isNaN(n.valueOf())&&n.toISOString().slice(0,10)===d};
 if((from&&!valid(from))||(to&&!valid(to))||(from&&to&&from>to))throw Error('Choose a valid date range: From must not follow To.');
 return true;
}
export function periodLabel(from='',to=''){return from&&to?from+' to '+to:from?'From '+from:to?'Through '+to:'All dates'}
export function reportRows(records,from='',to=''){validRange(from,to);return records.filter(r=>typeof r.date==='string'&&(!from||r.date>=from)&&(!to||r.date<=to))}
export function reportCsv(headers,rows){const cell=value=>{let s=String(value??'');if(/^[\s]*[=+@-]/.test(s)||/^[\t\r\n]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};return [headers,...rows].map(r=>r.map(cell).join(',')).join('\r\n')+'\r\n'}
export function printReport(title,source,doc=document,win=window){
 if(!source)throw Error('Open the report before printing.');
 doc.getElementById('report-print-root')?.remove();
 const root=doc.createElement('section');root.id='report-print-root';
 const h=doc.createElement('h1');h.textContent=title;root.append(h);
 const subtitle=doc.createElement('p');subtitle.textContent='Local sample records only · generated '+new Date().toLocaleDateString('en-IN');root.append(subtitle);
 const content=source.cloneNode(true);content.querySelectorAll('.apple-table-tools,.apple-table-pages,[data-print-exclude]').forEach(n=>n.remove());content.querySelectorAll('th button').forEach(n=>n.replaceWith(doc.createTextNode(n.textContent)));content.querySelectorAll('tr[hidden],th[hidden],td[hidden]').forEach(n=>n.removeAttribute('hidden'));content.querySelectorAll('button,input,select,textarea,[hidden]').forEach(n=>n.remove());content.querySelectorAll('[id]').forEach(n=>n.removeAttribute('id'));content.removeAttribute('id');root.append(content);doc.body.append(root);
 win.addEventListener('afterprint',()=>root.remove(),{once:true});win.print();
}
