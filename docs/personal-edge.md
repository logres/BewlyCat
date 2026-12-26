# 个人版 Edge 换机

OneDrive 保存安装身份。Edge 随浏览器账号同步 BewlyCat 设置，包括动态页固定分组和顺序。关注关系和分组成员仍由登录的 B 站账号提供。

## 直接安装

1. 在新电脑登录相同的 Edge 账号，在 Edge 同步设置里开启「扩展」。
2. 将个人 OneDrive 里 `BewlyCat/BewlyCat-Edge.zip` 解压到长期保留的本地目录。
3. 打开 `edge://extensions/`，开启「开发人员模式」，选择「加载解压缩的扩展」，选中解压后的 `extension` 目录。该目录中应直接包含 `manifest.json`。
4. 核对扩展 ID 为 `inkgmhlfklcfpincbjdkncbkbdmlfdfk`。登录原来的 B 站账号，打开动态页查看分组。

全新安装检测到兼容的云端设置时会自动恢复，即使 Edge 稍后才完成同步。若这台电脑上已有配置或曾关闭同步，请在 BewlyCat 设置中搜索「启用设置同步」，按需开启。选择「下载：以云端设置为准」前请确认要采用云端偏好。

## 从个人分支构建

在 Windows 上等个人 OneDrive 同步好 `BewlyCat/edge-identity.json`。从 `personal/favorites-drag-drop` 分支按[构建说明](CONTRIBUTING-cmn_CN.md)安装依赖，运行 `pnpm build`。确认日志出现「个人 Edge ID 已校验」再加载 `extension` 目录。

本地发行构建优先读取 `OneDriveConsumer`，其次读取个人 `OneDrive`。身份目录存在但文件缺失、损坏或 ID 不匹配时，构建会停止。没有个人目录的普通构建、CI、开发版、Firefox 和 Safari 不注入此身份。

## 隐私与兼容性

该身份沿用旧版 Windows 解压目录生成的 ID，依赖当前 Chromium 对解压扩展的处理方式。它不提供商店签名，也不保证未来商店版本沿用此 ID。

身份文件和生成的 `manifest.json` 可还原旧电脑上的加载目录。请勿将个人安装包、身份文件或构建目录公开。安装包不含登录凭据和个人设置快照。扩展运行期间无需 OneDrive 权限。
