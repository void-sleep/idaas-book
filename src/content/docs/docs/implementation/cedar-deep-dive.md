---
title: "Cedar 用策略语言判定授权，不是身份服务器"
description: "Cedar 是开源授权策略语言和评估规范：用策略写清谁能对什么做什么，再由评估器给出判定。它干什么、不干什么，以及和 OPA、OpenFGA、Keycloak 的边界。"
date: 2026-12-20T00:00:00+08:00
lastmod: 2026-12-20T00:00:00+08:00
sidebar:
  order: 64
---

Cedar 是一套授权策略语言，以及评估这些策略的规范。官方把它写成：用策略定义权限，并规定这些策略怎么评估；用来写清应用里谁被授权做什么。见 [Cedar Language](https://www.cedarpolicy.com/)。本书把它放在授权决策一侧。它不是身份服务器。授权模型页已经点名 Cedar，见 [IAM RBAC、ABAC、ReBAC 授权模型对比与选型指南](/docs/advanced-topics/authorization-models/)。

官方写明：语言规范、SDK 等以 Apache-2.0 发布。见 Cedar Language。仓库 [LICENSE](https://github.com/cedar-policy/cedar/blob/main/LICENSE) 是 Apache License 2.0。许可证允许自建和改源码，不等于免运维。写作时官网写明 Cedar 4.16 已发布。当前版本以官网变更记录和 [GitHub Releases](https://github.com/cedar-policy/cedar/releases) 为准。

## 它干什么

你用 Cedar 策略写权限。评估器拿主体、动作、资源和上下文，按策略给出判定。官方把语言写成面向授权，覆盖常见的基于角色的访问控制（RBAC）和基于属性的访问控制（ABAC）。见 Cedar Language。

官方还写明策略结构便于建索引，评估延迟有上界；语言也面向自动推理，便于分析策略是不是你以为的那套安全模型。见同一页。应用怎么用标准接口询问决策，见 [AuthZEN 用标准接口询问授权决策](/docs/protocols/authzen/)。

Amazon Verified Permissions 是托管服务，用来存储和评估 Cedar 策略。见 Cedar Language。开源语言和托管服务不是同一份交付。

## 它不干什么

Cedar 不是身份提供方（Identity Provider，IdP）。它不认证用户，不签发登录令牌。评估输入里的主体，来自已经完成的登录。

它不是策略执行点。评估器给出允许或拒绝之后，应用仍要执行放行。

它不是关系授权数据库。OpenFGA 和 SpiceDB 保存关系并按图推导。Cedar 评估的是策略。权限主要来自对象关系时，先看关系引擎。

它也不是 OPA 那种通用策略引擎。OPA 的用途覆盖 Kubernetes、网关和流水线。Cedar 把范围收在授权策略。

自建时，策略怎么存储、怎么发布、评估器嵌在哪，都由你决定。没有人值班这些事，引入策略语言带来的是维护负担。

## 和相邻软件差在哪

和 [OPA](/docs/implementation/opa-deep-dive/) 比，两者都用策略做授权决策，也都不管登录。OPA 是通用策略引擎，语言是 Rego。Cedar 的语言和评估规范收在权限策略上。规则还要覆盖基础设施准入时，先看 OPA。规则主要是应用授权时，可以评估 Cedar。

和 [OpenFGA](/docs/implementation/openfga-deep-dive/)、[SpiceDB](/docs/implementation/spicedb-deep-dive/) 比，后两者按关系图推导权限。Cedar 不替你保存那张关系图。

和 [Casbin](/docs/implementation/casbin-deep-dive/) 比，Casbin 是多模型访问控制库。Cedar 是单独的策略语言和评估规范。

和 [Keycloak](/docs/fundamentals/what-is-keycloak/) 比，Keycloak 管登录。Cedar 管登录之后的授权判定。

## 何时用

登录已经完成，你要把应用授权写成可分析的策略，并且能自己管策略存储和评估位置时，再评估 Cedar。需要托管评估时，再单独看 Amazon Verified Permissions，不要把托管能力当成开源 SDK 的默认能力。

只需要身份服务器里的角色时，先看 Keycloak。权限主要按对象关系推导时，看 OpenFGA 或 SpiceDB。策略还要覆盖 Kubernetes 和网关时，看 OPA。团队不接受自己维护策略时，不要只因为语言开源就引入 Cedar。
