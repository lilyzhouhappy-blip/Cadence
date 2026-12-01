# Cadence

输入任何主题，生成一门双人对话式播客课程。专家 Maya 讲解，学习者 Theo 提问，用真实的问答节奏把概念讲透。

Expo SDK 57 · React Native 0.86 · TypeScript，一套代码运行 iOS / Android / Web。

## 功能

- **主题 → 课程**：6 步定制（目标、基础、场景、长度、风格、语言），也可一键直接生成；生成后可编辑大纲（重命名、排序、删除、AI 推荐新增章节）。
- **双主持人对话**：每节由 AI 撰写完整讲稿，设备端 TTS 朗读，两位主持人使用不同音色（设备无第二音色时自动调整音高区分）。
- **播放器**：点击任意一句跳转、上一句/下一句、上一节/下一节、拖动进度、倍速、睡眠定时（含"本节结束时"）、字幕、迷你播放条、静音键下也能出声、iOS 后台/锁屏继续播放、自动连播下一节。
- **边听边互动**：
  - *没听懂*：针对当前（或最近的重点）句子，用类比换个说法讲，可朗读。
  - *深入*：生成一段番外对话，插入当前位置直接播放，并保存在讲稿里。
  - *提问*：可连续追问的问答，结合本集上下文回答，可朗读。
  - *书签*：标记具体句子。
- **课后测验**：每节结束自动出题，答题后显示解析与得分，最好成绩记录在大纲中。
- **离线下载**：一键生成全部章节讲稿保存到本机，没网也能听；收听时自动预生成下一节。
- **笔记与书签**：四色笔记（附带原句引用）、编辑、搜索、点击跳回原句播放、导出分享。
- **课程库**：进行中 / 已完成 / 已收藏 / 已下载 筛选、搜索、收藏、删除。
- **学习统计**：真实累计收听时长、连续打卡天数、每日目标、本周柱状图。
- **五种界面语言**：中文、English、日本語、한국어、Español（默认跟随系统，可在"我的"里切换）；课程内容语言独立选择。
- **上架必备**：免注册（数据仅存本机）、隐私政策 / 用户协议 / AI 内容说明页、AI 内容举报、清除全部数据、错误兜底页、内容安全提示词与拒答处理。

## 快速开始

```bash
npm install
cp .env.example .env.local      # 填入下面任一种 AI 配置
npx expo start --web            # Web 预览
npx expo start                  # 手机扫码（Expo Go）
```

AI 有两种接入方式：

| 方式 | 配置 | 适用 |
| --- | --- | --- |
| 后端代理（推荐，上线必须） | `EXPO_PUBLIC_API_URL=https://你的 worker 地址` | 开发 + 生产 |
| 本地直连 DeepSeek | `EXPO_PUBLIC_DEEPSEEK_API_KEY=sk-...` | 仅开发版生效，发布版构建会自动剔除 |

> 旧版的 `src/config/secrets.ts` 已不再使用，可以删除。请勿把 API Key 写进任何会被打包进 App 的文件。

没有配置 AI 时，App 仍可使用内置示例课，生成功能会提示"未配置 AI 服务"。

## 后端代理

`server/` 是一个 Cloudflare Worker：持有 DeepSeek Key、限制请求大小和频率、接收内容举报。部署步骤见 [server/README.md](server/README.md)。

## 构建与上架

```bash
npm i -g eas-cli
eas login
eas init                      # 生成 projectId
# 把 eas.json 里的 YOUR-... 占位替换成真实地址
eas build -p ios --profile production
eas build -p android --profile production
eas submit -p ios / -p android
```

上架前的完整清单（账号、包名、隐私政策托管、商店填写项、国内安卓额外资质等）见 [docs/RELEASE_CHECKLIST.md](docs/RELEASE_CHECKLIST.md)，商店文案草稿见 [docs/store-listing.md](docs/store-listing.md)。

## 目录结构

```
App.tsx                 入口：启动页、导航栈、Android 返回键
src/
  types.ts              领域模型（Course / Section / Note …）
  store/                全局状态 + AsyncStorage 持久化
  services/ai.ts        所有 AI 调用（代理 / 开发直连、超时、重试、JSON 解析）
  services/speech.ts    TTS：音频会话、按语言选音色、回调防串
  services/courseGen.ts 章节讲稿去重生成（播放、预取、下载共用）
  i18n/                 五语言文案
  legal/                隐私政策 / 用户协议 / AI 说明
  screens/ components/  界面
server/                 Cloudflare Worker 代理
docs/                   上架清单、商店文案、可托管的隐私政策与协议
```

## 常用命令

```bash
npm run typecheck        # TypeScript 检查
npx expo-doctor          # 依赖与配置检查
npx expo export -p web   # 导出静态 Web
```
