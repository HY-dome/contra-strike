# 安装包归档

每次发版构建出的 Android 安装包都放这里，文件名带版本号，历史版本保留不删（便于回滚）。

| 版本 | 文件 | 体积 | SHA-256 |
|---|---|---|---|
| 1.0 | `contra-strike-v1.0.apk` | 4.0 MB | `af888a944379dfdb8009dafbf848e76a623c209a0a9e0b73897ea7c0b30bb806` |

- 包名 `io.indexyh.contrastrike`，minSdk 22（Android 5.1+），targetSdk 34，横屏锁定。
- 线上直下：https://contra-strike.onrender.com/apk/contra-strike-v1.0.apk （与仓库内文件同一份）
- 发版流程见根目录 README 的「手机安装包（Android APK）」：构建 → `cap sync` → `assembleRelease` → 把产物复制成 `apk/contra-strike-v<版本>.apk` 并同步一份到 `dist/apk/` → 更新上表。
