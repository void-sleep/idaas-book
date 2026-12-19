---
title: "Hanko 把 Passkey 登录做进应用，不是完整 IdP"
description: "Hanko 是开源认证与用户管理系统，把 Passkey 登录和用户管理做进应用。SAML 企业登录里它当服务提供方，不当身份提供方。本页只写它干什么、不干什么，以及和 SuperTokens、Keycloak 的边界。"
date: 2026-07-10T00:00:00+08:00
lastmod: 2026-12-19T00:00:00+08:00
sidebar:
  order: 53
---

Hanko 是一套开源认证与用户管理系统。官方文档把它写成：围绕一套灵活 API 的认证与用户管理，支持密码、Passkey、双因素认证（2FA）、单点登录（SSO），以及用来接进网站或应用的 Hanko Elements。见 [Welcome to the Hanko documentation](https://docs.hanko.io/)。仓库 README 把它写成开源认证与用户管理方案，并写明支持密码、MFA、Passkey、社交登录和 SAML SSO。见 [teamhanko/hanko](https://github.com/teamhanko/hanko)。本书把它放在应用认证一侧，不是完整身份服务器。

仓库根目录 [LICENSE](https://github.com/teamhanko/hanko/blob/main/LICENSE) 是 GNU Affero General Public License v3。README 的 Licenses 写明：hanko-elements 和 hanko-frontend-sdk 按 MIT 发布；仓库其余部分，包括 backend，按 AGPL-3.0 发布。非 copyleft 的商业许可需另行申请。见同一 README。许可证允许自建和改源码，不等于免运维。当前稳定版以 [GitHub Releases](https://github.com/teamhanko/hanko/releases) 为准。

## 它干什么

你在写一个应用，需要注册、登录和用户管理。Hanko 把这些事做进应用：后端提供认证 API，前端用 Hanko Elements 或 Frontend SDK 接进去。官方文档写明，你可以在自建部署和 Hanko Cloud 之间切换。见 Welcome。

官方把 Passkey 放在防钓鱼认证方式里。README 写的隐私原则是数据最小化和防钓鱼。文档入口也写：Hanko 走隐私优先，关注数据最小化和 Passkey 这类防钓鱼认证。见 Welcome 和 README。Passkey 按 WebAuthn 做。后端 README 把核心 API 写成 Passkey（WebAuthn）、密码、验证码，以及 JWT 管理。见 [Hanko backend](https://github.com/teamhanko/hanko/blob/main/backend/README.md)。

接入面分三块。backend 是认证 API。Hanko Elements 是 Web Components，用来加注册、登录和资料设置。见 [Hanko Elements guide](https://docs.hanko.io/guides/hanko-elements/introduction)。Frontend SDK 给自己写登录页的人用。见 README。本页不写嵌入步骤。

登录成功后，Hanko 建会话。会话用 JWT 表示，令牌里带 `session_id`；服务端按这个标识查库，因此可以远程吊销。受保护请求把会话令牌放在 Cookie 或 `Authorization: Bearer` 里。应用后端用 JWKS 核对 Hanko 签发的 JWT。见 [Sessions and tokens in Hanko](https://docs.hanko.io/guides/session-management) 和 [Get JSON Web Key Set](https://docs.hanko.io/api-reference/public/well-known/get-json-web-key-set)。这是它作为应用会话层的边界，不是功能清单。

社交登录走 OAuth 2.0 或 OpenID Connect。用户到 Apple、Google、GitHub 等第三方身份提供方（Identity Provider，IdP）登录，Hanko 这边是依赖方（RP）。也可以接自定义 OAuth / OIDC 提供方。见 [Using social SSO with Hanko](https://docs.hanko.io/guides/social-sso/introduction)。

SAML 企业登录是另一条路。官方写明：Hanko 支持兼容 SAML 2.0 的 IdP；接入时，Hanko 项目是服务提供方（SP），外部系统是 IdP。见 [Using SAML SSO with Hanko](https://docs.hanko.io/guides/enterprise-sso/introduction)。公开接口里的 SAML metadata 也写成下载 SAML service provider metadata。见 [Get SAML Metadata](https://docs.hanko.io/api-reference/public/saml/get-saml-metadata)。README 写了 SAML SSO，指的是这条企业登录，不是把 Hanko 写成对外的 SAML IdP。

交付分两条：自建，或者 Hanko Cloud。自建时后端要接数据库；官方 backend README 目前写支持 PostgreSQL 和 MySQL。见 Hanko backend。本页不写安装步骤。

只想给已有用户加 Passkey、不换整套认证时，官方另有 Passkey API。文档写明：Passkey API 不是完整认证方案，要和另一套认证系统一起用。见 [Introduction to Passkey API](https://docs.hanko.io/passkey-api/introduction)。那是另一件产品，不是本页的 Hanko 认证系统。

## 它不干什么

Hanko 不是完整 IAM。官方把它写成认证与用户管理，不是给许多应用当统一登录源的那台 IdP。Keycloak 才是可自建的完整身份服务器：自有用户库、管理面，应用走 OIDC、OAuth 2.0 或 SAML。见 [Keycloak 是开源 IAM 平台](/docs/fundamentals/what-is-keycloak/)。

它不对外当 SAML 身份提供方。企业登录文档把 Hanko 项目写成 SP，把 Auth0、Microsoft Entra、Google Workspace、Okta 写成可接的 IdP。见 Using SAML SSO with Hanko。应用要把登录交给一台会签发 SAML 断言的 IdP 时，不要把 Hanko 当成那台 IdP。

社交登录也不把 Hanko 变成那些平台的 IdP。用户仍在第三方 IdP 登录，Hanko 接回调。见 Using social SSO with Hanko。

它也不是业务系统的授权引擎。会话只说明这个人登录了。订单能不能改，仍由应用自己判断。README 的功能表仍把 Organizations、Roles、Permissions 标成进行中。见 README。不要按已经交付的企业授权面来选型。

它不是入口登录门。应用自己不会走登录、只能在 HTTP 入口拦请求时，要另外放网关。Hanko 仍是应用里的认证层。

官方 README 和文档入口没有把 LDAP / Active Directory 用户联邦写成它的能力。目录联邦仍看 Keycloak。

自建时，数据库、邮件发送、WebAuthn 的 RP ID 与 origin、升级和备份都在你这边。没有人值班这些事，自建带来的是运维负担。当前这份 SAML 企业连接指南的操作步骤按 Hanko Cloud 控制台来写。见 Using SAML SSO with Hanko。自建是否同一套步骤，以当时官方文档为准。

## 和相邻软件差在哪

和 [SuperTokens](/docs/implementation/supertokens-deep-dive/) 比，两者都在应用认证一侧。官方把 SuperTokens 写成开源认证提供者：前端 SDK 走你自己的后端，Core 只给后端访问。见 [SuperTokens 把登录和会话做进应用，不是完整 IdP](/docs/implementation/supertokens-deep-dive/)。Hanko 的接入面是认证 API、Hanko Elements 和 Frontend SDK；官方把 Passkey 放在防钓鱼登录里。SuperTokens 也支持 Passkey，但官方入口把邮箱密码、无密码、社交登录和 Passkey 并列。你在写一个应用、登录要以 Passkey 为先、认证面收在应用里时，先看 Hanko。需要前端只跟自己的后端说话、Core 留在私网时，先看 SuperTokens。

和 [Keycloak](/docs/fundamentals/what-is-keycloak/) 比，两者都能自建，也都能给应用加登录。差别在职责。Keycloak 是完整身份服务器：应用把浏览器送到它那里登录，它签发令牌或断言；配置按 Realm 隔离，扩展走 SPI，见 [Keycloak 的身份配置按 Realm 隔离，扩展走 SPI](/docs/implementation/keycloak-architecture/)。它把 LDAP / Active Directory 用户联邦做成身份服务器上的能力，也可以对外当 OIDC / SAML 身份提供方。Hanko 把认证和用户管理做进你的应用；SAML 企业登录里它当 SP。应用全部能走标准 OIDC / SAML、还要把目录当用户联邦时，先看 Keycloak。Hanko 不是 Keycloak 的替代品。

和 [Logto](/docs/implementation/logto-deep-dive/) 比，Logto 是独立的 IdP。应用把登录交给它，租户按 Organization 隔离。见 [Logto 面向 SaaS 客户身份，不是企业目录 IAM](/docs/implementation/logto-deep-dive/)。Hanko 把登录收在应用里。产品是多租户 SaaS、应用能把登录委托给独立身份服务器时，先看 Logto。

和 [oauth2-proxy](/docs/implementation/oauth2-proxy-deep-dive/)、[Pomerium](/docs/implementation/pomerium-deep-dive/) 比，后两者站在应用前面做入口认证，自己不是 IdP。Hanko 不替代这道门。已经有 IdP、只想给没有登录页的 HTTP 应用加一道门时，先看网关。

开源身份软件怎么按职责选，看[开源身份软件按职责选型，不按功能多少排名](/docs/advanced-topics/opensource-iam-comparison/)。本页不排名。完全闭源的商业产品本书不展开介绍。

## 何时用

你在写一个应用，需要注册、登录和用户管理，并且要把 Passkey 和防钓鱼登录做进应用时，再评估 Hanko。交付可以是自建，也可以是 Hanko Cloud；选哪一条，看你能不能值班数据库、邮件和 WebAuthn 配置。

需要一台带用户库、管理面和多协议下游的完整 IdP 时，先看 Keycloak。你在写一个应用、只需要注册登录和会话、前端只跟自己的后端说话时，先看 SuperTokens。产品是多租户 SaaS、应用把登录委托出去时，先看 Logto。只需要把上游身份转成 OIDC 时，先看 Dex。已经有 IdP、只缺入口登录门时，看 oauth2-proxy 或 Pomerium。只想给已有账号加 Passkey、不换整套认证时，看官方 Passkey API，不要把 Hanko 整套认证系统当成那一件事。团队不接受自建值班、也不走 Hanko Cloud 时，自建不是默认答案。

自建前先核对许可证：backend 是 AGPL-3.0，Elements 和 Frontend SDK 是 MIT。网络服务上的修改版，AGPL-3.0 对源码提供有额外要求，以 LICENSE 为准。SAML 企业登录按 SP 来接，不要按 IdP 来接。

## 本页停在哪

本页只回答 Hanko 干什么、不干什么，以及和 SuperTokens、Keycloak、Logto、oauth2-proxy、Pomerium 的边界。安装、接应用和会话配置以官方文档为准，见 [Welcome to the Hanko documentation](https://docs.hanko.io/) 和 [Hanko backend](https://github.com/teamhanko/hanko/blob/main/backend/README.md)。本书还没有 Hanko 的可复现方案页。Keycloak 的产品定位见 [Keycloak 是开源 IAM 平台](/docs/fundamentals/what-is-keycloak/)。SuperTokens 的定位见 [SuperTokens 把登录和会话做进应用，不是完整 IdP](/docs/implementation/supertokens-deep-dive/)。Logto 的定位见 [Logto 面向 SaaS 客户身份，不是企业目录 IAM](/docs/implementation/logto-deep-dive/)。入口网关见 [oauth2-proxy 在应用前拦登录，本身不是 IdP](/docs/implementation/oauth2-proxy-deep-dive/) 和 [Pomerium 把认证授权做进反向代理，本身不是 IdP](/docs/implementation/pomerium-deep-dive/)。下一页读 [OpenBao 管机器密钥，不是给人登录的身份提供方](/docs/implementation/openbao-deep-dive/)。
