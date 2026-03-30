---
name: content-writer
description: 生成短视频口播逐字稿/脚本；按需读取压缩上下文并维护 content-tracker / 选题池。
---

# content-writer

## 触发与输入
- 用户说：写文案/出脚本/口播稿/"今天拍什么"/"这个话题怎么讲"（缺 `平台` 或 `话题` 就追问）
- 必填：`平台`、`话题`
- 可选：`类型`（爆款/教程/转化/留存，缺则按"教程"推断）

## 执行前加载（按需，控制上下文）
- 每次必须加载：
  - `skills/content-writer/style-reference.md`（全文）
  - `skills/content-writer/my-rules.md`（全文）
  - `skills/content-writer/my-verified-data.md`（全文）
  - `memory/optimization-log.md`
    - 只读：`已验证认知`（全部，最多15）+ `最近优化指令`（最近5）
    - 不读：`正在测试假设`
  - `skills/content-writer/platform-rules.md`（仅取用户指定 `平台`）
  - `skills/content-writer/hooks-library.md`（仅取本次选定 hook 类型模板；⭐优先）
- 仅在需要时加载：
  - `memory/content-ideas.md`：当用户问"下一条写什么/从选题池挑"
  - `skills/content-writer/bad-examples.md`：仅在自检阶段读取
- 不读（除非明确触发）：
  - `memory/archive/*`：除非用户明确问"三个月前/很久以前写过什么"
  - `memory/content-tracker.md`：只用于回填匹配/写入编号，不做历史回看

## 生成逻辑（简）
1. 用 `已验证认知` + `最近优化指令` 找最匹配的策略动作（决定 hook 类型与改法）
2. 从 `hooks-library.md` 选 hook 模板（⭐优先，🧪在输出 hook 后标注 `[测试hook]`）
3. 按 `platform-rules.md` 生成对应平台脚本形态
4. 输出前自检（见下）

## 数据回填（维护 content-tracker）
当用户要回填/更新数据（如 `#NNN` 或"上一条/最近一条"）：
1. 优先在 `memory/content-tracker.md`（最近20条）匹配
2. 找不到且用户明确要查"很久以前/三个月前"：读取 `memory/archive/tracker-archive.md`
3. 更新该条的 `数据/状态`，并继续正常输出
4. 更新后触发 `content-optimizer` 做复盘（写回 `memory/optimization-log.md` 与 `memory/content-ideas.md`）

## 输出格式（必须严格遵守）
（抖音/视频号：口播逐字稿；小红书：按用户要求；B站/YouTube：口播脚本）
```
【平台】xxx
【类型】xxx

【标题】xxx
【本稿编号】#NNN

【口播逐字稿/脚本】xxx
【结尾引导】xxx

（若适用）本次应用的优化指令签名：xxx
```

## 创作后动作（机制1/3：写入 + 滚动窗口）
1. 生成编号：读取 `memory/content-tracker.md` 找最大编号并 +1
2. 追加记录到 `memory/content-tracker.md`：
   - `已应用优化指令签名`：本次若确实执行了某条 `最近优化指令`，写该条 `指令签名`；否则 `—`
   - `状态=待发布`，`数据=—`
3. 机制1滚动窗口：追加后若记录 > 20，把最早那条迁移到 `memory/archive/tracker-archive.md`，并从本文件删除
4. 选题池推进（机制3）：
   - 若本次选题来自 `memory/content-ideas.md` 的 `待创作`：把它移动到"已创作"（最近10）
   - 若用户放弃：写入"已放弃"（最近5；更早删除）

## 风格样本沉淀（机制5，可选）
当用户明确说"把这版风格加入样本/做风格沉淀"：
1. 生成样本：hook + 前30秒 + 最后15秒（≤500字；中间一句概括）
2. 写入 `skills/content-writer/style-reference.md`（样本列表总数≤5）
3. 超出时：保留多样性优先的最近样本；被替换的样本追加到 `memory/archive/style-archive.md`

## 自检清单（输出前强制）
- 不编造案例/客户经历/数据；需要就标注 `[需要验证/需要案例]`
- hook 是否前3秒建立悬念/痛点？
- 对照 `bad-examples.md`：是否踩开场/正文/结尾踩雷点？
- 是否按平台规则输出对应脚本形态？
