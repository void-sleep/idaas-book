---
title: "OpenFGA 按关系回答授权，不负责登录"
description: "OpenFGA 是开源细粒度授权引擎：应用写入关系和模型，再询问某个主体能不能对某个对象做某件事。它干什么、不干什么，以及和 SpiceDB、OPA、Keycloak 的边界。"
date: 2026-12-20T00:00:00+08:00
lastmod: 2026-12-20T00:00:00+08:00
sidebar:
  order: 60
---

OpenFGA 是一套开源授权引擎。官方把它写成：用建模语言和 API，让开发者做细粒度访问控制。见 [OpenFGA](https://openfga.dev/)。仓库 README 把它写成受 Google Zanzibar 启发的授权与权限引擎，用来在应用里建模并执行细粒度访问控制。见 [openfga/openfga](https://github.com/openfga/openfga)。本书把它放在授权服务一侧。它不负责登录。

仓库以 [Apache License 2.0](https://github.com/openfga/openfga/blob/main/LICENSE) 发布。官方首页把 OpenFGA 写成 Cloud Native Computing Foundation（CNCF）Incubating 项目。见 OpenFGA。许可证允许自建和改源码，不等于免运维。当前稳定版以 [GitHub Releases](https://github.com/openfga/openfga/releases) 为准。

## 它干什么

应用先写入授权模型和关系元组，再调用 Check，问某个主体对某个对象有没有某条关系或权限。官方写明：模型语言取自 Zanzibar 论文里的基于关系的访问控制（ReBAC），也可以覆盖基于角色的访问控制（RBAC）和基于属性的访问控制（ABAC）场景。见 OpenFGA。关系授权模型见 [IAM RBAC、ABAC、ReBAC 授权模型对比与选型指南](/docs/advanced-topics/authorization-models/)。

接口有 HTTP 和 gRPC。存储后端包括内存、PostgreSQL、MySQL，以及标成 beta 的 SQLite。内存存储只适合开发：进程停掉后数据消失。见仓库 README。生产存储见 [Running in Production](https://openfga.dev/docs/best-practices/running-in-production)。

可复现的建模、写入、Check 和失败路径见 [OpenFGA 写入关系后，Check 仍要按模型判定](/docs/solution-blogs/openfga-document-rebac/)。应用怎么用标准接口询问决策，见 [AuthZEN 用标准接口询问授权决策](/docs/protocols/authzen/)。

## 它不干什么

OpenFGA 不是身份提供方（Identity Provider，IdP）。它不认证用户，不签发登录令牌。登录仍由 Keycloak 这类身份服务器完成。Check 的输入是已经确定的主体标识。

它不是策略执行点。Check 返回允许或拒绝之后，应用或网关仍要执行放行。网关放行不等于授权，见 [网关放行不等于授权，也不等于 Step-Up 已完成](/docs/advanced-topics/gateway-pep-failure-paths/)。

它不是通用策略引擎。OPA 用 Rego 对任意结构化输入做决策。OpenFGA 的主路径是关系和模型。属性条件很多、规则要写成通用策略时，先看 OPA 或 Cedar。

自建时，持久化存储、认证、升级和备份都在你这边。内存模式不能当生产库。

## 和相邻软件差在哪

和 [SpiceDB](/docs/implementation/spicedb-deep-dive/) 比，两者都受 Zanzibar 启发，都按 schema、关系和 Check 工作，也都不管登录。差别在实现、一致性模型和运维面。先按你要的存储、一致性和团队经验收窄，不要按功能清单排名。

和 [Ory Keto](/docs/implementation/ory-deep-dive/) 比，Keto 是 Ory 栈里的权限服务。OpenFGA 是单独的授权引擎，不附带 Hydra、Kratos。

和 [OPA](/docs/implementation/opa-deep-dive/)、[Cedar](/docs/implementation/cedar-deep-dive/) 比，后两者用策略语言评估输入。OpenFGA 用关系图推导权限。权限主要来自「谁和哪份对象有什么关系」时，先看 OpenFGA 或 SpiceDB。规则主要来自属性和上下文时，先看策略引擎。

和 [Keycloak](/docs/fundamentals/what-is-keycloak/) 比，Keycloak 管登录和身份服务器上的角色。OpenFGA 管登录之后、按对象关系做的细粒度判定。两者可以一起用。

和 [Casbin](/docs/implementation/casbin-deep-dive/) 比，Casbin 是嵌进应用的授权库。OpenFGA 是单独跑的授权服务。

## 何时用

登录已经由别的系统完成，权限要按文档、文件夹、组织这类对象关系推导，并且能值班授权服务和持久化存储时，再评估 OpenFGA。

只需要身份服务器里的角色时，先看 Keycloak。规则要写成通用策略、输入不限于关系元组时，看 OPA 或 Cedar。要把授权库嵌进应用进程时，看 Casbin。团队不接受自建值班时，自建不是默认答案。
