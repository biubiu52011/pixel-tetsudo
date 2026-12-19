'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function setup(rows={}){
 const lines={Odakyu:{operator:'Odakyu',stations:['O','D'],durations:[20]},TokaidoShinkansen:{operator:'JR-Central',stations:['O','D'],durations:[5]},Keio:{operator:'Keio',stations:['O','J','D'],durations:[12,12]}};
 const stations={O:[35.7,139.7],J:[35.701,139.7],D:[35.702,139.7]}, order={};
 for(const [id,l] of Object.entries(lines))order[id]=Object.fromEntries(l.stations.map((v,i)=>[v,i]));
 const window={STATION_COORDS:stations,LINE_STATION_ORDER:order,RuntimeConfig:{PUBLISHED_JP_HOLIDAYS:{'2026':[]}},
  RailwayDB:{getAllLines:()=>lines,getLine:id=>lines[id],getData:()=>({stations}),getLineDurations:()=>[]},
  ODPTClient:{getCachedTrainRuns:async id=>rows[id]||[]}};
 const ctx=vm.createContext({window,Date,console,document:{readyState:'loading',addEventListener(){}}});
 for(const path of ['js/route-search.js','js/route-timetable.js','js/search-ui.js'])vm.runInContext(fs.readFileSync(path,'utf8'),ctx);
 return window;
}
const ride=lineId=>({type:'ride',lineId,fromStation:'O',toStation:'D'});
const hit=trainType=>({trainType,dateVerified:true});
test('secondary switches are independent and free express survives',()=>{
 const {RouteSearch:r}=setup();
 const noPaid={allowPaidTrains:false};
 assert.equal(r.trainAllowed(ride('Odakyu'),hit('odpt.TrainType:Odakyu.LimitedExpress'),noPaid),false);
 assert.equal(r.trainAllowed(ride('Keio'),hit('odpt.TrainType:Keio.LimitedExpress'),noPaid),true);
 assert.equal(r.trainAllowed(ride('Odakyu'),hit('odpt.TrainType:Odakyu.RapidExpress'),noPaid),true);
 assert.equal(r.trainAllowed(ride('Odakyu'),{},noPaid),false);
 assert.equal(r.segmentAllowed(ride('TokaidoShinkansen'),noPaid),true);
 assert.equal(r.segmentAllowed(ride('TokaidoShinkansen'),{allowShinkansen:false}),false);
 assert.ok(r.findRouteCandidates('O','D','fare',8,{allowShinkansen:false}).every(v=>v.routeSegments.every(s=>s.lineId!=='TokaidoShinkansen')));
 assert.equal(r.findRoute('O','D','duration',null,{allowShinkansen:false}).routeSegments[0].lineId,'Odakyu');
});
test('IC/cash fare ranking does not treat partial or absent fare as zero',()=>{
 const {SearchUI:u}=setup();
 const entry=(ic,cash,complete=true)=>({route:{routeSegments:[ride('Keio')]},schedule:{complete:true,serviceDateVerified:true},_publishedFare:{complete,ic,cash}});
 const a=entry(200,230),b=entry(210,220),partial=entry(1,1,false),unknown=entry(null,null,false);
 assert.ok(u.compareJourneys(a,b,'fare',false,{fareType:'ic'})<0);
 assert.ok(u.compareJourneys(a,b,'fare',false,{fareType:'cash'})>0);
 assert.ok(u.compareJourneys(a,partial,'fare',false)<0);
 assert.ok(u.compareJourneys(a,unknown,'fare',false)<0);
 assert.equal(u.setSearchConditions('fare',{allowShinkansen:false}).conditions.allowShinkansen,false);
});
test('short transfer keeps published minimum and long preference adds buffer',()=>{
 const {RouteTimetable:t}=setup();
 assert.equal(t.getTransferBuffer({walkingDuration:5},{transferTime:'short'}),5);
 assert.equal(t.getTransferBuffer({walkingDuration:5},{transferTime:'long'}),8);
 assert.equal(t.getTransferBuffer({},{transferTime:'short'}),2);
 assert.equal(t.getTransferBuffer({}),3);
});
test('paid-train restriction applies before timetable selection on shared tracks',async()=>{
 const row=(type,dep,arr)=>({'odpt:trainNumber':type,'odpt:trainType':'odpt.TrainType:Odakyu.'+type,
  'odpt:calendar':'odpt.Calendar:Weekday',_serviceDate:'2026-12-07',_timetableDateVerified:true,
  'odpt:trainTimetableObject':[{'odpt:departureStation':'O','odpt:departureTime':dep},{'odpt:arrivalStation':'D','odpt:arrivalTime':arr}]});
 const {RouteTimetable:t}=setup({Odakyu:[row('LimitedExpress','12:01','12:10'),row('RapidExpress','12:03','12:25')]});
 const options={mode:'depart',date:'2026-12-07',time:'12:00',routeMode:'duration'};
 assert.equal((await t.enrichSegments([ride('Odakyu')],options)).arrival,'12:10');
 const result=await t.enrichSegments([ride('Odakyu')],{...options,conditions:{allowPaidTrains:false}});
 assert.equal(result.complete,true);assert.equal(result.arrival,'12:25');
});

test('ordinary route-only candidates remain available without a schedule notice panel',async()=>{
 const w=setup(),u=w.SearchUI;
 const a={path:['O','D'],routeSegments:[ride('Odakyu')]},b={path:['O','D'],routeSegments:[ride('Keio')]};
 w.RouteSearch.findRouteCandidates=()=>[a,b];w.RouteSearch.findDirectServiceCandidates=()=>[];
 w.RouteSearch.expandThroughServiceCandidates=()=>[];
 const renders=[];
 u.resultsDiv={};u._renderGeneration=1;u.currentMode='combo';
 u.renderRouteOptionList=entries=>renders.push(entries);
 w.RouteTimetable.enrichSegments=async segs=>({complete:segs[0].lineId==='Keio',serviceDateVerified:segs[0].lineId==='Keio',arrivalClockConfirmed:segs[0].lineId==='Keio'});
 const opt={routeMode:'combo',mode:'depart'};
 const result=await u.loadRouteOptions([a,b],x=>x,opt,1);
 assert.equal(result.length,2);assert.equal(result[0].route,b);assert.equal(result[1].route,a);
 w.RouteTimetable.enrichSegments=async()=>({complete:false});
 const fallback=await u.loadRouteOptions([a,b],x=>x,opt,1);
 assert.equal(fallback.length,2);assert.equal(renders.at(-1).length,2);
 assert.equal(fs.readFileSync('js/search-ui.js','utf8').includes('journey-schedule'),false);
});

test('compact search conditions share one state and expose all four primary modes',()=>{
 const u=setup().SearchUI;
 const element=()=>({value:'',checked:false,hidden:true,classList:{toggle(name,on){this[name]=on;}}});
 u.priorityInput=element();u.detailsToggle=element();u.detailsChanged=element();
 u.conditionControls={shinkansen:element(),paid:element(),fare:element(),transfer:element()};
 u.setSearchConditions('fare',{allowShinkansen:false,allowPaidTrains:false,fareType:'cash',transferTime:'long'});
 assert.equal(u.priorityInput.value,'fare');assert.equal(u.conditionControls.shinkansen.checked,false);
 assert.equal(u.conditionControls.paid.checked,false);assert.equal(u.conditionControls.fare.value,'cash');
 assert.equal(u.conditionControls.transfer.value,'long');assert.equal(u.detailsChanged.hidden,false);
 u.setSearchConditions('fare',{});assert.equal(u.priorityInput.value,'fare');assert.equal(u.detailsChanged.hidden,true);
 const html=fs.readFileSync('pages/home.html','utf8'),script=fs.readFileSync('js/search-ui.js','utf8');
 assert.match(html,/id="searchPriority"[\s\S]*?<option value="fare"/);
 assert.match(html,/id="searchDetails" class="search-details-panel" hidden/);
 assert.match(html,/id="searchDetailsToggle"[\s\S]*?<path d="M4 5h16l-6\.5 7\.5v5L10\.5 19v-6\.5L4 5z"\/>/);
 assert.doesNotMatch(html,/M4 6h16M4 12h16M4 18h16/);
 assert.doesNotMatch(html,/id="searchTimeGroupLabel"/);
 assert.doesNotMatch(script,/class="journey-mode-label"/);
});

test('four condition selectors use the same custom listbox and retain canonical values',()=>{
 const script=fs.readFileSync('js/search-ui.js','utf8'),css=fs.readFileSync('css/home-mobile.css','utf8');
 assert.match(script,/ids=\['searchTimeMode','searchPriority','searchFareType','searchTransferTime'\]/);
 assert.match(script,/setAttribute\('aria-haspopup','listbox'\)/);
 assert.match(script,/setAttribute\('role','option'\)/);
 assert.match(script,/select\.dispatchEvent\(new Event\('change',\{bubbles:true\}\)\)/);
 assert.match(script,/select\.hidden=true;select\.tabIndex=-1/);
 assert.match(script,/ArrowDown:[\s\S]*?ArrowUp:[\s\S]*?Home:0,End:buttons\.length-1/);
 assert.match(script,/this\._refreshConditionMenus\(\)/);
 assert.match(css,/\.condition-select-row select\[hidden\] \{display:none!important;\}/);
 assert.match(css,/\.condition-menu-option\[aria-selected="true"\]/);
});
