---
title: "SuperTokens 把登录和会话做进应用，不是完整 IdP"
description: "SuperTokens 是开源认证提供者，把登录和会话做进应用。前端 SDK 只访问你自己的后端，Core 不对外暴露。本页只写它干什么、不干什么，以及和 Keycloak、Logto、Hanko 的边界。"
date: 2026-07-10T00:00:00+08:00
lastmod: 2026-12-19T00:00:00+08:00
sidebar:
  order: 49
---

SuperTokens 是一套开源认证提供者。官方文档把它写成：给你控制用户数据和登录体验；可以用托管服务，也可以自建 SuperTokens Core，再通过前端和后端 SDK 把认证接进应用。见 [Introduction](https://supertokens.com/docs/)。仓库 README 把它写成 Open-Source auth provider，用来给应用加登录和会话。见 [supertokens/supertokens-core](https://github.com/supertokens/supertokens-core)。本书把它放在应用认证库一侧，不是完整身份服务器。

Core 仓库的 [LICENSE.md](https://github.com/supertokens/supertokens-core/blob/master/LICENSE.md) 写明：`ee/` 以外按 Apache 2.0 发布；`ee/` 目录按 [ee/LICENSE.md](https://github.com/supertokens/supertokens-core/blob/master/ee/LICENSE.md) 的企业许可使用，生产使用要有对应座位的订阅。许可证允许自建和改源码，不等于免运维。当前稳定版以 [GitHub Releases](https://github.com/supertokens/supertokens-core/releases) 为准。

## 它干什么

你在写一个应用，需要注册、登录和会话。SuperTokens 把这些事做进你的前后端，而不是先立一台独立的身份提供方（Identity Provider，IdP），再让应用把浏览器送过去。

官方架构分三块。前端 SDK 管会话令牌，并可以渲染登录界面。后端 SDK 跑在你的 API 里，提供注册、登录、登出、刷新会话这类接口。Core 是做认证逻辑和数据库操作的 HTTP 服务，只给后端 SDK 用。见仓库 README。官方文档写明：前端 SDK 从不直接访问认证服务；Core 是受信后端组件，只能被你的后端访问，不能暴露给公网或前端。见 Introduction。

登录成功后，SuperTokens 建会话，给前端 access token 和 refresh token。受保护的 API 核对 access token；过期后前端用 refresh token 换新令牌再重试。吊销会话会删掉 refresh token，之后刷新失败，用户要重新登录。见 [Session Management](https://supertokens.com/docs/post-authentication/session-management/introduction)。这是它作为应用会话层的边界，不是功能清单。

登录方式由你在应用里接。官方文档列了邮箱密码、无密码、社交登录和 Passkey。社交登录走 ThirdParty recipe：用户到 Google 等第三方身份提供方登录，你的应用仍是依赖方（RP）。见 [Social Login](https://supertokens.com/docs/authentication/social/introduction)。Passkey 按 WebAuthn 做独立的无密码登录，需要安全上下文，并且 RP ID、origin 要和前端部署一致。见 [Passkey Authentication](https://supertokens.com/docs/authentication/passkeys/introduction)。

交付分两条：托管服务，或者自建 Core。自建时 Core 要接数据库；官方自建页目前写支持 PostgreSQL。见 [Self-host SuperTokens](https://supertokens.com/docs/deployment/self-host-supertokens)。本页不写安装步骤。

## 它不干什么

SuperTokens 不是完整 IAM。它不把 LDAP / Active Directory 用户联邦做成身份服务器上的能力，也不是给许多应用当统一登录源的那台 IdP。Keycloak 才是可自建的完整身份服务器：自有用户库、管理面，应用走 OIDC、OAuth 2.0 或 SAML。见 [Keycloak 是开源 IAM 平台](/docs/fundamentals/what-is-keycloak/)。

它也不是业务系统的授权引擎。会话只说明这个人登录了。订单能不能改，仍由应用自己判断。官方多租户文档也写明：认证租户分开的是登录配置和用户池，不等于业务数据已经隔离；会话里的 tenant ID 不能单独当授权依据。见 [Important concepts](https://supertokens.com/docs/authentication/enterprise/important-concepts)。

它不是入口登录门。应用自己不会走登录、只能在 HTTP 入口拦请求时，要另外放网关。SuperTokens 仍是应用里的认证层。

自建版不要按完整 IdP 来用。官方 Unified Login 文档写明：用公共 OAuth2 Provider 给多个应用做统一登录，这项只在托管服务里，不包含在自建版。见 [Unified Login](https://supertokens.com/docs/authentication/unified-login/introduction)。机器对机器的 OAuth2 client credentials 也写明只在托管服务。见 [Machine-to-machine authentication](https://supertokens.com/docs/authentication/m2m/introduction)。SAML 文档写的是把外部 SAML IdP 的 metadata 配进来，SuperTokens 当服务提供方（SP），不是对外当 SAML IdP。这页带付费标记。见 [SAML](https://supertokens.com/docs/authentication/enterprise/saml)。企业登录与多租户页同样带付费标记。见 [Enterprise login and multitenancy](https://supertokens.com/docs/authentication/enterprise/introduction)。选型时先核对你要的是托管、自建 Apache 2.0 的 Core，还是 `ee/` 里的企业能力，不要把三套当成同一件事。

Core 不能当公开登录站。官方自建页写明：Core 暴露的接口可以管理用户、会话和租户；Core 和 PostgreSQL 只应让受信后端访问。Core 默认没有 API key。见 Self-host SuperTokens。自建时，数据库、API key、网络隔离、升级和备份都在你这边。没有人值班这些事，自建带来的是运维负担。

## 和相邻软件差在哪

和 [Keycloak](/docs/fundamentals/what-is-keycloak/) 比，两者都能自建，也都能给应用加登录。差别在职责。Keycloak 是完整身份服务器：应用把浏览器送到它那里登录，它签发令牌或断言；配置按 Realm 隔离，扩展走 SPI，见 [Keycloak 的身份配置按 Realm 隔离，扩展走 SPI](/docs/implementation/keycloak-architecture/)。它把 LDAP / Active Directory 用户联邦做成身份服务器上的能力。SuperTokens 把登录和会话做进你的应用，前端只跟你自己的后端说话。应用全部能走标准 OIDC / SAML、还要把目录当用户联邦时，先看 Keycloak。

和 [Logto](/docs/implementation/logto-deep-dive/) 比，Logto 是独立的 IdP。应用把登录交给它，租户按 Organization 隔离。见 [Logto 面向 SaaS 客户身份，不是企业目录 IAM](/docs/implementation/logto-deep-dive/)。SuperTokens 是应用认证库。你在写一个应用、只需要注册登录和会话、不打算对外当 IdP 时，先看 SuperTokens。产品是多租户 SaaS、应用能把登录委托给独立身份服务器时，先看 Logto。

和 [Hanko](/docs/implementation/hanko-deep-dive/) 比，两者都在应用认证一侧。官方把 Hanko 写成开源认证与用户管理系统，用 API 和 Web Components 接进应用，并把 Passkey 放在防钓鱼登录里。见 [Hanko documentation](https://docs.hanko.io/)。SuperTokens 的接入面是前端 SDK、后端 SDK 和只给后端访问的 Core；它也支持 Passkey，但官方入口把邮箱密码、无密码、社交登录和 Passkey 并列。登录要以 Passkey 为先、认证面收在应用里时，先看 Hanko。

和 [oauth2-proxy](/docs/implementation/oauth2-proxy-deep-dive/)、[Pomerium](/docs/implementation/pomerium-deep-dive/) 比，后两者站在应用前面做入口认证，自己不是 IdP。SuperTokens 不替代这道门。已经有 IdP、只想给没有登录页的 HTTP 应用加一道门时，先看网关。

开源身份软件怎么按职责选，看[开源身份软件按职责选型，不按功能多少排名](/docs/advanced-topics/opensource-iam-comparison/)。本页不排名。完全闭源的商业产品本书不展开介绍。

## 何时用

你在写一个应用，需要注册、登录和会话，并且接受前端只跟自己的后端说话、Core 留在私网时，再评估 SuperTokens。交付可以是自建，也可以是托管；选哪一条，看你能不能值班 Core、数据库和 API key。

需要一台带用户库、管理面和多协议下游的完整 IdP 时，先看 Keycloak。产品是多租户 SaaS、应用把登录委托出去时，先看 Logto。登录要以 Passkey 为先、认证面收在应用里时，先看 Hanko。只需要把上游身份转成 OIDC 时，先看 Dex。已经有 IdP、只缺入口登录门时，看 oauth2-proxy 或 Pomerium。团队不接受自建值班、也不走托管时，自建不是默认答案。

自建前先核对许可证：Core 主体是 Apache 2.0，`ee/` 是企业许可。托管才有的 Unified Login、以及带付费标记的企业登录，不要写进自建默认能力。

## 本页停在哪

本页只回答 SuperTokens 干什么、不干什么，以及和 Keycloak、Logto、Hanko、oauth2-proxy、Pomerium 的边界。安装、接应用和会话配置以官方文档为准，见 [Introduction](https://supertokens.com/docs/) 和 [Self-host SuperTokens](https://supertokens.com/docs/deployment/self-host-supertokens)。本书还没有 SuperTokens 的可复现方案页。Keycloak 的产品定位见 [Keycloak 是开源 IAM 平台](/docs/fundamentals/what-is-keycloak/)。Logto 的定位见 [Logto 面向 SaaS 客户身份，不是企业目录 IAM](/docs/implementation/logto-deep-dive/)。Hanko 的定位见 [Hanko 把 Passkey 登录做进应用，不是完整 IdP](/docs/implementation/hanko-deep-dive/)。入口网关见 [oauth2-proxy 在应用前拦登录，本身不是 IdP](/docs/implementation/oauth2-proxy-deep-dive/) 和 [Pomerium 把认证授权做进反向代理，本身不是 IdP](/docs/implementation/pomerium-deep-dive/)。下一页读 [oauth2-proxy 在应用前拦登录，本身不是 IdP](/docs/implementation/oauth2-proxy-deep-dive/)。
