// Offline regression: node tests/runinfo-regression.js
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const ev=require("../js/runinfo-evaluator.js");
let n=0;
function check(name,fn){fn();n++;console.log("PASS",name);}
function parse(body,additional){return ev.evaluate(Object.assign({text:body,currentOperationalSource:true},additional||{}));}
[
 ["suspension then future resumption","現在、運転を見合わせています。明日の運転再開を見込んでいます。","suspended"],
 ["historical suspension then resumption","運転を見合わせていましたが、運転を再開しました。","info"],
 ["simultaneous partial cancellations","一部列車に遅れと運休がでています。","delayed"],
 ["reduced timetable","通常の２～３割程度で運転となります。","delayed"],
 ["scheduled engineering","12月1日から区間運休を実施します。","notice"],
 ["scheduled announcement","明日の運休を予定しています。","notice"],
 ["all-day actual suspension","本日終日運転を見合わせます。","suspended"],
 ["suspension continuing until date","11月10日まで運転を見合わせます。","suspended"],
 ["all trains cancelled","全列車が運休しています。","suspended"],
 ["segment is cancelled","品川駅〜取手駅間は運休しています。","suspended"],
 ["partial cancellation notice wording","一部運休しています。","delayed"],
 ["resumption with ongoing cancellation","運転を見合わせていましたが、運転を再開し、現在一部列車に遅れと運休が発生しています。","delayed"],
 ["negative suspension and normal","運転見合わせはありません。通常どおり運転しています。","normal"],
 ["threshold clearance is official operating-normal","１５分以上の遅延はありません。","normal"],
 ["current Toei Asakusa wording","現在、１５分以上の遅延はありません。","normal"],
 ["threshold claim never suppresses concurrent disruption","現在、１５分以上の遅延はありません。上り線では運転を見合わせています。","suspended"],
 ["threshold claim never suppresses current train delays","１５分以上の遅延はありません。現在、一部列車に遅れが出ています。","delayed"],
 ["publication policy is not incident","5分以上の遅れが発生した場合には運行情報をお知らせします。","unknown"],
 ["historical normal but current delay","平常どおり運転していましたが、現在は一部列車に遅れが出ています。","delayed"],
 ["through-service interruption","直通運転を中止しています。","notice"],
 ["independent current delay and suspension","立川～高尾駅間で運転を見合わせています。東京～立川駅間では遅れが出ています。","suspended"]
].forEach(([name,text,want])=>check(name,()=>assert.equal(parse(text).status,want)));
check("threshold clearance preserves the official threshold instead of claiming zero delay",()=>{
  const x=parse("現在、１５分以上の遅延はありません。");
  assert.equal(x.status,"normal");
  assert.equal(x.delayUpperBoundMinutes,15);
  assert.equal(x.maxDelay,null);
  assert.equal(x.symbol,"○");
  assert.ok(x.evidence.some(v=>v.type==="OFFICIAL_DELAY_THRESHOLD_CLEAR"&&v.minutes===15));
});
check("operator reporting threshold works with other minute values",()=>{
  const x=parse("現在、５分以上の遅れはありません。");
  assert.equal(x.status,"normal");
  assert.equal(x.delayUpperBoundMinutes,5);
});
check("explicit suspension remains authoritative despite threshold clearance",()=>{
  const x=parse("１５分以上の遅延はありません。",{structuredStatus:"Suspension"});
  assert.equal(x.status,"suspended");
});
check("generic structured suspension yields to scoped partial cancellation",()=>{
  const r=parse("一部列車に運休があります。",{structuredStatus:"Suspension"});
  assert.equal(r.status,"delayed");
  assert.ok(r.evidence.some(x=>x.type==="PARTIAL_CANCELLATION_OVERRIDES_GENERIC_SUSPENSION"));
});
check("explicit independent suspension remains authoritative",()=>{
  assert.equal(parse("一部列車に運休があります。",{structuredStatus:"Suspension",suspension:true}).status,"suspended");
});
check("GTFS NO_SERVICE is scoped to trip or stop",()=>{
  for(const scope of ["trip","stop"])assert.equal(parse("一部運休",{alertScope:scope,structuredStatus:"Suspension"}).status,"delayed");
  assert.equal(parse("運転見合わせ",{alertScope:"line",structuredStatus:"Suspension"}).status,"suspended");
});
check("GTFS modified service is a notice",()=>assert.equal(parse("一部運転区間を変更します。",{gtfsEffectCode:6}).status,"notice"));
check("Keikyu's two directional impacts survive",()=>{
  const x=parse("品川駅〜横浜駅間の上り線の一部電車、横浜駅〜金沢文庫駅間の下り線の一部電車に遅れ。");
  assert.equal(x.impacts.length,2);assert.equal(x.impacts[0].direction,"up");assert.equal(x.impacts[1].direction,"down");
});
check("incident location is not an affected interval",()=>{
  const x=parse("川崎～鶴見駅間での異音の影響で、上下線の一部列車に遅れがでています。");
  assert.equal(x.incidentLocation,"川崎→鶴見");assert.equal(x.interval,null);
});
const code=fs.readFileSync(path.join(__dirname,"../js/data-fusion.js"),"utf8");
const w={RunInfoEvaluator:ev,ODPTClient:{LINE_TO_OPERATOR:{Ginza:"TokyoMetro",Chiyoda:"TokyoMetro"},LINE_RAILWAY_CODE:{}},addEventListener:()=>{}};
vm.runInNewContext(code,{window:w,document:{readyState:"loading",addEventListener:()=>{}},localStorage:{getItem:()=>null},navigator:{onLine:true},console,Date,Math,JSON,setInterval,clearInterval,setTimeout,clearTimeout});
const f=w.DataFusion,now=new Date().toISOString();
function rec(id,line,status,other){return Object.assign({"@id":id,"odpt:railway":line?"odpt.Railway:TokyoMetro."+line:"","odpt:operator":"odpt.Operator:TokyoMetro","odpt:trainInformationStatus":status,"dc:date":now},other||{});}
const rows=[rec("a","Ginza","Suspension"),rec("b","Ginza","Delay"),rec("c","Chiyoda","Suspension"),rec("d",null,"Suspension")];
check("do not borrow records of other railways",()=>assert.equal(f._selectScopedRecords(rows,{id:"Ginza",operator:"TokyoMetro"}).length,2));
check("keep concurrent active incidents",()=>{
  assert.equal(f._pickRecords(rows,{id:"Ginza",operator:"TokyoMetro"}).length,2);
  assert.equal(f._aggregateStatus(rows,{id:"Ginza",operator:"TokyoMetro"}),"suspended");
});
check("unscoped operator fallback is opt-in only",()=>{
  const yes=rec("good",null,"Delay",{"pt:operatorWide":true});
  const no=rec("bad",null,"Suspension",{"pt:operatorWide":true,"odpt:operator":"odpt.Operator:Toei"});
  assert.equal(f._selectScopedRecords([yes,no],{id:"Ginza",operator:"TokyoMetro"}).length,1);
});
check("later revision of same official event replaces old suspension",()=>{
  const old=rec("same","Ginza","Suspension",{"dc:date":new Date(Date.now()-120000).toISOString()});
  const latest=rec("same","Ginza","Delay");
  assert.equal(f._pickRecords([old,latest],{id:"Ginza",operator:"TokyoMetro"}).length,1);
  assert.equal(f._aggregateStatus([old,latest],{id:"Ginza",operator:"TokyoMetro"}),"delayed");
});
check("DataFusion forwards GTFS trip scope",()=>{
  const x=f._evaluateRecord(rec("gtfs","Ginza","Suspension",{"pt:alertScope":"trip","pt:gtfsEffectCode":1}),{id:"Ginza",stations:[]});
  assert.equal(x.status,"delayed");
});
check("expired sources are not live incidents",()=>{
  assert.equal(f._pickRecords([rec("old","Ginza","Suspension",{"dct:valid":"2000-01-01T00:00:00Z"})],{id:"Ginza",operator:"TokyoMetro"}).length,0);
});
check("future resumption estimate from Japanese official text",()=>{
  const x=parse("内房線は運転を見合わせています。運転再開は２１時３０分頃を見込んでいます。");
  assert.equal(x.resume,"21:30頃");
});
check("maximum observed delay among multiple published numbers",()=>{
  const x=parse("京急線で遅れ。品川駅８分、京急蒲田駅１３分、京急川崎駅１０分程度の遅れ。");
  assert.equal(x.maxDelay,13);
});
check("clock minutes are not reported as delay minutes",()=>{
  const x=parse("18時30分現在、約10分の遅れが出ています。");
  assert.equal(x.maxDelay,10);
});
check("direction-only continuation inherits the preceding affected range",()=>{
  const x=parse("A駅〜B駅間の上り線で運転を見合わせています。下り線では遅れが出ています。");
  assert.deepEqual(x.impacts,[
    {interval:"A→B",direction:"up",effect:"suspension",phase:"current"},
    {interval:"A→B",direction:"down",effect:"delay",phase:"current"}
  ]);
});
check("Seibu ODPT loading terminates after a successful empty operator feed",()=>{
  const seibu={id:"Ikebukuro",name:"西武池袋線",operator:"Seibu",stations:["Ikebukuro","Nerima"]};
  w.ODPTClient.LINE_TO_OPERATOR.Ikebukuro="Seibu";
  w.ODPTClient.LINE_RAILWAY_CODE.Ikebukuro="Ikebukuro";
  w.ODPTClient.supports=(operator,type)=>operator==="Seibu"&&type==="trainInformation";
  w.DataLayer={getLine:id=>id==="Ikebukuro"?seibu:null,getAllLines:()=>({Ikebukuro:seibu})};
  const state=()=>f.fuseAll().lines.Ikebukuro.delayInfo;
  assert.equal(state().status,"loading","pending operator request stays loading");
  f.updateOdptData({Seibu:[]});
  const empty=state();
  assert.equal(empty.status,"no_data","successful empty response is settled");
  assert.equal(empty.source,"odpt_no_matching_line_record");
  assert.notEqual(empty.status,"normal","an empty feed cannot certify normal");
  f.updateOdptData({Seibu:[{
    "@id":"unrelated", "odpt:operator":"odpt.Operator:Seibu",
    "odpt:railway":"odpt.Railway:Seibu.Shinjuku",
    "odpt:trainInformationStatus":"odpt.TrainInformationStatus:Delay",
    "odpt:trainInformationText":"遅れが出ています。"
  }]});
  assert.equal(state().status,"no_data","other line's alert must not be inherited");
  f.updateOdptData({Seibu:null});
  assert.equal(state().status,"no_odpt","failed request must not look like a confirmed empty feed");
});
check("Seibu live operator-wide normal text is applied to both Seibu lines",()=>{
  const seibuText={"ja":"西武鉄道各線は平常通り運行しております。","en":"Seibu Line are operating on schedule."};
  const current={
    "@id":"urn:seibu:company-wide-status",
    "@type":"odpt:TrainInformation",
    "odpt:operator":"odpt.Operator:Seibu",
    "odpt:trainInformationText":seibuText,
    "dc:date":now,
    "dct:valid":new Date(Date.now()+300000).toISOString()
  };
  w.ODPTClient.LINE_TO_OPERATOR.SeibuShinjuku="Seibu";
  w.ODPTClient.LINE_RAILWAY_CODE.SeibuShinjuku="Shinjuku";
  const lines={
    Ikebukuro:{id:"Ikebukuro",name:"西武池袋線",operator:"Seibu",stations:["Ikebukuro","Nerima"]},
    SeibuShinjuku:{id:"SeibuShinjuku",name:"西武新宿線",operator:"Seibu",stations:["SeibuShinjuku","Takadanobaba"]}
  };
  w.DataLayer={getLine:id=>lines[id]||null,getAllLines:()=>lines};
  assert.equal(f._selectScopedRecords([current],lines.Ikebukuro).length,1);
  assert.equal(f._selectScopedRecords([current],lines.SeibuShinjuku).length,1);
  assert.equal(f._selectScopedRecords([current],{id:"Ginza",operator:"TokyoMetro"}).length,0);
  f.updateOdptData({Seibu:[current]});
  const fused=f.fuseAll();
  for(const id of Object.keys(lines)){
    assert.equal(fused.lines[id].delayInfo.status,"normal");
    assert.equal(fused.lines[id].delayInfo.source,"odpt");
    assert.match(fused.lines[id].delayInfo.detail,/西武鉄道各線/);
  }
  // A line-specific incident without railway scope must NOT spread to all Seibu lines.
  const ambiguous=Object.assign({},current,{"@id":"local-incident","odpt:trainInformationText":{"ja":"西武鉄道各線のうち池袋線で遅れが出ています。"}});
  assert.equal(f._selectScopedRecords([ambiguous],lines.SeibuShinjuku).length,0);
  // An expired all-lines normal announcement must not remain current.
  const expired=Object.assign({},current,{"dct:valid":"2000-01-01T00:00:00Z"});
  assert.equal(f._pickRecords([expired],lines.Ikebukuro).length,0);
});
check("JR i-Stations official Japanese structured statuses are recognized",()=>{
  assert.equal(parse("",{structuredStatus:{ja:"遅延"}}).status,"delayed");
  assert.equal(parse("",{structuredStatus:{ja:"運転見合わせ"}}).status,"suspended");
  assert.equal(parse("",{structuredStatus:{ja:"平常運転"}}).status,"normal");
  assert.equal(parse("",{structuredStatus:"Delay"}).status,"delayed");
  assert.equal(parse("",{structuredStatus:"Suspension"}).status,"suspended");
});
check("Keikyu operator-wide normal is applied only to its own lines",()=>{
  const lines={
    Keikyu:{id:"Keikyu",operator:"Keikyu",name:"京急本線",stations:["Shinagawa","Yokohama"]},
    KeikyuAirport:{id:"KeikyuAirport",operator:"Keikyu",name:"京急空港線",stations:["Keikyu-Kamata","HanedaAirport"]}
  };
  w.ODPTClient.LINE_TO_OPERATOR.Keikyu="Keikyu";
  w.ODPTClient.LINE_TO_OPERATOR.KeikyuAirport="Keikyu";
  w.ODPTClient.LINE_RAILWAY_CODE.Keikyu="Main";
  w.ODPTClient.LINE_RAILWAY_CODE.KeikyuAirport="Airport";
  w.DataLayer={getLine:id=>lines[id]||null,getAllLines:()=>lines};
  w.ODPTClient.supports=(op,type)=>op==="Keikyu"&&type==="trainInformation";
  const current={
    "@id":"official-keikyu-company-wide",
    "@type":"odpt:TrainInformation",
    "odpt:operator":"odpt.Operator:Keikyu",
    "odpt:trainInformationText":{"ja":"京急線は平常通り運転しています。"},
    "dc:date":now,"dct:valid":new Date(Date.now()+300000).toISOString()
  };
  assert.equal(f._selectScopedRecords([current],lines.Keikyu).length,1);
  assert.equal(f._selectScopedRecords([current],lines.KeikyuAirport).length,1);
  f.updateOdptData({Keikyu:[current]});
  const fused=f.fuseAll();
  for(const id of Object.keys(lines)){
    assert.equal(fused.lines[id].delayInfo.status,"normal");
    assert.equal(fused.lines[id].delayInfo.source,"odpt");
  }
  const localIncident=Object.assign({},current,{"odpt:trainInformationText":{"ja":"京急線のうち空港線で遅れが出ています。"}});
  assert.equal(f._selectScopedRecords([localIncident],lines.Keikyu).length,0);
  assert.equal(f._selectScopedRecords([localIncident],lines.KeikyuAirport).length,0);
  assert.equal(f._selectScopedRecords([Object.assign({},current,{"odpt:operator":"odpt.Operator:Seibu"})],lines.Keikyu).length,0);
});
check("official 2026 railway IDs match existing canonical Japanese line names",()=>{
  const source=fs.readFileSync(path.join(__dirname,"../data/api/odpt-unified.js"),"utf8");
  const lines=JSON.parse(fs.readFileSync(path.join(__dirname,"../data/core/railway_data.compact.json"),"utf8")).lines;
  const expected={
    Komii:["JR-East","Koumi","小海線"],
    OuMain:["JR-East","Ou","奥羽本線"],
    Yonezawa:["JR-East","Yonesaka","米坂線"],
    RikutoEast:["JR-East","RikuEast","陸羽東線"],
    RikutsuWest:["JR-East","RikuWest","陸羽西線"],
    SobuMain:["JR-East","Sobu","総武本線"],
    TohokuMain:["JR-East","Tohoku","東北本線"],
    Nikkoku:["Tobu","Kinugawa","東武鬼怒川線"],
    TokyuShinYokohama:["Tokyu","TokyuShinYokohama","東急新横浜線"]
  };
  function pairs(text){
    const o={};for(const m of text.matchAll(/"([^"]+)"\s*:\s*"([^"]+)"/g))o[m[1]]=m[2];
    return o;
  }
  const ops=pairs(source.slice(source.indexOf("var LINE_TO_OPERATOR = {"),source.indexOf("var LINE_RAILWAY_CODE = {")));
  const aliases=pairs(source.slice(source.indexOf("var LINE_RAILWAY_CODE = {"),source.indexOf("// Canonical railway identity:")));
  for(const [id,[operator,railway,name]] of Object.entries(expected)){
    assert.equal(lines[id]?.nameJa,name,id+" canonical identity");
    assert.equal(ops[id],operator,id+" official operator");
    assert.equal(aliases[id]||id,railway,id+" official railway");
  }
});
check("future-dated JR engineering suspension is a notice, not a live stoppage",()=>{
  const date=new Date(Date.now()+8*86400000+9*3600000);
  const day=date.getUTCFullYear()+"年"+(date.getUTCMonth()+1)+"月"+date.getUTCDate()+"日";
  const msg="八高線は、保守工事等のため、"+day+
    "１１時００分頃から１５時００分頃まで、小川町〜児玉駅間で運転を見合わせます。";
  const x=parse(msg,{structuredStatus:{ja:"運転見合わせ"}});
  assert.equal(x.status,"notice");
  assert.ok(x.events.length>0&&x.events.every(e=>e.phase==="planned"));
  assert.ok(x.evidence.some(e=>e.type==="OFFICIAL_PLANNED_NOTICE_NOT_LIVE_DISRUPTION"));
});
check("forecast risk and maintenance timetable are not present-tense delays",()=>{
  assert.equal(parse("釜石線は、強風の影響で、終日列車に遅れや運休が発生する可能性があります。").status,"notice");
  assert.equal(parse("設備メンテナンスのため、２０２７年３月まで日中時間帯の列車に区間運休が発生します。").status,"notice");
});
check("outage continuing until a future date is still current",()=>{
  const date=new Date(Date.now()+8*86400000+9*3600000);
  const day=(date.getUTCMonth()+1)+"月"+date.getUTCDate()+"日";
  assert.equal(parse("小海線は落石の影響により、"+day+"まで運転を見合わせます。").status,"suspended");
  assert.equal(parse("本日終日運転を見合わせます。").status,"suspended");
  assert.equal(parse("現在、運転を見合わせています。明日の運転再開を見込んでいます。").status,"suspended");
});
check("东武降雪预警快照不能标为实时延误",()=>{
  const body="12月20日～21日にかけて降雪予報が出ています。 降雪のため列車に遅れや見合わせが発生する場合があります。運行情報にご注意ください。 また、目的地まで通常より大幅に時間を要する場合がありますので、時間に余裕をもってお出掛けください。";
  for(const status of [undefined,"Delay","Suspension",{ja:"遅延",en:"Delay"}]){
    const r=parse(body,{structuredStatus:status});
    assert.equal(r.status,"notice");assert.equal(r.symbol,"!");
    assert.equal(r.maxDelay,null);
    assert.ok(r.events.length&&r.events.every(e=>e.phase==="planned"));
  }
  const notice=ev.classifyNotice({text:body});
  assert.equal(notice.subject,"weather");assert.equal(notice.phase,"planned");
});
check("预警条件谓语不因当前时间、今日或终日而成为事实",()=>{
  for(const body of [
    "現在、列車に遅れが発生する場合があります。",
    "本日、運転を見合わせる場合がございます。",
    "終日、列車に運休が発生するおそれがあります。",
    "列車に遅延が生じる恐れがあり、ご注意ください。",
    "列車に遅れが発生するかもしれません。"
  ]) assert.equal(parse(body,{structuredStatus:"Delay"}).status,"notice",body);
  assert.equal(parse("5分以上の遅れが発生した場合には運行情報をお知らせします。").status,"unknown");
});
check("真实延误或停运不被同一公告中的条件性预警覆盖",()=>{
  for(const body of [
    "現在、一部列車に遅れが出ています。今後、運休が発生する場合があります。",
    "列車に遅れが出ており、今後運休が発生する場合があります。"
  ]){
    const r=parse(body);
    assert.equal(r.status,"delayed");assert.ok(r.currentDelayReported);
    assert.ok(r.events.some(e=>e.phase==="planned"));
    assert.ok(r.events.some(e=>e.phase==="current"&&e.effect==="delay"));
  }
  assert.equal(parse("現在、運転を見合わせています。今後も遅れが出る場合があります。").status,"suspended");
  const r=parse("一部列車が運休しています。今後３０分の遅れが発生する場合があります。");
  assert.equal(r.status,"delayed");assert.equal(r.maxDelay,null);assert.equal(r.currentDelayReported,false);
});
check("独立的实际延误分钟、信号和停运布尔值仍拥有权威",()=>{
  const body="列車に遅れが発生する場合があります。";
  assert.equal(parse(body,{delay:true}).status,"delayed");
  assert.equal(parse(body,{delay:true,delayMinutes:0}).status,"delayed");
  const measured=parse(body,{delayMinutes:8,structuredStatus:"Suspension"});
  assert.equal(measured.status,"delayed");assert.equal(measured.maxDelay,8);
  assert.equal(parse(body,{suspension:true}).status,"suspended");
  assert.equal(parse(body,{signalStatus:"normal"}).status,"normal");
});
check("吾妻线复驶后仍有延误，原阶段不等于当前停运",()=>{
  const r=parse("吾妻線は、岩島〜矢倉駅間での倒竹の影響で、長野原草津口〜中之条駅間の上下線で運転を見合わせていましたが、１０時０２分頃に運転を再開し遅れがでています。");
  assert.equal(r.status,"delayed");
  for(const [phase,effect] of [["historical","suspension"],["resolved","resumed"],["current","delay"]])
    assert.ok(r.events.some(e=>e.phase===phase&&e.effect===effect));
});
check("冬季时刻变更与不停站不是本线实时停运",()=>{
  for(const body of [
    "奥羽本線は、冬期間の安定的な列車運行を確保するため、２０２７年１月４日（月）から２月２８日（日）まで新庄駅発１９時１７分（真室川行き）の列車時刻を変更して運転します。",
    "奥羽本線（山形線）は、大雪対策のため、２０２６年１２月１日（火）〜２０２７年３月２６日（金）、全列車が板谷駅を通過します。"
  ]){
    const r=parse(body);assert.equal(r.status,"notice");assert.equal(r.symbol,"!");
    assert.ok(r.events.some(e=>e.phase==="planned"&&e.effect==="service_change"));
  }
});
check("融合层不得用原始官方延误标题覆盖预警分类",()=>{
  const line={id:"Ginza",name:"銀座線",operator:"TokyoMetro",stations:[]};
  w.DataLayer={getLine:()=>line,getAllLines:()=>({Ginza:line})};
  w.ODPTClient.supports=(op,type)=>op==="TokyoMetro"&&type==="trainInformation";
  const forecast=rec("snow","Ginza",{ja:"遅延",en:"Delay"},{"odpt:trainInformationText":{ja:"降雪のため列車に遅れが発生する場合があります。",en:"Delays may occur due to snow."}});
  const actual=rec("actual","Ginza",{ja:"遅延",en:"Delay"},{"odpt:trainInformationText":{ja:"遅れが出ています。",en:"Trains are delayed."}});
  const fused=rows=>{f.updateOdptData({TokyoMetro:rows});return f.fuseAll().lines.Ginza.delayInfo;};
  let r=fused([forecast]);assert.equal(r.status,"notice");assert.equal(r.officialStatusTranslations,undefined);
  assert.ok(r.detail.includes("場合があります"));assert.equal(r.symbol,"!");
  r=fused([actual]);assert.equal(r.status,"delayed");assert.equal(r.officialStatusTranslations.en,"Delay");
  r=fused([forecast,actual]);assert.equal(r.status,"delayed");assert.equal(r.recordsCount,2);
  assert.ok(r.events.some(e=>e.phase==="planned"));assert.ok(r.events.some(e=>e.phase==="current"));
});
console.log("PASS",n,"offline runinfo regression checks");
