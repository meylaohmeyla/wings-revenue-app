import json,glob,os,sys
stamp=sys.argv[1]
col=lambda c:[json.load(open(f)) for f in sorted(glob.glob('live/'+c+'/*.json'))]
snap={'logs':col('logs'),'drer':col('drer'),'mgr':col('mgr'),'ota':{os.path.basename(f)[:-5]:json.load(open(f)) for f in sorted(glob.glob('live/ota/*.json'))},'settings':{'base':'2026-11-18'},'refrat':json.load(open('live/settings/refratings.json')),'lh':col('lh'),'daily':(lambda D:[x for x in D if x['rep']==max(y['rep'] for y in D)])(col('daily'))}
print({k:len(v) for k,v in snap.items()})
s=open('index11.html').read()
a="['reports','Reports'],['quotation','Quotation']";assert a in s;s=s.replace(a,"['reports','Reports']")
i=s.index("(async()=>{\n  try{const c=window.claude;");j=s.index("})();\n</script>",i)
new="const SNAP="+json.dumps(snap,separators=(',',':'))+";\n(()=>{logs=SNAP.logs;setDrer(SNAP.drer);refRat=SNAP.refrat||{};lhDocs=SNAP.lh||[];dyDocs=SNAP.daily||[];natDocs=SNAP.mgr.sort((a,b)=>a.rep.localeCompare(b.rep));otaDocs=new Map(Object.entries(SNAP.ota));flatOta();settings=SNAP.settings;ready=true;canWrite=false;canExport=false;$('#upBtn').hidden=true;render()\n})();\n"
s=s[:i]+new+s[j:]
a="$('#status').textContent='Latest report '";assert s.count(a)==1
s=s.replace(a,"$('#status').textContent='View only, data as of "+stamp+" · Latest report '")
s=s.replace('id="status">Revenue tracker · forecast pick-up vs last year · RM','id="status">View only, data as of '+stamp+' · RM')
s=s.replace('<title>REVENUE FORECAST REPORT_MASTER</title>','<title>Wings Revenue Report</title>')
open('view2.html','w').write(s)
import re
js=re.findall(r'<script>(.*?)</script>',s,re.S);open('/tmp/chkv.js','w').write(max(js,key=len))
