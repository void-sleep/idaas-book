---
title: "解决方案"
description: "解决方案部分入口：可复现的配置、验证与回滚笔记，覆盖网关、联邦、权限、SCIM 供应、Passkey 和生产运维。"
sidebar:
  order: 55
  collapsed: true
---

这部分记录可复现的配置和失败路径。先按你要解决的问题找笔记，再打开对应页面。产品定位见[实现与实践](/docs/implementation/)。报错定位在[博客](/blog/)。

每篇结构是：场景 → 适用 / 不适用 → 最小配置 → 验证 → 常见错误表 → 回滚。

## 应用不会讲登录协议，要在入口拦请求

- Nginx 前用 oauth2-proxy：[IAM 网关：Keycloak + oauth2-proxy 集成指南](/docs/solution-blogs/keycloak-oauth2-proxy/)
- Traefik ForwardAuth：[Traefik ForwardAuth 接 oauth2-proxy](/docs/solution-blogs/traefik-forwardauth-keycloak/)
- Envoy Gateway 原生 OIDC：[Envoy Gateway 用原生 OIDC 接 Keycloak](/docs/solution-blogs/envoy-gateway-oidc-keycloak/)
- Pomerium 代理并验 JWT：[Pomerium Core 接 Keycloak 后仍要验签 JWT](/docs/solution-blogs/pomerium-core-keycloak-proxy-auth/)
- Authelia 配 Nginx `auth_request`：[Authelia 拦住反代请求后，仍要核对 Cookie 域与策略](/docs/solution-blogs/authelia-nginx-forward-auth/)
- 网关校验 access token：[Token Introspection 让网关核对令牌是否仍有效](/docs/solution-blogs/oauth2-token-introspection-guide/)

入口登录门本身不是 IdP，见 [oauth2-proxy 在应用前拦登录，本身不是 IdP](/docs/implementation/oauth2-proxy-deep-dive/)。

## 应用已经会讲 OIDC，要核对签发结果

- Authentik：[Authentik 签发 OIDC 身份后，应用仍要核对回调与声明](/docs/solution-blogs/authentik-oidc-login/)
- Casdoor：[Casdoor 签发 OIDC 身份后，应用仍要核对组织与回调](/docs/solution-blogs/casdoor-oidc-login/)
- 从旧 Adapter 迁到标准 OIDC 库：[IAM：Keycloak Adapter 弃用迁移指南](/docs/solution-blogs/keycloak-adapter-migration/)
- 浏览器端 BFF / SPA：[IAM BFF 模式与 SPA Token 安全：架构选择与并发刷新排错](/docs/solution-blogs/iam-bff-spa-token-architecture/)
- 设备码登录：[OAuth 设备授权码给输入受限的设备用](/docs/solution-blogs/oauth2-device-authorization-grant/)
- 授权请求参数不进浏览器 URL：[Keycloak PAR 实战：IAM 授权请求参数不该出现在浏览器 URL 里](/docs/solution-blogs/keycloak-par-pushed-authorization-requests/)
- 令牌换手：[Keycloak Token Exchange 实战：V2 配置与 V1 迁移](/docs/solution-blogs/keycloak-token-exchange/)

## 登录失败、回调失败、会话失败

排障文在博客，不在本目录展开：

- [IAM 网关 oauth2-proxy 常见错误排错](/blog/oauth2-proxy-common-errors/)
- [IAM 网关 Keycloak 重定向循环与 401 排错](/blog/keycloak-redirect-loop-troubleshooting/)
- [IAM 单点登出排错：Keycloak 登出不彻底的原因与修复](/blog/keycloak-single-logout/)
- [Keycloak 会话超时：SSO 与 Client Session 约束](/blog/keycloak-session-timeouts/)

## 用户从哪来：目录、联邦、SCIM

- 先核对 OpenLDAP bind 和搜索权限：[OpenLDAP 作为身份源时，先核对 bind、搜索权限和证书名](/docs/solution-blogs/openldap-identity-source/)
- Keycloak 接 LDAP / AD：[Keycloak 把 LDAP 和 AD 当用户联邦源](/docs/solution-blogs/keycloak-ldap-ad-federation/)
- Dex 把 OpenLDAP 转成 OIDC：[用 Dex 把 OpenLDAP 接到 Kubernetes OIDC](/docs/solution-blogs/dex-identity-federation/)
- Dex 接 Keycloak：[用 Dex 把 Keycloak 接到 Kubernetes OIDC](/docs/solution-blogs/dex-keycloak-federation/)
- Kubernetes API Server 直接信任 IdP：[Keycloak 给 Kubernetes API Server 做 OIDC](/docs/solution-blogs/keycloak-kubernetes-rbac/)
- 社交登录：[Keycloak 接 Google、GitHub 和 Apple](/docs/solution-blogs/keycloak-social-identity-providers/)
- 企业微信 / 飞书 / 钉钉：[Keycloak 集成企业微信 / 飞书 / 钉钉 — IAM 统一身份认证方案](/docs/solution-blogs/keycloak-wecom-feishu-dingtalk/)
- SCIM 供应到 Keycloak 或下游：[SCIM 实战写供应配置与失败路径](/docs/solution-blogs/iam-scim-provisioning-guide/)
- SCIM 推进 Authentik：[Authentik 接收 SCIM 用户时，先核对 token、冲突和停用](/docs/solution-blogs/authentik-scim-source-failures/)
- AD FS 退场：[AD FS 迁移 Microsoft Entra ID：IAM 联邦退场实战](/docs/solution-blogs/adfs-migration-entra-id/)
- OIDC、SAML、OAuth 的身份字段怎么对齐：[IAM 多协议身份映射：OIDC、SAML 与 OAuth](/docs/solution-blogs/iam-multi-protocol-integration/)

## 登录之后：密码、MFA、Passkey、授权

- 密码策略：[Keycloak 密码策略配置、校验与回滚](/docs/solution-blogs/iam-password-policy-guide/)
- 注册邮箱后缀：[Keycloak User Profile 用正则限制企业邮箱注册](/docs/solution-blogs/keycloak-user-profile-pattern-validator/)
- 条件认证和 Step-Up：[Keycloak 按角色和 IP 做 Step-Up](/docs/solution-blogs/keycloak-conditional-step-up-auth/)
- Keycloak Passkey：[Keycloak 用 Passkey 做无密码登录与回滚](/docs/solution-blogs/keycloak-passkey-webauthn/)
- Hanko Passkey / MFA 失败：[Hanko Passkey 失败时，先核对验证码、凭据和 RP](/docs/solution-blogs/hanko-passkey-mfa-failures/)
- Keycloak 角色和授权服务：[Keycloak 用组、角色和授权服务做细粒度权限](/docs/solution-blogs/keycloak-fine-grained-authz/)
- 最小权限：[IAM 最小权限原则落地指南 — 从理论到 Keycloak 实战](/docs/solution-blogs/iam-least-privilege-guide/)
- OpenFGA 按关系 Check：[OpenFGA 写入关系后，Check 仍要按模型判定](/docs/solution-blogs/openfga-document-rebac/)
- 多租户组织：[Keycloak Organizations 按组织隔离租户](/docs/solution-blogs/keycloak-organizations-multitenancy/)
- 邮件和密码重置：[Keycloak SMTP 邮件配置与密码重置完整指南](/docs/solution-blogs/keycloak-smtp-email-config/)

## 工作负载身份

- SPIRE 签发 SVID 后做 mTLS：[SPIRE 签发 SVID 后，mTLS 仍要核对 SPIFFE ID](/docs/solution-blogs/spire-mtls-svid/)

## 把身份服务跑起来、看住、升级

- 从零到高可用：[Keycloak 生产环境完整部署路线图 — 从零到高可用](/docs/solution-blogs/keycloak-production-roadmap/)
- Hostname：[IAM：Keycloak Hostname v2 配置与 v1 选项迁移](/docs/solution-blogs/keycloak-hostname-v2-config/)
- PostgreSQL：[Keycloak 生产库用 PostgreSQL](/docs/solution-blogs/keycloak-postgresql-config/)
- Kubernetes 上导入导出 Realm：[Keycloak Kubernetes 导入导出与数据迁移实战](/docs/solution-blogs/keycloak-export-import-on-k8s/)
- 高可用和灾难恢复：[Keycloak 高可用集群部署与灾难恢复实战](/docs/solution-blogs/keycloak-ha-dr/)
- 集群缓存：[Keycloak 集群缓存深度调优与排错指南](/docs/solution-blogs/keycloak-cluster-cache-tuning/)
- Redis 会话：[Keycloak Redis 会话缓存：Session 跨节点共享与集群性能优化](/docs/solution-blogs/keycloak-redis-session-cache/)
- 指标和告警：[Keycloak 用 Prometheus 指标做启用、采集与告警](/docs/solution-blogs/keycloak-prometheus-metrics/)
- 巡检清单：[Keycloak 生产巡检与运维清单 — IAM 运维日常健康检查与应急处理](/docs/solution-blogs/keycloak-operations-checklist/)
- 审计日志：[Keycloak 审计日志配置与 IAM 合规实践](/docs/solution-blogs/keycloak-audit-logging-compliance/)
- 26.7 能力变化：[Keycloak 26.7 带来 SCIM 自动配置与安全增强](/docs/solution-blogs/keycloak-26-7-whats-new/)
- 26.7.3 安全补丁：[Keycloak 26.7.3 安全补丁解读与 IAM 升级清单](/docs/solution-blogs/keycloak-26-7-3-security-patch/)
- Supabase 与 Keycloak：[Supabase Auth vs Keycloak — 对比、集成与互补实践](/docs/solution-blogs/supabase-keycloak-integration/)
