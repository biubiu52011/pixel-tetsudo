# 第十七批：都营地下铁官方距离与运价

基线 a065ba2。东京都交通局现行普通运费 https://www.kotsu.metro.tokyo.jp/subway/fare/regular.html ；2025-04-01官方现金/IC运费及营业公里表（PDF页19/20，2023-03-18改定）https://www.kotsu.metro.tokyo.jp/about/service/pdf/13sanko.pdf#page=19 ；营业规程第14条之二至四 https://www.reiki.metro.tokyo.lg.jp/reiki/reiki_honbun/g101RG00001684.html 。四线路109km（18.3/26.5/23.5/40.7）。0.1km整数、六档现金/IC。独立官方距离图，大江户线12.1km尾段与28.6km闭环；当前原始扁平站序有光丘→新宿西口假邻接，不允许该路线报价、不修改拓扑。

六处正式同站换乘连续通算，拒绝两处需出闸条件的蔵前及東日本橋/馬喰横山；以包含/排除两处条件换乘的最短公里上下界同档才确认普通运价；尚非完整官方OD矩阵。两个回归测试组；缓存同步。跨公司70円联络优惠、两处特殊换乘的票务条件、真实OD/浏览器验收及大江户线运行拓扑仍待处理。未写生产SQL，不合并main。
