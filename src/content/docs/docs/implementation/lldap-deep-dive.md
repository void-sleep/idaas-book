---
title: "LLDAP 用简化 LDAP 管用户，不是完整目录"
description: "LLDAP 是轻量认证服务器，对外提供简化的 LDAP 接口和网页用户管理。它干什么、不干什么，以及和 OpenLDAP、FreeIPA、Authelia 的边界。"
date: 2026-12-20T00:00:00+08:00
lastmod: 2026-12-20T00:00:00+08:00
sidebar:
  order: 67
---

LLDAP 是一套轻量认证服务器。仓库 README 把它写成：提供有主见、简化过的 LDAP 接口，用来做认证；目标不是提供完整 LDAP 服务器。见 [lldap/lldap](https://github.com/lldap/lldap)。本书把它放在轻量目录身份源一侧。

仓库 [LICENSE](https://github.com/lldap/lldap/blob/main/LICENSE) 是 GNU General Public License Version 3。许可证允许自建和改源码，不等于免运维。README 顶部写明：项目依赖单一维护者，开发已经放缓，PR 审查可能要几个月，包括非紧急安全修复。见同一 README。当前稳定版以 [GitHub Releases](https://github.com/lldap/lldap/releases) 为准。

## 它干什么

LLDAP 保存用户和组，对外讲 LDAP。许多只支持 LDAP 当外部认证源的自托管软件，例如 Nextcloud，可以把它当用户库。需要 OAuth / OpenID 或反向代理时，README 建议再装 Keycloak、Authelia 这类组件，并把 LLDAP 当用户真相源。见 README。

它带网页前端，用来管用户、组和自定义属性。用户可以改自己的资料；配置了 SMTP 之后，也可以用邮件重置密码。默认数据存在 SQLite，也可以换成 MySQL / MariaDB 或 PostgreSQL。见 README。

推荐接法是：反向代理后面放认证服务，认证服务再连 LLDAP。LDAP 端口不必暴露到公网。见 README 的 Recommended architecture。

## 它不干什么

LLDAP 不是完整 LDAP 服务器。README 写明这是有意为之。LDAP 浏览工具一般不受支持。有的软件要自己拿密码哈希做校验，LLDAP 不提供，也不会提供；README 点名 Synology 属于这一类。见 README。

它不是身份提供方（Identity Provider，IdP）。它不签发 OIDC / SAML 令牌。Web 单点登录仍看 Keycloak、Authelia 这类组件。

它不是 FreeIPA 那种 Linux 域。它不提供 Kerberos KDC，也不提供域内证书系统。

它不是业务系统的授权引擎。组可以给上游认证服务用。订单能不能改，仍由应用自己判断。

维护节奏已经放缓。把 LLDAP 放进生产候选之前，先看仓库当前的维护状态，不要只看它能不能跑起来。

## 和相邻软件差在哪

和 [OpenLDAP](/docs/implementation/openldap-deep-dive/) 比，OpenLDAP 是完整 LDAP 实现，有 slapd、复制和自定义 schema。LLDAP 用简化接口换安装和管理成本。需要完整目录时，看 OpenLDAP。只需要给自托管应用一个轻量用户库时，看 LLDAP。

和 [FreeIPA](/docs/implementation/freeipa-deep-dive/) 比，FreeIPA 提供 Linux 域、Kerberos 和证书。LLDAP 停在用户库和简化 LDAP。

和 [Authelia](/docs/implementation/authelia-deep-dive/) 比，Authelia 给反向代理补登录和二次验证，第一因素可以接 LDAP。LLDAP 可以当这个 LDAP 后端。Authelia 不替代用户库；LLDAP 也不替代 Authelia 的门户和二次验证。

和 [Keycloak](/docs/fundamentals/what-is-keycloak/) 比，Keycloak 是完整 IAM。Keycloak 可以把 LLDAP 当用户联邦源。

## 何时用

你有一批只讲 LDAP 的自托管应用，要一个带网页管理的轻量用户库，并且能接受当前维护节奏时，再评估 LLDAP。前面通常还要放 Authelia、Authentik 或 Keycloak，给不会讲 LDAP 的应用做登录。

需要完整 LDAP 服务器时，看 OpenLDAP。需要 Linux 域时，看 FreeIPA。应用要的是 OIDC / SAML 登录时，先看 Keycloak。维护者已经写明开发放缓时，生产环境要单独评估这个风险。
