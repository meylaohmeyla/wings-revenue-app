// usage: node ingest.js <outdir> <drer.pdf|-> <manager.pdf|-> [forecast.pdf ...]
// writes <outdir>/drer.json, mgr.json, <id>.log.json, <id>.daily.json and prints a summary
const pdfjs=require('pdfjs-dist/legacy/build/pdf.js');const fs=require('fs');
const {parseDrer}=require('./parse.js');const {parseMgr}=require('./mgr_parse.js');
const src=fs.readFileSync(__dirname+'/parsepdf.js','utf8');
async function cells(f){const pdf=await pdfjs.getDocument({data:new Uint8Array(fs.readFileSync(f))}).promise;let lines=[];
 for(let p=1;p<=pdf.numPages;p++){const tc=await (await pdf.getPage(p)).getTextContent();
  const it=tc.items.filter(i=>i.str.trim()).map(i=>({s:i.str,x:i.transform[4],y:i.transform[5]})).sort((a,b)=>b.y-a.y||a.x-b.x);
  let cur=null;for(const i of it){if(!cur||Math.abs(cur.y-i.y)>2.5){cur={y:i.y,a:[]};lines.push(cur)}cur.a.push(i)}}
 return lines.map(l=>l.a.sort((a,b)=>a.x-b.x).map(i=>i.s.trim()))}
const mod={exports:{}};new Function('module','exports','pdfCells',src)(mod,mod.exports,cells);
(async()=>{const [O,D,M,...F]=process.argv.slice(2);
 if(D&&D!=='-'){const d=parseDrer(await cells(D));fs.writeFileSync(O+'/drer.json',JSON.stringify(d.doc));console.log('DRER',d.doc.rep,'warn',d.warn)}
 if(M&&M!=='-'){const m=parseMgr(await cells(M));fs.writeFileSync(O+'/mgr.json',JSON.stringify(m.doc));console.log('MGR',m.doc.rep,'warn',m.warn)}
 for(const f of F){try{const r=await mod.exports.parsePdf(f);fs.writeFileSync(O+'/'+r.log.id+'.log.json',JSON.stringify(r.log));fs.writeFileSync(O+'/'+r.log.id+'.daily.json',JSON.stringify(r.daily));console.log('FC',r.log.id,'rn',r.log.rn,'rev',r.log.rev,'fb',r.log.fb,r.warn.length?r.warn:'')}catch(e){console.log('FC ERR',f.split('/').pop(),e.message)}}
})();
