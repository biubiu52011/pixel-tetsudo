# 第二十九批：现行时刻表覆盖与搜索诊断审计

基线 af4f7c8。2026-12-08 日本时间，对像素铁道 Supabase 生产库只读查询，不写SQL、不部署Edge Function。审计视图 public.published_timetable_full_day_acceptance 共303线路、104574个来源模板（不是独立列车数），95122模板标记来源版本未核验；1线路（MiyazakiAirport）全日验收通过，同时其76个模板版本未核验字段仍需解释，不能推导实际日期班次已验证。

| 验收状态 | 线路数 | 模板数 |
|---|---:|---:|
| pending_source_edition_verification |149|82547|
| blocked_no_published_trains |65|0|
| blocked_suspected_missing_services |41|2675|
| blocked_sample_not_full_schedule |18|902|
| blocked_incomplete_station_times |15|9941|
| pending_official_full_day_timetable_reconciliation |9|8188|
| blocked_no_weekday_trains |3|4|
| blocked_calendar_or_direction_not_verified |1|238|
| blocked_no_holiday_trains |1|3|
| official_2026_regular_commuter_full_day_reconciled |1|76|

重点线路来源模板/版本未核验：京急本线2782/2782、机场1031/1031、久里浜606/606、逗子557/557、大师475/475；京成本线1413/0（仍待全日官方核对），押上1862/931、Sky Access 481/310、金町328/328；北总、浅草、大江户、新宿、荒川、京成松户皆0；三田758/758、舎人928/928。上述“0”仅指该视图未收录来源模板，不表示停运。train_timetable_lines 重点线路现有 canonical 行均标记 undated_not_current_verified；train_runs 15重点线路按2026-12-08查询无预存行，但 train-runs Edge Function 可按手工模板、版本、日历和正式运行日动态生成，不能以预存表空判定接口无班次。timetable_revisions 重点线路只见押上/Sky Access 2025-12-18归档且生效边界为空；未取得现行2026-12-08接口完整响应，未宣称实际覆盖。

复现SQL（只读）：
```sql
select acceptance_status,count(*) as lines,sum(published_source_templates) as templates,
sum(source_version_unverified_trains) as version_unverified_templates
from public.published_timetable_full_day_acceptance group by 1 order by 2 desc;
select line_key,timetable_validity,source_revision_date,count(*)
from public.train_timetable_lines
where line_key in ('Asakusa','Oedo','Mita','Shinjuku','Hokuso','Keisei','KeiseiOshiage','KeiseiMatsudo','KeiseiKanamachi','Keikyu','KeikyuAirport','KeikyuKurihama','KeikyuZushi','Daishi_Keikyu','NaritaSkyAccess')
group by 1,2,3;
select line_id,count(*) from public.train_runs where service_date='2026-12-08'
and line_id in ('Asakusa','Oedo','Mita','Shinjuku','Hokuso','Keisei','KeiseiOshiage','KeiseiMatsudo','KeiseiKanamachi','Keikyu','KeikyuAirport','KeikyuKurihama','KeikyuZushi','Daishi_Keikyu','NaritaSkyAccess') group by 1;
```

实现：route-timetable.js 每个乘车段及来源增加 coverage 分类、coverageReason、missingTrainCount:null；历史引用、日期/日历不符、核验/未核验来源、匹配失败、接口异常与空源独立；未匹配计划 noServiceConfirmed:false，区分来源或匹配缺口与无可行接续。保留既有 reason 字段兼容及原有候选/计费门禁，未生成班次或修改生产数据。新增2组回归、首页缓存更新。下一步优先取得北总/浅草官方全日数据及运行日证据，再核验京急现行改点版本。原始拓扑、地图、车辆及站台未改，未合并main。