---
title: "Keycloak 入门先跑通 start-dev 和管理控制台"
description: "启动本地 Keycloak 后，先用日志和 issuer 确认进程活着，再用管理员令牌、业务用户登录账户控制台核对成功与失败。本页停在入门，不写生产部署。"
date: 2024-04-01T00:00:00+08:00
lastmod: 2026-12-19T00:00:00+08:00
sidebar:
  order: 1
---

本页只做一件事：在本机把 Keycloak 跑起来，并用可核对的信号确认它真的能登录。它是什么，见 [Keycloak 是开源 IAM 平台](/docs/fundamentals/what-is-keycloak/)。进程内部怎么分层，见 [Keycloak 的身份配置按 Realm 隔离，扩展走 SPI](/docs/implementation/keycloak-architecture/)。

步骤按官方 [Getting Started on Docker](https://www.keycloak.org/getting-started/getting-started-docker) 收敛。镜像标签会变；下面的 `26.8.3` 是 2026-12-19 该页写出的版本，执行前以官方入门页为准。本页命令在同一天用 Docker 跑过；压缩包路径没有跑。

## 前置

本机已安装 Docker，且 `8080` 空闲。`start-dev` 是开发模式：默认用内嵌数据库和开发用缓存，只适合本地试用，不能当生产配置。

不用 Docker、改用压缩包时，先下载对应版本，再运行 `bin/kc.sh start-dev`。压缩包没有默认管理员，第一次打开 `http://localhost:8080/` 时要自己创建。见 [Getting Started on OpenJDK](https://www.keycloak.org/getting-started/getting-started-zip)。

## 第一步：启动，并确认进程已经在听

```bash
docker run --name keycloak-dev -p 127.0.0.1:8080:8080 \
  -e KC_BOOTSTRAP_ADMIN_USERNAME=admin \
  -e KC_BOOTSTRAP_ADMIN_PASSWORD=admin \
  quay.io/keycloak/keycloak:26.8.3 start-dev
```

这条命令把服务绑在本机 `8080`，并用环境变量创建初始管理员。`admin` / `admin` 只能用于本地入门。端口被占用时，先换宿主机端口，不要改容器内的 `8080`，除非你同时改了 Keycloak 的 HTTP 端口。

打开管理控制台页面还不够。另开一个终端，按顺序核对：

```bash
docker logs keycloak-dev 2>&1 | grep -E 'started in|Profile dev'
curl -s http://localhost:8080/realms/master/.well-known/openid-configuration
curl -s -X POST 'http://localhost:8080/realms/master/protocol/openid-connect/token' \
  -H 'Content-Type: application/x-www-form-urlencoded' \
  -d 'grant_type=password' \
  -d 'client_id=admin-cli' \
  -d 'username=admin' \
  -d 'password=admin'
```

在 26.8.3 上跑过之后，成功时会看到：

- 日志里有 `Keycloak 26.8.3`、`started in`、`Listening on: http://0.0.0.0:8080`，以及 `Profile dev activated`。
- issuer JSON 里 `issuer` 是 `http://localhost:8080/realms/master`。
- 令牌响应里有 `access_token`，`token_type` 为 `Bearer`。这个令牌不要写进仓库。

失败时对照：

- 容器还在拉镜像或初始化时，`curl` 会连不上。等日志出现 `started in` 再试。
- 密码错了，令牌接口返回 HTTP 400，正文是 `{"error":"invalid_grant","error_description":"Invalid user credentials"}`。
- 打开 [http://localhost:8080/admin](http://localhost:8080/admin) 只能证明管理控制台页面在。未登录时它也会返回标题为 `Keycloak Administration Console` 的页。用上面的管理员登录后，才能继续建 Realm。

## 建一个业务 Realm

不要在 `master` 里建业务用户和业务应用。官方入门文档把 `master` 留给管理 Keycloak 本身。

1. 在管理控制台左侧打开 **Manage realms**。
2. 点 **Create realm**。
3. Realm name 填 `myrealm`，创建。
4. 确认页面上的 **Current realm** 已经是 `myrealm`。

再用命令核对：

```bash
curl -s http://localhost:8080/realms/myrealm/.well-known/openid-configuration
curl -s http://localhost:8080/realms/nosuch/.well-known/openid-configuration
```

成功时，第一条的 `issuer` 是 `http://localhost:8080/realms/myrealm`。第二条用来对照失败：HTTP 404，正文是 `{"error":"Realm does not exist"}`。如果第一条也是这个错，说明 Realm 没建成，或者名字不是 `myrealm`。

## 建一个用户并登录

官方入门页的创建用户表单只写了 Username、First name、Last name。在 26.8.3 的默认用户资料里，Email、First name、Last name 对用户都是必填项。管理控制台仍能创建缺 Email 的用户，但登录过不去。

1. 在 `myrealm` 里打开 **Users** → **Create new user**。
2. Username 填 `myuser`。Email 填一个本地地址，例如 `myuser@example.com`。First name、Last name 也填上，创建。
3. 打开 **Credentials**，设置密码。本机演示可以用 `local-demo-pass`，不要用到别的环境。
4. 把 **Temporary** 关掉。开着的话，用户第一次登录会被要求改密码。

打开 [http://localhost:8080/realms/myrealm/account](http://localhost:8080/realms/myrealm/account)，用 `myuser` 和刚设的密码登录。成功时，登录完成后地址栏回到 `/realms/myrealm/account`，并带上 `code=`。未登录直接打开这个地址，页面标题也会是 `Account Management`，所以标题本身不能当成功信号。能完成这次登录，说明这个 Realm 的本地用户已经能认证。

进不去时，先看你停在哪一页：

- 密码错了：仍停在 `Sign in to your account`，提示 `Invalid username or password.`。
- 没填 Email：登录后停在 `Update Account Information`，不会进入账户控制台。
- **Temporary** 还开着：停在 `Update password`，文案是 `You need to change your password to activate your account.`。
- 打开了不存在的 Realm，例如 `/realms/nosuch/account`：HTTP 404，`{"error":"Realm does not exist"}`。

不想用浏览器时，可以用密码换令牌做同一件核对。这只是本地入门检查，不是生产接入方式：

```bash
curl -s -X POST 'http://localhost:8080/realms/myrealm/protocol/openid-connect/token' \
  -H 'Content-Type: application/x-www-form-urlencoded' \
  -d 'grant_type=password' \
  -d 'client_id=admin-cli' \
  -d 'username=myuser' \
  -d 'password=local-demo-pass'
```

资料和密码都正确时，响应里有 `access_token`。缺 Email，或者密码仍是临时密码时，返回 `invalid_grant`，描述为 `Account is not fully set up`。

## 可选：用官方测试应用走一遍登录

这一步只验证「应用能把浏览器送到本地 Keycloak」，不是生产接入。

1. 在 `myrealm` 里打开 **Clients** → **Create client**。
2. Client type 选 OpenID Connect，Client ID 填 `myclient`。
3. 保持 **Standard flow** 开启。
4. Valid redirect URIs 填 `https://www.keycloak.org/app/*`，Web origins 填 `https://www.keycloak.org`，保存。
5. 打开 [https://www.keycloak.org/app/](https://www.keycloak.org/app/)，保持默认配置后点 **Sign in**，用 `myuser` 登录。

客户端建好之后，可以先不打开测试应用，直接请求授权端点：

```bash
curl -sI 'http://localhost:8080/realms/myrealm/protocol/openid-connect/auth?client_id=myclient&redirect_uri=https%3A%2F%2Fwww.keycloak.org%2Fapp%2F&response_type=code&scope=openid'
curl -s 'http://localhost:8080/realms/myrealm/protocol/openid-connect/auth?client_id=myclient&redirect_uri=https%3A%2F%2Fevil.example%2Fcb&response_type=code&scope=openid'
```

第一条在 redirect URI 匹配时返回 HTTP 200，并给出登录页。第二条故意用未登记的回调，返回 HTTP 400，页面上是 `Invalid parameter: redirect_uri`。测试应用回调失败时，先对一遍 redirect URI 是否和客户端配置一致。旧的语言适配器已经不是入门路径；还在用 Adapter 的，见 [Keycloak Adapter 弃用迁移](/docs/solution-blogs/keycloak-adapter-migration/)。

本机试完可以停掉容器：`docker rm -f keycloak-dev`。

## 本页停在哪

本页停在本地 `start-dev`、一个业务 Realm、一个用户，以及可选的官方测试应用。不写生产数据库、TLS、主机名和集群。下一步看 [Keycloak 生产环境完整部署路线图 — 从零到高可用](/docs/solution-blogs/keycloak-production-roadmap/)；主题、Admin API、安全加固和第三方接入在 [Keycloak 实战指南](/docs/keycloak/)。
