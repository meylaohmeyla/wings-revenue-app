const MG_FIX={'U.A.E':'UAE','U.S.A':'USA','Britain':'United Kingdom','Philipines':'Philippines','Netherland':'Netherlands','Lebonan':'Lebanon','Luxemborg':'Luxembourg','Solvenia':'Slovenia','Solvakia':'Slovakia','Jordon':'Jordan','Mauritus':'Mauritius','Columbia':'Colombia','Syrian':'Syria','S. Korea':'South Korea','Czech Rep':'Czech Republic','Blank':'Unknown','Bosnia':'Bosnia & Herzegovina','Brunei':'Brunei'};
function mgNum(s){return +String(s).replace(/,/g,'')}
function isMgr(L){const h=L.slice(0,12).map(c=>c.join(' ')).join('\n');return /Manager Report/i.test(h)&&L.some(c=>/GEOGRAPHICAL B\/DOWN/i.test(c.join(' ')))}
function parseMgr(L){
  const T=L.map(c=>c.join(' ').replace(/\s+/g,' ').trim()),warn=[];
  let rep=null,hd=null;
  for(const t of T){let m=t.match(/Report Dated as at\s+\w+,\s*(\d\d)\/(\d\d)\/(\d{4})/i);if(m&&!rep)rep=`${m[3]}-${m[2]}-${m[1]}`;
    m=t.match(/As At Hotel Date\s+(\d\d)\/(\d\d)\/(\d{4})/i);if(m&&!hd)hd=`${m[3]}-${m[2]}-${m[1]}`}
  if(!rep)throw new Error('could not find the report date');
  const NUM='(-?[\\d,]+(?:\\.\\d+)?)';
  const stat=(label)=>{const re=new RegExp('^'+label+'\\s+'+NUM+'\\s+'+NUM+'\\s+'+NUM+'$','i');for(const t of T){const m=t.match(re);if(m)return[mgNum(m[1]),mgNum(m[2]),mgNum(m[3])]}return null};
  const st={rev:stat('TOTAL ROOM REVENUE'),avail:stat('ROOM AVAILABLE'),occ:stat('OCCUPIED ROOM'),arr:stat('AVE\\. ROOM RATE\\(ARR\\)'),guests:stat('NO\\. OF GUESTS'),occp:stat('OCCUPANCY %'),arrivals:stat('ACTUAL ARRIVALS'),cancel:stat('CANCELLATION')};
  const nat={};let total=null;let inGeo=false;
  const re=new RegExp('^(.+?)\\s+'+NUM+'\\s+'+NUM+'\\s+'+NUM+'\\s+'+NUM+'\\s+'+NUM+'\\s+'+NUM+'$');
  for(const t of T){
    if(/GEOGRAPHICAL B\/DOWN/i.test(t)){inGeo=true;continue}
    if(!inGeo)continue;
    const m=t.match(re);
    if(m){const name=m[1].trim(),v=[mgNum(m[2]),mgNum(m[4]),mgNum(m[6])];
      if(/^total$/i.test(name)){total=v;inGeo=false;continue}
      const k=MG_FIX[name]||name;if(!nat[k])nat[k]=[0,0,0];for(let i=0;i<3;i++)nat[k][i]+=v[i]}
    else if(/^DAY\b/.test(t)&&total)break}
  if(!total)throw new Error('geographical total not found');
  for(const k of Object.keys(nat))if(!nat[k][0]&&!nat[k][1]&&!nat[k][2])delete nat[k];
  const sum=[0,1,2].map(i=>Object.values(nat).reduce((a,v)=>a+v[i],0));
  [0,1,2].forEach(i=>{if(sum[i]!==total[i])warn.push(['today','month to date','year to date'][i]+' nationality rooms add up to '+sum[i]+' but the report total is '+total[i])});
  return{doc:{rep,hd,st,nat,total},warn}}
if(typeof module!=='undefined')module.exports={isMgr,parseMgr};
