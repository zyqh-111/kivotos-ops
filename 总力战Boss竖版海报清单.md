# 总力战 Boss 竖版海报素材清单

> 生成时间：2026-12-21 16:24  
> 用途：制作B-总力战 3D Boss 图鉴首页 · 竖向展示板  
> 规格：**1080×1920 (9:16) 竖版 JPEG**  
> 存放目录：`images/raid/portrait_vertical/`

## 制作说明

这些总力战 Boss 在游戏里本身是**超宽横幅立绘**(机械体/巨型怪,官方从未发布竖版立绘)。
本批素材由官方横版智能处理后转为竖版海报：

1. 裁掉透明边,提取 Boss 主体

2. 从主体采样强调色(发光部位),生成同色系柔光渐变背景 + 主体虚化铺底

3. 主体用 Lanczos 高质量重采样放大到满宽 + UnsharpMask 锐化,居中偏上放置

4. 底部渐隐留文字区

这样既保持官方画风与配色,又适配竖向展示板,且比直接拉伸/裁切更清晰。

## 素材来源

- **Fandom 官方 Banner**(923×284,9 位)：Binah/Chesed/HOD/Goz/Hieronymus/格武拉/Yesod/油桶蟹/黑影 — 来自 Blue Archive Wiki 官方收录的游戏内 Boss 横幅
- **SchaleDB 官方立绘**(650×200,6 位)：白&黑/回转FX Mk.0/佩洛洛斯拉/格里高利/气垫船/悪夢急行 — Fandom 未收录 Banner 的用项目同源 SchaleDB 立绘补底
- 版权：游戏官方素材,版权归 NEXON / Yostar,非官方工具站学习交流使用,不做商业用途。

## 15 位 Boss 对照

| DevName | 中文名 | 防御属性 | 源文件规格 | 输出文件 | 分辨率 | 大小 |
|---|---|---|---|---|---|---|
| Binah | 比纳 | 重装甲 | Fandom 官方 Banner 923×284 | Binah_vertical.jpg | 1080×1920 | 253KB |
| Chesed | 切赛德 | 重装甲 | Fandom 官方 Banner 923×284 | Chesed_vertical.jpg | 1080×1920 | 263KB |
| Shirokuro | 白&黑 | 特殊装甲 | SchaleDB 官方立绘 650×200 | Shirokuro_vertical.jpg | 1080×1920 | 297KB |
| Hieronymus | 希罗尼穆斯 | 轻装甲 | Fandom 官方 Banner 923×284 | Hieronymus_vertical.jpg | 1080×1920 | 245KB |
| KaitenFxMk0 | 回转 FX Mk.0 | 轻装甲 | SchaleDB 官方立绘 650×200 | KaitenFxMk0_vertical.jpg | 1080×1920 | 248KB |
| Perorozilla | 佩洛洛斯拉 | 特殊装甲 | SchaleDB 官方立绘 650×200 | Perorozilla_vertical.jpg | 1080×1920 | 147KB |
| HOD | 霍德 | 重装甲 | Fandom 官方 Banner 923×284 | HOD_vertical.jpg | 1080×1920 | 280KB |
| Goz | 格兹 | 特殊装甲 | Fandom 官方 Banner 923×284 | Goz_vertical.jpg | 1080×1920 | 245KB |
| EN0005 | 格里高利 | 轻装甲 | SchaleDB 官方立绘 650×200 | EN0005_vertical.jpg | 1080×1920 | 281KB |
| RaidHoverCraft | 气垫船 | 重装甲 | SchaleDB 官方立绘 650×200 | RaidHoverCraft_vertical.jpg | 1080×1920 | 350KB |
| EN0006 | 黑影 | 弹力装甲 | Fandom 官方 Banner 923×284 | EN0006_vertical.jpg | 1080×1920 | 209KB |
| EN0010 | 格武拉 | 轻装甲 | Fandom 官方 Banner 923×284 | EN0010_vertical.jpg | 1080×1920 | 224KB |
| EN0013 | Yesod | 弹力装甲 | Fandom 官方 Banner 923×284 | EN0013_vertical.jpg | 1080×1920 | 193KB |
| EN0022 | 油桶蟹 | 特殊装甲 | Fandom 官方 Banner 923×284 | EN0022_vertical.jpg | 1080×1920 | 255KB |
| EN0023 | 悪夢急行 | 轻装甲 | SchaleDB 官方立绘 650×200 | EN0023_vertical.jpg | 1080×1920 | 257KB |

共 **15/15** 位 Boss 竖版海报,总计约 3 MB。

## 清晰度说明

Fandom 源(923×284)放大到 1080 宽约 1.17 倍,锐化后细节清晰;
SchaleDB 源(650×200)放大约 1.66 倍,清晰度略逊但可接受。
如需更高清,需游戏解包原始贴图(本环境网络无法获取,已尝试 SchaleDB / Fandom / wiki.gg / 各壁纸站)。

## 接入建议

展示板已是竖向,直接 `<img src="images/raid/portrait_vertical/{DevName}_vertical.jpg">` 用 `object-fit: cover` 即可铺满,无需再裁切。
