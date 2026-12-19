---
title: "Keycloak 的身份配置按 Realm 隔离，扩展走 SPI"
description: "Keycloak 把身份配置放进相互隔离的 Realm，请求经认证流、SPI 和 Infinispan 缓存落到数据库。集群靠共享库和分布式会话协作。本页只讲这些运行时结构，不写产品定位和安装步骤。"
date: 2024-04-01T00:00:00+08:00
lastmod: 2026-12-19T00:00:00+08:00
sidebar:
  order: 41
---

一次浏览器登录在 Keycloak 里走的是这条路：应用把浏览器重定向到某个 Realm 的认证端点；认证流按配置调用一串 Authenticator；用户和客户端配置从数据库读出，并进入本地缓存；认证会话和用户会话放在 Infinispan；最后向应用返回令牌或断言。产品定位见 [Keycloak 是开源 IAM 平台](/docs/fundamentals/what-is-keycloak/)。

当前官方发行版是 Quarkus 发行版。官方容器镜像使用 OpenJDK 21，见 [Server Developer Guide](https://www.keycloak.org/docs/latest/server_development/)。

## 进程里有哪几层

对外暴露的是三套界面：管理控制台、账户控制台、登录与注册页。它们和应用走的协议端点一起，落到同一套服务层：认证流执行、身份提供方、用户联邦、客户端管理。再往下是 SPI（Service Provider Interface）扩展点、Infinispan 缓存，以及用 JPA 写入的关系数据库。库结构变更由 Liquibase 管。

```
浏览器 / 应用
    → 登录页、管理控制台、协议端点
        → 认证流 / 身份提供方 / 用户联邦 / 客户端
            → SPI
                → Infinispan
                    → 数据库
```

管理控制台能做的事，Admin REST API 也能做。调用方式见 [Keycloak Admin REST API](/docs/keycloak/admin-api/)。本页不写接口清单。

## Realm 是隔离单位

[Server Administration Guide](https://www.keycloak.org/docs/latest/server_admin/#core-concepts-and-terms) 写明：一个 Realm 管理一组用户、凭证、角色和组；用户属于某个 Realm，也在这个 Realm 登录；Realm 之间互相隔离，只能管理和认证自己控制的用户。

Client 是向这个 Realm 请求认证的实体，通常就是一个应用或服务。用户、组、角色、客户端、认证流都挂在 Realm 下。换一个 Realm，这些配置不共享。

安装后默认存在 `master` Realm。官方入门文档要求它只用来管理 Keycloak 本身，不要把业务应用和业务用户放进去。见 [Getting Started on Docker](https://www.keycloak.org/getting-started/getting-started-docker)。

Realm 隔离的是 Keycloak 内的身份配置，不自动隔离业务数据。多租户怎么选 Realm、组或 Organizations，见[多租户 IAM](/docs/advanced-topics/multi-tenant-iam/) 和 [Keycloak Organizations 多租户实践](/docs/solution-blogs/keycloak-organizations-multitenancy/)。

## 认证流是执行图

浏览器登录不是一张固定表单，而是一条可配置的执行图。每个 Authenticator 根据当前状态决定继续、挑战用户，还是失败。常见的 Browser Flow 先看已有会话 Cookie；没有会话再要用户名密码；条件满足时再要 OTP 或 Passkey。

认证进行中的状态放在 `authenticationSessions`。这是分布式缓存：集群里任一节点都能读到，但官方缓存文档仍建议生产部署做会话粘性，尽量把同一次认证送回创建该会话的节点，减少状态搬运。见 [Configuring distributed caches](https://www.keycloak.org/server/caching)。

自定义认证步骤实现 Authenticator SPI。编排和扩展的动手页在 [Keycloak 高级特性](/docs/keycloak/advanced-features/)。

## SPI 是扩展面

用户存储、认证、事件、主题、协议映射、身份提供方都通过 SPI 插入。内置的 LDAP / Active Directory 用户联邦走 User Storage SPI；自己的用户库要实现 `UserStorageProvider`。自定义 JAR 放进 `providers/`。

SPI 解决的是「这台服务器怎么接进你的身份源和认证步骤」，不改变应用对外看到的 OIDC / SAML 接口。升级时要单独验证自定义 Provider，因为它跟着服务器版本走。

## 持久化和缓存分开

Realm、用户、授权配置这类持久数据以数据库为准。每个节点用本地缓存减少回库：`realms`、`users`、`authorization`、`keys`。官方默认里，realms / users / authorization 各自最多 10,000 条；keys 最多 1,000 条，并默认一小时过期。节点改了库以后，靠复制缓存 `work` 把失效消息发给其他节点。

会话类数据走分布式缓存：`sessions`、`clientSessions`、`offlineSessions`、`offlineClientSessions`、`authenticationSessions`、`actionTokens`。登录失败计数默认写数据库；只有打开已弃用的 `login-failures:v1` 时，才回到嵌入式 `loginFailures` 缓存。这些默认值以当前 [Configuring distributed caches](https://www.keycloak.org/server/caching) 为准。

`start-dev` 使用开发模式的本地缓存，不能拿来证明多节点登录可用。生产集群要按当前版本的分布式缓存配置来，不要自行再加一层 Redis 当通用高可用答案。

## 集群共享什么

多节点部署时，各节点连同一套数据库，并组成 Infinispan 集群。本地缓存靠 `work` 失效；认证会话和用户会话靠分布式缓存让其他节点能接手。负载均衡后面仍应保留会话粘性。

```
负载均衡
  → Keycloak 节点 × N
      → 共享数据库
      → Infinispan
```

Kubernetes 上的 Operator / Helm、反向代理和探针见 [Kubernetes 生产部署](/docs/implementation/kubernetes-production/)。缓存失效和跨站点问题见 [Keycloak 集群缓存调优](/docs/solution-blogs/keycloak-cluster-cache-tuning/)。容量不能按用户数套一张通用配置表；要在目标版本和目标拓扑上测认证峰值、延迟和故障切换。

## 本页停在哪

本页只写运行时结构：请求路径、Realm 隔离、认证流、SPI、缓存和集群共享的状态。本地启动和第一个 Realm，见 [Keycloak 入门先跑通 start-dev 和管理控制台](/docs/keycloak/getting-started/)。生产部署从 [Keycloak 生产环境部署路线图](/docs/solution-blogs/keycloak-production-roadmap/) 往下走。
