# 京原漫游 · 本地开发与三维重建

## 继续开发

先查 [开发状态](docs/DEVELOPMENT_STATUS.md)。现有测试覆盖公开版、合成预览、Chrome 和独立户外技术验证，实际路段仍待获得授权。按 [素材与处理步骤](docs/DATA_ACQUISITION.md) 记录地理证据。

## 初始交接任务

> 在现有 virtualTour 工作区阅读 README.md 和这份交接文档，检查分支、未提交改动、上游与可用 GPU。保留原有工作。先完成播放器回归测试和环境检查，再从已有授权素材中各选一段铁路和公路连续影像，按下文生成两个独立的本地预览包。分别验证进出区段、里程同步、拖动和帧率，记录失败原因和实测指标。若没有可用素材，列出缺口并保留全线三维行进。代码与生成材质可分别评审，原始影像、训练产物、私有配置和私有提交历史留在本地。操作任何远程仓库之前核对地址、目标分支和授权。

## 现状与验收

网页已提供从石景山到原平的两条完整时间轴。区域照片用于远景与取材对照，近景使用模拟几何。铁路与公路分开标定，不同季节或不同地点的参考照缺少同一场景的视角重叠，无法直接用来训练连续的京原场景。当前代码包含本地高斯模型导入器、转换和训练脚本，仓库中没有沿线训练模型。

先选 100 到 300 米的户外短段。铁路可优先考虑十渡至平峪，公路可优先考虑霞云岭。示例里程只供测试命令，实际起止点要按素材重新对齐。铁路采用车站中心里程，公路采用历史线路的展示里程。公路可将定位轨迹上的起终点对应到两个已知地标之间的相对位置，保留映射依据。首个片段以北京往原平方向、前方视野为宜。

| 核对内容 | 可交付结果 |
| --- | --- |
| 素材 | 有权处理的连续视频或按时间编号的多视角相片，记录来源、方向、时间、地点、里程依据。保留原始视频与定位记录在私有目录。 |
| 相机 | 同一场景能从多个位置看到，视角连续、有明显视差。检查模糊、玻璃反光、过曝、遮挡和动态车辆。避免转场、变焦、拼接和长时间纯黑画面。 |
| 配准 | 记录提取和成功配准帧数，检查起终点、整段相机轨迹以及每个断点。严重失跟时分段，优先补拍或换用更稳的素材。 |
| 重建 | 记录 GPU、显存峰值、训练时长、检查点、导出点数与体积。用留出的原始画面对照模型中的远山、建筑、桥墩和路面。 |
| 浏览器 | 两段分别完成导入、播放、暂停、跨边界拖动、切换路线和移除。检查画面漂移、前后遮挡和返回时的接缝。记录设备、浏览器、窗口尺寸、帧率与首帧延迟。 |

## 1. 工作区与设备

在已授权的本地工作区或 GPU 主机上运行。浏览器端为纯静态文件，训练端使用带 NVIDIA GPU 的 Linux 环境。检查当前 Python 环境中的 PyTorch、CUDA、NumPy、Nerfstudio、COLMAP 和 FFmpeg。可参考 [Nerfstudio 安装说明](https://docs.nerf.studio/quickstart/installation.html)。先记录工具版本和可用显存。遇到 CLI 选项差异以已安装版本的帮助为准。

```bash
git status --short --branch
node verify.cjs
python3 -B tools/test_splats.py
python3 tools/reconstruct.py doctor
```

前两项测试可在没有 GPU 的机器上执行。合成点云只验证数据格式、投影、遮挡、相机和播放时间。真实训练、GPU 帧率、影像质量须单独实测。使用远程开发机时，在已配置且可访问项目和素材的主机上执行训练。没有必要通过代码仓库搬运素材。

## 2. 为一个区段生成预览包

每次训练使用独立工作目录，路径放在代码仓库和站点静态目录之外。以下变量表示一次铁路测试。请替换为实际输入、展示里程和目标播放秒数。公路测试另开目录，改用 `route=road` 和对应的公路里程。脚本把普通文件当作视频，把文件夹当作单相机的有序照片序列。默认正向播放，拍摄次序相反时可在打包时使用 `--reverse`，它只反转轨迹顺序，镜头朝向不变。

```bash
capture="$HOME/jingyuan-private/captures/rail-shidu.mp4"
work="$HOME/jingyuan-private/runs/rail-shidu-01"
route=rail
start=73.4
end=73.6
seconds=12
python3 tools/reconstruct.py plan --capture "$capture" --work "$work" \
  --route "$route" --start-km "$start" --end-km "$end" --seconds "$seconds"
```

`plan` 只打印将运行的命令。先进行配准，再检查 `data/transforms.json` 和 COLMAP 的稀疏点云，确认按文件名排序后的相机与采集顺序一致。对隧道和明暗切换处单独检查。可参考 [Nerfstudio 数据准备](https://docs.nerf.studio/quickstart/custom_dataset.html) 和 [COLMAP 采集指南](https://colmap.github.io/tutorial.html)。

```bash
python3 tools/reconstruct.py prepare --capture "$capture" --work "$work"
```

确认轨迹后训练 [Splatfacto](https://docs.nerf.studio/nerfology/methods/splat.html)，将模型和训练坐标系相机导出到 `$work/export`。先用 `--iterations 3000` 检查流程即可，默认值为 30000。用新的工作目录保存独立实验。输出已有时脚本停止以保留结果。

```bash
python3 tools/reconstruct.py train --work "$work"
python3 tools/reconstruct.py package --work "$work" --route "$route" \
  --start-km "$start" --end-km "$end" --seconds "$seconds" --limit 60000
```

`package` 合并 `ns-export cameras` 的 `transforms_train.json` 和可选的 `transforms_eval.json`，按帧号排序，从预处理元数据读取焦距与分辨率，按相机路径长度重采样。适合单路透视镜头、接近居中的主点和单向行驶。区段内公里数按路径长度等比例映射。原始 `data/transforms.json` 仅提供内参，训练时可能重新定向或缩放空间。不能直接把原始位姿与训练后的 PLY 配对。实现依据见 [Nerfstudio 相机导出](https://github.com/nerfstudio-project/nerfstudio/blob/main/nerfstudio/scripts/exporter.py) 和[相机位姿收集代码](https://github.com/nerfstudio-project/nerfstudio/blob/main/nerfstudio/exporter/exporter_utils.py)。

## 3. 在网页中检查

```bash
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```

打开[本地漫游](http://127.0.0.1:8080/)，点击右上角的“漫游说明”，选择“导入本地 3DGS”。同时选中 `$work/view/rail_60000.splat` 和 `$work/view/rail_60000.json`。公路对应 `road_60000`。如果浏览器运行在另一台设备，只需通过已有私有通道传递这两个文件。文件名带 `.camera.json` 的是中间结果，留在训练机。

模型在浏览器内读取，不上传。同次导入可含多个区段。文件名须唯一，再次导入会替换整个列表。本地模型库支持独立子目录和同轨迹多档精度。区段内显示“3DGS · 本地模型”并使用指定时长，退出后继续默认行进。切换到其他路线或视角时使用常规场景。刷新页面会释放本地模型。

WebGL 2 路径支持最多 150 万点，软件预览上限为 6 万点。高斯颜色使用球谐函数的常量项，未保留视角相关的高阶颜色。压缩到 6 万点可能造成空洞。确认路径和方向后，可用 `--limit 350000` 重新打包对比，观察真实帧率。按里程预读至多一段，同时只保留一个活动渲染器。相邻相机坐标与曝光仍需人工核对。

### 手动相机路径

当自动相机颠簸、自动导出不兼容或需要俯瞰时，在相同模型坐标系内从 Nerfstudio 导出透视相机路径。每帧有行优先的 4 × 4 `camera_to_world` 和垂直视场角 `fov`（度），相机朝向局部 −Z，+Y 向上。参见[坐标约定](https://docs.nerf.studio/quickstart/data_conventions.html)。仅在有对应视角素材时用 `--view fly`。模型导出成功而相机导出失败时，可直接复用 PLY。

```bash
python3 tools/pack_splats.py --ply "$work/export/splat.ply" \
  --cameras "$work/camera_path.json" --route "$route" --view ride \
  --start-km "$start" --end-km "$end" --seconds "$seconds" \
  --limit 60000 --out "$work/view/manual"
```

## 4. GitLab 和 GitHub

建议在本地 GitLab 上做日常开发，在 [GitHub](https://github.com/phoenixjyb/virtualTour) 保留可公开的代码和独立生成的素材。媒体、定位数据、模型及采集记录放在独立的私有存储中。公开版保留 `hasPhotos=false`。本地可直接在公开版上加载 3DGS。

1. 在已有工作区核对远程名称、URL 和默认分支。避免打印带令牌的地址。已有配置保持不变。GitLab 地址需来自本地项目配置或项目所有者。
2. 把 GitHub 更新取回并在本地评审。如果两端历史一致且工作区干净，可用 `git merge --ff-only` 同步。历史分叉时先对照差异，保留双方改动。
3. 向公开仓库回送改动时，从 GitHub 当前主分支建立干净工作区，只应用已审查的代码和生成素材差异。避免直接推送含私有提交的分支或镜像所有引用。`.gitignore` 无法清除已提交的历史。
4. 在公开工作区重新运行测试，核对待发布的差异、提交说明和新增对象，再按仓库授权推送。上传到任一远程前检查工作区内没有凭据或私有素材。训练成果的发布需另行评估素材权限。

以下示例假定远程名称为 `github` 和 `gitlab`，默认分支为 `main`。按实有配置替换。

```bash
git remote
git fetch --no-tags github main
git fetch --no-tags gitlab main
git log --oneline --left-right github/main...gitlab/main
git diff --stat github/main gitlab/main
```
