---
title: "Keycloak 实战指南"
description: "Keycloak 实战指南：主题定制、Admin API 调用、安全防护、高级特性及与 Grafana、GitLab、Jenkins 等第三方开源软件集成"
date: 2020-09-26T18:54:37+08:00
lastmod: 2024-04-01T00:00:00+08:00
sidebar:
  order: 60
  collapsed: true
---


[Keycloak][] 实现 OAuth 2.0、OpenID Connect、SAML 2.0 和 LDAP。运行时结构见 [Keycloak 的身份配置按 Realm 隔离，扩展走 SPI](/docs/implementation/keycloak-architecture/)。实战里最容易踩坑的是这五件事：

1. **主题定制** —— 如何让登录页、账户中心、管理控制台、邮件模板贴合企业品牌与中文习惯。
2. **Admin REST API 调用** —— 如何用脚本/SDK 自动化管理：Realm、Client、User、Role 的增删改查。
3. **安全防护** —— 密码策略、暴力破解检测、MFA/OTP 以及生产级加固清单。
4. **高级特性** —— SPI 扩展机制、认证流编排、事件总线与审计、身份联邦、多租户、密钥轮换。
5. **第三方开源集成** —— 与 Grafana、GitLab、Jenkins、NGINX Ingress、Vault、Harbor、MinIO、Nextcloud 等常见开源软件的单点登录对接。

## 章节地图

| 小节 | 关键词 | 适用读者 |
|------|--------|----------|
| [Keycloak 入门先跑通 start-dev 和管理控制台](/docs/keycloak/getting-started/) | 快速入门、功能总览、选型 | 初学者、技术选型 |
| [Keycloak 登录主题定制 — 品牌化登录页与自定义 UI 开发](/docs/keycloak/themes/) | Themes、FTL、Keycloakify、React、message bundle、i18n、品牌化 | 前端、运维 |
| [Keycloak Admin REST API 调用](/docs/keycloak/admin-api/) | Admin API、curl、token、CRUD、SDK | 后端、自动化 |
| [Keycloak 安全先核对策略是否真的拦住登录](/docs/keycloak/security-features/) | 密码策略、暴力检测、MFA/OTP、加固 | 安全工程师 |
| [Keycloak 高级特性 — 自定义 SPI、事件监听与扩展开发](/docs/keycloak/advanced-features/) | SPI、认证流、事件、联邦、多租户 | 架构师 |
| [Keycloak IAM 第三方软件集成指南](/docs/keycloak/integrations/) | Grafana、GitLab、Jenkins、NGINX、Vault、Harbor | 平台工程师 |
| [解决方案](/docs/solution-blogs/) | oauth2-proxy、Nginx Ingress、Traefik ForwardAuth 排错 | 所有读者 |
| [Keycloak 排障先分清症状再进对应博客](/docs/keycloak/troubleshooting/) | HTTPS、Liquibase、K8s 导入导出 | 运维 |
| [oauth2-proxy 在应用前拦登录，本身不是 IdP](/docs/implementation/oauth2-proxy-deep-dive/) | 入口登录门，不是 IdP | 平台工程师 |

嵌套页：

- [Keycloak Admin API 实战：用户增删改查端到端操作指南](/docs/keycloak/admin-api/user-end2end/)
- [Keycloak 密码策略只在改密时生效](/docs/keycloak/security-features/password-policies/)
- [Keycloak 锁定后仍提示用户名或密码错误](/docs/keycloak/security-features/brute-force-detection/)
- [Keycloak 默认 OTP 拦不住未注册用户](/docs/keycloak/security-features/mfa/)

## 阅读建议

- **第一次接触 Keycloak**：从「简介」开始，建立整体认知，再按需跳转。
- **要做品牌化定制**：直接看「主题定制」。
- **要写自动化脚本/对接用户中心**：看「Admin REST API」。
- **要过等保 / 安全合规**：看「安全防护」与「高级特性 · 事件审计」。
- **要把现有开源系统统一接入 SSO**：看「第三方开源集成」，按系统查找对应配方。

[keycloak]: https://www.keycloak.org
