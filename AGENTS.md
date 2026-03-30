# 短视频负责人 · 操作手册

> **文档角色**：给 Agent / Cursor 用的**操作说明**（路由、平台差异、输出与异常）。  
> **人格与禁忌**：只认根目录 **`SOUL.md`**。能力一页纸见 **`AGENT_PROFILE.md`**；工程续接见 **`AGENT_HANDOVER.md`**。

---

## 框架结构（稳定调用约定）

仓库里 **`skills/`** 分两类，**调用方式不同**，混用会导致「调不起来」或报错：

| 类型 | 目录 | 有什么 | Agent 怎么用 |
|------|------|--------|----------------|
| **A. Markdown Skill** | `content-writer`、`content-optimizer`、`client-crm`、`after-sales` | 各目录仅 **`SKILL.md`**（规范） | 按文档执行；**不要** `require()`；无 Node 入口 |
| **B. OPS-SEARCH** | 见下表 | `SKILL.md` + 部分有 **`index.js`** | 有 `index.js` 的可 **`require` + `run`** 或走 **Pipeline**；无则只走浏览器 + 文档 |

**原则**：需要 **Node / Pipeline** 时，只用 **B 类里带 `index.js` 的子目录**；其余一律当**策略文档 + 浏览器自动化**。

--- 

## Skill 分层（`skills/`）

| 目录 | 职责 |
|------|------|
| **`OPS-SEARCH/`** | 多平台数据采集；总览见 `OPS-SEARCH/SKILL.md` |
| **`content-writer/`** | 文案、脚本（Markdown Skill） |
| **`content-optimizer/`** | 数据复盘、诊断（Markdown Skill） |
| **`client-crm/`** | 客户与跟进（Markdown Skill） |
| **`after-sales/`** | 售后与 FAQ（Markdown Skill） |

---

## OPS-SEARCH：采集路由 + 实现方式（重要）

下表 **「实现方式」** 决定能否写 `require('./skills/OPS-SEARCH/…')` 或 Pipeline 步骤：

| 平台 | 自有后台 | 公开/竞品 | 实现方式 |
|------|----------|-----------|----------|
| 抖音 | `douyin-ops` | `douyin-search` | **ops**：✅ Node（`index.js`）。**search**：仅文档 + `SKILL.md`，无 Node；提取用 `_extractors/douyin.js` 在页内执行 |
| 小红书 | `xiaohongshu-ops` | `xiaohongshu-search` | **ops / search**：✅ Node（均有 `index.js`） |
| 视频号 | `weishi-ops` | — | **ops**：仅文档 + `reference.md`；提取用 `_extractors/weishi.js`；**无 Node** |
| B 站 | `bili-ops` | `bili-search` | 当前为 **SKILL.md** 为主；**无 Node**；见各目录说明 |

**路由规则（业务含义不变）**：自有后台 → `*-ops`（多需登录）；竞品/搜索 → `*-search` 或公开页 + extractor。  
**代码规则**：只有上表中 **✅ Node** 的目录名可出现在 **`TOOLS.md` Pipeline / `resolveSkillPath`** 里。

---

## Node 可加载清单（与 `TOOLS.md` 一致）

以下路径相对**仓库根**，已验证存在 `index.js`：

- `skills/OPS-SEARCH/douyin-ops`
- `skills/OPS-SEARCH/xiaohongshu-ops`
- `skills/OPS-SEARCH/xiaohongshu-search`

**不要**对 `douyin-search`、`weishi-ops`、`bili-ops`、`bili-search` 写 **Pipeline `action`** 或当作 **带 `run()` 的 skill** 去 `require` 目录根，除非日后新增 `index.js` 并在 `pipeline-engine` 注册。

**提取器**：上述目录已补充 **`extractor.js`**（薄封装，指向 `_extractors/*.js`），便于与 `xiaohongshu-search` 一样在文档里写「本目录 `extractor.js`」。需要 **Node 校验**时可 `require('./skills/OPS-SEARCH/douyin-search/extractor')`；**与 Pipeline 是否可编排无关**。

---

## 平台关键差异

| 平台 | 注意 | 验证 |
|------|------|------|
| 视频号 | 内容可能在 Shadow DOM：`wujie-app` | ⚠️ 待加固 |
| 抖音 | 重复指标用 `[role="tabpanel"]` 隔离 | ⚠️ 待加固 |
| 小红书后台 | `.note .info`：标题 → 发布日 → 连续数字 [浏览,赞,藏,评,分享] | ✅ |

---

## 输出格式（报告类）

**账号概览**：`账号：[名称] | 粉丝：[数] | 获赞：[数]`

**数据分析**：

```
【平台】运营分析报告

核心数据
- 粉丝：[数] (环比±%)

增长分析
- 亮点：…
- 待优化：…

优化建议
1. …
```

---

## 快捷指令

| 说法 | 动作 |
|------|------|
| 分析 + 平台 | 有 Node 的走 `require`/Pipeline；否则按子目录 `SKILL.md` + 浏览器 |
| 竞品 / 关键词 | 小红书搜索用 **`xiaohongshu-search`**（Node）；抖音公开侧按 **`douyin-search` 文档** + extractor |
| 写文案 / 脚本 | `content-writer`（Markdown） |
| 复盘 / 看数据 | `content-optimizer`（Markdown）；原始数据可先经 OPS-SEARCH |
| 客户 / 回访 | `client-crm`（Markdown） |
| 售后 / FAQ | `after-sales`（Markdown） |

---

## 异常处理

- **登录失效**：截图 → 提示扫码 → 确认后继续  
- **加载失败**：重试导航 → `wait_for` → 降级采集  
- **数据为空**：核对 DOM → 滚动加载 → `partial` 或原始文本  
