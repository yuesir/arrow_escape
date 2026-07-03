# Arrow Escape（箭头解密）核心要点分析

> 本文从第一性原理出发，对 `arrow_escape` 项目的核心机制进行拆解，作为后续开发"关卡配置网页"的设计依据与数据规范参考。
> 所有结论均来源于对源码（`assets/Script/*`、`assets/resources/Data/mapdata.txt`、`js_version/index.html`）的实际分析。

---

## 一、第一性原理：这个游戏到底是什么

把游戏剥到最底层，它只有三个要素：

1. **一个有限二维网格**（`width × height`），每个格子要么"空"，要么"被某条箭头路径占据"。
2. **若干条箭头路径（path）**：每条路径是一串相连的格子点（首尾相邻、横平竖直）。每条路径有一个由"倒数第二个点 → 最后一个点"决定的方向（上/右/下/左）。
3. **一个出口条件**：一条箭头只有当它的箭尖方向上、直至网格边界之间没有任何其它箭头格子阻挡时，才能"射出"（run out）。

玩家的全部操作就是：**点击一条"当前能射出"的箭头，把它移走**。

- 移对了 → 这条箭头消失，剩下网格变空，给更多箭头腾出空间。
- 点错（点到的箭头当前被挡住）→ 扣 1 点生命值，并提示"冲突"。
- 生命值（默认 3）耗尽 → 失败。
- 所有箭头都被移走 → 通关。

> 一句话本质：**这是一个"出栈顺序"拓扑排序谜题**。箭头之间的"遮挡关系"构成一个有向图，玩家要在有限次错误尝试内，找到一个能依次清空的拓扑序。

---

## 二、核心数据模型（关卡配置的根基）

### 2.1 关卡字符串格式（最关键，必须遵守）

每关就是一行字符串，格式为：

```
<width>;<height>;<path1>|<path2>|...|<pathN>
```

其中：

| 字段 | 含义 | 示例 |
|------|------|------|
| `width` | 网格列数 | `30` |
| `height` | 网格行数 | `30` |
| 每个 `path` | 用逗号分隔的一串**格子索引** | `686,656,626,596,595,...` |

**格子索引（index）→ 坐标 的换算公式**（代码 `GameMapData.CreateObjectByStr` / `loadData`）：

```
x = index % width
y = floor(index / width)
```

注意：`index` 的取值范围是 `[0, width*height)`，**原点 (0,0) 在左上角**，y 向下递增。

### 2.2 关卡文件结构

所有关卡以 **JSON 字符串数组**形式存于：

- Cocos 版本：`assets/resources/Data/mapdata.txt`（被 `cc.resources.load("Data/mapdata")` 加载，`JSON.parse` 解析）
- JS 版本：`js_version/mapdata.txt`

数组里**每个元素是一关**（一行关卡字符串），关卡之间用数组的下标区分。当前项目内置 12 关（前 3 关 30×30，后 9 关 42×42）。

### 2.3 路径（arrow）对象的内部结构

解析后，每条路径在内存中是这样的对象（见 `GameMapData.loadData`）：

```ts
{
  path: [[x0,y0], [x1,y1], ..., [xn,yn]],  // 点序列
  direction: 0|1|2|3,                       // 由 path[n-1]→path[n] 推导
  has_runout: boolean,                       // 是否已被移出
  animation_index: number                    // 动画帧进度
}
```

方向编码（见 `getDirection`）：

| direction | 含义 | 推导条件（p1→p2） |
|-----------|------|-------------------|
| `0` | 向上 (up)   | `x` 相同且 `p1.y > p2.y` |
| `1` | 向右 (right)| `y` 相同且 `p1.x < p2.x` |
| `2` | 向下 (down) | `x` 相同且 `p1.y < p2.y` |
| `3` | 向左 (left) | `y` 相同且 `p1.x > p2.x` |

> **关键结论：方向完全由路径最后两个点决定，不能手动指定。** 关卡编辑器只要让用户画"折线"，方向会自动算出。

### 2.4 占用矩阵 user_data

`user_data[y][x]`：
- `0` = 空格
- `10000 + i` = 第 `i` 条箭头的路径覆盖了这个格子

这个 `+10000` 的偏移是**占用判定的核心**。`canRunOut` 在检查"前方是否被挡"时，遍历前方整行/整列，只要遇到 `> 0` 的格子就认为被挡住。

---

## 三、胜负与生命判定规则（编辑器必须校验的逻辑）

### 3.1 可射出条件 `canRunOut(point, direction, data)`

以箭尖点为起点，沿 `direction` 方向扫描到网格边界：

- 向上 (0)：检查 `data[0..py-1][px]` 是否全为 0，或 `py==0` 直接到边界。
- 向右 (1)：检查 `data[py][px+1..width-1]` 是否全为 0，或 `px==width-1`。
- 向下 (2)：检查 `data[py+1..height-1][px]` 是否全为 0，或 `py==height-1`。
- 向左 (3)：检查 `data[py][0..px-1]` 是否全为 0，或 `px==0`。

**任何一格 `>0` 就不能射出。**

### 3.2 玩家点击行为 `userAction(index)`

返回值约定（编辑器预览/校验需复用）：

| 返回值 | 含义 |
|--------|------|
| `>= 0` | 成功，返回被移走的箭头索引 |
| `-1`   | 点到的格子不是箭头 / 该箭头已移走（无操作） |
| `-99`  | 是箭头但**当前被挡住**，扣 1 命，触发"冲突"动画 |

### 3.3 生命值

- `max_life = 3`、`current_life = 3`（写死在 `GameMapData` 字段初始值）。
- 每次返回 `-99` 扣 1 命。
- `hasFailed()`：`current_life <= 0`。
- `hasFinished()`：所有箭头 `has_runout == true`。
- **生命值目前是全局常量，关卡字符串里没有它的字段**——若编辑器要支持"每关自定义生命数"，需要扩展数据格式（见第六节）。

### 3.4 关卡可解性自检（`testCurrentData`）

代码里已有一个"模拟求解"的私有方法：不断扫描所有箭头，把当前可射出的全部射出，循环到没有变化为止；最后看剩余箭头数。**编辑器应当复用这个逻辑作为"关卡合法性校验"**：剩余数 = 0 才说明这关至少存在一个解。

---

## 四、运行时数据流（编辑器输出要对接的下游）

```
mapdata.txt (JSON 数组)
   │  cc.resources.load
   ▼
DataManager (单例)  ── getCurrentLevelIndex() 用 localStorage["level_index"] 记录进度
   │  getCurrentLevelDataString()
   ▼
GameView.initGameView()
   │  GameMapData.CreateMapByStr(str)   ← 字符串→对象
   ▼
GameMapData (持有 arrowDataArray / user_data)
   │  updateMapDisplay() → drawGirdPoint() + drawPathArrow()
   ▼
cc.Graphics 绘制：网格点 + 彩色折线 + 末端三角箭头
   │  用户点击 → locationGirdIndex() 反算格子 → userAction()
   ▼
成功 → arrowRunOut() → 推入 runoutArray → drawRunoutPathArrow() 播放飞出动画
失败(-99) → bgError 闪红
通关/失败 → succeedNode / failedNode
```

进度持久化：`cc.sys.localStorage` 的 `"level_index"`。
关卡列表页：`LevelScene` 把每关字符串塞进 `LevelItem` 预览图，点击进入 `GameScene`。

> 对编辑器而言：**只要能产出合法的关卡字符串数组并替换 `mapdata.txt`（或提供一个可被加载的资源），就能无缝接入游戏。**

---

## 五、视觉/渲染要点（编辑器预览需要复刻的部分）

来自 `GameView` / `LevelItem`：

1. **网格点**：每个格子画一个灰色小圆点（`drawGirdPoint`）。`max(w,h) >= 30` 时线宽变细（2px，否则 3px）。
2. **箭头路径**：用折线连接 path 各点，末端画三角箭头（`calcArrowPoints`），方向决定三角形偏移。
3. **配色**：`default_color_arr`（17 种 HEX 色），第 `i` 条箭头取 `color_arr[i % 17]`。`color_mode==1` 为彩色模式，否则全黑。
4. **格子尺寸自适应**：`e_w = min(w*0.98/num_w, w*0.33)`，居中布局（`offset_x/offset_y`）。
5. **飞出动画**：`animate_gird_len = 4`（每个格子分 4 个子帧），`animate_duration = 0.01s`。被移走的箭头沿其方向匀速滑出屏幕，滑出 bbox 后从 `runoutArray` 移除。
6. **点击命中**：把触摸点转成节点坐标，再除以 `e_w/e_h` 得到格子下标。

### 预设尺寸表（`default_size_arr`，可作为编辑器"难度模板"下拉项）

```
[9,15], [15,25], [21,35], [30,50], [42,70]
```
（注：现有内置关卡实际用的是 30×30 和 42×42。）

---

## 六、为"关卡配置网页"梳理的可配置维度

基于第一性原理 + 现有数据结构，编辑器应至少支持以下配置项：

### 必填项（构成关卡字符串的硬约束）
| 配置项 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| `width` | int | ≥1 | 网格列数 |
| `height` | int | ≥1 | 网格行数 |
| `paths` | 路径数组 | 每条 ≥2 个点 | 箭头路径集合 |

### 路径（path）绘制约束（编辑器必须强制校验）
1. 每条路径至少 **2 个点**（代码里 `path_arr.length >= 2` 才会创建箭头）。
2. **相邻点必须正交相邻**（仅水平/垂直相连，不能斜跨、不能跳跃多格）——否则 `getDirection` 会返回 `-1`，渲染和判定都会异常。
   - 严格约束：`|dx|+|dy| == 1`。
3. **同一条路径内不能自我重叠**（点不能重复占用，否则 `user_data` 会被多次覆盖）。
4. **不同路径之间不能占用同一格子**（占用矩阵冲突，会导致其中一条箭头"看不见"）。
5. 路径的方向由末两点决定，所以**末端朝向决定了箭头射出方向**——这是关卡难度的核心杠杆。

### 校验项（编辑器"保存/发布"按钮的前置条件）
1. **格式合法**：宽度高度匹配、索引在 `[0, width*height)` 内。
2. **占用不冲突**：所有路径点并集大小 == 各路径点数之和。
3. **正交相邻**：每条 path 的相邻点满足曼哈顿距离 1。
4. **至少有解**：复用 `testCurrentData` 逻辑跑一遍贪心清空，剩余 0 才允许发布。
   - 可选：报告"最少需要的最小生命数"或"是否存在唯一解"等增强信息。

### 可选扩展项（需要扩展数据格式）
| 配置项 | 现状 | 建议格式扩展 |
|--------|------|-------------|
| 生命数 | 全局写死 3 | 在关卡字符串前加字段，或改为 JSON 对象 `{width,height,life,paths}` |
| 关卡标题/编号 | 由数组下标隐式决定 | 加 `name` 字段 |
| 提示/限制步数 | 无 | 可加 `par` / `maxMoves` |
| 路径自定义配色 | 用 `i % 17` 自动取色 | 可加每条 path 的 `color` |

> **兼容性建议**：为不破坏现有 `mapdata.txt` 的纯字符串数组加载逻辑，编辑器导出时仍产出标准 `"w;h;p1|p2|..."` 字符串；扩展项用**旁路 JSON**（如每关一个 `meta` 对象数组）单独存储，游戏端做向后兼容读取。

---

## 七、第一性原理视角下的"关卡设计方法论"

把谜题抽象成"遮挡有向图"，难度由以下因素决定：

1. **遮挡链长度**：A 挡 B、B 挡 C、C 挡 D……链越长，玩家需要逆序思考（先移 D 再 C 再 B 再 A）。
2. **遮挡分支与环**：若存在"互相遮挡"的环，则该关卡**无解**（`testCurrentData` 会剩 >0）。编辑器要能检测并警告。
3. **可用生命 vs 必然试错次数**：生命固定 3，意味着玩家最多只能错 2 次还通关；越复杂的遮挡图越容易点错。
4. **网格稀疏度**：网格越大、空格越多，单条箭头射出条件越容易满足，但路径设计自由度也越高。
5. **末端方向多样性**：所有箭头都朝同一方向会让谜题退化为简单排序；混合四向 + 互相垂直遮挡才有"解谜感"。

### 编辑器设计建议
- 提供"遮挡关系图"的可视化（哪条挡哪条），帮助作者理解关卡结构。
- 提供"一键求解/演示"按钮（复用 `testCurrentData` 的贪心策略即可给出一个合法解，不保证最优）。
- 提供"随机生成"模板：按 `[9,15]` 等预设尺寸，随机铺设若干条朝向四向的短路径，再用 `testCurrentData` 过滤掉无解的。
- 提供"反向编辑"：让作者指定"想要的清空顺序"，自动反推路径摆放。

---

## 八、关键源码索引（便于后续对接）

| 关注点 | 文件 | 关键符号 |
|--------|------|----------|
| 关卡字符串解析 | `assets/Script/GameMapData.ts` | `CreateObjectByStr` / `CreateMapByStr` / `loadData` |
| 占用矩阵与方向 | 同上 | `updateUserDataFromArrowData` / `getDirection` |
| 可射出判定 | 同上 | `canRunOut` |
| 点击结果 | 同上 | `userAction`（返回 `>=0` / `-1` / `-99`） |
| 关卡可解性自检 | 同上 | `testCurrentData`（私有，编辑器可提取复用） |
| 胜负判定 | 同上 | `hasFinished` / `hasFailed` |
| 字符串导出（编辑器反向用） | 同上 | `getTargetDataFormatString` |
| 关卡数据加载/进度 | `assets/Script/DataManager.ts` | 单例 + `localStorage["level_index"]` |
| 游戏渲染与交互 | `assets/Script/GameView.ts` | `drawPathArrow` / `userAction` / `locationGirdIndex` |
| 关卡列表预览 | `assets/Script/LevelScene.ts` + `LevelItem.ts` | `initMapDataDisplay` |
| 内置关卡数据 | `assets/resources/Data/mapdata.txt` | JSON 字符串数组 |
| 原生 JS 参考实现 | `js_version/index.html` + `js_version/mapdata.txt` | 纯网页版（编辑器的最佳参考） |

---

## 九、编辑器落地最小闭环（建议）

1. **数据层**：实现一个 `LevelStringCodec`，提供 `encode({width,height,paths}) → "w;h|p1|p2"` 与 `decode(str) → obj`，严格对标 `GameMapData` 的解析规则。
2. **画布层**：复刻 `drawGirdPoint` + `drawPathArrow` 的逻辑（Canvas 2D 即可，参考 `js_version/index.html`）。
3. **交互层**：
   - 拖拽连续选格画路径（约束正交相邻）。
   - 点击删除/移动路径。
   - 末端方向指示器（高亮最后一段的朝向）。
4. **校验层**：保存前跑"占用冲突 + 正交相邻 + `testCurrentData` 可解性"三连校验。
5. **导出层**：导出单行关卡字符串，或整体导出为新的 `mapdata.txt`（JSON 数组）直接替换资源文件。

完成以上五步，编辑器即可产出与现有游戏 100% 兼容的关卡。
