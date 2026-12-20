---
title: "WSO2 Identity Server 自己存用户并签发令牌"
description: "WSO2 Identity Server 是可自建的开源 IAM：应用把登录交给它，由它认证用户并签发令牌。它干什么、不干什么，以及和 Keycloak、MaxKey 的边界。"
date: 2026-12-20T00:00:00+08:00
lastmod: 2026-12-20T00:00:00+08:00
sidebar:
  order: 68
---

WSO2 Identity Server 是一台可以自己部署的身份与访问管理（IAM）服务器。仓库 README 把它写成可部署在本地或云上的身份与访问管理方案，用来给外部消费者、内部员工、企业客户和 API 访问提供身份基础。见 [wso2/product-is](https://github.com/wso2/product-is)。本书把它放在完整 IAM 一侧。

产品 [LICENSE.txt](https://github.com/wso2/product-is/blob/master/LICENSE.txt) 写明由 WSO2 LLC 按 Apache License 2.0 授权。README 的许可证徽章也是 Apache 2.0。见仓库 README。许可证允许自建和改源码，不等于免运维。官方文档写明当前最新发布是 WSO2 Identity Server 7.3.0。见 [About this release](https://is.docs.wso2.com/en/latest/get-started/about-this-release/)。厂商网站同时在介绍另一条基于 ThunderID 的产品线；那条线和这里的 Java 版 Identity Server 不是同一份交付。托管侧 README 还指向 Asgardeo。自建、订阅发行版和托管云要分开核对。

## 它干什么

应用把用户送到 Identity Server 登录。它认证这个人，再按应用登记的协议把身份交回去。README 写了面向消费者、员工、企业客户和 API 的身份能力，以及可视化认证流设计器、应用模板和 API 的基于角色的访问控制。见仓库 README。

7.3.0 的发布说明写了原生支持 OpenID for Verifiable Credential Issuance（OID4VCI），以及 Client Initiated Backchannel Authentication（CIBA）。见 About this release。可验证凭证的协议边界见 [DID 与 VC 改变去中心化身份的信任模型](/docs/advanced-topics/future-of-idaas/)。

运行需要 JDK。README 写明支持 JDK 11 到 JDK 21。管理控制台默认在 `https://localhost:9443/console`。见仓库 README。安装步骤见官方文档。

## 它不干什么

WSO2 Identity Server 不是反向代理。应用已经会讲标准登录协议时，登录交给它。应用没有登录页、只能在 HTTP 入口拦请求时，要另外放网关。

它不是业务系统的授权引擎。身份服务器可以给出角色或 API 访问策略。订单能不能改，仍由应用自己判断。

开源仓库、带订阅的发行版和托管云不是同一份能力清单。厂商网站上的分析师排名和客户数字，本书不当选型论据。

自建时，数据库、证书、升级和备份都在你这边。没有人值班这些事，自建带来的是运维负担。

## 和相邻软件差在哪

和 [Keycloak](/docs/fundamentals/what-is-keycloak/) 比，两者都是可自建的完整 IAM。Keycloak 的配置按 Realm 隔离，扩展走 SPI，见 [Keycloak 的身份配置按 Realm 隔离，扩展走 SPI](/docs/implementation/keycloak-architecture/)。WSO2 Identity Server 用自己的控制台和认证流设计器。已经有 Keycloak 运维经验、应用全部能走标准协议时，不必为了换一套控制台再引入 WSO2。

和 [MaxKey](/docs/implementation/maxkey-deep-dive/) 比，两者都是 Apache 2.0 的 Java IAM。差别在运行时、控制台和你要接的协议与目录。先按运维栈和第一个真应用收窄。

和 [Authentik](/docs/implementation/authentik-deep-dive/)、[Casdoor](/docs/implementation/casdoor-deep-dive/)、[Zitadel](/docs/implementation/zitadel-deep-dive/) 比，这些也都是完整 IdP。先按协议、租户模型和团队栈选择。

和 [oauth2-proxy](/docs/implementation/oauth2-proxy-deep-dive/)、[Authelia](/docs/implementation/authelia-deep-dive/) 比，后两者站在反向代理旁边做入口认证。WSO2 Identity Server 是身份服务器。

开源身份软件怎么按职责选，看[开源身份软件按职责选型，不按功能多少排名](/docs/advanced-topics/opensource-iam-comparison/)。

## 何时用

需要一台可自建的完整 IAM，应用能走标准登录协议，并且团队能值班 Java 运行时、数据库和升级时，再评估 WSO2 Identity Server。需要 OID4VCI 或 CIBA 时，先核对自己用的是不是 7.3.0 这一条 Java 产品线。

已经有 Keycloak 运维经验、应用全部能走标准协议时，先看 Keycloak。只需要把上游身份转成 OIDC 时，先看 Dex。已经有 IdP、只缺入口登录门时，看网关。团队不接受自建值班时，自建不是默认答案。开源仓库、订阅发行版和托管云要分开核对。
