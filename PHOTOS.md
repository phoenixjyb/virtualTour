# 可选的本地照片

公开版默认使用写实模拟镜头，无需准备照片。若有拍摄或授权的相片，可在本地按以下方式启用。

1. 按 SOURCES.md 的文件名将图片放到 dist/p/ 目录。data.js 的 pics 字典按景点保存文件名、标题和出处。使用自己的图片时请在字典中同步更新说明、署名和来源。优先选择横构图、自然白天的照片。
2. 确认每个景点的全部图片已就位，再将 dist/data.js 中的 `const hasPhotos=false;` 改为 `const hasPhotos=true;`。
3. 在根目录执行 `node verify.cjs`，再按 README.md 的步骤启动网页。确保图片出处、文字和实际照片对应。
4. dist/p/ 已加入 .gitignore。本地开启照片后请勿将配置变更推送至不含照片的公开部署。
