---
title: "OPA 按策略回答决策，不负责登录"
description: "Open Policy Agent 是通用策略引擎：软件把结构化输入交给它，它按 Rego 策略返回决策。它干什么、不干什么，以及和 Cedar、OpenFGA、Keycloak 的边界。"
date: 2026-12-20T00:00:00+08:00
lastmod: 2026-12-20T00:00:00+08:00
sidebar:
  order: 62
---

Open Policy Agent（OPA）是一套通用策略引擎。官方把它写成开源、通用的策略引擎，用声明式语言把策略写成代码，并用 API 把决策从软件里拿出来。它可以用于微服务、Kubernetes、CI/CD、API 网关等位置。见 [Open Policy Agent (OPA)](https://www.openpolicyagent.org/docs/latest/)。本书把它放在授权决策一侧。它不负责登录。

仓库以 [Apache License 2.0](https://github.com/open-policy-agent/opa/blob/main/LICENSE) 发布。官方文档写明 OPA 是 Cloud Native Computing Foundation（CNCF）毕业项目。见上文文档。许可证允许自建和改源码，不等于免运维。当前稳定版以 [GitHub Releases](https://github.com/open-policy-agent/opa/releases) 为准。

## 它干什么

软件需要做策略决策时，向 OPA 查询，并提交结构化数据，例如 JSON。OPA 按策略和数据评估这次输入，返回决策。决策可以是允许或拒绝，也可以是任意结构化数据。见 Open Policy Agent (OPA)。

官方举例包括：用户要有哪些角色才能访问某资源、哪些网段允许出站、容器镜像允许从哪些仓库来、系统在一天中的什么时段可以访问。见同一页。策略语言是 Rego。授权模型页把 OPA 放在基于策略的访问控制一侧，见 [IAM RBAC、ABAC、ReBAC 授权模型对比与选型指南](/docs/advanced-topics/authorization-models/)。应用怎么用标准接口询问决策，见 [AuthZEN 用标准接口询问授权决策](/docs/protocols/authzen/)。

OPA 把决策和执行拆开。执行仍在你的服务、网关或准入控制器里。

## 它不干什么

OPA 不是身份提供方（Identity Provider，IdP）。它不存用户，不核对密码，不签发登录令牌。输入里的身份通常来自已经完成的登录，例如 JWT 声明。

它不是策略执行点。OPA 返回答案之后，调用方仍要执行放行或拒绝。网关放行不等于授权，见 [网关放行不等于授权，也不等于 Step-Up 已完成](/docs/advanced-topics/gateway-pep-failure-paths/)。

它不是关系授权数据库。OpenFGA 和 SpiceDB 按对象关系推导权限。OPA 按策略评估你送进去的数据。权限主要来自「谁和哪份文档有什么关系」时，先看关系引擎。

自建时，策略怎么发布、数据怎么同步、决策日志和升级都在你这边。没有人值班这些事，自建带来的是运维负担。

## 和相邻软件差在哪

和 [Cedar](/docs/implementation/cedar-deep-dive/) 比，两者都用策略语言做授权决策，也都不管登录。OPA 是通用策略引擎，用途超出身份授权。Cedar 把语言和评估规范收在权限策略上。规则要覆盖 Kubernetes 准入、网关和多种基础设施策略时，先看 OPA。规则主要是应用内的谁能对什么做什么时，也可以评估 Cedar。

和 [OpenFGA](/docs/implementation/openfga-deep-dive/)、[SpiceDB](/docs/implementation/spicedb-deep-dive/) 比，后两者按关系图推导权限。OPA 不替你保存那张关系图，除非你自己把关系数据送进去。

和 [Casbin](/docs/implementation/casbin-deep-dive/) 比，Casbin 是嵌进应用的授权库。OPA 通常作为单独的决策服务，或作为库嵌入。

和 [Keycloak](/docs/fundamentals/what-is-keycloak/) 比，Keycloak 管登录和身份服务器上的角色。OPA 可以拿这些角色和属性做下一步决策。Keycloak 做认证、OPA 做决策，是授权模型页里写过的一种接法。

## 何时用

登录已经完成，你要把授权或其它策略从业务代码里拿出来，并且规则要写成可版本化的策略时，再评估 OPA。策略还要覆盖 Kubernetes、网关或流水线时，OPA 的通用性才用得上。

只需要身份服务器里的角色时，先看 Keycloak。权限主要按对象关系推导时，看 OpenFGA 或 SpiceDB。只需要应用内的权限策略语言时，也可以评估 Cedar。团队不接受自建值班时，自建不是默认答案。
