/**
 * Pixel Tetsudo - 搜索 UI 模块（已优化）
 */
(function() {
  'use strict';

  // One ranking contract for the normal list and legacy retry.
  function actualTransfers(entry) {
    var connections=entry.schedule&&entry.schedule.connections||{};
    return (entry.route.routeSegments||[]).filter(function(seg,i){
      return seg.type==='transfer'&&!seg.endpointWalk&&!(connections[i]&&connections[i].through===true);
    }).length;
  }
  function datedMinute(schedule,role){
    var n=schedule[role+'Minute'];
    // The destination departure clock is only a conservative ranking bound.
    if(role==='arrival'&&!Number.isFinite(n)&&Number.isFinite(schedule.arrivalBoundMinute))n=schedule.arrivalBoundMinute;
    var day=Date.parse(schedule.serviceDate+'T00:00:00Z');
    return Number.isFinite(n)&&Number.isFinite(day)?day/60000+n:null;
  }
  // Generalized cost is separate from the published journey clock.
  function recommendationCost(entry){
    var schedule=entry.schedule||{}, segments=entry.route.routeSegments||[];
    var extra=actualTransfers(entry)*8, api=window.RouteSearch;
    segments.forEach(function(seg,i){
      var c=(schedule.connections||{})[i];
      if(seg.type==='transfer'&&!(c&&c.through)){
        // Actual arrival already includes walk/wait once. Add only the
        // additional disutility; unknown durations are not invented.
        var walk=c?c.walk:seg.walkingDuration;
        if(Number.isFinite(walk)&&walk>0)extra+=walk;
        if(c&&Number.isFinite(c.wait)&&c.wait>0)extra+=c.wait*0.5;
      }
    });
    if(Number.isFinite(schedule.initialWait)&&schedule.initialWait>0)extra+=schedule.initialWait*0.5;
    var paid=0;
    segments.forEach(function(seg,i){
      if(api&&api.premiumRide&&api.premiumRide(seg,(schedule.times||{})[i])&&
        !(schedule.connections&&schedule.connections[i-1]&&schedule.connections[i-1].through))paid++;
    });
    // Only published supplements are monetary evidence; unknown premium
    // fares get a modest policy cost, never a fabricated yen amount.
    var f=entry._publishedFare;
    var supplement=f&&Array.isArray(f.items)?f.items.reduce(function(n,x){
      return n+(Number.isFinite(x.supplement)&&x.supplement>0?x.supplement:0);
    },0):0;
    extra+=Math.max(paid*12,supplement/100);
    return extra+(entry._detourCost||0);
  }
  function annotateRecommendationCosts(entries){
    var api=window.RouteSearch, fare=window.FareEstimator;
    var eligible=entries.filter(function(e){return e.schedule&&e.schedule.complete&&
      e.schedule.serviceDateVerified===true&&e.schedule.arrivalClockConfirmed===true;});
    eligible.forEach(function(e){
      e._geometry=api&&api.routeGeometry?api.routeGeometry(e.route):null;
      try { e._publishedFare=fare&&fare.publishedFare?fare.publishedFare(e.route.routeSegments,e.schedule):null; }
      catch(fareError) { e._publishedFare=null; console.warn('[SearchUI] fare ranking failed',fareError); }
    });
    var lengths=eligible.filter(function(e){return e._geometry&&!e._geometry.repeated;}).map(function(e){return e._geometry.km;});
    var shortest=lengths.length?Math.min.apply(null,lengths):null;
    eligible.forEach(function(e){
      var g=e._geometry;
      e._detourCost=0;
      if(!g)return;
      if(g.repeated)e._detourCost+=8;
      if(shortest&&g.km>shortest*1.4&&g.km-shortest>=5)
        e._detourCost+=Math.min(15,5+(g.km-shortest)*0.25);
    });
  }
  function fareAmount(entry,conditions){
    var f=entry._publishedFare, kind=conditions&&conditions.fareType==='cash'?'cash':'ic';
    return f&&f.complete===true&&!f.standaloneReference&&Number.isFinite(f[kind])&&f[kind]>=0?f[kind]:null;
  }
  function annotateFares(entries){
    entries.forEach(function(e){
      try { e._publishedFare=window.FareEstimator?.publishedFare(e.route.routeSegments,e.schedule)||null; }
      catch(err){e._publishedFare=null;}
    });
  }
  function compareJourneys(a,b,mode,arrive,conditions){
    var aa=a.schedule||{},bb=b.schedule||{};
    function tier(s){
      if(!s.complete)return 0;
      return s.serviceDateVerified===true?2:1;
    }
    var aq=tier(aa),bq=tier(bb);
    if(aq!==bq)return bq-aq;
    if(mode==='fare'){
      var af=fareAmount(a,conditions),bf=fareAmount(b,conditions);
      if(af!==null&&bf!==null&&af!==bf)return af-bf;
      if((af===null)!==(bf===null))return af===null?1:-1;
    }
    var at=actualTransfers(a),bt=actualTransfers(b);
    if(mode==='transfers'&&at!==bt)return at-bt;
    if(aq){
      var ac=datedMinute(aa,arrive?'departure':'arrival'),bc=datedMinute(bb,arrive?'departure':'arrival');
      if(ac!==null&&bc!==null){
        var penalty=function(s){return s.arrivalClockConfirmed!==true&&Number.isFinite(s.arrivalBoundMinute)?(Number.isFinite(s.arrivalClockPenaltyMin)?s.arrivalClockPenaltyMin:10):0;};
        var delta=(arrive?bc-ac:ac-bc)+penalty(aa)-penalty(bb)+(mode==='combo'?recommendationCost(a)-recommendationCost(b):0);
        if(delta)return delta;
      }else if(ac!==null||bc!==null)return ac!==null?-1:1;
      if(aa.arrivalClockConfirmed!==bb.arrivalClockConfirmed)return aa.arrivalClockConfirmed===true?-1:1;
      if(Number.isFinite(aa.durationMin)&&Number.isFinite(bb.durationMin)&&aa.durationMin!==bb.durationMin)
        return aa.durationMin-bb.durationMin;
    }else{
      var ad=Number(a.route.durationMin),bd=Number(b.route.durationMin);
      if(Number.isFinite(ad)&&Number.isFinite(bd)&&ad!==bd)return ad-bd;
    }
    return at-bt||(a._originalRank||0)-(b._originalRank||0);
  }

  function destinationLabel(hit,lang,t) {
    if(!hit||hit.dateVerified!==true)return '';
    var parts=[];
    var loopKey={InnerLoop:'search.loop_inner',OuterLoop:'search.loop_outer'}[hit.publishedLoopDirection];
    if(loopKey)parts.push(t(loopKey));
    var db=window.RailwayDB;
    if(hit.publishedDestination&&db&&db.resolveStationName){
      var name=db.resolveStationName(hit.publishedDestination,lang);
      if(name)parts.push(t('search.destination').replace('{s}',name));
    }
    return parts.join(' · ');
  }

  // Route heading is not a train destination. Use only the first proven
  // boarding-path edge, never an inferred terminal or a reference train.
  function routeDirectionLabel(seg,lang,t) {
    var db=window.RailwayDB;
    if(!seg||seg.type!=='ride'||!db||!db.getLine||!db.resolveStationName)return '';
    var line=db.getLine(seg.lineId), seq=line&&line.stations;
    if(!Array.isArray(seq))return '';
    var path=Array.isArray(seg.serviceLegs)&&seg.serviceLegs.length&&
      seg.serviceLegs[0].lineId===seg.lineId?seg.serviceLegs[0].stations:
      (seg.platformPath||seg.stationPath);
    var from=seg.fromStation, next=null;
    if(Array.isArray(path)&&path.length>1&&path[0]===from){
      // The route engine supplied an explicit ordered service path.
      next=path[1];
    }else{
      if(seg.lineId==='Yamanote'||seg.lineId==='Oedo'||line.serviceCircular||
         line.isDoubleColumnLoop||line.isSixShapedLoop)return '';
      var i=seq.indexOf(from), j=seq.indexOf(seg.toStation), d=seg.direction;
      if(i<0||j<0||seq.lastIndexOf(from)!==i||seq.lastIndexOf(seg.toStation)!==j||
         (d!==1&&d!==-1)||Math.sign(j-i)!==d)return '';
      next=seq[i+d];
    }
    if(!next||next===from||!seq.includes(from)||!seq.includes(next)||
       (Array.isArray(line.topologyBreaks)&&line.topologyBreaks.some(function(e){
         return (e.from===from&&e.to===next)||(e.from===next&&e.to===from);
       })))return '';
    var name=db.resolveStationName(next,lang);
    return name?t('search.direction').replace('{s}',name):'';
  }

  function segmentDirectionLabel(seg,hit,lang,t) {
    return destinationLabel(hit,lang,t)||routeDirectionLabel(seg,lang,t);
  }

  // Suppress a ride's platform only when the adjacent visible interchange
  // card actually contains the identical, confirmed single number.
  function suppressDuplicatePlatform(view,segments,idx,connection,role,number) {
    var seg=segments[idx];
    if(!seg||seg.type!=='transfer'||seg.endpointWalk||!connection||connection.through||!number)return;
    var card=view.querySelector('[data-tx-idx="'+idx+'"]');
    var group=card&&card.querySelector('.journey-platform-change');
    var value=group&&group.querySelector('[data-platform-value="'+role+'"]');
    if(!group||group.hidden||!value||value.textContent!==String(number))return;
    var ride=segments[role==='arrival'?idx-1:idx+1];
    if(!ride||ride.type!=='ride')return;
    var selector=role==='arrival'?'data-seg-arr-platform':'data-seg-meta';
    var duplicate=view.querySelector('['+selector+'="'+(role==='arrival'?idx-1:idx+1)+'"]');
    if(duplicate)duplicate.hidden=true;
  }

  // 仅消费已解析的站台状态，不由空值或文字反推编号。
  function platformLabel(value,status,t,full) {
    if(status==='unnumbered') return t('search_result.platform_unnumbered');
    if((status==null||status==='numbered') && /^[0-9]+$/.test(String(value)))
      return full?t('search.platform').replace('{p}',String(value)):String(value);
    return null;
  }
  const SearchUI = {
    destinationLabel: destinationLabel,
    segmentDirectionLabel: segmentDirectionLabel,
    suppressDuplicatePlatform: suppressDuplicatePlatform,
    compareJourneys: compareJourneys,
    // Shared state for compact route search controls.
    setSearchConditions: function(primary,secondary){
      this.currentMode=['combo','duration','fare','transfers'].includes(primary)?primary:'combo';
      this.secondaryConditions=window.RouteSearch.normalizeConditions(secondary);
      this._syncConditionControls();
      return {routeMode:this.currentMode,conditions:{...this.secondaryConditions}};
    },
    _syncConditionControls: function(){
      var c=this.secondaryConditions;
      if(this.priorityInput)this.priorityInput.value=this.currentMode||'combo';
      if(!this.conditionControls||!c)return;
      var fields=this.conditionControls;
      fields.shinkansen.checked=c.allowShinkansen;
      fields.paid.checked=c.allowPaidTrains;
      fields.fare.value=c.fareType;
      fields.transfer.value=c.transferTime;
      var changed=!c.allowShinkansen||!c.allowPaidTrains||c.fareType!=='ic'||c.transferTime!=='normal';
      this.detailsToggle.classList.toggle('conditions-changed',changed);
      if(this.detailsChanged)this.detailsChanged.hidden=!changed;
      this._refreshConditionMenus();
    },
    // Native selects remain the canonical values and fallback; the visible UI
    // is a site-styled, keyboard-operable listbox, not a system picker.
    _refreshConditionMenus: function(){
      (this.conditionMenus||[]).forEach(menu=>menu.refresh());
    },
    _initConditionMenus: function(){
      var ids=['searchTimeMode','searchPriority','searchFareType','searchTransferTime'];
      var menus=this.conditionMenus=[];
      var make=(tag,cls)=>{var el=document.createElement(tag);el.className=cls;return el;};
      ids.forEach(id=>{
        var select=document.getElementById(id);
        if(!select||!select.options||!select.options.length||select.hidden)return;
        var old=select.parentElement;
        var label=old.querySelector('span[data-i18n]');
        if(!label)return;
        // Avoid nesting an interactive button inside a native label.
        var row=make('div',old.className+' condition-select-row');
        old.replaceWith(row);
        while(old.firstChild)row.appendChild(old.firstChild);
        label.id=id+'-label';
        var wrap=make('div','condition-menu');
        var trigger=make('button','condition-menu-trigger');
        trigger.type='button';
        var caption=make('span','condition-menu-caption');caption.id=id+'-caption';
        var arrow=make('span','condition-menu-chevron');arrow.setAttribute('aria-hidden','true');
        trigger.append(caption,arrow);
        trigger.setAttribute('aria-labelledby',label.id+' '+caption.id);
        trigger.setAttribute('aria-haspopup','listbox');
        trigger.setAttribute('aria-expanded','false');
        var list=make('div','condition-menu-list');
        list.id=id+'-list';list.hidden=true;list.setAttribute('role','listbox');
        list.setAttribute('aria-labelledby',label.id);
        trigger.setAttribute('aria-controls',list.id);
        var options=Array.from(select.options),buttons=[];
        var textFor=opt=>{var key=opt.getAttribute('data-i18n');return key&&window.t?window.t(key):opt.textContent.trim();};
        var refresh=()=>{
          caption.textContent=textFor(options.find(opt=>opt.value===select.value)||options[0]);
          buttons.forEach((button,i)=>{
            button.firstChild.textContent=textFor(options[i]);
            button.setAttribute('aria-selected',String(options[i].value===select.value));
          });
        };
        var close=(focus)=>{list.hidden=true;trigger.setAttribute('aria-expanded','false');wrap.classList.remove('is-open');if(focus)trigger.focus();};
        var open=()=>{
          menus.forEach(menu=>menu.close(false));
          refresh();list.hidden=false;wrap.classList.add('is-open');trigger.setAttribute('aria-expanded','true');
          (buttons[options.findIndex(opt=>opt.value===select.value)]||buttons[0]).focus();
        };
        var choose=i=>{
          if(select.value!==options[i].value){
            select.value=options[i].value;
            select.dispatchEvent(new Event('change',{bubbles:true}));
          }
          refresh();close(true);
        };
        options.forEach((opt,i)=>{
          var b=make('button','condition-menu-option');b.type='button';b.tabIndex=-1;
          b.setAttribute('role','option');
          var name=make('span','condition-menu-option-label'),check=make('span','condition-menu-check');
          check.textContent='✓';check.setAttribute('aria-hidden','true');b.append(name,check);
          b.addEventListener('click',()=>choose(i));
          b.addEventListener('keydown',e=>{
            var next={ArrowDown:(i+1)%buttons.length,ArrowUp:(i+buttons.length-1)%buttons.length,Home:0,End:buttons.length-1}[e.key];
            if(next!==undefined){e.preventDefault();buttons[next].focus();}
            else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close(true);}
            else if(e.key==='Tab'){close(true);}
          });
          buttons.push(b);list.appendChild(b);
        });
        trigger.addEventListener('click',()=>list.hidden?open():close(true));
        trigger.addEventListener('keydown',e=>{
          if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();open();}
          else if(e.key==='Escape'&&!list.hidden){e.preventDefault();e.stopPropagation();close(true);}
        });
        select.addEventListener('change',refresh);
        wrap.append(trigger,list);row.appendChild(wrap);
        select.hidden=true;select.tabIndex=-1;
        menus.push({wrap,close,refresh});refresh();
      });
      if(menus.length)document.addEventListener('click',e=>menus.forEach(menu=>{if(!menu.wrap.contains(e.target))menu.close(false);}));
    },
    _bindConditionControls: function(){
      var get=id=>document.getElementById(id);
      this.priorityInput=get('searchPriority');
      this.detailsToggle=get('searchDetailsToggle');
      this.detailsChanged=get('searchDetailsChanged');
      this.detailsPanel=get('searchDetails');
      if(!this.priorityInput||!this.detailsToggle||!this.detailsPanel||!window.RouteSearch)return;
      var fields={shinkansen:get('searchAllowShinkansen'),paid:get('searchAllowPaid'),fare:get('searchFareType'),transfer:get('searchTransferTime')};
      if(Object.values(fields).some(x=>!x))return;
      this.conditionControls=fields;
      var change=()=>{this.setSearchConditions(this.priorityInput.value,{allowShinkansen:fields.shinkansen.checked,allowPaidTrains:fields.paid.checked,fareType:fields.fare.value,transferTime:fields.transfer.value});this._clearStaleResults();};
      this.priorityInput.addEventListener('change',change);
      Object.values(fields).forEach(el=>el.addEventListener('change',change));
      var toggle=open=>{this.detailsPanel.hidden=!open;this.detailsToggle.setAttribute('aria-expanded',String(open));};
      this.detailsToggle.addEventListener('click',()=>toggle(this.detailsPanel.hidden));
      this.container.addEventListener('keydown',e=>{if(e.key==='Escape'&&!this.detailsPanel.hidden&&(this.detailsPanel.contains(e.target)||e.target===this.detailsToggle)){toggle(false);this.detailsToggle.focus();}});
      document.addEventListener('click',e=>{if(!this.detailsPanel.hidden&&!this.detailsPanel.contains(e.target)&&!this.detailsToggle.contains(e.target))toggle(false);});
      var reset=get('searchDetailsReset');
      if(reset)reset.addEventListener('click',()=>{this.setSearchConditions(this.currentMode,{});this._clearStaleResults();});
      var done=get('searchDetailsDone');
      if(done)done.addEventListener('click',()=>{toggle(false);this.detailsToggle.focus();});
      this.setSearchConditions(this.currentMode,this.secondaryConditions);
    },
    container: null,
    fromInput: null,
    toInput: null,
    searchBtn: null,
    resultsDiv: null,

    // 公共 API：按车站 ID 填充起点/终点输入框。以下两种恢复路径共用这一入口：
    // ?from=&to= URL 恢复（init）和历史恢复（SearchHistory.restoreFromRecent）。
    // 同时设置 value 和权威的 data-station-id；调用方不得直接操作内部状态。
    setRoute: function(fromId, toId, restore) {
      var db = window.RailwayDB;
      var lang = window.currentLang || 'ja';
      var fill = function(input, id, unconfirmed) {
        if (!input || !id) return;
        var r=window.StationResolver,s=r&&r.legacyIdentityStatus&&r.legacyIdentityStatus(id);
        var pending=!!(s&&(!s.ready||unconfirmed||(restore&&!restore.versioned&&id!==s.ids[1])));
        var validId = !pending && !!(window.StationResolver && window.StationResolver.hasCanonicalId && window.StationResolver.hasCanonicalId(id));
        var name = validId && db && db.resolveStationName ? (db.resolveStationName(id, lang) || id) : id;
        input.value = pending?s.key:name;
        // 先派发 input，让监听器清理过期 ID 并刷新建议
        // 再写入权威车站 ID。
        input.dispatchEvent(new Event('input'));
        input.removeAttribute('data-station-reconfirm');
        if(pending)input.setAttribute('data-station-reconfirm',s.key);
        if (validId) {
          input.setAttribute('data-station-id', id);
        } else {
          input.removeAttribute('data-station-id');
        }
        SearchUI._refreshStationDetail(input);
      };
      fill(this.fromInput,fromId,restore&&restore.from);
      fill(this.toInput,toId,restore&&restore.to);
    },

    init: function() {
      this.container = document.getElementById('searchContainer');
      if (!this.container) {
        return;
      }
      // Diagnostic marker: identifies the active UI script even on legacy HTML.
      this.container.setAttribute('data-route-ui-version', 'v6');

      this.fromInput = document.getElementById('searchFrom');
      this.toInput = document.getElementById('searchTo');
      this.searchBtn = document.getElementById('searchBtn');
      this.swapBtn = document.getElementById('swapBtn');
      this.resultsDiv = document.getElementById('searchResults');
      if (this.resultsDiv && window.t) {
        this.resultsDiv.setAttribute('aria-label', window.t('search.results_heading'));
      }

      this.timeMode = document.getElementById('searchTimeMode');
      this.timeInput = document.getElementById('searchTime');
      this.dateInput = document.getElementById('searchDate');
      if (this.timeMode && this.timeInput) {
        var clock = new Date(Date.now() + 9 * 3600000);
        this.timeInput.value = String(clock.getUTCHours()).padStart(2, '0') + ':' +
          String(clock.getUTCMinutes()).padStart(2, '0');
        if (this.dateInput) this.dateInput.value = clock.toISOString().slice(0, 10);
        const updateTimeMode = () => {
          const isNow = this.timeMode.value === 'now';
          this.timeInput.disabled = isNow;
          if (this.dateInput) this.dateInput.disabled = isNow;
          this._clearStaleResults();
          const controls = this.timeMode.closest('.search-time-controls');
          if (controls) controls.setAttribute('data-time-mode', this.timeMode.value);
        };
        this.timeMode.addEventListener('change', updateTimeMode);
        if (this.dateInput) this.dateInput.addEventListener('change', () => this._clearStaleResults());
        this.timeInput.addEventListener('change', () => this._clearStaleResults());
        updateTimeMode();
      }

      this._bindConditionControls();
      this._initConditionMenus();

      // 解析 ?from=/&to= URL 参数。等 RailwayDB 数据就绪后再真正填充；
      // 解析罗马字车站 ID（如 Kita-Senju）需要名称映射；
      // 过早填充会让 setRoute 回退到输入框中的原始罗马字 ID，
      // 形成点击历史记录时的“罗马字泄漏”。
      var _params = null;
      try { _params = new URLSearchParams(window.location.search); } catch(e) {}
      var _fromParam = _params ? _params.get('from') : null;
      var _toParam = _params ? _params.get('to') : null;
      if (_fromParam || _toParam) {
        var self = this;
        var _tries = 0;
        (function _waitDb() {
          var _ready = !!(window.RailwayDB && window.RailwayDB.resolveStationName &&
                          window.DataLoader && window.DataLoader.isLoaded && window.DataLoader.isLoaded());
          var _err = !!(window.DataLoader && window.DataLoader.getError && window.DataLoader.getError());
          if (_ready || _err || _tries > 300) {
            self.setRoute(_fromParam,_toParam,{versioned:_params.get('identityVersion')==='2',from:_params.get('fromUnconfirmed')==='1',to:_params.get('toUnconfirmed')==='1'});
            try { window.history.replaceState({}, '', window.location.pathname); } catch(e) {}
          } else {
            _tries++;
            setTimeout(_waitDb, 50);
          }
        })();
      }
      this.lastRouteResult = null;
      this.lastRouteOptions = null;
      this.bindEvents();
      this._updateSwapLabel();
      window.onLanguageChange(() => this.refreshUI());
    },

    refreshUI: function() {
      const t = window.t || function(key) { return key; };
      if (this.fromInput) this.fromInput.placeholder = t('search.fromPlaceholder');
      if (this.toInput) this.toInput.placeholder = t('search.toPlaceholder');
      if (this.searchBtn) this.searchBtn.textContent = t('search.btn');
      if (this.resultsDiv) this.resultsDiv.setAttribute('aria-label', t('search.results_heading'));
      this._updateSwapLabel();
      this._refreshConditionMenus();
      [this.fromInput, this.toInput].forEach(input => {
        if (!input) return;
        const list = document.getElementById(input.getAttribute('aria-controls'));
        if (list) this._hideSuggestions(list, input);
      });
      // 静态 [data-i18n] / [data-i18n-placeholder] 节点只由
      // lang-init.js 负责。这里不要重写任意元素的 textContent：复合
      // 控件可能包含必须在切换语言后保留的结构性图标/符号。
      // 重新解析输入框中已选车站名称（仅在已知 stationId 时）。
      var _lang = window.currentLang || 'ja';
      if (this.fromInput) {
        var _fid = this.fromInput.getAttribute('data-station-id');
        if (_fid && window.RailwayDB && window.RailwayDB.resolveStationName) {
          var _fn = window.RailwayDB.resolveStationName(_fid, _lang);
          if (_fn) this.fromInput.value = _fn;
        }
      }
      if (this.toInput) {
        var _tid = this.toInput.getAttribute('data-station-id');
        if (_tid && window.RailwayDB && window.RailwayDB.resolveStationName) {
          var _tn = window.RailwayDB.resolveStationName(_tid, _lang);
          if (_tn) this.toInput.value = _tn;
        }
      }
      this._refreshStationDetail(this.fromInput);
      this._refreshStationDetail(this.toInput);
      // 如果已执行过搜索，则重新渲染路径结果。
      if (this.lastRouteOptions && this.resultsDiv && this.resultsDiv.innerHTML.trim() !== '') {
        this.renderRouteOptionList(this.lastRouteOptions, t, this._renderGeneration);
      } else if (this.lastRouteResult && this.resultsDiv && this.resultsDiv.innerHTML.trim() !== '') {
        this.renderResults(this.lastRouteResult, t);
      }
    },


    _clearStaleResults: function() {
      // UI invalidation only: a changed form must not display an older route.
      this._renderGeneration = (this._renderGeneration || 0) + 1;
      this.lastRouteResult = null;
      this.lastRouteOptions = null;
      if (this.resultsDiv) this.resultsDiv.replaceChildren();
    },

    _updateSwapLabel: function() {
      if (!this.swapBtn) return;
      var labels = {
        ja: '出発駅と到着駅を入れ替える',
        zh: '交换出发站和到达站',
        ko: '출발역과 도착역 바꾸기',
        en: 'Swap departure and arrival stations'
      };
      var label = labels[window.currentLang || 'ja'] || labels.ja;
      this.swapBtn.setAttribute('aria-label', label);
      this.swapBtn.setAttribute('title', label);
    },

    _swapInputs: function() {
      var fromVal = this.fromInput ? this.fromInput.value : '';
      var toVal = this.toInput ? this.toInput.value : '';
      var fromId = this.fromInput ? (this.fromInput.getAttribute('data-station-id') || '') : '';
      var fromConfirm=this.fromInput&&this.fromInput.getAttribute('data-station-reconfirm');
      var toConfirm=this.toInput&&this.toInput.getAttribute('data-station-reconfirm');
      var toId = this.toInput ? (this.toInput.getAttribute('data-station-id') || '') : '';
      if (this.fromInput) {
        this.fromInput.value = toVal;
        this.fromInput.setAttribute('data-station-id', toId || '');
        this.fromInput.removeAttribute('data-station-reconfirm');
        if(toConfirm)this.fromInput.setAttribute('data-station-reconfirm',toConfirm);
      }
      if (this.toInput) {
        this.toInput.value = fromVal;
        this.toInput.setAttribute('data-station-id', fromId || '');
        this.toInput.removeAttribute('data-station-reconfirm');
        if(fromConfirm)this.toInput.setAttribute('data-station-reconfirm',fromConfirm);
      }
      this._refreshStationDetail(this.fromInput);
      this._refreshStationDetail(this.toInput);
      this._clearStaleResults();
      // Swapping authoritative IDs must not leave an obsolete menu open.
      [this.fromInput, this.toInput].forEach(input => {
        if (!input) return;
        const list = document.getElementById(input.getAttribute('aria-controls'));
        if (list) this._hideSuggestions(list, input);
      });
    },

    bindEvents: function() {
      const self = this;

      if (this.swapBtn) {
        this.swapBtn.addEventListener('click', () => this._swapInputs());
      }
      if (this.searchBtn) {
        this.searchBtn.addEventListener('click', () => self.performSearch());
      }

      // Editable ARIA combobox: DOM focus stays on the input.
      [this.fromInput, this.toInput].forEach(input => {
        if (!input) return;
        const listId = input.getAttribute('aria-controls');
        input.addEventListener('keydown', e => {
          if (e.isComposing || e.keyCode === 229) return;
          let list = document.getElementById(listId);
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            if (!list || !list.classList.contains('active')) {
              this.showSuggestions(input.value, listId, input);
            }
            list = document.getElementById(listId);
            if (!list || !list.classList.contains('active')) return;
            const options = list.querySelectorAll('[role="option"]');
            if (!options.length) return;
            e.preventDefault();
            const idx = Number(list.dataset.activeIndex || '-1');
            const next = e.key === 'ArrowDown'
              ? (idx + 1) % options.length
              : (idx < 0 ? options.length - 1 : (idx + options.length - 1) % options.length);
            this._setActiveSuggestion(list, input, next);
          } else if (e.key === 'Escape') {
            if (list && list.classList.contains('active')) {
              e.preventDefault();
              this._hideSuggestions(list, input);
            }
          } else if (e.key === 'Enter') {
            e.preventDefault();
            const active = list && list.querySelector('[role="option"][aria-selected="true"]');
            if (active) this._selectSuggestion(active, list, input);
            else this.performSearch();
          } else if (e.key === 'Tab' && list) {
            this._hideSuggestions(list, input);
          }
        });
        input.addEventListener('input', () => {
          this._clearStaleResults();
          input.removeAttribute('data-station-id');
          var pending=input.getAttribute('data-station-reconfirm'),r=window.StationResolver;
          var state=r&&r.legacyIdentityStatus&&r.legacyIdentityStatus(input.value);
          // 输入同一组的日中韩英或大小写变体，不能绕过历史重确认。
          if(pending&&(!state||state.key!==pending))input.removeAttribute('data-station-reconfirm');
          this._refreshStationDetail(input);
          const oldList = document.getElementById(listId);
          if (oldList) this._hideSuggestions(oldList, input);
          // Debounce station matching while keeping typing responsive.
          input._suggestTimer = setTimeout(() => this.showSuggestions(input.value, listId, input), 180);
        });
      });

      document.addEventListener('click', e => {
        if (!e.target.closest('.input-group')) {
          [this.fromInput, this.toInput].forEach(input => {
            if (!input) return;
            const list = document.getElementById(input.getAttribute('aria-controls'));
            if (list) this._hideSuggestions(list, input);
          });
        }
      });
    },

    _hideSuggestions: function(list, input) {
      if (input) clearTimeout(input._suggestTimer);
      list.classList.remove('active');
      list.innerHTML = '';
      list.dataset.activeIndex = '-1';
      if (input) {
        input.setAttribute('aria-expanded', 'false');
        input.removeAttribute('aria-activedescendant');
      }
    },

    _setActiveSuggestion: function(list, input, index) {
      const options = list.querySelectorAll('[role="option"]');
      if (!options.length) return;
      const chosen = (index + options.length) % options.length;
      options.forEach((option, i) => {
        option.setAttribute('aria-selected', i === chosen ? 'true' : 'false');
      });
      list.dataset.activeIndex = String(chosen);
      input.setAttribute('aria-activedescendant', options[chosen].id);
      if (options[chosen].scrollIntoView)
        options[chosen].scrollIntoView({ block: 'nearest' });
    },

    // 候选项与选中摘要共用同一展示结构；图标缺失时保留可读线路名。
    _stationLineMarkup: function(station) {
      const esc = window.escapeHtml;
      return (station.lines || []).map(function(line) {
        const name = esc(line.name);
        const icon = line.image || (window.LineOperationSystemsResolveIcon && window.LineOperationSystemsResolveIcon(line.id));
        return '<span class="station-choice-line">' +
          (icon ? '<img src="' + esc(icon) + '" alt="" loading="lazy">' : '') +
          '<span>' + name + '</span></span>';
      }).join('');
    },

    _stationDetailMarkup: function(station) {
      return (station.detail ? '<span class="station-choice-detail">' + window.escapeHtml(station.detail) + '</span>' : '') +
        this._stationLineMarkup(station);
    },

    _refreshStationDetail: function(input) {
      if (!input) return;
      const mount = document.getElementById(input.id + 'Detail');
      if (!mount) return;
      const id = input.getAttribute('data-station-id');
      const station = id && window.StationResolver && window.StationResolver.stationPresentation
        ? window.StationResolver.stationPresentation(id, window.currentLang) : null;
      mount.innerHTML = station ? this._stationDetailMarkup(station) : '';
      mount.hidden = !mount.innerHTML;
    },

    _selectSuggestion: function(option, list, input) {
      var r=window.StationResolver,pending=input.getAttribute('data-station-reconfirm');
      var chosen=option.getAttribute('data-station-id');
      var state=r&&r.legacyIdentityStatus&&r.legacyIdentityStatus(pending||chosen);
      if(state&&(!state.ready||(pending&&!state.ids.includes(chosen))))return;
      input.removeAttribute('data-station-reconfirm');
      input.value = option.getAttribute('data-station-label') || option.textContent;
      input.setAttribute('data-station-id', option.getAttribute('data-station-id') || '');
      this._refreshStationDetail(input);
      this._hideSuggestions(list, input);
      this._clearStaleResults();
    },

    showSuggestions: function(query, listId, input) {
      const list = document.getElementById(listId);
      if (!list) return;
      // History/URL restoration must not open an unfocused suggestion menu.
      if (!query || document.activeElement !== input) {
        this._hideSuggestions(list, input);
        return;
      }
      // 不缓存跨数据快照的候选；滚动列表保留全部精确同名项。
      var r=window.StationResolver,pending=input.getAttribute('data-station-reconfirm');
      var state=r&&r.legacyIdentityStatus&&r.legacyIdentityStatus(pending||query);
      if(state&&!state.ready){this._hideSuggestions(list,input);return;}
      const stations = pending&&state?state.ids.map(function(id){return r.stationPresentation(id,window.currentLang);}).filter(Boolean):
        (window.RouteSearch ? window.RouteSearch.findStationsByTerm(query) : []).filter(function(x){
          var s=r&&r.legacyIdentityStatus&&r.legacyIdentityStatus(x.stationId||x);
          return !s||s.ready;
        });
      if (!stations.length) {
        this._hideSuggestions(list, input);
        return;
      }
      list.innerHTML = stations.map((station, i) => {
        const id = station.stationId || station;
        const name = station.displayName || station;
        const detail = this._stationDetailMarkup(station);
        return '<div class="suggestion-item" role="option" id="' +
          listId + '-option-' + i + '" aria-selected="false" data-station-id="' +
          window.escapeHtml(id) + '" data-station-label="' + window.escapeHtml(name) + '">' +
          (detail ? '<span class="station-choice-name">' + window.escapeHtml(name) + '</span>' +
            '<span class="station-choice-meta">' + detail + '</span>' : window.escapeHtml(name)) + '</div>';
      }).join('');
      list.classList.add('active');
      list.dataset.activeIndex = '-1';
      input.setAttribute('aria-expanded', 'true');
      input.removeAttribute('aria-activedescendant');
      this._bindSuggestionEvents(list, input);
    },

    _bindSuggestionEvents: function(list, input) {
      list.querySelectorAll('[role="option"]').forEach(option => {
        option.addEventListener('click', () => this._selectSuggestion(option, list, input));
      });
    },

    performSearch: function() {
      // A selected data-station-id is authoritative; free text may only
      // resolve to a unique identity and never chooses the first homonym.
      var ambiguousInputs = [];
      var _resolveInput = function(input) {
        if (!input) return '';
        var selectedId = input.getAttribute('data-station-id');
        var r=window.StationResolver,pending=input.getAttribute('data-station-reconfirm');
        var state=r&&r.legacyIdentityStatus&&r.legacyIdentityStatus(pending||selectedId||input.value);
        if(pending||(state&&!state.ready)){input.removeAttribute('data-station-id');ambiguousInputs.push(input);return '';}
        if (selectedId && (!window.StationResolver || !window.StationResolver.hasCanonicalId ||
          window.StationResolver.hasCanonicalId(selectedId))) return selectedId;
        if (selectedId) input.removeAttribute('data-station-id');
        var raw = input.value.trim();
        if (!raw || !window.StationResolver) return '';
        var matches = window.StationResolver.resolve(raw) || [];
        var ids = Array.from(new Set(matches.map(function(r) { return r && r.stationId; }).filter(Boolean)));
        if (ids.length > 1 || ids.some(function(id){var s=r.legacyIdentityStatus&&r.legacyIdentityStatus(id);return s&&!s.ready;})) { ambiguousInputs.push(input); return ''; }
        if (ids.length === 1 && (!window.StationResolver.hasCanonicalId || window.StationResolver.hasCanonicalId(ids[0]))) {
          input.setAttribute('data-station-id', ids[0]);
          SearchUI._refreshStationDetail(input);
          return ids[0];
        }
        return '';
      };
      const from = _resolveInput(this.fromInput);
      const to = _resolveInput(this.toInput);
      if (ambiguousInputs.length) {
        var uncertain = ambiguousInputs[0];
        this._clearStaleResults();
        var r=window.StationResolver,s=r&&r.legacyIdentityStatus&&r.legacyIdentityStatus(uncertain.getAttribute('data-station-reconfirm')||uncertain.value);
        if (this.resultsDiv) this.resultsDiv.innerHTML =
          '<div class="search-error" role="alert">' +
          window.escapeHtml((window.t && window.t(s&&!s.ready?'search.search_unavailable':'search.ambiguous_station')) ||
            'Select a station from the suggestions.') + '</div>';
        uncertain.focus();
        this.showSuggestions(uncertain.value, uncertain.getAttribute('aria-controls'), uncertain);
        return;
      }
      const t = window.t || function(key) { return key; };

      this._renderGeneration = (this._renderGeneration || 0) + 1;
      this.lastRouteResult = null;
      this.lastRouteOptions = null;
      var timeOptions = {
        mode: this.timeMode ? this.timeMode.value : 'now',
        time: this.timeInput ? this.timeInput.value : '',
        date: this.dateInput ? this.dateInput.value : '',
        routeMode: this.currentMode||'combo',
        conditions: window.RouteSearch?.normalizeConditions(this.secondaryConditions)
      };
      if (timeOptions.mode !== 'now') {
        var dateIsValid = /^\d{4}-\d{2}-\d{2}$/.test(timeOptions.date) &&
          !isNaN(Date.parse(timeOptions.date + 'T12:00:00Z')) &&
          new Date(timeOptions.date + 'T12:00:00Z').toISOString().slice(0,10) === timeOptions.date;
        var timeIsValid = /^\d{2}:\d{2}$/.test(timeOptions.time) &&
          Number(timeOptions.time.slice(0,2)) <= 23 &&
          Number(timeOptions.time.slice(3,5)) <= 59;
        if (!dateIsValid || !timeIsValid) {
          if (this.resultsDiv) this.resultsDiv.innerHTML =
            '<div class="search-error" role="alert">' +
            window.escapeHtml(t(!dateIsValid ? 'search.invalid_date' : 'search.invalid_time')) + '</div>';
          return;
        }
      }
      if (!from || !to) {
        if (!from && this.fromInput) this.fromInput.focus();
        else if (!to && this.toInput) this.toInput.focus();
        if (this.resultsDiv) {
          this.resultsDiv.innerHTML = '<div class="search-error" role="alert">' + window.escapeHtml(t('validate.input_required')) + '</div>';
        }
        return;
      }

      if (this.resultsDiv) {
        this.resultsDiv.innerHTML = '<div class="rs-loading" role="status"><div class="rs-loading-spinner" aria-hidden="true"></div><span>' + window.escapeHtml(t('status.loading')) + '</span></div>';
      }

      this.currentMode=this.currentMode||'combo';
      var result=null;
      if(window.RouteSearch) {
        var options=window.RouteSearch.findRouteCandidates?
          window.RouteSearch.findRouteCandidates(from,to,this.currentMode,8,timeOptions.conditions):[];
        if(!options.length) {
          result=window.RouteSearch.findRoute(from,to,this.currentMode,null,timeOptions.conditions);
          if(result)options=[result];
        } else result=options[0];
        if(result) {
          options.forEach(function(r){r.timeOptions=timeOptions;});
          this.loadRouteOptions(options,t,timeOptions,this._renderGeneration);
          if(window.SearchHistory && window.SearchHistory.saveToHistory)
            window.SearchHistory.saveToHistory(from,to,result);
        } else if(this.resultsDiv) {
          this.resultsDiv.innerHTML='<div class="search-error" role="alert">'+
            window.escapeHtml(t('search.no_results'))+'</div>';
        }
      } else if(this.resultsDiv) {
        this.resultsDiv.innerHTML='<div class="search-error" role="alert">'+
          window.escapeHtml(t('search.search_unavailable'))+'</div>';
      }
      return result;
    },


    loadRouteOptions: function(candidates,t,timeOptions,generation) {
      var self=this;
      if(!this.resultsDiv)return Promise.resolve([]);
      var service=window.RouteTimetable;
      // A route is not a verified journey until its own train sequence matches.
      function evaluate(routes) {
        return Promise.all(routes.flatMap(function(route){
          route.timeOptions=timeOptions;
          var queries=[timeOptions];
          if(timeOptions.routeMode==='fare'&&timeOptions.conditions?.allowPaidTrains!==false)
            queries.push({...timeOptions,conditions:{...timeOptions.conditions,allowPaidTrains:false}});
          return queries.map(function(query){
          if(!service||!service.enrichSegments)
            return Promise.resolve({route:route,schedule:{complete:false,reason:'no-source'}});
          return Promise.resolve().then(function(){
            return service.enrichSegments(route.routeSegments,query);
          }).then(function(res){
            return {route:route,schedule:res||{complete:false}};
          }).catch(function(){
            return {route:route,schedule:{complete:false,reason:'source-error'}};
          });
          });
        }));
      }
      function routeKey(route) {
        return (route.routeSegments||[]).map(function(seg){
          return [seg.type,seg.lineId||seg.fromLine||'',seg.fromStation||seg.station||'',
            seg.toStation||'',(seg.toLines||[]).join(','),(seg.sourceLineIds||[]).join(',')].join(':');
        }).join('|');
      }
      // Separate service probes cannot crowd out ordinary topology options.
      var firstRoute=candidates[0],serviceProbes=firstRoute&&firstRoute.path&&
        window.RouteSearch&&window.RouteSearch.findDirectServiceCandidates?
        window.RouteSearch.findDirectServiceCandidates(firstRoute.path[0],firstRoute.path[firstRoute.path.length-1],self.currentMode,8,timeOptions.conditions):[];
      function expand(routes,limit){
        var api=window.RouteSearch,seen=new Set(),out=[];
        if(!api||!api.expandThroughServiceCandidates)return out;
        routes.forEach(function(r){
          if(out.length>=limit)return;
          api.expandThroughServiceCandidates(r,4).forEach(function(v){
            var k=routeKey(v);
            if(out.length<limit&&!seen.has(k)){seen.add(k);out.push(v);}
          });
        });
        return out;
      }
      return evaluate(candidates.concat(serviceProbes,expand(candidates,8))).then(function(entries){
        // Use the selected service date before rejecting an entire route.
        // A matched detour does not prove the initial candidates were best.
        if(generation!==self._renderGeneration || !service || !service.enrichSegments)
          return entries;
        var first=entries[0]&&entries[0].route;
        if(!first||!first.path||first.path.length<2||
            !window.RouteSearch||!window.RouteSearch.findRouteCandidates) return entries;
        var visited=new Set(entries.map(function(item){return routeKey(item.route);}));
        var deeper=window.RouteSearch.findRouteCandidates(
          first.path[0],first.path[first.path.length-1],self.currentMode,20,timeOptions.conditions);
        var extra=(deeper||[]).filter(function(route){
          var key=routeKey(route);
          if(visited.has(key))return false;
          visited.add(key);
          return true;
        }).slice(0,12);
        var extraServices=expand(extra,8).filter(function(r){var k=routeKey(r);if(visited.has(k))return false;visited.add(k);return true;});
        return extra.length ? evaluate(extra.concat(extraServices)).then(function(next){
          return entries.concat(next);
        }) : entries;
      }).then(function(entries){
        if(generation!==self._renderGeneration)return [];
        var mode=timeOptions.routeMode||self.currentMode,arrive=timeOptions.mode==='arrive',conditions=timeOptions.conditions;
        var api=window.RouteSearch,strictPaid=conditions&&conditions.allowPaidTrains===false;
        entries=entries.filter(function(e){
          if(api&&api.routeAllowed&&!api.routeAllowed(e.route,conditions))return false;
          // A topology-only fallback cannot certify the paid-train exclusion.
          if(strictPaid&&(!e.schedule.complete||e.schedule.serviceDateVerified!==true))return false;
          return !e.schedule.complete||!api||!api.trainAllowed||e.route.routeSegments.every(function(seg,i){
            return seg.type!=='ride'||api.trainAllowed(seg,(e.schedule.times||{})[i],conditions);
          });
        });
        if(mode==='fare'){
          var distinct=new Set();
          entries=entries.filter(function(e){
            var k=routeKey(e.route)+'|'+JSON.stringify([e.schedule.serviceDate,e.schedule.complete,
              Object.values(e.schedule.times||{}).map(h=>[h.train,h.trainType,h.depMin,h.arrMin])]);
            if(distinct.has(k))return false;distinct.add(k);return true;
          });
          annotateFares(entries);
        }
        entries.forEach(function(e,i){e._originalRank=i;});
        if(mode==='combo')annotateRecommendationCosts(entries);
        entries.sort(function(a,b){return compareJourneys(a,b,mode,arrive,conditions);});
        var visible=entries.filter(function(e){return !e.route.serviceOnly||
          (e.schedule.complete&&e.schedule.serviceDateVerified===true&&e.schedule.arrivalClockConfirmed===true);}).slice(0,5);
        self.lastRouteOptions=visible;
        self.lastRouteResult=visible[0]&&visible[0].route||null;
        self.renderRouteOptionList(visible,t,generation);
        return visible;
      }).catch(function(){
        if(generation===self._renderGeneration && self.resultsDiv)
          self.resultsDiv.innerHTML='<div class="search-error" role="alert">'+
            window.escapeHtml(t('search.search_unavailable'))+'</div>';
        return [];
      });
    },

    renderRouteOptionList: function(entries,t,generation) {
      if(!this.resultsDiv||generation!==this._renderGeneration)return;
      var self=this,mode=this.currentMode,container=this.resultsDiv;
      container.replaceChildren();
      var labels={ja:['経路','件の候補'],zh:['方案','个候选'],
        en:['Route','options'],ko:['경로','개 후보']}[window.currentLang]||['Route','options'];
      var count=document.createElement('p');
      count.className='journey-options-count';
      count.textContent=entries.length+' '+labels[1];
      container.appendChild(count);
      var list=document.createElement('div');
      list.className='journey-options-list';
      container.appendChild(list);
      entries.forEach(function(entry,i){
        var item=document.createElement('section');
        item.className='journey-option-item';
        var title=document.createElement('div');
        title.className='journey-option-heading';
        var name=document.createElement('strong');
        name.textContent=labels[0]+' '+(i+1);
        title.appendChild(name);
        item.appendChild(title);
        var mount=document.createElement('div');
        mount.className='journey-option-mount';
        item.appendChild(mount);
        list.appendChild(item);
        // Scope DOM updates to the corresponding journey card only.
        self.renderResults(entry.route,t,entry.schedule,mount,true);
      });
    },

    getRouteRealtime: function(result) {
      if (!result || !result.routeSegments || result.routeSegments.length === 0) return null;
      var cacheKey = result.routeSegments.map(function(seg) {
        return seg.lineId || seg.lineName || '';
      }).join('||');
      if (!this._routeRealtimeCache) this._routeRealtimeCache = {};
      if (this._routeRealtimeCache[cacheKey]) return this._routeRealtimeCache[cacheKey];
      var rtData = null;
      try { rtData = window.DATA_FUSION ? window.DATA_FUSION.getDelayInfoForLineIds(result.routeSegments.map(function(s){return s.lineId}).filter(Boolean)) : null; } catch(e) {}
      this._routeRealtimeCache[cacheKey] = rtData;
      return rtData;
    },

    // 线路徽章：使用 RailwayDB 的 line.image（Provider 所有字段）图标，
    // 缺少图标时回退到已解析的显示名称，避免出现空白。
    _lineBadge: function(lid, plat) {
      if (!lid) return '';
      var nm = (window.RailwayDB && window.RailwayDB.resolveLineName) ? window.RailwayDB.resolveLineName(lid, window.currentLang) : lid;
      var line = (window.RailwayDB && window.RailwayDB.getLine) ? window.RailwayDB.getLine(lid) : null;
      var _canonicalImg = line && line.image && !/(グループ|ロゴ|マーク|アイコン|シンボル)/.test(line.image) ? line.image : '';
      var img = _canonicalImg || (window.LineOperationSystemsResolveIcon && window.LineOperationSystemsResolveIcon(lid)) || '';
      if (!img && line && window.TransitConstants && window.TransitConstants.isJRERoute && window.TransitConstants.isJRERoute(line)) img = "../images/鉄道/JR東日本/JRグループ.png";
      var _platChip = '';
      if (plat) {
        var _plabel = (window.t && window.t('search.platform')) ? window.t('search.platform').replace('{p}', plat) : (plat + '号站台');
        _platChip = '<span class="journey-line-platform">' + window.escapeHtml(_plabel) + '</span>';
      }
      if (img) {
        return '<span class="journey-line-badge"><img class="journey-line-icon" src="' + window.escapeHtml(img) + '" alt="' + window.escapeHtml(nm) + '" title="' + window.escapeHtml(nm) + '" loading="lazy"><span class="journey-line-name">' + window.escapeHtml(nm) + '</span>' + _platChip + '</span>';
      }
      return '<span class="journey-line-name-fallback">' + window.escapeHtml(nm) + _platChip + '</span>';
    },

    renderResults: function(result,t,precomputedSchedule,mount,compact) {
      var view=mount||this.resultsDiv;
      if(!view)return;
      var renderGeneration=this._renderGeneration||0;
      var lang = window.currentLang || 'ja';
      var dur = result.durationMin || 0;
      var transfers = 0;
      var segs = result.routeSegments || result.lineInfo || [];
      for (var i = 0; i < segs.length; i++) { if (segs[i].type === 'transfer' && !segs[i].endpointWalk && !segs[i].through) transfers++; }

      var origin = window.RailwayDB && window.RailwayDB.resolveStationName ? window.RailwayDB.resolveStationName(result.path[0], lang) : (result.path[0] || '');
      var dest = window.RailwayDB && window.RailwayDB.resolveStationName ? window.RailwayDB.resolveStationName(result.path[result.path.length - 1], lang) : (result.path[result.path.length - 1] || '');

      var html = '<div class="search-result journey-card">';
      html += '<div class="journey-overview">';
      html += '<div class="journey-header">';
      // Static graph minutes are not timetable travel times. Show time only after confirmation.
      html += '<span class="journey-duration hidden" data-time-status="unconfirmed" hidden></span>';
      html += '<span class="journey-transfers">' +
        (transfers > 0 ? transfers + ' ' + t('search_result.transfer_count') : t('search_result.no_transfers')) + '</span>';
      // 官方现行票价与旧有站数估价严格分离；部分金额绝不作为全程总价。
      // 票价不可用不应阻断路线、时刻或番线的展示。
      var published=null;
      try {
        if(window.FareEstimator&&window.FareEstimator.publishedFare)
          published=window.FareEstimator.publishedFare(segs,precomputedSchedule);
      } catch(fareError) { console.warn('[SearchUI] fare preview failed',fareError); }
      var fareLabel='',fareClass='journey-fare--unknown';
      if(published&&Number.isFinite(published.cash)){
        var amount='¥'+published.cash.toLocaleString('ja-JP');
        if(Number.isFinite(published.ic)&&published.cash!==published.ic)amount+=' / IC ¥'+published.ic.toLocaleString('ja-JP');
        fareLabel=published.complete&&!published.standaloneReference?amount:(published.standaloneReference?t('search.fare_standalone'):t('search.fare_partial')).replace('{amount}',amount);
        if(published.complete)fareClass='';
      }
      html += '<span class="journey-fare '+fareClass+(fareLabel?'':' hidden')+'"'+(fareLabel?'':' hidden')+'>'+window.escapeHtml(fareLabel)+'</span>';
      html += '</div>';
      html += '</div>';
      // The timeline stays expanded; endpoints already appear in its nodes.
      html += '<div class="journey-details">';
      html += '<div class="journey-timeline">';
      // 起点节点。
      html += '<div class="journey-node journey-node--origin">';
      html += '<span class="journey-node-dot"></span>';
      html += '<span class="journey-node-label">' + window.escapeHtml(origin) + '</span>';
      html += '</div>';
      // 区间。
      if (segs.length > 0) {
        html += '<div class="journey-segments">';
        for (var i = 0; i < segs.length; i++) {
          var seg = segs[i];
          if (seg.type === 'transfer') {
            // 换乘徽章：实现收敛至 js/transfer-badge.js（window.TransferBadge），样式与直通变体统一
            html += window.TransferBadge ? window.TransferBadge.build(segs, i, lang, this._lineBadge.bind(this)) : '';
          } else {
            var lineId = seg.lineId || null;
            var lineName = lineId ? (window.RailwayDB && window.RailwayDB.resolveLineName ? window.RailwayDB.resolveLineName(lineId, window.currentLang) : null) : null;
            var lineColor = (window.LineOperationSystemsResolveColor && window.LineOperationSystemsResolveColor(lineId)) || (window.RailwayDB && window.RailwayDB.getLine(lineId) ? (window.RailwayDB.getLine(lineId).color || null) : null) || null;
            var fromSt = window.RailwayDB && window.RailwayDB.resolveStationName ? window.RailwayDB.resolveStationName(seg.fromStation, lang) : (seg.fromStation || '');
            var toSt = window.RailwayDB && window.RailwayDB.resolveStationName ? window.RailwayDB.resolveStationName(seg.toStation, lang) : (seg.toStation || '');
            html += '<div class="journey-seg" data-seg-color="' + window.escapeHtml(lineColor || '') + '" data-seg-idx="' + i + '">';
            html += '<div class="journey-seg-head">';
            html += '<div class="journey-seg-line-group"><span class="journey-seg-color-mark" aria-hidden="true"></span>';
            html += '<span class="journey-seg-name">' + window.escapeHtml(lineName || '') + '</span>';
            html += '<span class="journey-seg-type" data-seg-type="' + i + '"'+
              (seg.trainType?'':' hidden')+'>'+(seg.trainType?window.escapeHtml(t('train_type.' + seg.trainType)):'')+'</span>';
            // 运行状态徽章与实时页面同步（仅延误/停运时显示）。
            var _stBadge = '';
            if (lineId && window.DataFusion) {
              try {
                var _fused = window.DataFusion.getFusedData();
                var _fl = _fused && _fused.lines && _fused.lines[lineId];
                var _di = _fl && _fl.delayInfo;
                if (_di && (_di.status === 'delayed' || _di.status === 'suspended')) {
                  var _stCls = _di.status === 'delayed' ? 'delayed' : 'suspended';
                  var _stIcon = _di.status === 'delayed' ? '\u25b3' : '\u00d7';
                  var _stLabel = (window.t && window.t('status.' + _di.status)) || _di.status;
                  _stBadge = ' <span class="route-status-badge ' + _stCls + '">' + _stIcon + ' ' + window.escapeHtml(_stLabel) + '</span>';
                }
              } catch(_e) {}
            }
            if (_stBadge) { html += _stBadge; }
            html += '</div>';
            // Render the route heading immediately; a dated train can replace it.
            var _heading=segmentDirectionLabel(seg,precomputedSchedule&&precomputedSchedule.times&&precomputedSchedule.times[i],lang,t);
            html += '<span class="journey-seg-direction-badge" data-seg-direction="' + i + '"'+
              (_heading?'':' hidden')+'>'+window.escapeHtml(_heading)+'</span>';
            html += '</div>';
            // One station and one time per column. Keep the existing segment indices
            // for timetable callbacks, without changing train matching or route data.
            html += '<div class="journey-seg-route" role="group" aria-label="' +
              window.escapeHtml(fromSt + ' → ' + toSt) + '">';
            html += '<div class="journey-seg-stop journey-seg-stop--from">' +
              '<div class="journey-seg-stop-clock hidden" hidden>' +
              '<span class="journey-seg-stop-time" data-time-confirmed="false" data-seg-dep-time="' + i + '"></span>' +
              '<span class="journey-seg-stop-label">' + window.escapeHtml(t('search.time_dep')) + '</span></div>' +
              '<strong class="journey-seg-stop-name">' + window.escapeHtml(fromSt) + '</strong></div>';
            html += '<span class="journey-seg-route-arrow" aria-hidden="true">→</span>';
            html += '<div class="journey-seg-stop journey-seg-stop--to">' +
              '<div class="journey-seg-stop-clock hidden" hidden>' +
              '<span class="journey-seg-stop-time" data-time-confirmed="false" data-seg-arr-time="' + i + '"></span>' +
              '<span class="journey-seg-stop-label">' + window.escapeHtml(t('search.time_arr')) + '</span></div>' +
              '<strong class="journey-seg-stop-name">' + window.escapeHtml(toSt) + '</strong>' +
              '<span class="journey-seg-platform" data-seg-arr-platform="' + i + '" hidden></span></div>';
            html += '</div>';
            // Auxiliary metadata is hidden until a backed timetable row supplies it.
            html += '<div class="journey-seg-meta" data-seg-meta="' + i + '" hidden>' +
              '<span class="journey-seg-times" data-seg-times="' + i + '"></span></div>';
            html += '</div>';
          }
        }
        html += '</div>';
      }
      // 终点节点。
      html += '<div class="journey-node journey-node--dest">';
      html += '<span class="journey-node-dot"></span>';
      html += '<span class="journey-node-label">' + window.escapeHtml(dest) + '</span>';
      html += '</div>';
      html += '</div>';
      html += '</div>';
      html += '</div>';

      var destStation = result.path[result.path.length - 1];
      var spotsHtml = '';
      if (destStation && typeof this.renderNearbySpots === 'function') { spotsHtml = this.renderNearbySpots(destStation, t); }
      view.innerHTML = html;
      // 通过 DOM API 应用行程区间边框颜色（符合 CSP；style-src 'self' 会阻止内联 style 属性）。
      view.querySelectorAll('.journey-seg').forEach(function(seg) {
        var color = seg.getAttribute('data-seg-color');
        if (color) {
          seg.style.setProperty('border-left-color', color);
          seg.style.setProperty('--journey-line-color', color);
        }
      });
      if (spotsHtml) { view.insertAdjacentHTML('beforeend', spotsHtml); }
      // 発着時刻推算（异步回填）——ODPT 时刻表/手动表查询完成后把 "14:05発 14:12着"
      // 注入各乗車段右侧（数据未就绪时不阻塞首屏，查询失败静默降级为无时刻展示）
      if (window.RouteTimetable && result.routeSegments) {
        var _rtSelf = this;
        var _precomputedSchedule=precomputedSchedule||null;
        var _schedulePromise = _precomputedSchedule ?
          Promise.resolve(_precomputedSchedule) :
          window.RouteTimetable.enrichSegments(result.routeSegments, result.timeOptions);
        _schedulePromise.then(function(res) {
          if (!view || renderGeneration!==_rtSelf._renderGeneration) return;
          // Recalculate reserved-seat fare only from the matched train.
          try {
            var fareNode=view.querySelector('.journey-fare');
            if(fareNode&&window.FareEstimator&&window.FareEstimator.publishedFare){
              var actual=window.FareEstimator.publishedFare(segs,res),label='';
              if(actual&&Number.isFinite(actual.cash)){
                var amount='¥'+actual.cash.toLocaleString('ja-JP');
                if(Number.isFinite(actual.ic)&&actual.cash!==actual.ic)amount+=' / IC ¥'+actual.ic.toLocaleString('ja-JP');
                label=actual.complete&&!actual.standaloneReference?amount:(actual.standaloneReference?t('search.fare_standalone'):t('search.fare_partial')).replace('{amount}',amount);
              }
              fareNode.textContent=label;
              fareNode.hidden=!label;
              fareNode.classList.toggle('hidden',!label);
              fareNode.classList.toggle('journey-fare--unknown',!(actual&&actual.complete));
            }
          } catch(fareError) {
            console.warn('[SearchUI] fare backfill failed',fareError);
          }
          if(res && res.complete && res.arrivalClockConfirmed===true && Number.isFinite(res.durationMin)) {
            var duration=view.querySelector('.journey-duration');
            if(duration) {
              duration.textContent=res.durationMin+' '+t('search.min_unit');
              duration.dataset.timeStatus=res.serviceDateVerified===true?'matched':'reference';
              duration.hidden=false;
              duration.classList.toggle('hidden',false);
            }
          }
          // enrich 返回 { times, downgrade }；downgrade = 直通贯通失败需降级为换乘的 transfer 段索引
          var _times = Object.assign({},res&&res.platforms||{},res&&res.times||{});
          for (var _ridx in _times) {
            if (!res || !_times[_ridx]) continue;
            var _tm = _times[_ridx];
            var _directionCell=view.querySelector('[data-seg-direction="'+_ridx+'"]');
            if(_directionCell){
              var _direction=segmentDirectionLabel(segs[_ridx],res.times&&res.times[_ridx],lang,t);
              _directionCell.textContent=_direction;
              _directionCell.hidden=!_direction;
            }
            var _depCell = view.querySelector('[data-seg-dep-time="' + _ridx + '"]');
            var _arrCell = view.querySelector('[data-seg-arr-time="' + _ridx + '"]');
            if (res.complete && _depCell && _tm.dep) {
              _depCell.textContent = _tm.dep;
              _depCell.dataset.timeConfirmed = _tm.dateVerified===true?'true':'false';
              var depClock=_depCell.closest('.journey-seg-stop-clock');
              if(depClock){depClock.hidden=false;depClock.classList.toggle('hidden',false);}
            }
            if (_arrCell) {
              // Display only published arrival clocks, never a station departure proxy.
              var exactStopArrival=res.complete && _tm.arr && _tm.arrivalClockConfirmed===true;
              _arrCell.textContent=exactStopArrival?_tm.arr:'';
              _arrCell.dataset.timeConfirmed=exactStopArrival&&_tm.dateVerified===true?'true':'false';
              var arrClock=_arrCell.closest('.journey-seg-stop-clock');
              if(arrClock){arrClock.hidden=!exactStopArrival;arrClock.classList.toggle('hidden',!exactStopArrival);}
            }
            var _arrivalPlatformCell = view.querySelector('[data-seg-arr-platform="' + _ridx + '"]');
            var _arrivalLabel = platformLabel(_tm.arrivalPlatform,_tm.arrivalPlatformStatus,t,true);
            if (_arrivalPlatformCell && _arrivalLabel) {
              _arrivalPlatformCell.textContent = _arrivalLabel;
              _arrivalPlatformCell.hidden = false;
            }
            // The platform is supplementary to the train segment, not a time label.
            var _slot = view.querySelector('[data-seg-times="' + _ridx + '"]');
            var _meta = view.querySelector('[data-seg-meta="' + _ridx + '"]');
            if (_slot && _meta) {
              var _parts = [];
              // The raw train number is a matching key, not a passenger label.
              var _departureLabel = platformLabel(_tm.platform,_tm.platformStatus,t,true);
              if (_departureLabel) _parts.push('<span class="journey-seg-meta-label">' +
                window.escapeHtml(t('search_result.departure_platform')) + '</span>' +
                '<span class="journey-seg-platform">' +
                window.escapeHtml(_departureLabel) + '</span>');
              if (_parts.length) {
                _slot.innerHTML = _parts.join(' ');
                _meta.hidden = false;
              }
            }
            // A train's actual type overrides the static line-wide badge.
            // For example, JA Local 759K must not be displayed as Rapid.
            var _typeCell = view.querySelector('[data-seg-type="' + _ridx + '"]');
            if (_typeCell && _tm.passengerServiceName) {
              _typeCell.textContent = _tm.passengerServiceName;
              _typeCell.hidden = false;
            } else if (_typeCell && _tm.trainType) {
              _typeCell.hidden = false;
              var _typeName = String(_tm.trainType).split('.').pop();
              var _typeKey = {
                Local:'local',Rapid:'rapid',CommuterRapid:'commuter_rapid',
                SpecialRapid:'special_rapid',Express:'express',LimitedExpress:'limited_express'
              }[_typeName];
              var _known = _typeKey && t('train_type.' + _typeKey);
              _typeCell.textContent = _known && _known !== 'train_type.' + _typeKey ?
                _known : _typeName;
            }
          }
          // 未接续的独立参考时刻仅供内部诊断，不在旅客行程显示。
          // Fill existing interchange slots from dated assignments or
          // directional guides; keep provenance internal.
          var _connections = (res && res.connections) || {};
          Object.keys(_connections).forEach(function(_txIdx) {
            var _c = _connections[_txIdx];
            if (!_c || _c.through) return;
            var _card = view.querySelector('[data-tx-idx="' + _txIdx + '"]');
            var _change = _card && _card.querySelector('.journey-platform-change');
            if (!_change) return;
            var _resolvedCount=0;
            [['arrival',_c.arrivalPlatform,_c.arrivalPlatformSource,_c.arrivalPlatformStatus],['departure',_c.departurePlatform,_c.departurePlatformSource,_c.departurePlatformStatus]].forEach(function(entry) {
              var _cell = _change.querySelector('[data-platform-value="' + entry[0] + '"]');
              var _label=platformLabel(entry[1],entry[3],t,false);
              if (!_cell || !_label) return;
              _resolvedCount++;
              _cell.textContent = _label;
              var _slot = _cell.closest('.journey-platform-slot');
              if (_slot) {
                _slot.dataset.platformStatus = entry[3] === 'unnumbered' ? 'unnumbered' : entry[2] === 'train' ? 'confirmed' : entry[2] === 'schedule' ? 'scheduled' : 'direction';
                _slot.hidden=false;
                _slot.classList.toggle('hidden',false);
              }
            });
            _change.hidden=_resolvedCount===0;
            var _arrow=_change.querySelector('.journey-platform-arrow');
            if(_arrow){_arrow.hidden=_resolvedCount!==2;_arrow.classList.toggle('hidden',_arrow.hidden);}
          });
          // 直通降级：ODPT 分表无贯通车次时，"乗換不要"改回换乘文案并去除直通样式（避免误导）
          var _dg = (res && res.downgrade) || [];
          for (var _d2 = 0; _d2 < _dg.length; _d2++) {
            var _tr = view.querySelector('[data-tx-idx="' + _dg[_d2] + '"]');
            if (!_tr) continue;
            _tr.classList.remove('journey-transfer--through');
            var _txt = _tr.querySelector('.journey-transfer-text');
            if (_txt) {
              _txt.classList.remove('journey-transfer-text--through');
              _txt.textContent = t('search_result.transfer');
            }
            // Platform visibility is controlled only by actual available values.
          }
          // 普通换乘也必须标明接续未核实，而不仅是直通降级节点。
          if(!res||!res.complete){
            // Keep unverified transfer state internal; do not manufacture confirmed connections.
            segs.forEach(function(seg,idx){
              if(!seg||seg.type!=='transfer'||seg.endpointWalk)return;
              var card=view.querySelector('[data-tx-idx="'+idx+'"]');
              if(!card)return;
              card.dataset.connectionStatus='unconfirmed';
              card.classList.remove('journey-transfer--through');
              var label=card.querySelector('.journey-transfer-text');
              if(label){label.classList.remove('journey-transfer-text--through');label.textContent=t('search_result.transfer');}
            });
          }
          Object.keys(_connections).forEach(function(idx){
            var c=_connections[idx];
            if(!c||c.through)return;
            suppressDuplicatePlatform(view,segs,Number(idx),c,'arrival',c.arrivalPlatform);
            suppressDuplicatePlatform(view,segs,Number(idx),c,'departure',c.departurePlatform);
          });
          if (_dg.length) {
            var txCount = view.querySelector('.journey-transfers');
            if (txCount) txCount.textContent = (transfers + _dg.length) + ' ' + t('search_result.transfer_count');
          }
          // Static best path may have no trains on the selected date.
          // Look for alternate valid itineraries; do not invent platform/time
          // data or label an unverified route as a booked connection.
          if ((!res || !res.complete) && !_precomputedSchedule && !compact &&
              window.RouteSearch && window.RouteSearch.findRouteCandidates) {
            var alternatives=window.RouteSearch.findRouteCandidates(
              result.path[0],result.path[result.path.length-1],
              _rtSelf.currentMode,6,result.timeOptions&&result.timeOptions.conditions).slice(1);
            if (alternatives.length) {
              Promise.all(alternatives.map(function(candidate){
                return window.RouteTimetable.enrichSegments(candidate.routeSegments,result.timeOptions)
                  .then(function(schedule){return {route:candidate,schedule:schedule};})
                  .catch(function(){return null;});
              })).then(function(reports) {
                if (renderGeneration!==_rtSelf._renderGeneration) return;
                var matched=reports.filter(function(item){return item && item.schedule.complete;});
                if(_rtSelf.currentMode==='combo')annotateRecommendationCosts(matched);
                if(_rtSelf.currentMode==='fare')annotateFares(matched);
                matched.sort(function(a,b){
                  return compareJourneys(a,b,_rtSelf.currentMode,result.timeOptions&&result.timeOptions.mode==='arrive',result.timeOptions&&result.timeOptions.conditions);
                });
                if (!matched.length) return;
                var chosen=matched[0].route;
                chosen.timeOptions=result.timeOptions;
                _rtSelf.renderResults(chosen,t,matched[0].schedule);
                _rtSelf.lastRouteResult=chosen;
                if (window.SearchHistory && window.SearchHistory.saveToHistory)
                  window.SearchHistory.saveToHistory(chosen.path[0],chosen.path[chosen.path.length-1],chosen);
              }).catch(function(){});
            }
          }
        }).catch(function(){
          if(renderGeneration===_rtSelf._renderGeneration){
            segs.forEach(function(seg,idx){
              if(!seg||seg.type!=='transfer'||seg.endpointWalk)return;
              var card=view.querySelector('[data-tx-idx="'+idx+'"]');
              if(!card)return;
              card.dataset.connectionStatus='unconfirmed';
              card.classList.remove('journey-transfer--through');
              var label=card.querySelector('.journey-transfer-text');
              if(label){label.classList.remove('journey-transfer-text--through');label.textContent=t('search_result.transfer');}
            });
          }
        });
      }

    },




  };

  window.SearchUI = SearchUI;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => SearchUI.init());
  } else {
    SearchUI.init();
  }
})();
