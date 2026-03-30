---
name: douyin-search
description: 抖音搜索与竞品分析 Skill，搜索用户/关键词，获取竞品账号数据、内容列表、视频详情、评论采集。用于竞品分析、热点追踪、内容调研。
---

# 抖音搜索与竞品分析框架

## 提取器入口

- **本目录**：`extractor.js` → 与 **`_extractors/douyin.js`** 同源（单一维护点），便于与其它 skill 一样在文档里写「读 `douyin-search/extractor.js`」。
- **页面注入**：使用 `dyExtractor`（`searchResults`、`userProfile` 等）时，注入逻辑以 **`_extractors/douyin.js`** 全文为准；Node 侧可 `require('./skills/OPS-SEARCH/douyin-search/extractor')` 做校验（**无** `index.js`，不参与 Pipeline）。

## 平台关键特征

⚠️ **搜索无需登录**：www.douyin.com/search 可匿名访问
⚠️ **用户主页 URL 格式**：`https://www.douyin.com/user/{uid}`
⚠️ **视频详情 URL 格式**：`https://www.douyin.com/video/{vid}`
⚠️ **页面动态渲染**：需等待内容加载完成后再提取
⚠️ **数据限制**：未登录只能看公开数据，部分指标可能受限

## 功能矩阵

| 功能模块 | 场景 | 优先级 |
|---------|------|--------|
| 关键词搜索 | 按关键词搜索内容/用户 | P0 |
| 用户搜索 | 搜索特定账号 | P0 |
| 用户主页 | 账号基础数据 + 视频列表 | P0 |
| 视频详情 | 播放/点赞/评论/分享数据 | P0 |
| 评论采集 | 热评/最新评论样本 | P1 |
| 竞品对比 | 多账号数据对比 | P1 |

## 核心原则

**1. 搜索优先**：先用关键词/用户搜索获取内容列表
**2. 限制数量**：单次采集最多 20 条，避免性能问题
**3. 登录检测**：进入创作者后台时检测登录状态
**4. 叶子节点**：必须用叶子节点提取，避免文本重复

## 搜索入口

| 类型 | URL 格式 |
|------|----------|
| 关键词搜索 | `https://www.douyin.com/search/{关键词}` |
| 用户搜索 | `https://www.douyin.com/search/{用户名}?type=user` |
| 用户主页 | `https://www.douyin.com/user/{uid}` |
| 视频详情 | `https://www.douyin.com/video/{vid}` |

## 操作流程

### 搜索用户/关键词
```
1. navigate_page("https://www.douyin.com/search/关键词")
2. wait_for("相关用户" 或 "综合")  // 等待搜索结果加载
3. take_snapshot() 查看结果结构
4. evaluate_script 提取内容列表
```

### 进入用户主页
```
1. 点击目标用户进入主页
2. wait_for("粉丝" 或 "获赞")     // 等待主页数据加载
3. evaluate_script 提取账号数据
4. 滚动加载近期视频列表
```

### 视频详情分析
```
1. 点击目标视频进入详情页
2. wait_for("点赞" 或 "评论")     // 等待数据加载
3. evaluate_script 提取视频数据 + 作者信息
4. 下滑加载评论
```

## 输出格式

### 竞品账号概览
```
账号：[名称] | 粉丝：[数] | 获赞：[数]
简介：[简介文字]
近期视频：[数]条 | 平均播放：[数]
```

### 内容列表
```
【关键词】搜索结果 TOP[N]：
1. [标题...] | [作者] | 播放[数] 赞[数] 评[数]
```

### 视频详情
```
【视频详情】
作者：[名称] @[抖音号]
播放：[数] | 点赞：[数] | 评论：[数] | 分享：[数]
发布时间：[日期]
```

### 评论样本
```
评论样本（[总数]条，高赞优先）：
- [用户]: [内容] 👍[数]
```

## 登录状态检测

```javascript
() => {
  const url = window.location.href;
  const body = document.body.textContent;
  return JSON.stringify({
    isLogin: url.includes('login') ||
             ['登录', '扫码', '请先登录'].some(k => body.includes(k)),
    url
  });
}
```

### 登录失效处理

```
检测到登录失效
    ↓
1. take_screenshot() - 截图给用户
2. 提示："抖音登录已失效，请扫码重新登录"
3. 等待用户回复"已登录"
4. 继续操作
```

## 常用操作

| 操作 | 命令 |
|------|------|
| 等待加载 | `wait_for("文本")` |
| 滚动加载 | `evaluate_script(() => window.scrollTo(0, document.body.scrollHeight))` |
| 点击用户 | `click("text=用户名称")` |
| 点击视频 | `click("text=视频标题")` |
| 切换Tab | `click("text=综合/最新/最热")` |
