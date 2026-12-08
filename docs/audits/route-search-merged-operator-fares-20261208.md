# 第二十八批：跨公司合并直通乘车段计费

基线 7336bad，沿用第二十四、二十六、二十七批已录正式运价及联络优惠，不增加新票价来源。审计 js/route-search.js 的 findDirectServiceCandidates / expandThroughServiceCandidates、js/route-timetable.js 的 candidates / plan，以及 js/fare-estimator.js 的 keikyuToeiAirportFare / hokusoConnectionFare。原问题：合并直通段无法直接进入按公司分块的计费函数。

两线直通候选补充 serviceLegs；时刻候选仅在运行日期核验及逐段证据（正式连续/共享行程证据或独占中间实际停站）通过后提供 verifiedServiceLegs。计费内部按实际线路顺序、白名单分界、合法站序、拓扑、无折返和证据完全一致拆分；原始乘客路线、时刻和换乘数不改。内部虚拟分界仅用于已有计费规则，保留原段索引，不伪造中间时刻、番线或等待时间。北总与京成本线连接限定高砂青砥方向。

支持既有羽田T1T2—大門正式联络OD及北总—京成—都营—京急已核验联络运价，30/40円优惠仍只扣一次。未核验服务、错误路径、缺少逐线证据、收费列车及未知正式OD不猜测。未新增北总 serviceBoundaries 或假直通拓扑，真实候选是否覆盖北总全程取决于实际数据和班次证据。

三组专项回归：双向机场两样本、四社两档双向四样本及拒绝证据缺失/日期未核验/错路径/反向接入/收费服务；验证原始输入不变、各公司费用映射回原始乘车段。测试夹具不是实际日期运行班次。首页三脚本缓存同步；真实OD浏览器验收及全站间运价仍未完成。未修改原始地图、车辆、站台、拓扑或生产SQL，未合并main。

## 回归修正
首次专项 CI https://github.com/biubiu52011/pixel-tetsudo/actions/runs/48025466040 ：93通过、2失败，旧双线快车跳站及公开服务名称测试受影响。保留旧双线直通候选匹配（directServiceProbe），逐线路证据不足时不生成 verifiedServiceLegs，计费拒绝拆分但不删除乘车候选；较长贯通变体原严格逐线门禁不变。新增第四组时刻接口回归，分别验证无证据/正式贯通证据。纠正缓存，回归提交 9ceff0d，CI https://github.com/biubiu52011/pixel-tetsudo/actions/runs/48025728291 。
