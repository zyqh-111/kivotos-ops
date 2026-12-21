# 总力战 Boss 高清立绘素材清单

> 生成时间：2026-12-21 16:06  
> 用途：制作B-总力战 3D Boss 图鉴首页，替换原 120×120 缩略图  
> 存放目录：`images/raid/portrait/`

## 素材来源

- **主来源**：SchaleDB 官方仓库 `images/raid/` 的 `Boss_Portrait_*_Lobby.png`（游戏内大厅 Boss 立绘，透明底 PNG，650×200）。原项目数据同样来自 SchaleDB，风格与配色完全一致。
- **补充来源**：SchaleDB `images/enemy/` 的 `enemyinfo_*.webp`（240×240 透明底），用于 SchaleDB 未收录大厅立绘的 4 个较新 Boss。
- 说明：这些是游戏官方素材，版权归 NEXON / Yostar 所有，仅用于本非官方工具站学习交流，不做商业用途。

## 15 位 Boss 主立绘对照

| 中文名 | DevName | 防御属性 | 主立绘文件 | 分辨率 | 大小 | 变体数 |
|---|---|---|---|---|---|---|
| 比纳 | Binah | 重装甲 | Boss_Portrait_Binah_Lobby.png | 650×200 | 39KB | 6 |
| 切赛德 | Chesed | 重装甲 | Boss_Portrait_Chesed_Lobby.png | 650×200 | 50KB | 6 |
| 白&黑 | Shirokuro | 特殊装甲 | Boss_Portrait_Shirokuro_Lobby.png | 650×200 | 40KB | 4 |
| 希罗尼穆斯 | Hieronymus | 轻装甲 | Boss_Portrait_Hieronymus_Lobby.png | 650×200 | 29KB | 6 |
| 回转 FX Mk.0 | KaitenFxMk0 | 轻装甲 | Boss_Portrait_KaitenFxMk0_Lobby.png | 650×200 | 30KB | 4 |
| 佩洛洛斯拉 | Perorozilla | 特殊装甲 | Boss_Portrait_Perorozilla_Lobby.png | 650×200 | 14KB | 6 |
| 霍德 | HOD | 重装甲 | Boss_Portrait_HOD_Lobby.png | 650×200 | 50KB | 6 |
| 格兹 | Goz | 特殊装甲 | Boss_Portrait_Goz_Lobby.png | 650×200 | 22KB | 4 |
| 格里高利 | EN0005 | 轻装甲 | Boss_Portrait_EN0005_Lobby.png | 650×200 | 44KB | 3 |
| 气垫船 | RaidHoverCraft | 重装甲 | Boss_Portrait_RaidHoverCraft_Lobby.png | 650×200 | 58KB | 3 |
| 黑影 | EN0006 | 弹力装甲 | Boss_Portrait_EN0006_Lobby.png | 650×200 | 39KB | 3 |
| 格武拉 | EN0010 | 轻装甲 | Boss_Portrait_EN0010_Lobby.webp | 240×240 | 17KB | 1 |
| Yesod | EN0013 | 弹力装甲 | Boss_Portrait_EN0013_Lobby.webp | 240×240 | 19KB | 1 |
| 油桶蟹 | EN0022 | 特殊装甲 | Boss_Portrait_EN0022_Lobby.webp | 240×240 | 17KB | 1 |
| 悪夢急行 | EN0023 | 轻装甲 | Boss_Portrait_EN0023_Lobby.webp | 240×240 | 26KB | 1 |

共 **15/15** 位 Boss 已配齐主立绘，**63** 个素材文件（含 Insane / Colour / LobbyBG 场景背景等变体）。

## 文件命名规则

`Boss_Portrait_{DevName}_{变体}.png`
- `_Lobby`：常规大厅立绘（主用）
- `_Insane_Lobby`：Insane 及以上难度立绘（配色不同）
- `_Colour_Lobby`：彩色/特殊版本立绘
- `_LobbyBG`：带场景的横幅背景（详情页可用）
- 4 个新 Boss（EN0010/EN0013/EN0022/EN0023）为 `.webp` 240×240 透明底敌人立绘

## 接入建议

在 `src/RaidAtlas.vue` 中，把 `roster` 的 `image` 从 `icons[...]` 改为读取 `../images/raid/portrait/Boss_Portrait_${file}_Lobby.png`（注意 Shirokuro 大小写、RaidHoverCraft 等命名差异）。展示板为竖向，横幅立绘建议用 `object-fit: cover` + `object-position` 裁切，或用 `_LobbyBG` 变体做背景层。
