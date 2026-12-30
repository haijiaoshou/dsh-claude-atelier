![Claude Desktop Atelier 3 深色主页：炭色侧栏、New 胶囊、五项导航、扁平画布、衬线问候与 656px 输入框；私人会话与账号信息已遮盖](screenshots/landing-dark.png)

# Claude Desktop Atelier 3

**面向 DeepSeek Harness 的非官方 Claude Desktop 风格外观皮肤。** 它把当前 Claude Desktop 的紧凑界面重新做进 DSH：288px 侧栏、炭色界面、扁平主页画布、实测 656×103px 输入框，以及更安静的对话排版。

`DSH 0.4.0-rc.2` · `v3.0.1` · `浅色 / 深色` · `中文 / English`

## 它改了什么

- **侧栏：** New 胶囊、Search / Projects / Your library / Explore / Plugins 五项导航、Recents、View all 与应用入口。侧栏折叠后左上角会出现固定展开按钮，点击即可恢复，不必重启 DSH。
- **主页：** 去掉套餐提示胶囊，保留陶土星芒、衬线问候与紧凑输入框；下方是 Project、Sonnet 5.6 Medium 和 Manual 显示文案。
- **对话：** 居中阅读栏、右对齐中性用户气泡、克制的工具与思考行，以及由纯 CSS 绘制的本地化运行状态。
- **原生菜单：** 对话图标打开 DSH 真实的应用菜单，`</>` 图标打开真实的编辑菜单。
- **账号与语言：** 可见账号名、问候语和头像首字母都来自当前登录的 DSH 账号。账号弹框底部提供 `中文 | EN` 切换，偏好由 DSH 保存。
- **一键升级设置：** 设置页提供 **更新与维护** 区域，用于加载本机已解压的新版发布包。升级前备份，写入时把 `client.js` 放在最后以触发 HMR，失败会尝试还原；不会联网下载。

## 按钮对应到哪里

New 新建会话；Search 打开原生会话搜索；Projects 打开工作区选择器；Your library 打开会话视图选项；Explore 进入插件市场；Plugins 进入插件管理。More 菜单仍可进入自动化任务和上下文洞察。**Sonnet 5.6**、**Pro**、**Medium**、**Project**、**Manual** 都只是显示层文案：模型 ID、路由、请求、工作区与权限选项、真实账号资料均保持 DSH 原生状态。

## 边界

- **非官方作品：** 与 Anthropic 没有关联，也未获其认可或授权。「Claude」「Anthropic」是其各自权利人的商标。
- **只改外观：** 不替换提供商、上下文、工具、计费、凭据、用户消息或会话记录；`Pro` 后缀也不代表真实套餐变化。
- **没有隐藏联网：** 没有统计、远程字体、远程图片或外部脚本。Client 唯一的 `fetch` 是同源本地升级接口；Host 不发网络请求，也不启动子进程。
- **依赖 DSH 界面结构：** 像素锚点在 DSH `0.4.0-rc.2` 上校准并记录于 `compat/dsh.json`；后续 DSH 改版可能需要重新适配。
- **隐私：** 公开截图遮盖了私人会话行与账号资料；皮肤只读取当前账号名称用于显示，不改写 profile 数据。
