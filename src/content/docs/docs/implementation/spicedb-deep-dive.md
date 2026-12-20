---
title: "SpiceDB 用关系库回答权限，不负责登录"
description: "SpiceDB 是受 Google Zanzibar 启发的开源权限数据库：应用写入 schema 和关系，再检查主体能不能对资源做某件事。它干什么、不干什么，以及和 OpenFGA、OPA 的边界。"
date: 2026-12-20T00:00:00+08:00
lastmod: 2026-12-20T00:00:00+08:00
sidebar:
  order: 61
---

SpiceDB 是一套开源权限数据库。官方把它写成受 Google Zanzibar 启发的数据库系统，用来做实时、安全关键的应用权限。开发者写 schema 建模资源和权限，应用再写入关系或检查权限。见 [What is SpiceDB?](https://authzed.com/docs/spicedb/getting-started/discovering-spicedb)。仓库 README 写明：SpiceDB 只做授权，并且对认证方案和身份提供方保持无关。见 [authzed/spicedb](https://github.com/authzed/spicedb)。

仓库以 [Apache License 2.0](https://github.com/authzed/spicedb/blob/main/LICENSE) 发布。许可证允许自建和改源码，不等于免运维。官方文档也写明：有人会选用 AuthZed 的托管服务和企业能力。自建和托管不是同一份交付。当前稳定版以 [GitHub Releases](https://github.com/authzed/spicedb/releases) 为准。

## 它干什么

用法接近关系库：先定义 schema，再写入关系，然后由客户端发起权限检查，回答「主体 X 能不能对资源 Z 做动作 Y」。还可以问「这个主体能做什么」或「谁能访问这个资源」。见仓库 README。关系授权模型见 [IAM RBAC、ABAC、ReBAC 授权模型对比与选型指南](/docs/advanced-topics/authorization-models/)。

官方列出的能力包括 gRPC 和 HTTP/JSON API、按请求配置的一致性模型、schema 语言，以及可插拔存储：内存、Spanner、CockroachDB、PostgreSQL、MySQL。见 What is SpiceDB?。带 caveat 的关系可以把属性和关系放在一起评估。见仓库 README。

SpiceDB 常作为多个产品共用的中心授权服务。见仓库 README。应用怎么用标准接口询问决策，见 [AuthZEN 用标准接口询问授权决策](/docs/protocols/authzen/)。

## 它不干什么

SpiceDB 不是身份提供方（Identity Provider，IdP）。README 写明它不管认证。登录仍由 Keycloak 这类身份服务器完成。

它不是策略执行点。检查返回有没有权限之后，应用或网关仍要执行放行。

它不是通用策略引擎。OPA 和 Cedar 用策略语言评估任意输入。SpiceDB 的主路径是 schema 和关系图。

官方写明：有些场景下 SpiceDB 不好运维，因为它是关键、低延迟的分布式系统。见 What is SpiceDB?。自建时，数据存储、一致性、升级和备份都在你这边。

## 和相邻软件差在哪

和 [OpenFGA](/docs/implementation/openfga-deep-dive/) 比，两者都受 Zanzibar 启发，都按模型和关系做 Check，也都不管登录。差别在实现、一致性模型和运维面。先按存储、一致性和团队经验收窄，不要按功能清单排名。本书已有 OpenFGA 的可复现笔记，见 [OpenFGA 写入关系后，Check 仍要按模型判定](/docs/solution-blogs/openfga-document-rebac/)。

和 [Ory Keto](/docs/implementation/ory-deep-dive/) 比，Keto 是 Ory 栈里的权限服务。SpiceDB 是单独的权限数据库。

和 [OPA](/docs/implementation/opa-deep-dive/)、[Cedar](/docs/implementation/cedar-deep-dive/) 比，后两者评估策略。SpiceDB 推导关系。权限主要来自对象关系时，先看 SpiceDB 或 OpenFGA。规则主要来自属性和上下文时，先看策略引擎。

和 [Keycloak](/docs/fundamentals/what-is-keycloak/) 比，Keycloak 管登录。SpiceDB 管登录之后的对象权限。

## 何时用

登录已经完成，权限要按资源关系推导，并且能值班权限数据库和持久化存储时，再评估 SpiceDB。需要托管交付时，再单独看 AuthZed 的产品，不要把托管能力当成开源自建默认能力。

只需要身份服务器里的角色时，先看 Keycloak。规则要写成通用策略时，看 OPA 或 Cedar。团队不接受自建值班、也不走托管时，自建不是默认答案。
