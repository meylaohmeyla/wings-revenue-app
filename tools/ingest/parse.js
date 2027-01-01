const dNum=s=>{if(s==null)return null;s=String(s).trim();if(!s||/#|n\/a/i.test(s))return null;const neg=/^\(.*\)$/.test(s)||/^-/.test(s);const v=parseFloat(s.replace(/[^\d.]/g,''));return isNaN(v)?null:(neg?-v:v)};
const M3={jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12};
const dDate=s=>{const m=/(\d{1,2})-([A-Za-z]{3})-(\d{2,4})/.exec(s||'');if(!m||!M3[m[2].toLowerCase()])return null;let y=+m[3];if(y<100)y+=2000;return y+'-'+String(M3[m[2].toLowerCase()]).padStart(2,'0')+'-'+m[1].padStart(2,'0')};
const dDM=(s,rep)=>{const m=/^(\d{1,2})-([A-Za-z]{3})$/.exec(s||'');if(!m||!M3[m[2].toLowerCase()])return null;const mo=M3[m[2].toLowerCase()];let y=+rep.slice(0,4);const rm=+rep.slice(5,7);if(mo-rm>6)y--;else if(rm-mo>6)y++;return y+'-'+String(mo).padStart(2,'0')+'-'+m[1].padStart(2,'0')};
const isDrer=L=>L.some(c=>/DAILY REVENUE AND EVENTS REPORT/.test(c.join(' ')));
function fixYtd(kpi,rep,warn,mAvail){const y=kpi&&kpi.ytd,t=kpi&&kpi.today,m=kpi&&kpi.mtd;
  if(!y||!y.occupied||(y.avail&&y.avail>y.occupied))return null;
  const dom=+rep.slice(8,10),doy=Math.round((Date.UTC(+rep.slice(0,4),+rep.slice(5,7)-1,dom)-Date.UTC(+rep.slice(0,4),0,1))/864e5)+1;
  let av=null,src='';if(mAvail&&mAvail>y.occupied){av=mAvail;src='the manager report'}else if(t&&t.avail&&m&&m.avail===t.avail*dom){av=t.avail*doy;src=t.avail+' rooms x '+doy+' days'}
  if(!av){warn.push('year-to-date rooms available ('+y.avail+') is not more than rooms sold ('+y.occupied+') and could not be recalculated');return null}
  const r2=v=>Math.round(v*100)/100,pr=y.avail;
  warn.push('year-to-date rooms available printed as '+pr+' (rooms sold '+y.occupied+'); replaced with '+av+' from '+src);
  y.availPrinted=pr;y.avail=av;y.occ=r2(y.occupied/av*100);if(y.soldCH!=null)y.occCH=r2(y.soldCH/av*100);if(y.rev!=null)y.revpar=r2(y.rev/av);return{printed:pr,avail:av,src}}
function parseDrer(L){
  const T=L.map(c=>c.map(x=>x.trim()).filter(x=>x!==''));
  const find=(f,from=0)=>{for(let i=from;i<T.length;i++)if(f(T[i],i))return i;return -1};
  const i0=find(c=>/DAILY REVENUE AND EVENTS REPORT AS AT/.test(c.join(' ')));
  if(i0<0)throw new Error('not a Daily Revenue and Events Report');
  const rep=dDate(T[i0][T[i0].length-1]);if(!rep)throw new Error('report date not found');
  const io=find(c=>/ON THE BOOKED REPORT AS OF/.test(c.join(' ')));const otb=io>=0?dDate(T[io][T[io].length-1]):null;
  const warn=[];
  // KPI block
  const kpi={};const ik=find(c=>c.includes('ACTUAL M-T-D'));
  if(ik>=0){const keys=['occ','occCH','occupied','soldCH','adr','adrCH','revpar','rev','avail'],cols=['today','mtd','bud','var','ytd'];
    keys.forEach((k,j)=>{const c=T[ik+1+j]||[];const v=c.slice(1).filter(x=>x!==c[0]).map(dNum);cols.forEach((col,q)=>{(kpi[col]=kpi[col]||{})[k]=v[q]==null?null:v[q]})})}
  fixYtd(kpi,rep,warn);
  // next days
  const days=[];const ih=find(c=>/^DATE\b/.test(c[0]));
  if(ih>=0){const tok=/^[A-Za-z]{3} \d{1,2}-[A-Za-z]{3}-\d{2}$/;const ds=T[ih].filter(x=>tok.test(x)).map(dDate);
    const map={'Sellable Room':'sell','Room Sold Fcast':'sold','Arrivals':'arr','StayOver':'stay','Departures':'dep','Room Rev':'rev','Total Num Of Guest':'guests','Breakfast Num of Pax':'bf','ADR (RM)':'adr','RevPAR (RM)':'revpar'};
    ds.forEach(d=>days.push({d}));
    for(let i=ih+1;i<T.length;i++){const c=T[i];if(/^GROUP ARRIVAL/.test(c[0]))break;let k=map[c[0]];if(!k&&/^Occ%/.test(c[0]))k='occ';if(!k)continue;
      const v=c.slice(1).map(dNum);if(v.length!==ds.length)warn.push('10-day row '+c[0]+' has '+v.length+' values for '+ds.length+' days');ds.forEach((_,q)=>{days[q][k]=v[q]==null?null:v[q]})}}
  // sections
  const TITLES=['GROUP ARRIVAL DETAILS','GROUP IN-HOUSE DETAILS','GROUP DEPARTURE DETAILS','LONG STAY GUEST DETAILS','VIP','SHOW ROOM','DUTY MANAGER ON DUTY','MANAGER ON DUTY','CONFERENCES & EVENTS','HOTEL PROMOTIONS'];
  const sec=t=>{const i=find(c=>c.length===1&&c[0]===t);if(i<0)return[];const out=[];for(let j=i+1;j<T.length;j++){const c=T[j];if((c.length===1&&TITLES.includes(c[0]))||c[0]==='Category'||(c[0]==='OTA'&&c.length>3)||c[0]==='WINGS BY CROSKE RESORT LANGKAWI')break;out.push(c)}return out};
  const dm=x=>/^\d{1,2}-[A-Za-z]{3}$/.test(x||'');
  const grp=t=>sec(t).filter(c=>c.length>=7&&dm(c[2])).map(c=>({name:c[0],code:c[1],arr:dDM(c[2],rep),dep:dDM(c[3],rep),rooms:dNum(c[4]),pax:dNum(c[5]),rate:dNum(c[c.length-1])}));
  const groups={arr:grp('GROUP ARRIVAL DETAILS'),inh:grp('GROUP IN-HOUSE DETAILS'),dep:grp('GROUP DEPARTURE DETAILS')};
  const longstay=sec('LONG STAY GUEST DETAILS').map(c=>{const a=c.findIndex(dm);if(a<2)return null;
    const fl=c.find(x=>/^\((ARRIVAL|DEPARTURE)\)$/.test(x));return{ch:c[a-2],room:c[a-1],arr:dDM(c[a],rep),dep:dDM(c[a+1],rep),n:dNum(c[a+2]),flag:fl?fl.replace(/[()]/g,'').toLowerCase():''}}).filter(Boolean);
  const vip=sec('VIP').filter(c=>c.length>=6&&dm(c[2])).map(c=>({room:c[4],rate:dNum(c[5]),arr:dDM(c[2],rep),dep:dDM(c[3],rep)}));
  const isr=find(c=>c.length===1&&c[0]==='SHOW ROOM');const show=[];
  if(isr>=0&&T[isr+1]&&T[isr+2]){const names=T[isr+1],vals=T[isr+2];names.forEach((n,q)=>show.push({t:n,v:vals[q]||''}))}
  const events=sec('CONFERENCES & EVENTS').map(c=>{const t=c.findIndex(x=>/^\d{1,2}:\d{2}$/.test(x));if(t<2)return null;const rest=c.slice(t+2);
    return{company:c[0],room:c[1],detail:c[2]||'',start:c[t],end:c[t+1],pax:dNum(rest.find(x=>/^\d+$/.test(x))),sales:rest.filter(x=>!/^\d+$/.test(x)).pop()||''}}).filter(Boolean);
  const promos=sec('HOTEL PROMOTIONS').map(c=>c.join(' '));
  // rates
  const rates=[];const irc=find(c=>c[0]==='Category');let rateDates=[];
  if(irc>=0){rateDates=T[irc].slice(1).map(dDate);for(let j=irc+1;j<T.length&&!/CONFERENCES/.test(T[j][0]);j++)rates.push({k:T[j][0],v:T[j].slice(1)})}
  // ratings, duty
  const ratings=[];const ior=find(c=>c[0]==='OTA'&&c.length>3);
  if(ior>=0&&T[ior+1]&&T[ior+1][0]==='RATING')T[ior].slice(1).forEach((n,q)=>ratings.push({n,v:T[ior+1][q+1]||''}));
  const idm=find(c=>c.length===1&&c[0]==='DUTY MANAGER ON DUTY');const duty=idm>=0&&T[idm+1]?T[idm+1]:[];
  const imd=find(c=>c.length===1&&c[0]==='MANAGER ON DUTY');const mod=[];
  if(imd>=0&&T[imd+1]&&T[imd+2])T[imd+1].forEach((d,q)=>mod.push({d,n:T[imd+2][q]||''}));
  // revenue comparison
  const revLabels=['Rooms Revenue','- Breakfast','- Banquet','- Fins Restaurant','- Wings Lounge & Jazz','- Long Beach Pool & Bar','- Room Service','- Flyboys Club & Queens','TOTAL OUTLET REVENUE','Cockpit Convenience Store','Other Misc Revenue (Laundry)','TOTAL REVENUE'];
  const rev=[];revLabels.forEach(l=>{const i=find(c=>c[0]===l&&c.length>=5);if(i>=0){const v=T[i].slice(1,5).map(dNum);rev.push({n:l.replace(/^- /,''),sub:l.startsWith('- '),today:v[0],mtd:v[1],bud:v[2],var:v[3]})}});
  // YTD
  const ytd={rows:[]};const iy=find(c=>c[0]==='DESCRIPTION'&&c[1]==='JAN');
  if(iy>=0){['Room','Breakfast','Banquet','Fins Rest.','Lobby Lounge','Pool Bar','Room Service','Cigar Lounge','Other Misc.','Convenience Store','TOTAL','No of Guest','Ave. Rev. per Guest'].forEach(l=>{const i=find(c=>c[0]===l,iy+1);if(i<0)return;
    const v=T[i].slice(1).map(dNum);const tot=v.pop();while(v.length<12)v.push(null);ytd.rows.push({n:l,m:v.slice(0,12),t:tot})})}
  // segments
  const SEG=['Internet','Corporate','Corporate (FIT)','Government','Government (FIT)','Travel Trade','Direct (Walk-In)','Wings Website (Promo)','Wings Website','Intercompany','Group','Complimentary','House Use','Total'];
  const seg=[];const isg=find(c=>c[0]==='MARKET SEGMENTATION REPORT');
  if(isg>=0)for(let i=isg+1;i<T.length;i++){const c=T[i];if(c[0]==='REVENUE FORECAST')break;if(SEG.includes(c[0])&&c.length>=12){const v=c.slice(1).map(dNum);
    seg.push({n:c[0],t:{occ:v[0],rn:v[1],adr:v[2],rev:v[3]},m:{rn:v[4],adr:v[5],rev:v[6]},y:{occ:v[7],rn:v[8],adr:v[9],rev:v[10]}})}}
  // forecast
  const fc={months:[],rows:[]};const ifc=find(c=>c[0]==='Description'&&/^[A-Za-z]{3}-\d\d$/.test(c[1]||''));
  if(ifc>=0){fc.months=T[ifc].slice(1).map(x=>{const m=/^([A-Za-z]{3})-(\d\d)$/.exec(x);return m?'20'+m[2]+'-'+String(M3[m[1].toLowerCase()]).padStart(2,'0'):x});
    ['Room Revenue','F&B Revenue','Other Revenue','Event Revenue','Total'].forEach(l=>{const i=find(c=>c[0]===l,ifc+1);if(i<0)return;const v=T[i].slice(1).map(dNum);const tot=v.length>fc.months.length?v.pop():null;fc.rows.push({n:l,v,t:tot})})}
  if(!kpi.mtd&&!days.length)throw new Error('no figures found, is this the Daily Revenue and Events Report?');
  const trev=rev.find(r=>r.n==='TOTAL REVENUE'),ytot=ytd.rows.find(r=>r.n==='TOTAL');
  if(trev&&ytot){const mi=+rep.slice(5,7)-1;if(ytot.m[mi]!=null&&Math.abs(ytot.m[mi]-trev.mtd)>1)warn.push('month-to-date total does not match the year-to-date table')}
  if(!days.length)warn.push('10-day outlook not found');if(!seg.length)warn.push('market segment table not found');
  return{doc:{rep,otb,kpi,days,groups,longstay,vip,show,events,promos,rates:{dates:rateDates,rows:rates},ratings,duty,mod,rev,ytd,seg,fc},warn}}
module.exports={parseDrer,isDrer};
