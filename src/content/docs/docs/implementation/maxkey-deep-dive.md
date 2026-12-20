---
title: "MaxKey 自己存用户并签发令牌，是完整 IAM"
description: "MaxKey 是 Dromara 社区的开源 IAM：应用把登录交给它，由它认证用户并签发令牌。它干什么、不干什么，以及和 Keycloak、Casdoor 的边界。"
date: 2026-12-20T00:00:00+08:00
lastmod: 2026-12-20T00:00:00+08:00
sidebar:
  order: 57
---

MaxKey 是一台可以自己部署的身份与访问管理（IAM）服务器。仓库 README 把它写成单点登录系统：支持 OAuth 2.x / OpenID Connect、SAML 2.0、JWT、CAS、SCIM 等协议，并提供身份管理、访问管理、单点登录、基于角色的权限管理和资源管理。见 [dromara/MaxKey](https://github.com/dromara/MaxKey)。官方网站也把它写成统一认证、单点登录和身份管理。见 [MaxKey](https://www.maxkey.top/)。本书把它放在完整 IAM 一侧。

仓库 [LICENSE](https://github.com/dromara/MaxKey/blob/main/LICENSE) 是 Apache License 2.0。README 写明许可证是 Apache License, Version 2.0。见仓库 README。许可证允许自建和改源码，不等于免运维。当前稳定版以 [GitHub Releases](https://github.com/dromara/MaxKey/releases) 为准；写作时最新发布是 4.2.0，发布说明写 JDK 升到 21。见 [4.2.0](https://github.com/dromara/MaxKey/releases/tag/4.2.0)。官方网站另有企业版入口。开源仓库和企业版不是同一份交付。

## 它干什么

应用把用户送到 MaxKey 登录。MaxKey 认证这个人，再按应用登记的协议把身份交回去。README 把标准协议收成 OAuth 2.x / OpenID Connect、SAML 2.0、JWT、CAS、SCIM 2.0，另外还有 FormBased、TokenBased 这类对接方式。见仓库 README。

用户可以来自 MaxKey 自己的库，也可以接到 OpenLDAP、Active Directory 或标准 LDAP。登录方式包括动态验证码、短信或 TOTP 双因素、Kerberos / SPNEGO 域认证、社交账号、企业微信 / 钉钉 / 飞书扫码，以及 WebAuthn FIDO2 / Passkey。见仓库 README 和 [MaxKey](https://www.maxkey.top/)。

用户生命周期可以走 SCIM 2，并用连接器做身份供给同步。README 还写了多租户：集团下多个企业独立管理，或企业下不同部门做数据隔离。运行时是 Java，依赖 MySQL、Tomcat、Redis 这类组件。见仓库 README。安装步骤见官方文档。

## 它不干什么

MaxKey 不是反向代理，也不是入口登录门。应用已经会讲 OIDC、SAML 或 CAS 时，登录交给 MaxKey。应用没有登录页、只能在 HTTP 入口拦请求时，要另外放网关。

它不是业务系统的授权引擎。README 写了 RBAC 权限管理和资源管理。订单能不能改，仍由应用自己判断。网关放行不等于授权，失败路径见 [网关放行不等于授权，也不等于 Step-Up 已完成](/docs/advanced-topics/gateway-pep-failure-paths/)。

官方网站和企业版页面会写细粒度权限、分级授权这类企业能力。选型时先核对你拿到的是开源仓库还是企业版，不要把企业版清单直接当成开源默认能力。

自建时，数据库、Redis、证书、升级和备份都在你这边。没有人值班这些事，自建带来的是运维负担。

## 和相邻软件差在哪

和 [Keycloak](/docs/fundamentals/what-is-keycloak/) 比，两者都是可自建的完整 IAM：自有用户库、管理面，应用走标准协议。Keycloak 的配置按 Realm 隔离，扩展走 SPI，见 [Keycloak 的身份配置按 Realm 隔离，扩展走 SPI](/docs/implementation/keycloak-architecture/)。MaxKey 用 Java 微服务跑认证中心和管理端，协议面同样覆盖 OIDC、SAML、CAS，并写了企业微信、钉钉、飞书扫码。已经有 Keycloak 运维经验、应用全部能走标准协议时，不必为了换一套控制台再引入 MaxKey。

和 [Casdoor](/docs/implementation/casdoor-deep-dive/) 比，两者都是 Apache 2.0 的完整 IAM。Casdoor 用 Organization 装用户和应用，权限用 Casbin 模型。MaxKey 的权限写成 RBAC，并单独提供管理端。已经按 Casdoor 运维、应用全部能走标准协议时，不必为了换产品名再换一台 IdP。

和 [Authentik](/docs/implementation/authentik-deep-dive/)、[Zitadel](/docs/implementation/zitadel-deep-dive/)、[Logto](/docs/implementation/logto-deep-dive/) 比，这些也都是完整 IdP。差别在运行时、租户模型和登录流怎么编排。先按你要的协议、目录对接和运维栈收窄，不要按功能清单排名。

和 [Authelia](/docs/implementation/authelia-deep-dive/)、[oauth2-proxy](/docs/implementation/oauth2-proxy-deep-dive/) 比，后两者站在反向代理旁边做入口认证。MaxKey 是身份服务器，给应用签发令牌或断言。

开源身份软件怎么按职责选，看[开源身份软件按职责选型，不按功能多少排名](/docs/advanced-topics/opensource-iam-comparison/)。

## 何时用

需要一台可自建的完整 IAM，应用能走 OAuth 2.x / OIDC、SAML 2.0、CAS 或 JWT，并且团队能值班 Java、MySQL 和 Redis 时，再评估 MaxKey。用户已经在 LDAP / Active Directory 里，或登录要接企业微信、钉钉、飞书扫码时，也可以把它放进候选。

已经有 Keycloak 运维经验、应用全部能走标准协议时，先看 Keycloak。权限要用 Casbin 模型来写时，先看 Casdoor。只需要把上游身份转成 OIDC 时，先看 Dex。已经有 IdP、只缺入口登录门时，看 oauth2-proxy、Authelia 或 Pomerium。团队不接受自建值班时，自建不是默认答案。开源仓库和企业版要分开核对。
