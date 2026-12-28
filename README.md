# ECNU生存模拟器 · 普陀校区五日篇

三人协作版 v0.2。课堂练习，剧情和数值均为原创虚构，插画为校园意象。JDK 17+，前端随 JAR 一起提供，不需要安装 Node 或独立数据库。唯一第三方库是内嵌 H2 2.3.232（已打进 JAR），前端 3D 用本地 vendored three.js r160（MIT，`web/vendor/`），均可离线运行。

## 先玩一局

在项目根目录打开终端，确认 `java -version` 显示 17 或更高版本。运行 `java -jar build/ECNU.jar`，在浏览器打开 http://127.0.0.1:8080 。Ctrl+C 停止。不要双击网页文件。根目录的 `ECNU.jar` 是初始样例，请始终运行 `build/ECNU.jar`。
如端口被占用，在 `-jar` 前加 `-Dport=8090` 并改用 8090。若系统命令失效，直接用 JDK 的 bin 目录下的 java 可执行文件。

- 一台电脑模拟多人时，新开三个独立浏览器窗口或分别新建标签页，各自手动打开同一个网址。不要复制已有玩家的标签页，以免同时复制身份。
- 三台电脑联机时，只在一台主机运行 `java -jar build/ECNU.jar --lan`。三台连入同一可信的局域网，另两台打开主机打印的同网段 IPv4 地址和端口，再输入房间码。学生用昵称即可。该模式监听全部 IPv4 网卡，使用明文 HTTP，仅用于可信小范围演示，不要做公网端口映射。
- 校园网络可能隔离设备。优先测试自建的、允许设备互访的热点，必要时仅允许 Java 在专用网络通信。保底方案是一台主机开三个独立浏览器会话。房间码只在同一主机有效。
- 默认每阶段 60 秒。演示超时代选可用 `java -Dseconds=10 -jar build/ECNU.jar`。计时从阶段切换起算，在下一次有效请求到来时检查。每个联机网页约一秒读取一次。单机无倒计时。
- 3D 只做在「丽娃河畔」关卡：进 EVENT 时动态加载 three.js 画河畔场景，可点「切换 2D」，也可用 `http://127.0.0.1:8080/?mode=2d` 全程强制 2D。WebGL 不可用、上下文丢失、资源加载失败都会自动退回 2D 插画，不影响操作。
- 每局结束后战绩与周记写入内嵌 H2（`data/ecnu.mv.db`，已 gitignore），`POST /api` 传 `op=history` 可查最近 10 局，见 `docs/接口.md`。

## 修改代码后重新打包

Windows PowerShell 在项目根目录执行

```powershell
# 当 java 或 javac 命令失效时，先设置 $env:JAVA_HOME 为本机 JDK 根目录
.\tools\build.cmd
java -jar build/ECNU.jar
```

macOS / Linux 在项目根目录执行

```sh
sh tools/build.sh
java -jar build/ECNU.jar
```

脚本依次：编译源码 → 把 `lib/h2.jar` 解包进 JAR → 打包 `web/` → 运行 `tests/Checks.java`（三人各跑 64 局，共 192 局基线）与 `tests/RoomChecks.java`（并发、超时、校验、静态白名单、数据库落盘）；`GameChecks`、`ReportChecks` 存在就一起跑，不存在则打印 Skipped。任何一步失败构建即失败。改网页也需要重新打包并重启。

## 目录

- `src/ecnu/game/`：规则与剧情（`Game`、`Scenes` 40 张按天×地点事件卡、`WeekReport` 6 种结局、`Stats`）
- `src/ecnu/net/`：`Server`（HTTP 与静态资源白名单）、`Room`（串行锁与阶段计时）、`Records`（H2 写入与查询）、`Json`
- `web/`：`index.html`、`style.css`、`app.js`，`assets/` 像素插画与 `stage3d.js`，`vendor/` three.js
- `tests/`：`Checks.java`（基线）、`RoomChecks.java`（联机与持久化）
- `docs/`：`接口.md`、`联调记录.md`、`数据库设计.md`、`协作手册.md`
- `tools/`：`build.cmd`、`build.sh`；`lib/h2.jar` 为唯一第三方依赖

## 开工顺序

1. 三个人先一起读 `docs/协作手册.md`、`docs/接口.md`，再各自打开 `tasks/A.md`、`tasks/B.md`、`tasks/C.md`。
2. 仓库由 B 初始化并推送，A、C 从 `net` 分支切出自己的分支，合并走 PR 或 `merge --no-ff`。
3. 每个人都要能讲清本人改的 Java/JS 代码和至少一个测试，答辩按 `docs/协作手册.md` 第七节准备。

## 当前实现与限制

- 5 个游戏日，每天先选 4 个地点之一，再抽一次事件。事件共 40 张：20 张个人事件 + 20 张相遇事件，按「天 × 地点」每天不同。结局 6 种。无账号、聊天、离线续玩。
- 每局 1 人或 2–3 人，开局后锁定名单。大厅房主退出需要重建房间，游戏中退出不释放座位。刷新原标签页可恢复，关掉标签页或点返回首页可能丢失身份。空闲两小时后失效，新建时清理，主机重启会丢失全部进行中的房间。
- 合作奖励只认同地点所有玩家**主动**选择第一项；超时代选的 0 不算合作，防止躺拿奖励（v0.2 规则，见 `docs/接口.md`）。
- 持久化只保存已结束对局的战绩与周记（两张表），不保存 token 与进行中的房间；数据库打不开时只打日志并降级为不存档，不影响游玩。
- 当前目标适合课堂展示。未做长期压力测试、公网部署、跨设备找回身份。
