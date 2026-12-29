# 素材、配准与私有预览

[素材清单](imagery.json) 中的 displayKm 只表示网页取材位置。startKm 和 endKm 必须来自核实过的连续区间。null 表示未知。清单记录拍摄时间与发布日期的区别。未取得处理权的素材只登记链接，不抓取、不训练。保留授权证明、时间、镜头、分辨率、帧率、行驶方向和轨迹于私有目录。

## 取材和校准

先选择 100–300 米的单一户外镜头。铁路核对站中心里程与沿途桥、洞、河流，公路对照历史线路、轨迹和前后两个已知地标。保留两端时间码，检查行驶方向和相邻帧共同可见的静态结构。桥头、弯道和洞口可单独采集，隧道内部曝光变化大时另起一段。固定前视会缺少横向视差，不能从一个车窗角度推断可靠的俯瞰画面。

## 最小闭环

以下变量指向私有目录。每个路线、区段和参数组合使用独立的 RUN。START、END 和 SECONDS 应来自采集记录。ROUTE 取 rail 或 road。

```bash
python3 -B tools/prepare_capture.py "$CLIP" "$SELECTION" --start "$OFFSET" --seconds "$SECONDS" --fps 6
python3 tools/reconstruct.py prepare --capture "$SELECTION/images" --work "$RUN"
python3 tools/reconstruct.py train --work "$RUN" --iterations 3000
python3 tools/reconstruct.py evaluate --work "$RUN"
python3 tools/reconstruct.py package --work "$RUN" --route "$ROUTE" --start-km "$START" --end-km "$END" --seconds "$SECONDS" --limit 60000
python3 tools/manifest.py "$RUN/view" "$RUN/manifest.local.json"
python3 tools/serve.py --library "$RUN/view"
```

- 抽帧记录 FFprobe 元数据、时间戳、清晰度和与上一保留帧的差异。固定频率采样后自适应剔除模糊与重复帧。默认阈值须依内容校准。可变帧率素材先对照时间码，必要时转换为恒定帧率。相同命令复用检查点。变更素材或掩膜时使用新目录。
- 可用同尺寸灰度掩膜排除车辆、玻璃边框和行人。文件名为 frame_ 加九位源帧号和 .png，白色保留。在抽帧命令追加 `--masks "$MASKS"`，在 prepare 追加 `--masks "$SELECTION/masks"`。掩膜由采集者或独立分割流程提供。
- 训练前核查 selection.json 与 registration.json，尤其检查首尾漏帧、最长配准缺口、位姿跳变、相机转向和镜头焦距。漏掉首尾时重新标定，失跟时拆段。图像序列按补零的文件名排序。原始图像顺序和训练导出的坐标系分别保留。
- train 自动导出。已有完整训练结果时，`export --work "$RUN"` 仅生成缺失的导出项。模型训练中断时保留原目录和检查点，先核对训练工具的恢复参数。evaluate 通过 ns-eval 写入独立报告。不同点数预算可分别打包，配准数据和训练结果不用重做。
- 批量预览仅收集配对的 .splat 与 .json。可为每个目录中首个同轨迹包提供同名 .local.json，含 id、sourceIds、bbox、alignment、authorized 和 metrics。manifest.py 按路线与视角分组，输出相邻关系和估计内存。缺证据的包标为 preview，ready 依赖人工确认。模型库仅向回环地址提供画面所需数据。公共清单中不能出现私有轨迹和路径。

## 后续取材渠道

[Mapillary](https://www.mapillary.com/) 和 [KartaView](https://kartaview.org/) 可按轨迹检查道路图像，须逐项确认覆盖与使用权限。用 [OpenStreetMap](https://www.openstreetmap.org/copyright) 辅助核对线位，[Copernicus DEM](https://registry.opendata.aws/copernicus-dem/) 提供地形参考。以上都不能直接计入车头实拍覆盖。历史旧照只用于有依据的年代对照。
