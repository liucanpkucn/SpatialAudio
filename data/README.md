# spatialaudio_user_study

本仓库用于存放 spatial audio 用户研究的原始数据、统计结果与分析脚本（主要为 Python），以及若干基于 D3.js 的可视化页面，便于检查正式实验的表现与趋势。

---

## 环境与依赖

- Python 3.8+（推荐）
- 内置标准库：`json`、`os`、`collections` 等（脚本中未依赖第三方包）
- 浏览器端：
  - 现代浏览器（Chrome / Edge / Safari 等）
  - 在线加载 D3.js v7（HTML 中通过 `https://d3js.org/d3.v7.min.js` 引入）

本项目不依赖专门的虚拟环境，但在实际使用时建议自行创建 virtualenv / conda 环境来隔离其他项目。

---

## 目录结构

- `formal_study/`：正式实验的原始结果，按参与者文件夹组织  
  - 目录名称已经匿名化为 `P1`–`P26`（见下方“参与者匿名化”）  
  - 每个参与者目录下包含一个 JSON 文件（`spatial_first.json` 或 `pitch_first.json`），记录该参与者在一组任务下的所有答题记录
- `result/`：按人群/任务聚合后的中间结果与脚本产物
  - 例如：`blv.json`、`sighted.json`、`*_compare.json`、`*_count.json`、`new_*_compare.json` 等
  - 以及用于历史合并的脚本 `combine.py`
- 根目录下的 Python 脚本：
  - `deal_data.py`：从 `formal_study/` 读取原始数据，输出全体/BLV/Sighted 的任务统计
  - `calculate_trend.py`：计算 linear 任务在不同 gap 条件下的正确率趋势
  - `calculate_compare_gap.py`：计算 compare 任务在不同 gap 条件下的正确率，并输出 BLV / Sighted / Combine
  - `accuracy_by_number.py`：按目标数字（-10～10）统计随机任务的正确率分布
  - `test_normal.py`、`test_normal.ipynb`：用于正态性检验或探索分析的实验性脚本
- 根目录下的 JSON 结果：
  - `all_results.json`、`blind_results.json`、`sighted_results.json`：按任务聚合的全体/BLV/Sighted 统计
  - `gap_all_results.json`、`gap_blind_results.json`、`gap_sighted_results.json`：按 gap 条件聚合的 linear 任务统计
  - `accuracy_by_number*.json`：按数字聚合的随机任务统计（全体/BLV/Sighted）
- 可视化 HTML：
  - `distribution.html` / `distribution_compare.html`：分布/对比类可视化
  - `draw_box.html` / `draw_box_wilcoxon.html`：箱线图与 Wilcoxon 相关可视化
  - `gap_accuracy.html` / `gap_accuracy_trend.html`：gap 条件下的准确率趋势可视化
  - `draw_compare_gap.html`：compare 任务在不同 gap 下 BLV 与 Sighted 的对比可视化

---

## 参与者匿名化约定

正式实验的参与者已经在文件层面完成匿名化，所有参与者目录统一命名为：

- `P1`–`P26`
- 其中：
  - `P17`–`P26` 代表 BLV 参与者（盲人/低视力用户）
  - `P1`–`P16` 代表 Sighted 参与者（明眼用户）

所有统计脚本中只通过 `P17`–`P26` 这组 ID 来指定 BLV 参与者列表，例如：

```python
directory_path = "formal_study"
blind_participants = ["P17", "P18", "P19", "P20", "P21", "P22", "P23", "P24", "P25", "P26"]
```

结果文件中，如 `result/sighted.json` 等，顶层 key 也已经替换为对应的 `P*` ID，不再暴露原始姓名。

---

## 原始数据格式（formal_study）

`formal_study/P*/*.json` 中，每条答题记录通常包含字段（示例）：

- `question_id`：题目 ID，例如：
  - `spatial-random-...`
  - `spatial-linear-...`
  - `spatial-compare-...`
  - `pitch-random-...`
  - `pitch-linear-...`
  - `pitch-compare-...`
- `answer`：参与者作答
- `correct_answer`：正确答案
- `data_index`：部分任务用于区分 gap 条件（例如 GAP_3 / GAP_6 / GAP_9）

各个脚本会基于以上字段进行聚合统计（准确率、平均误差等）。

---

## 数据处理脚本与产物

### 1. 汇总全体 / BLV / Sighted 结果（deal_data.py）

从 `formal_study/` 读取所有参与者数据，按任务维度聚合，得到全体参与者与不同人群的表现。

主要输出：

- `all_results.json`
- `blind_results.json`
- `sighted_results.json`

运行方式：

```bash
python deal_data.py
```

---

### 2. 按数字统计随机任务准确率（accuracy_by_number.py）

统计随机任务在不同 `correct_answer`（-10～10）下的完全正确率，并分别输出全体 / BLV / Sighted 的结果。

主要输出：

- `accuracy_by_number.json`
- `accuracy_by_number_blv.json`
- `accuracy_by_number_sighted.json`

运行方式：

```bash
python accuracy_by_number.py
```

脚本内部会自动使用上面的 `blind_participants` 列表，将 `P17`–`P26` 视为 BLV 人群。

---

### 3. 计算 linear 任务的 gap 趋势（calculate_trend.py）

根据 `data_index` 将题目映射到不同的 gap 条件（例如 GAP_3 / GAP_6 / GAP_9），分别统计 BLV、Sighted 与全体参与者在各个 gap 下的正确率。

主要输出：

- `gap_all_results.json`
- `gap_blind_results.json`
- `gap_sighted_results.json`

运行方式：

```bash
python calculate_trend.py
```

这些结果文件会被 `gap_accuracy_trend.html` 等可视化页面使用。

---

### 4. 计算 compare 任务在不同 gap 下的正确率（calculate_compare_gap.py）

对 compare 任务（spatial-compare / pitch-compare）在不同 gap（GAP_0 / GAP_3 / GAP_6 / GAP_9）下进行统计，分别输出 BLV、Sighted 以及合并结果。

主要输出（位于 `result/` 目录）：

- `new_blv_compare.json`
- `new_sighted_compare.json`
- `new_combine_compare.json`

运行方式：

```bash
python calculate_compare_gap.py
```

`draw_compare_gap.html` 会使用这些结果进行柱状图对比可视化。

---

## 可视化与结果查看

所有 HTML 可视化文件（如 `draw_compare_gap.html`、`gap_accuracy_trend.html`、`distribution.html` 等）均为纯前端页面，通过 D3.js 读取同目录或 `result/` 下的 JSON 文件进行绘制。

典型查看方式（本仓库根目录）：

```bash
python -m http.server 8000
```

然后在浏览器中访问：

- `http://localhost:8000/draw_compare_gap.html`
- `http://localhost:8000/gap_accuracy_trend.html`
- `http://localhost:8000/distribution.html`
- `http://localhost:8000/draw_box.html`

部分页面内置了导出功能，例如：

- `draw_compare_gap.html` 与 `gap_accuracy_trend.html`：
  - 提供“下载图像”按钮
  - 将 BLV 与 Sighted 两张图连同图例合并为一张高分辨率 PNG
  - 文件名统一为：`gap_diff_comparison.png`

---

## 推荐使用流程（从原始数据到图表）

1. 将正式实验的原始结果按参与者放置在 `formal_study/P*/` 下（遵守现有 ID 命名），结构与现有 JSON 示例保持一致。
2. 运行基础聚合脚本：
   - `python deal_data.py`
   - `python accuracy_by_number.py`
   - `python calculate_trend.py`
   - `python calculate_compare_gap.py`
3. 启动本地 HTTP 服务：
   - `python -m http.server 8000`
4. 在浏览器中打开相关 HTML 页面，查看或下载图表：
   - compare gap、gap 趋势、分布、箱线图等。

如需重新定义 BLV / Sighted 划分，只需在相关脚本中修改 `blind_participants = [...]` 中的 P 编号列表即可。

---

## 注意事项

- 匿名化约定是通过目录名和结果文件中的 key 实现的，脚本中不再出现真实姓名。
- 如果新增参与者或调整人数，需要同步：
  - 更新 `formal_study/` 下的目录命名
  - 更新脚本中的 `blind_participants` 列表
- 所有脚本均假设当前工作目录为本仓库根目录执行。
