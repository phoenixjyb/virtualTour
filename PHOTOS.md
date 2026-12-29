# 可选的本地照片

公开版默认使用写实模拟镜头，无需准备照片。若有拍摄或授权的相片，可在本地按以下方式启用。

1. 按 SOURCES.md 的文件名将图片放到 dist/p/ 目录。data.js 的 pics 字典按景点保存文件名、标题和出处。使用自己的图片时请在字典中同步更新说明、署名和来源。优先选择横构图、自然白天的照片。
2. 补齐沿线、车站和时光机素材后，确认每个景点的全部图片已就位，再将 dist/data.js 中的 `const hasPhotos=false;` 改为 `const hasPhotos=true;`。
3. 在根目录执行 `node verify.cjs`，再按 README.md 的步骤启动网页。确保图片出处、文字和实际照片对应。
4. dist/p/ 已加入 .gitignore。本地开启照片后请勿将配置变更推送至不含照片的公开部署。

### 车站与时光机

本地照片模式还需要按 `dist/stations.js` 的 stationMedia 字典提供 6 张车站照片，并在 `dist/p/` 下提供十渡参考图 `shidu-rail.jpg` 和对照图 `start-epoch.webp`、`dait-epoch.webp`、`shidu-epoch.webp`。首钢园和边靖楼当代参考图复用 `bj1.jpg` 及 `dait0.jpg`。请同步修改 `dist/time.js` 的说明、年代和来源。使用推演图应保留清晰的推演标识。

### 三维行进

`dist/regions.js` 中每行依次标记铁路公里数、公路示意公里数、照片编号、取材地、地平线在照片中的相对高度、地貌类型、备用天空编号和水面方位。某条线路无此取材时用 `null`。文件名见 [SOURCES.md](SOURCES.md) 底部的铁路及公路清单，部分文件与原有相册共用。替换时同步修改 `regionCredits`、`highViews`、地平线和署名信息。运行检查可发现文件缺失、同线重复、顺序异常及洞内取材点。

多组本地 3DGS 区段可同时选择加载，与 `hasPhotos` 设置无关。使用方法见 [CODEX_HANDOFF.md](CODEX_HANDOFF.md)。
