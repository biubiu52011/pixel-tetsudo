# 京成金町線 2026-12-01

- 高砂の金町線専用改札：https://www.keisei.co.jp/keisei/kouhou/news/22-026c.pdf 。本線・Sky Access と双方向改札外。北総独立 line ID は未登録、既存表示を保持。
- 京成金町と JR 常磐緩行線金町は別駅 ID のまま双方向徒歩乗換：https://www.keisei.co.jp/keisei/tetudou/accessj/keisei-kanamachi.php 。
- 3200形金町線投入2026-08-23：https://ksweb.org/article/2026/e003131.php 。3600形3668芝山リース運用：https://train-fan.com/kanamachi-3200-shibayama3600/ 。参考車種のみ、所有会社・日別編成を確定しない。既存SQL rule 273 の三候補は保持。3200 PNGを既存の非canonical範囲に追加し番号認可なし。
- SQL読取：328旧時刻表（平日178/休日150）、全て undated_not_current_verified、KMM001–328は内部ID、個別車種割当0、公式番号0、駅順序は全件正常。SQL・時刻表・番号・実車確定を変更しない。

## API候補接続・検証
- 108f323 で旧 file bundle の cache key を修正、46634455200 の verify/gallery/build/deploy 成功。
- 9e43e5c で既存 rule 273 を train-runs の金町線限定候補チャネルへ接続、Edge v400 デプロイ済。元の KMM ID、三駅順序、Local、未検証日付、運用・実車・PNG 未確定を保持。正例および10負例の直接検査通過。
- 2026-11-21改正の検索索引と異なり、取得した京成公式時刻表本文は2025-12-13または2024-11-23改正表示。現行時刻の採用を見送る。3200形金町線初運用と芝山3600形の参考記事：https://train-fan.com/kanamachi-3200-shibayama3600/ 。
- 既存外部監査に平日・休日のAPI候補と実ブラウザアダプタ検証を追加。検証完了までは328件の本番出力を断定しない。
