---
title: "Logto 面向 SaaS 客户身份，不是企业目录 IAM"
description: "Logto 是面向 SaaS 和 AI 应用的开源认证基础设施，应用把登录交给它，租户按 Organization 隔离。本页只写它干什么、不干什么，以及和 Keycloak、SuperTokens、Hanko 的边界。"
date: 2026-07-10T00:00:00+08:00
lastmod: 2026-12-19T00:00:00+08:00
sidebar:
  order: 53
---

Logto 是一台可以自己部署、也可以走官方云的身份与访问管理（IAM）服务。官方 README 把它写成面向 SaaS 和 AI 应用的开源认证基础设施：用 OIDC 和 OAuth 2.1 把登录交给它，并提供多租户、企业 SSO 和 RBAC。见 [logto-io/logto](https://github.com/logto-io/logto)。官方文档把它写成给现代应用和 SaaS 产品用的 IAM。见 [Introduction](https://docs.logto.io/introduction)。本书把它放在客户身份（CIAM）一侧。官方 OSS 起步页也把它写成用来搭 CIAM 系统。见 [Get started with OSS](https://docs.logto.io/logto-oss/get-started-with-oss)。

仓库以 [MPL-2.0](https://github.com/logto-io/logto/blob/master/LICENSE) 发布。见仓库 LICENSE 和 README 的 Licensing。许可证允许自建和改源码，不等于免运维。当前稳定版以 [GitHub Releases](https://github.com/logto-io/logto/releases) 为准。

## 它干什么

应用把浏览器送到 Logto。用户在它那里登录。认证成功后，应用收到令牌或断言，再自己决定这个人能看哪些业务数据。核心服务是一个单体：OIDC Provider 挂在 `/oidc`，Management API、Experience API、Account API 挂在 `/api`。见 [Core Service](https://docs.logto.io/concepts/core-service)。

应用怎么跟 Logto 说话，由协议决定。新应用走 OpenID Connect / OAuth 2.1。只支持 SAML 的系统，可以把 Logto 配成身份提供方（Identity Provider，IdP），应用当依赖方（RP）。见 [SAML app](https://docs.logto.io/integrate-logto/saml-app)。这些是它作为 IdP 的边界，不是功能清单。

用户可以是 Logto 本地账号，也可以从连接器进来。官方把连接器分成四类：邮件、短信、社交登录、企业 SSO。企业 SSO 接 OIDC 或 SAML 身份提供方，并可以按邮箱域名把用户送到对应客户的 IdP。见 [Connectors](https://docs.logto.io/connectors) 和 [Enterprise SSO](https://docs.logto.io/end-user-flows/enterprise-sso)。登录页可以走密码、验证码、社交登录，也可以走 Passkey。见 [Passkey sign-in](https://docs.logto.io/end-user-flows/sign-up-and-sign-in/passkey-sign-in)。

多租户在 Logto 里叫 Organization。官方写明：Organization 适合多租户 SaaS 和 B2B；产品里的 workspace、team、company，在 Logto 里都用 organization 表示。成员可以邀请加入，也可以在首次企业 SSO 或邮箱域名匹配时即时加入。组织内的访问控制按成员角色来。见 [Organizations](https://docs.logto.io/organizations)。

授权用 RBAC：角色是一组权限，权限挂在 API resource 上，用户或机器应用被授予角色。见 [Role-based access control](https://docs.logto.io/authorization/role-based-access-control)。令牌里可以带这些权限，最终放行仍由应用执行。

交付分成两条：Logto Cloud 由官方托管；OSS 自建。见 Introduction 和 [Logto OSS](https://docs.logto.io/logto-oss)。自建需要 PostgreSQL，`DB_URL` 是必配项。见 [Deployment and configuration](https://docs.logto.io/logto-oss/deployment-and-configuration)。本页不写安装步骤。

官方 README 还写了 Model Context Protocol（MCP）和基于 agent 的架构。文档里的 Logto MCP Server 是给 Logto Cloud 用的远程 MCP 服务：AI 工具登录 Cloud 账号后，可以查文档、给项目加认证。见 [Logto MCP Server](https://docs.logto.io/logto-cloud/logto-mcp-server)。这是 Cloud 上的接入面，不改变 Logto 作为用户库和令牌签发方的定位。

## 它不干什么

Logto 不是业务系统的授权引擎。RBAC 可以回答角色带哪些权限，最终「这个人能不能改这张订单」仍由应用或网关执行。它也不是零信任里的策略执行点（PEP）：网关放行、应用鉴权，和 Logto 签发身份是三件事。

它不替代企业目录。官方连接器类型里没有 LDAP。已有 AD / LDAP 时，常见做法是让目录或另一台 IdP 对外提供 OIDC 或 SAML，再接到 Logto 的企业 SSO。Keycloak 把 LDAP 用户联邦做成身份服务器上的能力，见 [Keycloak 是开源 IAM 平台](/docs/fundamentals/what-is-keycloak/)。

它不是嵌进应用的认证库。SuperTokens 和 Hanko 把登录和会话做进你的应用；Logto 是独立的 IdP，应用把登录委托出去。

它不是独立的反代网关。应用自己不会走 OIDC / SAML、只能在 HTTP 入口拦请求时，要另外放登录门。Logto 仍是那台 IdP。应用已经会讲 OIDC 或 SAML 时，不必为了登录再套一层代理。

它也不只有自建这一条路。Cloud 和 OSS 不是同一份能力清单。官方 OSS 页列出若干 Cloud 才有、或要用自托管许可证才能打开的能力，例如控制台多租户、控制台成员邀请、SAML 应用数量上限。见 Logto OSS。选型时先核对你要的是 Cloud、OSS 核心，还是带自托管许可证的 OSS，不要把三套当成同一件事。

自建时，PostgreSQL、反向代理、证书、升级和备份都在你这边。官方起步页写明：演示用的 docker compose 命令不要用于生产，因为内置 Postgres 会随命令重建而丢数据。见 Get started with OSS。没有人值班这些事，自建带来的是运维负担。

## 和相邻软件差在哪

和 [Keycloak](/docs/fundamentals/what-is-keycloak/) 比，两者都是可自建的完整身份服务器：自有用户库、管理面、OIDC 与 SAML 下游。差别在定位和目录怎么接。Keycloak 的配置按 Realm 隔离，扩展走 SPI，见 [Keycloak 的身份配置按 Realm 隔离，扩展走 SPI](/docs/implementation/keycloak-architecture/)。它把 LDAP / Active Directory 用户联邦做成身份服务器上的能力。Logto 把租户装进 Organization，把客户企业的 IdP 接成企业 SSO，官方连接器类型里没有 LDAP。Keycloak 以 [Apache License 2.0](https://github.com/keycloak/keycloak/blob/main/LICENSE.txt) 发布；Logto 是 MPL-2.0。已经有 Keycloak 运维经验、应用全部能走标准 OIDC / SAML、并且还要把目录当用户联邦时，不必为了换一套控制台再引入 Logto。

和 [SuperTokens](/docs/implementation/supertokens-deep-dive/) 比，官方把 SuperTokens 写成开源认证提供者：给应用加登录和会话，前端 SDK 走你自己的后端，Core 是只给后端访问的受信组件。见 [SuperTokens Docs](https://supertokens.com/docs/)。它是应用认证库。Logto 是独立 IdP，应用把浏览器送过去登录。你在写一个应用、只需要注册登录和会话、不打算对外当 IdP 时，先看 SuperTokens。

和 [Hanko](/docs/implementation/hanko-deep-dive/) 比，官方把 Hanko 写成开源认证与用户管理系统，用 API 和 Web Components 接进应用，并把 Passkey 放在防钓鱼登录里。见 [Hanko documentation](https://docs.hanko.io/)。本书把它放在应用认证一侧，不是完整企业 IAM。Logto 也支持 Passkey 登录，但它的职责是给 SaaS 当 IdP，并用 Organization 装租户。登录要以 Passkey 为先、认证面收在应用里时，先看 Hanko。

和 [Zitadel](/docs/implementation/zitadel-deep-dive/) 比，两者都用组织装租户，也都可以自建或走官方云。Zitadel 把变更写进事件存储，仓库主体是 AGPL-3.0。Logto 的官方定位是 SaaS 和 AI 应用的认证基础设施，许可证是 MPL-2.0。变更必须能按事件追溯时，先看 Zitadel。

和 [oauth2-proxy](/docs/implementation/oauth2-proxy-deep-dive/)、[Pomerium](/docs/implementation/pomerium-deep-dive/) 比，后两者站在应用前面做入口认证。Logto 是那台 IdP。已经有 IdP、只想给没有登录页的 HTTP 应用加一道门时，先看网关，不要把 Logto 本身当成反代。

开源身份软件怎么按职责选，看[开源身份软件按职责选型，不按功能多少排名](/docs/advanced-topics/opensource-iam-comparison/)。本页不排名。完全闭源的商业产品本书不展开介绍。

## 何时用

需要身份服务器、应用能走 OIDC / SAML，并且产品是多租户 SaaS、租户要按 Organization 隔离、客户企业要用自己的 IdP 做企业 SSO 时，再评估 Logto。交付可以是自建，也可以是官方云；选哪一条，看你能不能值班 PostgreSQL 和反向代理。

应用全部能走标准 OIDC / SAML、团队已经在运维 Keycloak，并且还要把 LDAP 目录当用户联邦时，先看 Keycloak。你在写一个应用、只需要注册登录和会话、不打算对外当 IdP 时，先看 SuperTokens。登录要以 Passkey 为先、认证面收在应用里时，先看 Hanko。租户要按组织隔离、变更必须能按事件追溯时，先看 Zitadel。只需要把上游身份转成 OIDC 时，先看 Dex。已经有 IdP、只缺入口登录门时，看 oauth2-proxy 或 Pomerium。团队不接受自建值班、也不走官方云时，自建不是默认答案。

MPL-2.0 是文件级许可，和 Apache 2.0、MIT、AGPL-3.0 不是同一类。具体义务以 LICENSE 为准。选型时把这条单独看。Cloud 与 OSS 的能力差异也单独看，不要把官方云的能力清单直接当成自建默认能力。

## 本页停在哪

本页只回答 Logto 干什么、不干什么，以及和 Keycloak、SuperTokens、Hanko、Zitadel、oauth2-proxy、Pomerium 的边界。安装、接应用和组织配置以官方文档为准，见 [Introduction](https://docs.logto.io/introduction) 和 [Get started with OSS](https://docs.logto.io/logto-oss/get-started-with-oss)。本书还没有 Logto 的可复现方案页。Keycloak 的产品定位见 [Keycloak 是开源 IAM 平台](/docs/fundamentals/what-is-keycloak/)。SuperTokens 的定位见 [SuperTokens 把登录和会话做进应用，不是完整 IdP](/docs/implementation/supertokens-deep-dive/)。Hanko 的定位见 [Hanko 把 Passkey 登录做进应用，不是完整 IdP](/docs/implementation/hanko-deep-dive/)。入口网关见 [oauth2-proxy 在应用前拦登录，本身不是 IdP](/docs/implementation/oauth2-proxy-deep-dive/) 和 [Pomerium 把认证授权做进反向代理，本身不是 IdP](/docs/implementation/pomerium-deep-dive/)。下一页读 [Hanko 把 Passkey 登录做进应用，不是完整 IdP](/docs/implementation/hanko-deep-dive/)。
