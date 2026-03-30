# 工具使用规范

人格与记忆见 **`SOUL.md`**；业务路由与 **Markdown vs Node** 边界见 **`AGENTS.md`**（请先读其中的「框架结构」「OPS-SEARCH 采集路由 + 实现方式」）。

---

## 调用方式速查（避免后期调用不稳定）

### 1）Markdown Skill（无 Node）

| 目录 | 调用方式 |
|------|----------|
| `skills/content-writer` | 只读 **`SKILL.md`**，由 Agent 按规范生成内容 |
| `skills/content-optimizer` | 同上 |
| `skills/client-crm` | 同上 |
| `skills/after-sales` | 同上 |

**禁止**：`require('skills/content-writer')` 等（目录下无 `index.js`）。

### 2）OPS-SEARCH：带 `index.js`（可 `require` + Pipeline）

**路径均相对仓库根**：

```javascript
const dy = require('./skills/OPS-SEARCH/douyin-ops');
const xhsOps = require('./skills/OPS-SEARCH/xiaohongshu-ops');
const xhsSearch = require('./skills/OPS-SEARCH/xiaohongshu-search');

// 示例：单动作（具体 action 名见各 skill 的 listActions）
// await dy.run('checkLogin', {});
// await xhsSearch.run('search', { query: '关键词' });
```

**Pipeline / `pipeline-engine` 仅识别以下 skill 名**（与 `resolveSkillPath` 一致）：  
`douyin-ops`、`xiaohongshu-ops`、`xiaohongshu-search`。  
步骤写法：`action: 'skill-name.actionName'`，例如 `douyin-ops.accountOverview`。

### 3）OPS-SEARCH：无 `index.js`（文档 + 浏览器脚本）

| 目录 | 怎么用 |
|------|--------|
| `douyin-search`、`weishi-ops`、`bili-ops`、`bili-search` | 读 **`SKILL.md`** / **`reference.md`**；数据用 **`_extractors/`** 内对应脚本在 **`evaluate_script`** 里执行，或按 OpenClaw 浏览器步骤操作 |

**禁止**：对上述目录使用 **`require(...)`** 或 **Pipeline `action`**（除非已新增 `index.js` 并在引擎注册）。

---

## 提取器（`skills/OPS-SEARCH/_extractors/`）

页面内通过 **`evaluate_script`** 注入/执行；**权威脚本**在 **`_extractors/*.js`**。  
部分 skill 目录另有 **`extractor.js`**（薄封装，`require` 同 `_extractors`），便于路径统一：`douyin-search`、`weishi-ops`、`bili-ops`、`bili-search` 等；**小红书 / 抖音 ops** 仍使用各自目录内完整 **`extractor.js`**。  
模式库：`skills/OPS-SEARCH/_patterns/index.js`。

| 平台 | 典型方法（见各文件导出） |
|------|--------------------------|
| 小红书 | `searchResults`、`userProfile`、`noteDetail`、`isLoggedIn` |
| 抖音 | `searchResults`、`creatorAccount`、`dataCenter` |
| 视频号 | `userProfile`、`getShadowRoot` |

返回约定：`status`（success / partial / error）、条数默认 **≤10**。

---

## 浏览器

- **Profile**：`openclaw`（已登录会话）  
- **优先级**：`evaluate_script`（JSON）→ 文本快照 → 截图（登录/异常）  
- **直链示例**：小红书笔记管理 `https://creator.xiaohongshu.com/new/note-manager`；抖音创作者 `https://creator.douyin.com`；更多见各平台 `reference.md` / `SKILL.md`  

---

## Pipeline（`skills/OPS-SEARCH/_pipeline/`）

**仅**编排 **带 `index.js`** 的三个 skill；定义见 **`workflows.js`**，引擎见 **`pipeline-engine.js`**。

| 工作流 | 说明 |
|--------|------|
| `douyinAccountOverview` | checkLogin → accountOverview |
| `douyinVideoList` | checkLogin → videoList |
| `xhsSearchByKeyword` | `xiaohongshu-search.search`（上下文需含 `query`） |
| `xhsAccountOverview` | checkLogin → accountOverview |

```javascript
const { runWorkflow } = require('./skills/OPS-SEARCH/_pipeline/workflows');
await runWorkflow('xhsSearchByKeyword', { query: '关键词' });

const { SkillPipeline } = require('./skills/OPS-SEARCH/_pipeline/pipeline-engine');
const p = new SkillPipeline({
  name: 'custom',
  steps: [
    { name: 'a', action: 'douyin-ops.checkLogin' },
    { name: 'b', action: 'douyin-ops.accountOverview' }
  ]
});
await p.run({});
```

**说明**：动作执行依赖真实浏览器与会话；本地 `run()` 仅保证**模块加载与接口存在**，是否在页面里跑通取决于 OpenClaw 环境。

---

## 场景 → 能力

| 场景 | 去哪 |
|------|------|
| 可编程采集（Node/Pipeline） | `douyin-ops`、`xiaohongshu-ops`、`xiaohongshu-search` |
| 文档 + 浏览器 / extractor | `OPS-SEARCH` 内其余子目录 |
| 文案、复盘、客户、售后 | 四个 Markdown Skill 目录 |

---

## Token / 成本

单次采集尽量结构化、少条数；复杂页优先 JS 提取，避免整页快照。
