# Claude Desktop Atelier 3

**面向 DeepSeek Harness 的非官方 Claude Desktop 风格外观皮肤。**

Atelier 3 按 Claude Desktop 的紧凑界面重新设计 DSH 外观：**288px 侧栏、炭黑侧栏与画布、656×103px 主页输入框、衬线问候与陶土色星芒**，同时保留 DSH 的真实功能。

![深色主页：炭灰侧栏、New 胶囊、五项导航、扁平画布、问候语与 656px 输入框；会话列表与账号信息在公开图中已遮盖](docs/screenshots/landing-dark.png)

版本 `3.0.1` · 实机验证 **DSH `0.4.0-rc.2` Windows Desktop** · 浅色 / 深色 · 中文 / English

> **非官方作品。** 与 Anthropic 没有关联，也未获其认可或授权。「Claude」「Anthropic」是其各自权利人的商标。界面中的 **Sonnet 5.6**、**Pro**、**Medium**、**Project**、**Manual** 都是显示文案；实际模型、推理力度、提供商、请求、账号、计费和会话数据均由 DSH 及其原后端处理。

## 主要特性

- **双主题**：深色采用 `#1f1f1f` 侧栏、`#181818` 画布、`#404040` 选中胶囊与 `#303030` 输入框；浅色使用暖纸色板与白色输入框。跟随 DSH 自己的浅色 / 深色 / 跟随系统设置。
- **侧栏与主页**：固定 288px 侧栏、单行 New 胶囊、Search / Projects / Your library / Explore / Plugins 五项导航、Recents 区域、折叠后的展开按钮，以及 656×103px 的扁平主页 Composer。
- **原生菜单**：侧栏顶部的 Chat 图标打开 DSH 原生「应用」菜单，`</>` 图标打开原生「编辑」菜单。
- **账号与语言**：账号名、问候语和头像首字母都读取当前登录的 DSH 账号；账号后仅追加 `· Pro` 显示后缀，不改写真实资料。账号弹框底部提供 `中文 | EN` 切换并沿用 DSH 的语言偏好。
- **真实控件映射**：New、Search、Projects、Your library、Explore、Plugins 都调用 DSH 原生新建会话、搜索、工作区、会话视图、插件市场与插件管理；More 菜单中的自动化任务与上下文洞察仍可使用。
- **本地一键升级**：设置页的「更新与维护」区域显示当前版本与本地候选版本，可备份、复制并触发热重载；不联网下载，也不接受浏览器传入的路径或 URL。

## 安装

在 DSH Desktop 中打开 **Plugins → Add plugin**，搜索并安装 `dsh-claude-atelier`，然后启用即可。

或在命令行中安装：

```sh
dsh plugin add dsh-claude-atelier
```

要求 DeepSeek Harness `>=0.3.0-rc.5 <0.5.0`；当前在 Windows Desktop 的 `0.4.0-rc.2` 上做过完整实机验证。桌面端 profile 由 DSH Desktop 管理，优先使用应用内插件管理器。若刚发布的新版本因包管理器的发布等待期而未被选中，可指定精确版本：

```sh
dsh plugin add dsh-claude-atelier@3.0.1
```

也可以完整解压发布包，通过 DSH 的本地插件入口选择包目录，或运行 `安装皮肤.cmd` 使用本地兼容安装脚本。详情见 [安装与一键升级说明书](docs/安装与一键升级说明书.md)。

## 隐私与安全边界

- 不包含遥测、分析、远程脚本、远程字体或远程图片；三套 OFL 字体以内嵌 data URL 随包提供。
- Client 只有一处 `fetch`：同源调用本插件自己的 `POST /claude-atelier/upgrade`。Host 不包含 HTTP 客户端、子进程或任意命令执行。
- 升级路由要求 DSH owner 身份和专用请求头；请求只能选择 `status` 或 `upgrade`，不能传入路径、命令或 URL。它只扫描文档列出的本地目录，并仅写入插件目录与 `~/.dsh/skins-backup`。
- 皮肤不读取或改写真实账号资料、模型路由、工具配置、凭据、会话记录或计费状态；界面显示别名只作用于展示层。
- 公开截图已遮盖会话列表、账号区和问候语姓名；仓库与 npm 发布包不包含作者的个人账号、本机路径或私人会话内容。

## 开发与验证

零运行时 npm 依赖，Node 18+ 可构建；PowerShell 7 可选用于本地安装与兼容脚本。

```sh
node scripts/build.mjs
node scripts/verify.mjs
```

`src/client.template.js` 是客户端逻辑与 DOM 装饰，`src/theme.css` 与 `src/tokens.json` 提供 160 组主题令牌，`client.js` 是内嵌字体的单文件构建产物。`scripts/verify.mjs` 检查构建产物、权限边界、隐私回归、主题令牌与语法。

## 许可与声明

自有代码、CSS、原创星芒图形与文档以 [MIT](LICENSE) 发布；内嵌的 Inter、Noto Serif、JetBrains Mono 字体按 SIL Open Font License 1.1 使用，详见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。本项目未复制 Anthropic 的专有字体、图标或源码，也不是 Anthropic 或 DeepSeek 的官方产品。
