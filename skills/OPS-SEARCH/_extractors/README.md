# _extractors

**权威实现**：各平台一份脚本 — `xiaohongshu.js`、`douyin.js`、`weishi.js`、`bili.js`。

**Skill 目录下的 `extractor.js`**（如 `douyin-search/extractor.js`、`weishi-ops/extractor.js`）多为 **re-export**，与上面对齐路径，避免「搜代码不知道用哪份」。维护逻辑时**改 `_extractors/*.js`** 即可。

调用与返回约定见 **`TOOLS.md`** 与各平台 **`SKILL.md`**。
