# OpenClaw 部署与运行（本仓库）

本文是 **ops-director 在 OpenClaw 里落地时的操作层说明**，**不替代**官方文档。  
官方以 [Skills](https://docs.openclaw.ai/skills)、[Creating Skills](https://docs.openclaw.ai/tools/creating-skills) 为准；本文件只做：**路径对齐、检查清单、与研社长项目的衔接**。

---

## 与官方设计的关系（需不需要单独 RUNBOOK？）

| 内容 | 谁维护 |
|------|--------|
| Skill 格式、`SKILL.md` frontmatter、加载顺序、`metadata.openclaw.*` | **OpenClaw 官方文档** |
| 本仓库的 **SOUL / AGENTS / TOOLS / memory、OPS-SEARCH Node 边界** | **本仓库**（`AGENTS.md`、`TOOLS.md`） |
| 把仓库拷进 OpenClaw workspace、开会话前要满足什么 | **本文（RUNBOOK）** |

结论：**需要一份「项目侧」薄 RUNBOOK**（即本文），否则只有官方文档时，仍不知道 **研社长** 这套目录怎么放进 workspace、哪些必须带、哪些依赖浏览器/Node。  
**不需要**再写一本与官方重复的 Skill 规格书 —— 用链接指向官方即可。

---

## OpenClaw 里 Skill 从哪加载（摘要）

工作区内的 **`skills/`** 优先级高（详见官方 [Skills → Locations and precedence](https://docs.openclaw.ai/skills)）。  
本仓库已按 **`skills/<name>/SKILL.md`** 组织，与 AgentSkills / OpenClaw 预期一致。

---

## 部署检查清单（迁入 OpenClaw workspace 前）

1. **整棵目录**拷入目标 workspace 根（至少包含）：
   - `SOUL.md`、`AGENTS.md`、`TOOLS.md`、`USER.md`
   - `memory/`（含模板）
   - `skills/`（含 `OPS-SEARCH` 与四个 Markdown Skill）
   - `docs/`（可选，含本文）
2. **新会话**：官方建议改 skill 后 **`/new` 或重启 gateway**，使技能快照刷新。
3. **验证**：`openclaw skills list`（以你本机 CLI 为准）是否能看到各 skill 的 `name` / `description`。
4. **浏览器类采集**：`TOOLS.md` 中的 `openclaw` profile、Chrome 调试端口与 **`openclaw.json`** 里 `browser.enabled` 等按官方 [Skills gating](https://docs.openclaw.ai/skills) 配置。
5. **Node / Pipeline**：仅 **`OPS-SEARCH`** 下带 `index.js` 的 skill；在 **宿主机**跑脚本时需在仓库根执行 `require('./skills/OPS-SEARCH/...')`，与 OpenClaw 内「模型读 SKILL」是两条线，见 **`AGENTS.md`**。

---

## 本仓库独有概念（官方文档不会写）

| 路径 | 作用 |
|------|------|
| `SOUL.md` | 人格与全局规则（OpenClaw 的 agent 人格应与此对齐） |
| `AGENTS.md` | Markdown Skill vs 可 `require` 的 OPS-SEARCH 边界 |
| `memory/` | 跨对话文件；Skill 里约定读写见 `SOUL.md` |
| `skills/OPS-SEARCH/_extractors/` | 浏览器内注入脚本；各 skill `extractor.js` 见 `TOOLS.md` |

---

## 相关链接（官方）

- [Skills（加载、优先级、安全、token）](https://docs.openclaw.ai/skills)  
- [Creating Skills](https://docs.openclaw.ai/tools/creating-skills)  
- [Skills config](https://docs.openclaw.ai/tools/skills-config)  
- 完整索引：[llms.txt](https://docs.openclaw.ai/llms.txt)  

---

## 与 `docs/README.md` 的分工

- **`docs/README.md`**：仓库内 **AGENTS / PROFILE / HANDOVER** 文档分工。  
- **`docs/RUNBOOK.md`（本文）**：**OpenClaw 运行时**怎么接、查什么官方页、本仓库多出来的约定是什么。
