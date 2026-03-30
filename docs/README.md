# 文档地图

根目录文件较多时，按**用途**选用，避免与 **`SOUL.md`**（人格唯一来源）混淆。

**稳定调用**：`AGENTS.md` 与 `TOOLS.md` 已写明 **Markdown Skill vs OPS-SEARCH（Node / 仅文档）**；执行前先看这两处的表格。

**迁入 OpenClaw**：见 **`RUNBOOK.md`**（与官方文档的衔接、部署检查清单，不重复 Skill 规格）。

## 三类「Agent」相关文件（不冲突）

| 文件 | 读谁 | 不重复什么 |
|------|------|------------|
| **`AGENTS.md`** | 日常操作：Skill 怎么选、平台差异、输出模板、异常处理 | 不写长人格段落；指向 **SOUL** |
| **`AGENT_PROFILE.md`** | 一页纸：能力映射、与 USER 的关系 | 不写执行细则；细则在 **AGENTS** / **TOOLS** |
| **`AGENT_HANDOVER.md`** | 工程续接：目录约定、Pipeline、已实现模块、已知 DOM 事实 | 不写话术与路由表；路由在 **AGENTS** |

**关系**：`SOUL`（人格）→ `USER`（老板背景）→ `AGENTS`（怎么做）→ `TOOLS`（浏览器与代码路径）。`AGENT_PROFILE` 是能力索引；`AGENT_HANDOVER` 是维护者笔记。

## 其他根文件

| 文件 | 用途 |
|------|------|
| **`SOUL.md`** | 人格、品牌、全局规则、关键词、`memory/` 说明 |
| **`TOOLS.md`** | 提取器、浏览器、Pipeline、`require` 示例 |
| **`USER.md`** | 账号与偏好（可被 Agent 引用） |
| **`memory/`** | 运行时持久化内容（非说明文档） |

## 本目录

| 文件 | 用途 |
|------|------|
| **`RUNBOOK.md`** | 迁入 OpenClaw：与官方 Skill 文档的衔接、部署检查清单 |
| **`context-bootstrap.md`** | 新会话/新人快速对齐（从根目录迁入，避免与配置混放） |
