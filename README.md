# 基沃托斯作战室

非官方《蔚蓝档案》工具站。当前主要功能为学生图鉴、筛选、技能查询与养成属性计算。部分导航页面仍在开发中。

使用 Node.js 24，运行 `npm ci` 安装依赖，`npm run dev` 启动开发环境。
运行 `node --test tests/student-stats.test.mjs` 检查属性计算，`npm run build -- --base=./` 生成静态网站。

学生数据与相关图像来自 Schale DB，语音由 Schale DB 远程提供。背景图 02 来自 Nexon 活动页，其余来自 Wallhaven。游戏素材及商标归各自权利人所有。本仓库不授予第三方素材的使用许可。
