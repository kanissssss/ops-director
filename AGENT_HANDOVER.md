# 交接说明 · ops-director

> **文档角色**：给**维护者 / 续接开发**看的（目录事实、Pipeline、已知 DOM、易踩坑）。  
> 日常对话路由与输出格式仍以 **`AGENTS.md`** 为准。

## 仓库布局

- **单根目录**：人格 **`SOUL.md`**，记忆 **`memory/`**，能力 **`skills/`**。  
- **`skills/OPS-SEARCH/`**：仅多平台数据采集；`_extractors`、`_patterns`、`_pipeline`、`_utils` 与其同级。  
- **Markdown Skill**：`content-writer`、`content-optimizer`、`client-crm`、`after-sales`。

## 提取器路径（P1）

- **权威实现**：`_extractors/{xiaohongshu,douyin,weishi,bili}.js`。  
- **Skill 目录** `extractor.js`：`douyin-search`、`weishi-ops`、`bili-ops`、`bili-search` 为 **re-export**，与权威文件对齐；`douyin-ops` / `xiaohongshu-*` 仍为独立完整实现文件。

## OPS-SEARCH：Node 入口与 Pipeline（易错点）

`pipeline-engine` 用 `require()` 动态加载 skill。**只有存在 `index.js` 的目录**才能写进工作流步骤；否则运行时会 `Skill not found` 或加载失败。

| 子目录 | `index.js` | Pipeline / `require` |
|--------|------------|----------------------|
| `douyin-ops` | ✅ | ✅ |
| `xiaohongshu-ops` | ✅ | ✅ |
| `xiaohongshu-search` | ✅ | ✅ |
| `douyin-search` | ❌ | ❌（仅 `SKILL.md`，策略文档） |
| `weishi-ops` | ❌ | ❌ |
| `bili-ops` | ❌ | ❌ |
| `bili-search` | ❌ | ❌ |

当前 **`workflows.js`** 只引用上表中 ✅ 三项，与上表一致则无运行时错误。

## Pipeline 约定

- 步骤字段：**`action: 'skill-name.actionName'`**（如 `douyin-ops.accountOverview`）。  
- 定义见 **`skills/OPS-SEARCH/_pipeline/workflows.js`**，引擎见 **`pipeline-engine.js`**。  
- **`resolveSkillPath`** 仅注册**有 `index.js`** 的 skill（当前：`douyin-ops`、`xiaohongshu-ops`、`xiaohongshu-search`），避免对纯文档目录 `require` 报错。

## 小红书结构事实（创作者笔记列表）

`.note .info`：标题 → 发布日 → 连续数字；无标签，按顺序解读。

## 后续（分支迭代）

- 抖音 / B 站 / 视频号选择器加固  
- 若需 Pipeline 编排抖音公开搜索：为 `douyin-search` 补 `index.js` 再写入 `resolveSkillPath`  

## 常见问题

- **`require` 路径**（仓库根执行）：`./skills/OPS-SEARCH/<name>`。  
- **Skill not found**：对照上表是否有 `index.js`，以及 `resolveSkillPath` 是否包含该 skill 名。
