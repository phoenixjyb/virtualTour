# 京原漫游开发状态

更新于 2026 年 12 月 29 日。两条线路均可浏览，当前实地连续重建覆盖为 **0 公里**。

| 环节 | 已完成 | 仍需核实 |
| --- | --- | --- |
| 网站 | 双线多段导入、分段时钟、跳转、预读、重叠切换和场景回退 | 实拍相邻区段的轨迹误差、曝光与接缝 |
| 数据 | [117 条取材记录及 5 条视频线索](imagery.json)，[两线缺口](../configs/routes.json) | 授权、实际行程和可连续使用的画面 |
| 重建 | 抽帧、筛选、提供掩膜、顺序配准、统计、导出、评估与打包入口 | GPU 主机在线诊断、完整 Splatfacto 训练及峰值显存 |
| 技术验证 | [21 张户外样本的 CPU 实验](EXPERIMENTS.md)、压缩与 Chrome 读回 | 实际部署设备上的大模型帧率与交互延迟 |
| 仓库 | GitHub 开发分支及双远程工作流 | 私有远程可用后再核验可见性和分支历史 |

下一次检查先运行 `node verify.cjs`、`node tools/test_sections.cjs`、`node tools/test_inventory.cjs`、`python3 -B tools/test_splats.py`、`python3 -B tools/test_pipeline.py`。设备与数据准备见[环境说明](DEVELOPMENT_ENVIRONMENT.md)和[取材步骤](DATA_ACQUISITION.md)。技术决策见[架构](RECONSTRUCTION_ARCHITECTURE.md)和[路线图](ROADMAP.md)。
