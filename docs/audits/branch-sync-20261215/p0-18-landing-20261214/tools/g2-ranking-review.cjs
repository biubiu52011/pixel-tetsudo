'use strict';
const fs=require('node:fs');
function replace(path,pairs){
 let s=fs.readFileSync(path,'utf8');
 for(const [a,b] of pairs){if(s.split(a).length!==2)throw Error('anchor mismatch '+path+': '+a.slice(0,90));s=s.replace(a,b);}
 fs.writeFileSync(path,s);
}
replace('js/route-timetable.js',[
 ["  function enrichSegments(segments, options) {","  // Ranking-only penalty; never convert the published departure bound into an arrival clock.\n  var ARRIVAL_REFERENCE_PENALTY_MIN=10;\n  function enrichSegments(segments, options) {"],
 ["        var lastA=a.hits[rides.length-1],lastB=b.hits[rides.length-1];\n        if(lastA&&lastB&&lastA.arrivalClockConfirmed!==lastB.arrivalClockConfirmed)\n          return lastA.arrivalClockConfirmed?-1:1;\n",""],
 ["      function tie(a,b){","      function arrivalPenalty(state){\n        var last=state.hits[rides.length-1];\n        return last&&last.arrivalClockConfirmed!==true?ARRIVAL_REFERENCE_PENALTY_MIN:0;\n      }\n      function tie(a,b){"],
 ["              tie(candidate,best)||candidate.changes-best.changes)<0)best=candidate;","              arrivalPenalty(candidate)-arrivalPenalty(best)||tie(candidate,best)||candidate.changes-best.changes)<0)best=candidate;"],
 ["        return quality(a,b)||((reverse?b.cursor-a.cursor:a.cursor-b.cursor)+(mode==='combo'?(a.changes-b.changes)*8+a.premium-b.premium:0))||","        return quality(a,b)||((reverse?b.cursor-a.cursor:a.cursor-b.cursor)+arrivalPenalty(a)-arrivalPenalty(b)+(mode==='combo'?(a.changes-b.changes)*8+a.premium-b.premium:0))||"],
 ["arrivalMinute:arrivalConfirmed?arrivalMinute:null,arrivalClockConfirmed:arrivalConfirmed","arrivalMinute:arrivalConfirmed?arrivalMinute:null,arrivalBoundMinute:arrivalMinute,arrivalClockPenaltyMin:arrivalConfirmed?0:ARRIVAL_REFERENCE_PENALTY_MIN,arrivalClockConfirmed:arrivalConfirmed"],
 ["    getIndexStats:function(){","    ARRIVAL_REFERENCE_PENALTY_MIN:ARRIVAL_REFERENCE_PENALTY_MIN,\n    getIndexStats:function(){"]
]);
replace('js/search-ui.js',[
 ["    var n=schedule[role+'Minute'];","    var n=schedule[role+'Minute'];\n    // The destination departure clock is only a conservative ranking bound.\n    if(role==='arrival'&&!Number.isFinite(n)&&Number.isFinite(schedule.arrivalBoundMinute))n=schedule.arrivalBoundMinute;"],
 ["      return (s.serviceDateVerified===true?3:1)+(s.arrivalClockConfirmed===true?1:0);","      return s.serviceDateVerified===true?2:1;"],
 ["        var delta=(arrive?bc-ac:ac-bc)+(mode==='combo'?recommendationCost(a)-recommendationCost(b):0);","        var penalty=function(s){return s.arrivalClockConfirmed!==true&&Number.isFinite(s.arrivalBoundMinute)?(Number.isFinite(s.arrivalClockPenaltyMin)?s.arrivalClockPenaltyMin:10):0;};\n        var delta=(arrive?bc-ac:ac-bc)+penalty(aa)-penalty(bb)+(mode==='combo'?recommendationCost(a)-recommendationCost(b):0);"],
 ["      if(Number.isFinite(aa.durationMin)&&Number.isFinite(bb.durationMin)&&aa.durationMin!==bb.durationMin)","      if(aa.arrivalClockConfirmed!==bb.arrivalClockConfirmed)return aa.arrivalClockConfirmed===true?-1:1;\n      if(Number.isFinite(aa.durationMin)&&Number.isFinite(bb.durationMin)&&aa.durationMin!==bb.durationMin)"]
]);
fs.appendFileSync('tests/route-search-source-evidence.test.cjs',`
test('an independent arrival clock cannot force a five-hour later reference journey',async()=>{
 const early=row([dep('O','18:30'),dep('D','18:55')],{'odpt:trainNumber':'E'});
 const late=row([dep('O','23:51'),arr('D','24:39')],{'odpt:trainNumber':'L'});
 const q={...options,time:'18:23'};
 for(const routeMode of ['duration','combo','transfers']){
  const p=await route(()=>Promise.resolve([late,early])).enrichSegments([seg],{...q,routeMode});
  assert.equal(p.departure,'18:30');assert.equal(p.arrival,null);
  assert.equal(p.arrivalMinute,null);assert.equal(p.arrivalBoundMinute,1135);
  assert.equal(p.durationMin,null);assert.equal(p.serviceDateVerified,false);
 }
});
test('arrival-bound ordering uses a bounded preference, preserving exact clocks and verified dates',()=>{
 const window={};vm.runInNewContext(fs.readFileSync('js/search-ui.js','utf8'),{window,document:{readyState:'loading',addEventListener(){}},Date});
 const cmp=window.SearchUI.compareJourneys;
 const make=(dep,arr,bound,dateVerified=false)=>({route:{durationMin:30,routeSegments:[]},schedule:{complete:true,serviceDate:'2026-12-07',serviceDateVerified:dateVerified,departureMinute:dep,arrivalMinute:arr,arrivalBoundMinute:bound,arrivalClockConfirmed:arr!==null,arrivalClockPenaltyMin:arr===null?10:0}});
 const early=make(1110,null,1135),late=make(1431,1479,1479);
 assert.ok(cmp(early,late,'duration',false)<0);
 assert.ok(cmp(early,late,'combo',false)<0);
 assert.ok(cmp(make(1115,1140,1140),early,'duration',false)<0);
 assert.ok(cmp(make(1431,1479,1479,true),early,'duration',false)<0);
});
test('arrive-by uses conservative clock bounds without inventing actual arrival',async()=>{
 const early=row([dep('O','12:05'),arr('D','12:20')]);
 const later=row([dep('O','13:30'),dep('D','13:50')],{'odpt:trainNumber':'L'});
 const p=await route(()=>Promise.resolve([early,later])).enrichSegments([seg],{...options,mode:'arrive',time:'14:00'});
 assert.equal(p.departure,'13:30');assert.equal(p.arrival,null);
 assert.equal(p.arrivalMinute,null);assert.equal(p.arrivalBoundMinute,830);
});
`);
