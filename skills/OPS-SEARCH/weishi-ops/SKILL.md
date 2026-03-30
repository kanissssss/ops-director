---
name: weishi-ops
description: 微信视频号运营数据采集 Skill，自动抓取账号数据、视频分析、评论采集、粉丝数据分析。使用当用户需要分析视频号账号、采集评论内容、获取粉丝数据时。
---

# 微信视频号运营框架

## 平台关键特征

⚠️ **视频列表在 Shadow DOM 中**：必须通过 `document.querySelector('wujie-app')?.shadowRoot` 访问视频卡片
⚠️ **标签在数值前面**：使用 `findAfter` 模式定位数据
⚠️ **昨日数据用 `.data-item` 容器**：不要用固定索引

## 核心原则

**1. 优先使用 evaluate_script 直接提取数据**
**2. 通过文本匹配定位，而非固定索引**
**3. 限制采集数量，避免 token 浪费**
**4. 结构化输出，便于分析**

## 功能矩阵

| 功能模块 | 场景 | 优先级 |
|---------|------|--------|
| 账号数据 | 首页概览、基础信息 | P0 |
| 视频管理 | 视频列表、单条视频详情 | P0 |
| 互动管理 | 评论采集 | P0 |
| 数据中心 | 关注者数据、视频数据 | P1 |

## 高效抓取流程

### 首选：evaluate_script

```javascript
navigate_page(url)
evaluate_script(() => {
  return JSON.stringify({ /* 数据 */ }, null, 2)
})
```

### 备选：take_snapshot

```javascript
navigate_page(url)
take_snapshot()
```

## 快速导航

详见 [reference.md](reference.md)

## 输出格式

### 账号概览
```
账号：[名称] | 视频：[数] | 粉丝：[数]
昨日：播放[数] | 点赞[数] | 评论[数]
```

### 视频列表
```
近期视频 TOP[N]：
1. [日期] [标题...] | 播放[数] 赞[数] 评[数]
```

### 评论采集
```
评论样本（[总数]条）
- [用户]: [内容]
```

## ⚠️ 登录状态检测

```javascript
() => {
  const url = window.location.href;
  const bodyText = document.body.textContent;
  
  const isLoginPage = url.includes('login') ||
                      bodyText.includes('扫码');
  
  return { isLoginPage, currentUrl: url };
}
```

## 常用操作

| 操作 | 命令 |
|------|------|
| 等待加载 | `wait_for("文本")` |
| 滚动加载 | `evaluate_script(() => window.scrollTo(0, document.body.scrollHeight))` |
| 点击按钮 | `click("text=按钮文字")` |
