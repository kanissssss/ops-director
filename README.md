# ops-director

**研社长「短视频负责人」** 单仓库：用 **OpenClaw + Chrome** 做多平台数据采集，用 **Markdown Skill** 覆盖文案、复盘、客户与售后；人格与记忆在根目录，能力在 **`skills/`**。

---

## 项目简介

| 模块 | 说明 |
|------|------|
| **`SOUL.md`** | Agent 人格、品牌、禁忌、关键词、`memory/` 规则 |
| **`skills/OPS-SEARCH/`** | 抖音 / 小红书 / 视频号 / B 站等 **采集**（Node 可编程部分 + 提取器 + Pipeline） |
| **`skills/content-*` 等** | 文案、复盘、CRM、售后（**SKILL.md** 规范，由模型按文档执行） |
| **`memory/`** | 跨对话持久化（优化记录、选题、FAQ、售后日志、`clients/`） |

**边界说明**：哪些目录可 `require`、哪些仅文档 + 浏览器，见 **`AGENTS.md`** 与 **`TOOLS.md`**，避免调用不稳定。

---

## 快速开始

1. **环境**：macOS/Linux，**Chrome**，**OpenClaw**；若跑 Node 采集脚本则需 **Node.js 18+**。  
2. **浏览器**：按 **`TOOLS.md`** 使用 `openclaw` 等 profile，保证创作者后台已登录。  
3. **人格**：把本仓库作为 OpenClaw 工作区根目录，确保能读到 **`SOUL.md`**。  
4. **采集（代码路径）**：在仓库根执行：
   ```javascript
   const dy = require('./skills/OPS-SEARCH/douyin-ops');
   const xhs = require('./skills/OPS-SEARCH/xiaohongshu-search');
   // await dy.run('checkLogin', {});
   ```
5. **Pipeline**：见 **`TOOLS.md`** 预置工作流名与 `action` 写法。  
6. **Cursor**：规则在 **`.cursor/rules/ops-director.mdc`**（拷贝项目时一并带上）。

---

## 目录树

```
ops-director/
├── SOUL.md
├── AGENTS.md
├── TOOLS.md
├── USER.md
├── AGENT_PROFILE.md
├── AGENT_HANDOVER.md
├── README.md                 # 本文件
├── memory/
│   ├── optimization-log.md
│   ├── content-ideas.md
│   ├── after-sales-log.md
│   ├── faq.md
│   └── clients/             # 客户档案（见 clients/README.md）
├── docs/
│   ├── README.md             # 文档分工说明
│   ├── RUNBOOK.md            # 迁入 OpenClaw 时与官方文档的衔接
│   └── context-bootstrap.md  # 新会话对齐
├── .cursor/
│   └── rules/
│       └── ops-director.mdc
└── skills/
    ├── OPS-SEARCH/
    │   ├── _extractors/       # 统一提取脚本（权威）
    │   ├── _patterns/
    │   ├── _pipeline/
    │   ├── _utils/
    │   ├── douyin-ops/
    │   ├── douyin-search/
    │   ├── xiaohongshu-ops/
    │   ├── xiaohongshu-search/
    │   ├── weishi-ops/
    │   ├── bili-ops/
    │   └── bili-search/
    ├── content-writer/
    ├── content-optimizer/
    ├── client-crm/
    └── after-sales/
```

---

## 文档怎么读

| 需求 | 文件 |
|------|------|
| 人格 / 记忆路径 | **`SOUL.md`** |
| 日常路由、Markdown vs Node、平台差异 | **`AGENTS.md`** |
| 浏览器、`require`、Pipeline、提取器 | **`TOOLS.md`** |
| 能力对应目录 | **`AGENT_PROFILE.md`** |
| 维护、Pipeline 白名单、`index.js` 表 | **`AGENT_HANDOVER.md`** |
| 文档索引（AGENTS / PROFILE / HANDOVER） | **`docs/README.md`** |
| 放进 OpenClaw workspace、与官方 Skill 文档衔接 | **`docs/RUNBOOK.md`** |

---

## 环境

- OpenClaw + Chrome  
- Node.js 18+（可选，仅用于 OPS-SEARCH 内 JS / Pipeline）  

---

## Cursor 工作区

**`.cursor/rules/ops-director.mdc`**（`alwaysApply: true`）摘要指向 **`AGENTS.md`** 与 **`docs/README.md`**。若 Cursor 设置里重复挂载了 `AGENTS.md`，可二选一以免重复。

---

## 许可

MIT（若仓库内有 LICENSE 则以文件为准）。
