const N=s=>parseFloat(String(s).replace(/,/g,''));
async function parsePdf(file,cells){
  const lines=(cells||await pdfCells(file)).map(c=>c.join(' ').split(/\s+/));
  let rep=null,rows=[],tot=null;
  for(const t of lines){
    if(!rep&&t.includes('WINGS')&&/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(t[0]))rep=t[0];
    if(/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(t[0])&&t.length>=28){const v=t.slice(1);
      rows.push({d:t[0],avail:N(v[3]),rn:N(v[7]),occ:N(v[8])/100,git:N(v[16]),rev:N(v[v.length-5]),oth:N(v[v.length-4]),fb:N(v[v.length-2])})}
    else if(/^[\d,]+$/.test(t[0])&&t.length>=25&&N(t[0])>=1000)tot=t}
  if(!rows.length)throw new Error('no daily rows found, is this a Hotel Statistics report?');
  if(!rep){const m=lines.flat().find(x=>/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(x));rep=m}
  if(!rep)throw new Error('report date not found');
  const iso=s=>{const p=s.split('/');return p[2]+'-'+p[1].padStart(2,'0')+'-'+p[0].padStart(2,'0')};
  {const cnt={};rows.forEach(r=>{const m=iso(r.d).slice(0,7);cnt[m]=(cnt[m]||0)+1});const top=Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a])[0];
   if(Object.keys(cnt).length>1&&cnt[top]>=27){for(let i=rows.length-1;i>=0;i--)if(iso(rows[i].d).slice(0,7)!==top)rows.splice(i,1)}}
  const mons=[...new Set(rows.map(r=>iso(r.d).slice(0,7)))];if(mons.length!==1)throw new Error('the file covers several months');
  const sum=k=>rows.reduce((a,r)=>a+r[k],0),mon=mons[0]+'-01',warn=[];
  if(tot&&Math.abs(sum('fb')-N(tot[tot.length-2]))>1)warn.push('F&B does not match the report total line');
  if(tot&&Math.abs(sum('rev')-N(tot[tot.length-5]))>1)warn.push('room revenue does not match the report total line');
  const log={id:iso(rep)+'_'+mons[0],rep:iso(rep),mon,avail:sum('avail'),rn:sum('rn'),occ:tot?N(tot[8])/100:rows.reduce((a,r)=>a+r.occ*r.avail,0)/sum('avail'),rev:Math.round(sum('rev')*100)/100,fb:Math.round(sum('fb')*100)/100,git:sum('git')};
  return{log,daily:{rep:log.rep,mon,rows:rows.map(r=>[iso(r.d),r.avail,r.rn,r.occ,r.git,r.rev,r.oth,r.fb])},warn}}

module.exports={parsePdf};
