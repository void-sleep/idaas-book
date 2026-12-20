---
title: "Ory 按组件拼认证与授权，不是开箱即用 IAM"
description: "Ory 是可自建的开源身份组件栈：Hydra 管 OAuth 与 OIDC，Kratos 管身份，Keto 管权限，Oathkeeper 管入口。这套栈干什么、不干什么，以及和 Keycloak 的边界。"
date: 2026-07-09T00:00:00+08:00
lastmod: 2026-12-20T00:00:00+08:00
sidebar:
  order: 52
---

Ory 是一套可以自己部署的身份与访问管理（IAM）组件。官方把 Ory Open Source 写成：模块化的云原生服务器，分别解决认证、授权和访问控制；每个服务可以单独运行，也可以拼成一套完整栈。见 [Introduction to Ory Open Source](https://www.ory.com/docs/oss/getting-started)。本书把它放在「按组件拼的身份与授权栈」这一侧，不放在「一台完整身份服务器」那一侧。

Hydra、Kratos、Keto、Oathkeeper 的仓库 LICENSE 都是 Apache License 2.0：[Hydra](https://github.com/ory/hydra/blob/master/LICENSE)、[Kratos](https://github.com/ory/kratos/blob/master/LICENSE)、[Keto](https://github.com/ory/keto/blob/master/LICENSE)、[Oathkeeper](https://github.com/ory/oathkeeper/blob/master/LICENSE)。官方也把核心服务写成 Apache 2.0。见上文 Open Source 介绍。许可证允许自建和改源码，不等于免运维。各组件当前稳定版分别以 [Hydra Releases](https://github.com/ory/hydra/releases)、[Kratos Releases](https://github.com/ory/kratos/releases)、[Keto Releases](https://github.com/ory/keto/releases)、[Oathkeeper Releases](https://github.com/ory/oathkeeper/releases) 为准。

## 这套栈干什么

应用需要身份能力时，Ory 让你按职责选服务。完整身份服务器会把管理台和登录页装在一起；Ory 把身份和会话、OAuth 2.0 / OpenID Connect（OIDC）、权限、入口访问控制拆成不同服务器。见上文 Open Source 介绍。

典型拼法是：Kratos 认证用户并维持会话；Hydra 作为 OAuth 2.0 / OIDC 提供方，把登录委托给登录与同意应用；Keto 按关系回答权限；Oathkeeper 在 HTTP 入口拦请求。Hydra 的 README 写明：它是不带用户管理的独立 OAuth 2.0 / OIDC 服务器，可以接 Kratos，也可以接你已有的身份系统。见 [ory/hydra](https://github.com/ory/hydra)。

交付分成三条。Ory Open Source 由你自建。Ory Enterprise License 仍是自建，但是商业许可，带企业能力和支持。Ory Network 由官方托管。见上文 Open Source 介绍和 [Ory Enterprise License](https://www.ory.com/docs/oel/getting-started)。安装步骤见官方文档。

## 各组件各干什么

Hydra、Kratos、Keto、Oathkeeper 没有单独专页。下面按五个问题写各自的职责：干什么、不干什么、和相邻软件差在哪、何时用、从哪读下去。配置和接口以官方文档为准。

**Hydra** 是 OpenID Certified 的 OAuth 2.0 服务器和 OIDC 提供方，负责单点登录、API 访问授权、令牌签发和委托。官方写明它可以接已有用户管理系统，不强迫你用某一套用户库。见 [Introduction to Ory Hydra](https://www.ory.com/docs/oss/hydra)、[login and consent](https://www.ory.com/docs/oauth2-oidc/custom-login-consent/flow) 和 [ory/hydra](https://github.com/ory/hydra)。它不存用户库，登录和同意由你自己的应用完成。它不是 SAML 身份提供方。已有用户系统、只需要一台 OAuth 2.0 / OIDC 服务器时，评估 Hydra。需要自带登录页和用户库时，先看 Keycloak。只需要把上游身份转成 OIDC 时，先看 Dex。

**Kratos** 管身份、凭据和会话，并提供注册、登录、恢复、验证、资料和多因素认证这些自助流程。官方文档写明它不带 HTML 渲染引擎，登录界面由你自己做，或者走 Ory Network 的 Account Experience。凭据可以是密码、Passkey、验证码或社交登录。自托管时唯一外部依赖是关系库，支持 SQLite、PostgreSQL、MySQL、CockroachDB。见 [Introduction to Ory Kratos](https://www.ory.com/docs/oss/kratos/intro)、[Credentials](https://www.ory.com/docs/kratos/concepts/credentials) 和 [ory/kratos](https://github.com/ory/kratos)。Kratos 不是企业目录，也不对外当完整 IdP 给许多应用签发 SAML 断言。要把注册、登录、会话做成 API、并且愿意自己做登录界面时，评估 Kratos。需要管理台和登录页时，先看 Keycloak。

**Keto** 按 Google Zanzibar 模型做基于关系的授权，用来回答细粒度权限。官方把它写成权限系统，可用 Ory Permission Language 写 RBAC、ABAC 以及更细的模型。见 [Introduction to Ory Keto](https://www.ory.com/docs/oss/keto) 和 [ory/keto](https://github.com/ory/keto)。它是权限服务，不负责登录。关系授权的模型见 [IAM RBAC、ABAC、ReBAC 授权模型对比与选型指南](/docs/advanced-topics/authorization-models/)。和 [OpenFGA](/docs/implementation/openfga-deep-dive/)、[SpiceDB](/docs/implementation/spicedb-deep-dive/) 比，三者都按关系回答权限。Keto 是 Ory 栈里的组件。权限要按对象关系推导，并且你已经在用 Ory 栈时，评估 Keto。只要一台独立授权服务时，看 OpenFGA 或 SpiceDB。

**Oathkeeper** 在网络入口按身份和策略控制访问。官方把它写成可以当策略执行点：作为上游 API 或网站前面的反向代理，拒绝未授权请求，放行已授权请求。若你已经有 Kong、Nginx、Envoy 这类网关，Oathkeeper 也可以接进去，当决策点。见 [Introduction to Ory Oathkeeper](https://www.ory.com/docs/oss/oathkeeper) 和 [ory/oathkeeper](https://github.com/ory/oathkeeper)。

Oathkeeper 不依赖其他服务，也不需要数据库。配置可用 YAML、JSON 或环境变量。`oathkeeper serve` 开两个端口：一个做反向代理，一个做 Access Control Decision API。决策分四步：匹配访问规则、认证、授权、改写请求。认证可以核对 Bearer Token、Basic 或 Cookie。授权可以问这个用户有没有某项权限。改写可以把用户标识写进请求头，或签发一枚 JWT 给上游。见同一介绍页。它可以单独用，也可以和 Hydra、Keto 或 Keycloak 一起用。

Oathkeeper 不是身份提供方。它不存用户，不签发登录令牌。应用已经会讲 OIDC 时，不必为了登录再套一层代理。网关放行不等于授权，失败路径见 [网关放行不等于授权，也不等于 Step-Up 已完成](/docs/advanced-topics/gateway-pep-failure-paths/)。和 [oauth2-proxy](/docs/implementation/oauth2-proxy-deep-dive/)、[Authelia](/docs/implementation/authelia-deep-dive/)、[Pomerium](/docs/implementation/pomerium-deep-dive/) 比，这些都站在入口拦请求。Oathkeeper 是 Ory 栈里的代理，不是整套栈。栈页已经能分清它干什么、不干什么，本书不另开 Oathkeeper 专页。

官方 Open Source 清单里还有 Polis：把企业 SAML / OIDC 身份提供方接成单点登录。见 [Ory Polis](https://www.ory.com/docs/oss/polis)。本书当前栈页只展开 Hydra、Kratos、Keto、Oathkeeper。

## 它不干什么

Ory 不是一台开箱即用的完整 IAM。开源 Kratos 不带登录页；Hydra 也不带用户库。你要自己准备界面，或者走官方托管。

Hydra 不是用户目录，也不是 SAML 身份提供方（Identity Provider，IdP）。它只做 OAuth 2.0 / OIDC。客户企业要用自己的 SAML 或 OIDC 身份提供方登录时，看 Polis，不要把 Hydra 当成 SAML IdP。

Kratos 不是企业目录。官方把 Kratos 的 B2B 组织和多租户写进企业许可，不在开源构建里。见 [Ory Enterprise License](https://www.ory.com/docs/oel/getting-started)。已有 AD / LDAP 时，不要默认 Kratos 能像 Keycloak 那样做用户联邦。

Keto 不是业务系统的放行点。它可以回答「这个主体对这个对象有没有这条关系」，最终「这个人能不能改这张订单」仍由应用或网关执行。

Oathkeeper 是入口代理，不是 IdP。它不存用户、不签发登录令牌。应用已经会讲 OIDC 时，不必为了登录再套一层代理。

自建时，数据库、反向代理、证书、升级和备份都在你这边。没有人值班这些事，自建带来的是运维负担。

## 和相邻软件差在哪

和 [Keycloak](/docs/fundamentals/what-is-keycloak/) 比，Keycloak 是一台可自建的完整 IAM：自有用户库、管理面、登录页，应用走 OIDC、OAuth 2.0 或 SAML。配置按 Realm 隔离，扩展走 SPI，见 [Keycloak 的身份配置按 Realm 隔离，扩展走 SPI](/docs/implementation/keycloak-architecture/)。Ory 把这些职责拆到不同服务器：要令牌就运行 Hydra，要用户和会话就运行 Kratos，要关系权限就运行 Keto，要入口拦截就运行 Oathkeeper。Keycloak 以 [Apache License 2.0](https://github.com/keycloak/keycloak/blob/main/LICENSE.txt) 发布；Ory 这四个组件也是 Apache 2.0。已经有 Keycloak 运维经验、应用全部能走标准 OIDC / SAML、并且需要管理台和登录页时，不必为了换成多进程再引入 Ory。

和 [Authentik](/docs/implementation/authentik-deep-dive/)、[Casdoor](/docs/implementation/casdoor-deep-dive/)、[Zitadel](/docs/implementation/zitadel-deep-dive/)、[Logto](/docs/implementation/logto-deep-dive/) 比，这些都是完整 IdP：应用把登录交给一台服务器。Ory 允许只部署其中一块。只需要一台带用户库和管理面的 IdP 时，先看这些完整产品，不要先拆 Ory。

和 [Dex](/docs/implementation/dex-identity/) 比，Dex 是 OIDC 身份代理：把上游身份转成下游可用的令牌，不接管用户库。Hydra 也可以接已有用户系统，但它是 OAuth 2.0 / OIDC 服务器，不是「只做协议转换」的代理。只需要把 LDAP 或外部 IdP 转成 OIDC、不想运维完整栈时，先看 Dex。

和 [oauth2-proxy](/docs/implementation/oauth2-proxy-deep-dive/)、[Pomerium](/docs/implementation/pomerium-deep-dive/) 比，后两者站在应用前面做入口认证。Oathkeeper 做的是同一类入口事，但它是 Ory 栈里的代理，不是整套栈。已经有 IdP、只想给没有登录页的 HTTP 应用加一道门时，先看网关；不要把 Hydra 或 Kratos 当成反代。

开源身份软件怎么按职责选，看[开源身份软件按职责选型，不按功能多少排名](/docs/advanced-topics/opensource-iam-comparison/)。

## 何时用

已有用户系统、只需要一台 OAuth 2.0 / OIDC 服务器时，评估 Hydra。要把注册、登录、会话做成 API、并且愿意自己做登录界面时，评估 Kratos。权限要按对象关系推导，而不是只靠角色时，评估 Keto。应用不会走协议、只能在 HTTP 入口拦请求时，评估 Oathkeeper。这几块都要、并且团队能值班多个服务时，再把它们拼成栈。

需要一台部署就能用的完整 SSO、要管理台和登录页、或者要 SAML 身份提供方时，先看 Keycloak。只需要把上游身份转成 OIDC 时，先看 Dex。已经有 IdP、只缺入口登录门时，看 oauth2-proxy、Pomerium 或 Oathkeeper。团队不接受自建值班、也不走官方托管时，自建不是默认答案。

开源构建、企业许可和 Ory Network 不是同一份能力清单。选型时先核对你要的是哪一条交付，不要把托管或企业版的能力直接当成开源默认能力。
