'use strict';
// 只读外部检查的调用清单。沿用真实生产浏览器适配器、估计器和 PNG 审计工具。
// 每个检查保留原 date/lines/flags、文件名及验收断言，不在此处重新推断铁路事实。
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {spawnSync}=require('node:child_process');
const ROOT=path.resolve(__dirname,'../..');
const OFFLINE='tools/audit-train-number-png-runtime.cjs';
const EDGE='tools/audit-edge-train-runs-runtime.cjs';

const TX_DAYS=[
  '2026-05-01','2026-05-02','2026-05-03','2026-05-04','2026-05-05','2026-05-06','2026-05-07','2026-05-08','2026-05-09',
  ...Array.from({length:20},(_,i)=>'2026-06-'+String(i+1).padStart(2,'0')),
  '2026-09-01','2026-11-22','2026-11-30',
];
const KEISEI_DAYS=['2026-12-01','2026-12-05'];
const TS08_EXPECTED={
  '2026-11-27':[206,327],'2026-11-29':[161,224],'2026-11-03':[0,224],
  '2026-11-15':[0,224],'2026-11-23':[0,224],'2027-11-03':[0,0],
};

function runReport(tool,args,name){
  const response=spawnSync(process.execPath,[tool,...args],{
    cwd:ROOT,encoding:'utf8',stdio:['ignore','pipe','inherit'],maxBuffer:16*1024*1024,
  });
  fs.writeFileSync(path.join(os.tmpdir(),name+'.json'),response.stdout||'');
  if(response.error||response.status!==0){
    console.error(response.stdout||'');
    throw response.error||Error(tool+' failed: '+String(response.status));
  }
  return JSON.parse(response.stdout);
}

function edge(run,date,lines,flags,file){
  return run(EDGE,['--date='+date,'--lines='+lines,...flags,'--strict'],file);
}
function offline(run){
  const r=run(OFFLINE,['--strict'],'train-png-offline');
  if(r.sampleRows!==174||r.returnVehicleRows!==89||r.safetyIssues.length||
     r.negativeProbes['future-service-date'].allowedStillImage!==3||
     r.negativeProbes['future-service-date'].unexpectedStillImage)
    throw Error('Offline PNG contract mismatch');
  console.log(JSON.stringify({sourceRows:r.sampleRows,svgPng:r.returnVehicleRows,neutral:r.returnNeutralRows}));
}
function base(run){
  const r=edge(run,'2026-11-16','SaikyoKawagoe,Gotemba,ChuoCentral,TokaidoShinkansen,JoetsuShinkansen,AkitaShinkansen',[],'train-png-live');
  console.log(JSON.stringify(r));
}
function tx(run){
  for(const day of TX_DAYS){
    const r=edge(run,day,'TsukubaExpress',['--live-only','--tx-reports'],'tx-'+day).byLine.TsukubaExpress;
    console.log(day,JSON.stringify({reports:r.txReported,models:r.txReportedModels,replayed:r.positionReplayRuns,samples:r.positionReplaySamples}));
  }
}
function keio(run){
  const r=edge(run,'2026-12-05','KeioMain,KeioInokashira,KeioTakao,KeioKeibajo',['--live-only'],'keio-plan-adapter');
  for(const [line,n] of Object.entries({KeioMain:802,KeioInokashira:548,KeioTakao:220,KeioKeibajo:102})){
    const v=r.byLine[line];
    if(!v||v.runCount!==n||v.adapterAccepted!==n||v.adapterRejected!==0)
      throw Error(line+' adapter count mismatch');
    console.log(line,v.adapterAccepted,'accepted',v.neutral,'neutral',v.referencePng,'reference PNG');
  }
  console.log(JSON.stringify(r));
}
function keisei(run,line,prefix,verify){
  for(const day of KEISEI_DAYS){
    const v=edge(run,day,line,['--live-only'],prefix+'-'+day).byLine[line];
    console.log(day,JSON.stringify(v));
    verify?.(v);
  }
}
function oshiage(run){
  keisei(run,'KeiseiOshiage','oshiage',r=>{
    if(r.positionReplayRuns!==r.runCount||r.sourceDateVerified!==0||r.adapterRejected!==0||
       r.wrongLineImages!==0||!r.oshiagePositionFamilies)
      throw Error('Oshiage contract mismatch');
  });
}
function kanamachi(run){
  keisei(run,'KeiseiKanamachi','kanamachi',r=>{
    if(r.sourceDateVerified!==0||r.adapterRejected!==0||r.wrongLineImages!==0)
      throw Error('Kanamachi contract mismatch');
  });
}
function ts08(run){
  for(const [day,expected] of Object.entries(TS08_EXPECTED)){
    const r=edge(run,day,'UtsunomiyaLRT,KanazawaSeaside',['--live-only','--position-replay'],'ts08-'+day);
    for(const [i,line] of ['UtsunomiyaLRT','KanazawaSeaside'].entries()){
      const v=r.byLine[line],n=expected[i];
      if(!v||v.runCount!==n||v.adapterAccepted!==n||v.adapterRejected!==0||
         v.positionReplayRuns!==n||v.positionReplaySamples<3*n||
         v.sourceDateVerified!==0||v.sourceConfirmedPlan!==0||v.sourcePng!==0||
         v.clientPng!==0||v.referencePng!==0||v.resolverAssistedPng!==0)
        throw Error(line+' '+day+' contract mismatch '+JSON.stringify(v));
      console.log('TS08',day,line,JSON.stringify(v));
    }
  }
}
const CHECKS={
  offline,base,tx,keio,
  'sky-access':run=>keisei(run,'NaritaSkyAccess','skyaccess'),
  oshiage,kanamachi,ts08,
};
function audit(name,run=runReport){
  if(!Object.hasOwn(CHECKS,name))throw Error('Choose one read-only replay: '+Object.keys(CHECKS).join(', '));
  return CHECKS[name](run);
}
module.exports={audit};
if(require.main===module)audit(process.argv[2]);
