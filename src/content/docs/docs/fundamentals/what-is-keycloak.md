---
title: "Keycloak 是开源 IAM 平台"
description: "Keycloak 是可自建的开源身份与访问管理服务器：应用把登录交给它，由它认证用户并签发令牌。本页只说明它是什么、不是什么，以及和 CAS、Dex、SaaS 身份服务的边界。"
date: 2026-07-09T00:00:00+08:00
lastmod: 2026-12-19T00:00:00+08:00
sidebar:
  order: 20
---

Keycloak 是一台可以自己部署的身份与访问管理（IAM）服务器。应用把浏览器重定向到它，用户在它那里登录；应用拿到的是签名令牌或断言，不是用户密码。官方站把这件事写成：用户向 Keycloak 认证，而不是向各个应用分别认证；登录一次后，再访问其他接入应用不必再登录。见 [keycloak.org](https://www.keycloak.org/)。

它以 [Apache License 2.0](https://github.com/keycloak/keycloak/blob/main/LICENSE.txt) 发布。项目由 Keycloak 社区维护，Red Hat 是主要赞助方。许可证允许自建和改源码，不等于免运维。

## 它干什么

Keycloak 是独立进程。应用配置成信任这台服务器，用 OpenID Connect、OAuth 2.0 或 SAML 2.0 跟它交互。浏览器应用把用户送到 Keycloak 的登录页；认证成功后，应用收到身份令牌或 SAML 断言，再自己决定这个人能看哪些业务数据。这套基本动作见官方 [Server Administration Guide](https://www.keycloak.org/docs/latest/server_admin/#core-concepts-and-terms)。

身份可以来自 Keycloak 自己的用户库，也可以来自外部 LDAP / Active Directory，或者委托给另一个 OpenID Connect / SAML 身份提供方。这些是它作为身份服务器的边界，不是功能清单。协议细节在[协议与标准](/docs/protocols/)，单点登录的能力模型在[单点登录](/docs/core-capabilities/sso-single-sign-on/)。

## 它不干什么

Keycloak 不是业务系统的授权引擎。令牌里可以带角色和属性，最终「这个人能不能改这张订单」仍由应用或网关执行。它也不是零信任里的策略执行点（PEP）：网关放行、应用鉴权，和 Keycloak 签发令牌是三件事。

它不替代企业目录。已有 AD / LDAP 时，常见做法是让目录继续管账号，Keycloak 做协议桥。配置和失败路径见 [Keycloak LDAP / AD 用户联邦](/docs/solution-blogs/keycloak-ldap-ad-federation/)。

它也不是托管服务。数据库、反向代理、证书、升级和备份都在你这边。没有人值班这些事，自建带来的是运维负担，不是省下的许可费。

## 和相邻方案差在哪

和 Okta、Auth0 这类 SaaS 身份服务比，Keycloak 把运行时和数据留在你的环境里，代价是你自己值班。完全闭源的商业产品本书不展开介绍。

和 [Apereo CAS](/docs/implementation/cas-apereo/) 比，CAS 的历史定位是 Web SSO 认证服务器；Keycloak 把用户库、管理控制台和多协议身份服务器放在同一个进程里。和 [Dex](/docs/implementation/dex-identity/) 比，Dex 是身份代理：它把上游身份转成 OIDC，不承担完整的用户库和管理面。

开源 IAM 之间怎么选，看[开源 IAM 对比与选型](/docs/advanced-topics/opensource-iam-comparison/)。本页不排名，也不用 star 数或年成本当论据。

## 何时用

需要自建身份服务器、应用能走标准 OIDC / OAuth / SAML、团队能运维数据库和反向代理时，再评估 Keycloak。只需要把某个上游目录转成 OIDC、不想运维完整 IAM 时，先看 Dex 这类代理。团队不接受自建值班时，自建不是默认答案。

## 本页停在哪

本页只回答 Keycloak 是什么、不是什么。进程怎么分层、Realm 怎么隔离、缓存和集群怎么共享状态，见 [Keycloak 的身份配置按 Realm 隔离，扩展走 SPI](/docs/implementation/keycloak-architecture/)。本地把服务器跑起来，见 [Keycloak 入门先跑通 start-dev 和管理控制台](/docs/keycloak/getting-started/)。
