'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const fs=require('node:fs'),path=require('node:path');
const {audit}=require('../scripts/audits/external_rail_replay.cjs');
const root=path.join(__dirname,'..');

test('外部铁路六组计划检查与来源下载使用离线合成响应，保留负例守卫',()=>{
  const result=spawnSync('python3',[path.join(__dirname,'backend-external-rail-fixture.py')],{
    cwd:root,encoding:'utf8',
  });
  assert.ifError(result.error);
  assert.equal(result.status,0,result.stderr+'\n'+result.stdout);
});

const ts08={
  '2026-11-27':[206,327],'2026-11-29':[161,224],'2026-11-03':[0,224],
  '2026-11-15':[0,224],'2026-11-23':[0,224],'2027-11-03':[0,0],
};
function validCount(n){
  return {runCount:n,adapterAccepted:n,adapterRejected:0,positionReplayRuns:n,
    positionReplaySamples:3*n,sourceDateVerified:0,sourceConfirmedPlan:0,
    sourcePng:0,clientPng:0,referencePng:0,resolverAssistedPng:0,wrongLineImages:0,
    oshiagePositionFamilies:{T:1}};
}
function fixture(tool,args,name){
  if(name==='train-png-offline')return {sampleRows:174,returnVehicleRows:89,safetyIssues:[],
    negativeProbes:{'future-service-date':{allowedStillImage:3,unexpectedStillImage:0}}};
  const date=args.find(a=>a.startsWith('--date=')).slice(7);
  const lines=args.find(a=>a.startsWith('--lines=')).slice(8).split(',');
  const counts= name.startsWith('ts08-')?ts08[date]:name==='keio-plan-adapter'?[802,548,220,102]:lines.map(()=>1);
  return {byLine:Object.fromEntries(lines.map((line,i)=>[line,validCount(counts[i])]))};
}
function quiet(fn){
  const log=console.log;try{console.log=()=>{};return fn();}finally{console.log=log;}
}
function callAudit(scope,alter){
  const calls=[];
  quiet(()=>audit(scope,(tool,args,name)=>{
    calls.push({tool,args,name});
    const output=fixture(tool,args,name);
    alter?.(output,name);
    return output;
  }));
  return calls;
}

test('回放保留原日期、线路、strict 参数与文件名',()=>{
  const tx=callAudit('tx');
  assert.equal(tx.length,32);
  assert.deepEqual(tx.map(c=>c.args[0].slice(7)),[
    ...Array.from({length:9},(_,i)=>'2026-05-'+String(i+1).padStart(2,'0')),
    ...Array.from({length:20},(_,i)=>'2026-06-'+String(i+1).padStart(2,'0')),
    '2026-09-01','2026-11-22','2026-11-30',
  ]);
  assert.ok(tx.every(c=>c.tool==='tools/audit-edge-train-runs-runtime.cjs'&&
    c.args.slice(1).join(' ')==='--lines=TsukubaExpress --live-only --tx-reports --strict'&&
    c.name==='tx-'+c.args[0].slice(7)));
  const g=callAudit('ts08');
  assert.deepEqual(g.map(c=>c.args[0].slice(7)),Object.keys(ts08));
  assert.ok(g.every(c=>c.args.slice(1).join(' ')==='--lines=UtsunomiyaLRT,KanazawaSeaside --live-only --position-replay --strict'));
  for(const [scope,line,prefix] of [['sky-access','NaritaSkyAccess','skyaccess'],['oshiage','KeiseiOshiage','oshiage'],['kanamachi','KeiseiKanamachi','kanamachi']]){
    const values=callAudit(scope);
    assert.deepEqual(values.map(c=>c.name),[prefix+'-2026-12-01',prefix+'-2026-12-05']);
    assert.ok(values.every(c=>c.args.slice(1).join(' ')===`--lines=${line} --live-only --strict`));
  }
  assert.deepEqual(callAudit('base')[0].args,['--date=2026-11-16','--lines=SaikyoKawagoe,Gotemba,ChuoCentral,TokaidoShinkansen,JoetsuShinkansen,AkitaShinkansen','--strict']);
  assert.deepEqual(callAudit('keio')[0].args,['--date=2026-12-05','--lines=KeioMain,KeioInokashira,KeioTakao,KeioKeibajo','--live-only','--strict']);
  assert.deepEqual(callAudit('offline'),[{tool:'tools/audit-train-number-png-runtime.cjs',args:['--strict'],name:'train-png-offline'}]);
  assert.throws(()=>callAudit('all'),/Choose one read-only replay/);
});

test('回放失败仍阻塞相应外部检查，不把错误视为中性标记通过',()=>{
  assert.throws(()=>callAudit('offline',r=>r.sampleRows--),/Offline PNG contract/);
  assert.throws(()=>callAudit('offline',r=>r.negativeProbes['future-service-date'].unexpectedStillImage=1),/Offline PNG contract/);
  assert.throws(()=>callAudit('ts08',r=>r.byLine.UtsunomiyaLRT.sourceConfirmedPlan=1),/contract mismatch/);
  assert.throws(()=>callAudit('ts08',r=>r.byLine.KanazawaSeaside.positionReplaySamples=0),/contract mismatch/);
  assert.throws(()=>callAudit('keio',r=>r.byLine.KeioMain.adapterRejected=1),/adapter count/);
  assert.throws(()=>callAudit('oshiage',r=>r.byLine.KeiseiOshiage.positionReplayRuns=0),/Oshiage contract/);
  assert.throws(()=>callAudit('kanamachi',r=>r.byLine.KeiseiKanamachi.wrongLineImages=1),/Kanamachi contract/);
  assert.throws(()=>audit('base',()=>{throw Error('upstream failure');}),/upstream failure/);
});

test('外部工作流仅调度现有只读检查，新增脚本保持相关 scope 触发',()=>{
  const content=fs.readFileSync(path.join(root,'.github/workflows/audit-external-rail.yml'),'utf8');
  assert.match(content,/permissions:\n  contents: read\n/);
  assert.doesNotMatch(content,/contents: write|pages: write|id-token: write|python3 - <<|node -e |node - "\$day"/);
  assert.match(content,/all\) live=1; tobu=1; toei=1; gtfs=1; metro=1 ;;/);
  assert.match(content,/icon-source\) icons=1 ;;/);
  assert.match(content,/if: needs.detect.outputs.live == '1' \|\| needs.detect.outputs.gtfs == '1'/);
  const scopes=[
    ['scripts/audits/external_rail_plans.py','live=1; gtfs=1'],
    ['scripts/audits/external_rail_replay.cjs','live=1; gtfs=1'],
    ['scripts/audits/keikyu_connection_source.py','gtfs=1'],
    ['scripts/audits/railway_icon_source.py','icons=1'],
    ['scripts/lib/public_audit_http.py','live=1; gtfs=1; icons=1'],
  ];
  for(const [file,scope] of scopes){
    assert.ok(fs.existsSync(path.join(root,file)),file);
    assert.ok(content.includes("- '"+file+"'"),file+' must trigger on change');
    assert.ok(content.split('\n').some((l,i,a)=>l.trim().split(/[|)]/).includes(file)&&a[i+1].trim()===scope+' ;;'),file+' must route to existing jobs');
  }
  for(const check of ['offline','base','tx','keio','sky-access','oshiage','kanamachi','ts08'])
    assert.ok(content.includes('node scripts/audits/external_rail_replay.cjs '+check),check);
  for(const check of ['tx-year-end','sky-access','oshiage','kanamachi','ts08-clocks','gtfs-calendar'])
    assert.ok(content.includes('python3 -m scripts.audits.external_rail_plans '+check),check);
  assert.match(content,/if: always\(\)\n        continue-on-error: true\n        run: \|\n          python3 -m scripts.audits.keikyu_connection_source/);
  assert.match(content,/icon-source:\n[\s\S]*?uses: actions\/checkout@v4\n        with:\n          persist-credentials: false/);
  assert.match(content,/name: railway-icon-source-candidates\n          path: \$\{\{ runner.temp \}\}\/rail-icon-audit\/\n          retention-days: 7/);
});
