---
title: "Casbin 把授权规则做进应用，不是身份服务器"
description: "Apache Casbin 是开源访问控制库：应用定义模型和策略，由执行器判断主体能不能对对象做动作。它干什么、不干什么，以及和 OPA、OpenFGA、Casdoor 的边界。"
date: 2026-12-20T00:00:00+08:00
lastmod: 2026-12-20T00:00:00+08:00
sidebar:
  order: 63
---

Apache Casbin 是一套访问控制库。官方把它写成高效的开源访问控制库，执行授权，并支持多种访问控制模型。模型文件决定授权逻辑，策略文件写下主体、对象和允许的动作，执行器按模型和策略评估请求。见 [Overview](https://casbin.apache.org/docs/overview)。本书把它放在应用内授权库一侧。它不是身份服务器。

Go 实现仓库以 [Apache License 2.0](https://github.com/apache/casbin/blob/master/LICENSE) 发布。官方文档页脚也写明文档按 Apache License 2.0 发布。见 Overview。许可证允许自建和改源码，不等于免运维。各语言实现的当前版本以各自仓库发布为准。

## 它干什么

典型请求是 `{ subject, object, action }`：某个主体要对某个对象做某个动作。Casbin 按你定义的模型和策略回答允许或拒绝，也支持自定义格式，以及允许和拒绝两种结果。见 Overview。

它可以处理用户到角色、角色到角色的层次，也可以做基于角色的访问控制（RBAC）、基于属性的访问控制（ABAC）和基于关系的访问控制（ReBAC）。见 Overview。授权模型见 [IAM RBAC、ABAC、ReBAC 授权模型对比与选型指南](/docs/advanced-topics/authorization-models/)。

官方列出多种语言实现，包括 Go、Java、Node.js、Python 等。功能并不完全对齐。见 Overview 的语言对照表。策略可以放在文件或适配器支持的存储里。

[Casdoor](/docs/implementation/casdoor-deep-dive/) 的权限建在 Casbin 上。应用也可以自己嵌入 Casbin，不经过 Casdoor。

## 它不干什么

官方写明 Casbin 不做两件事：用户认证，以及维护用户或角色名单。它不存密码，也不核对登录。见 Overview。登录仍由应用或 Keycloak 这类身份服务器完成。

它不是独立的身份提供方（Identity Provider，IdP），也不是反向代理。它是库，跑在你的应用进程里，或由你自己包成服务。

它不是业务系统的最终执行点之外的另一套 IAM。执行器给出判定之后，应用仍要按这个结果放行或拒绝。

各语言实现的功能表并不一致。选型时要核对自己用的那一种语言，不要把 Go 实现的能力直接当成所有语言都有。

## 和相邻软件差在哪

和 [OPA](/docs/implementation/opa-deep-dive/)、[Cedar](/docs/implementation/cedar-deep-dive/) 比，后两者用策略语言做决策，OPA 还常作为单独服务。Casbin 的默认形态是嵌进应用的库，模型和策略由应用加载。已经有独立策略服务、规则要覆盖网关和基础设施时，先看 OPA。授权规则留在应用进程里时，看 Casbin。

和 [OpenFGA](/docs/implementation/openfga-deep-dive/)、[SpiceDB](/docs/implementation/spicedb-deep-dive/) 比，后两者是单独跑的关系授权服务。Casbin 不替你运维一台权限数据库。

和 [Casdoor](/docs/implementation/casdoor-deep-dive/) 比，Casdoor 是完整 IAM，权限用 Casbin 模型。Casbin 本身不管用户库和登录页。需要身份服务器时，看 Casdoor 或 Keycloak；只需要应用内授权库时，看 Casbin。

和 [Keycloak](/docs/fundamentals/what-is-keycloak/) 比，Keycloak 管登录和身份服务器上的角色。Casbin 可以在应用里继续用这些角色做细粒度判定。

## 何时用

你在写一个应用，登录已经完成，授权规则要留在应用里，并且能自己管模型和策略存储时，再评估 Casbin。先核对自己语言实现的功能表。

需要一台完整 IdP 时，先看 Keycloak 或 Casdoor。需要单独的关系授权服务时，看 OpenFGA 或 SpiceDB。需要通用策略引擎时，看 OPA。团队不接受自己维护策略和适配器时，不要只因为库能嵌入就引入 Casbin。
