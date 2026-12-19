---
title: "Keycloak 入门先跑通 start-dev 和管理控制台"
description: "用官方 Docker 镜像以 start-dev 启动本地 Keycloak，登录管理控制台，创建业务 Realm 和用户，并用账户控制台确认登录成功。本页停在本地入门，不写生产部署和主题定制。"
date: 2024-04-01T00:00:00+08:00
lastmod: 2026-12-19T00:00:00+08:00
sidebar:
  order: 1
---

本页只做一件事：在本机把 Keycloak 跑起来，并确认一个普通用户能登录。它是什么，见 [Keycloak 是开源 IAM 平台](/docs/fundamentals/what-is-keycloak/)。进程内部怎么分层，见 [Keycloak 的身份配置按 Realm 隔离，扩展走 SPI](/docs/implementation/keycloak-architecture/)。

步骤按官方 [Getting Started on Docker](https://www.keycloak.org/getting-started/getting-started-docker) 收敛。镜像标签会变；下面的 `26.8.3` 是 2026-12-19 该页写出的版本，执行前以官方入门页为准。

## 前置

本机已安装 Docker。`start-dev` 是开发模式：默认用内嵌数据库和开发用缓存，只适合本地试用，不能当生产配置。

不用 Docker、改用压缩包时，先下载对应版本，再运行 `bin/kc.sh start-dev`。压缩包没有默认管理员，第一次打开 `http://localhost:8080/` 时要自己创建。见 [Getting Started on OpenJDK](https://www.keycloak.org/getting-started/getting-started-zip)。

## 启动

```bash
docker run -p 127.0.0.1:8080:8080 \
  -e KC_BOOTSTRAP_ADMIN_USERNAME=admin \
  -e KC_BOOTSTRAP_ADMIN_PASSWORD=admin \
  quay.io/keycloak/keycloak:26.8.3 start-dev
```

这条命令把服务绑在本机 `8080`，并用环境变量创建初始管理员。`admin` / `admin` 只能用于本地入门。端口被占用时，先换宿主机端口，不要改容器内的 `8080`，除非你同时改了 Keycloak 的 HTTP 端口。

打开 [http://localhost:8080/admin](http://localhost:8080/admin)，用上面的管理员登录。打不开时，先看容器日志里有没有启动完成，再查本机是否真的在监听 `8080`。

## 建一个业务 Realm

不要在 `master` 里建业务用户和业务应用。官方入门文档把 `master` 留给管理 Keycloak 本身。

1. 在管理控制台左侧打开 **Manage realms**。
2. 点 **Create realm**。
3. Realm name 填 `myrealm`，创建。
4. 确认页面上的 **Current realm** 已经是 `myrealm`。

## 建一个用户并登录

1. 在 `myrealm` 里打开 **Users** → **Create new user**。
2. Username 填 `myuser`。Email 填一个本地地址，例如 `myuser@example.com`。姓名可以任意，创建。
3. 打开 **Credentials**，设置密码。
4. 把 **Temporary** 关掉。开着的话，用户第一次登录会被要求改密码，下面的验证会停在改密页。

打开 [http://localhost:8080/realms/myrealm/account](http://localhost:8080/realms/myrealm/account)，用 `myuser` 和刚设的密码登录。能进入账户控制台，说明这个 Realm 的本地用户已经能认证。

进不去时，先核对当前 Realm 是不是 `myrealm`，以及密码是否还标成临时密码。在 26.8.3 的默认用户资料里，Email 对用户是必填项。只填了用户名和姓名时，管理控制台仍能创建用户，但登录会停在补全资料；用密码换令牌会得到 `invalid_grant`，描述为 `Account is not fully set up`。

## 可选：用官方测试应用走一遍登录

这一步只验证「应用能把浏览器送到本地 Keycloak」，不是生产接入。

1. 在 `myrealm` 里打开 **Clients** → **Create client**。
2. Client type 选 OpenID Connect，Client ID 填 `myclient`。
3. 保持 **Standard flow** 开启。
4. Valid redirect URIs 填 `https://www.keycloak.org/app/*`，Web origins 填 `https://www.keycloak.org`，保存。
5. 打开 [https://www.keycloak.org/app/](https://www.keycloak.org/app/)，保持默认配置后点 **Sign in**，用 `myuser` 登录。

回调失败时，先对一遍 redirect URI 是否和测试应用一致。旧的语言适配器已经不是入门路径；还在用 Adapter 的，见 [Keycloak Adapter 弃用迁移](/docs/solution-blogs/keycloak-adapter-migration/)。

## 本页停在哪

本页停在本地 `start-dev`、一个业务 Realm、一个用户，以及可选的官方测试应用。不写生产数据库、TLS、主机名和集群。下一步看 [Keycloak 生产环境部署路线图](/docs/solution-blogs/keycloak-production-roadmap/)；主题、Admin API、安全加固和第三方接入在 [Keycloak 实战](/docs/keycloak/)。
