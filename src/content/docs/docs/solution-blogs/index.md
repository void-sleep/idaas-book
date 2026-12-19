---
title: "解决方案"
description: "解决方案部分入口：可复现的配置、验证与回滚笔记，覆盖网关、联邦、权限、SCIM 供应、Passkey 和生产运维。"
sidebar:
  order: 55
  collapsed: true
---


这部分记录可复现的配置和失败路径。现有笔记以 Keycloak、oauth2-proxy 和入口网关为主，也包含 Dex 联邦、AD FS 迁移 Entra ID、Pomerium 代理认证。其他产品的适用场景见[实现与实践](/docs/implementation/)。

与前面章节的理论和架构介绍不同，这里的文章结构统一为：场景描述 → 适用/不适用 → 最小配置 → 验证 → 常见错误表 → 回滚方式。

**按场景直达：**

- 入口网关选型：[IAM 网关认证：Envoy Gateway 原生 OIDC + Keycloak 落地与排错](/docs/solution-blogs/envoy-gateway-oidc-keycloak/)（Gateway API）、[IAM 网关：Keycloak + oauth2-proxy 集成指南](/docs/solution-blogs/keycloak-oauth2-proxy/)（Nginx Ingress auth-url）、[IAM 入口认证：Traefik ForwardAuth + Keycloak + oauth2-proxy](/docs/solution-blogs/traefik-forwardauth-keycloak/)
- 报错定位（已移入 Blog）：[IAM 网关 oauth2-proxy 常见错误排错](/blog/oauth2-proxy-common-errors/)、[IAM 网关 Keycloak 重定向循环与 401 排错](/blog/keycloak-redirect-loop-troubleshooting/)、[IAM 单点登出排错：Keycloak 登出不彻底的原因与修复](/blog/keycloak-single-logout/)、[IAM 会话超时排错：Keycloak SSO/Client Session 约束](/blog/keycloak-session-timeouts/)
- 安全与合规加固：[Keycloak PAR 实战：IAM 授权请求参数不该出现在浏览器 URL 里](/docs/solution-blogs/keycloak-par-pushed-authorization-requests/)、[Keycloak 审计日志配置与 IAM 合规实践](/docs/solution-blogs/keycloak-audit-logging-compliance/)、[IAM 最小权限原则落地指南 — 从理论到 Keycloak 实战](/docs/solution-blogs/iam-least-privilege-guide/)
- 生产运维：[Keycloak 高可用集群部署与灾难恢复实战](/docs/solution-blogs/keycloak-ha-dr/)、[Keycloak 用 Prometheus 指标做启用、采集与告警](/docs/solution-blogs/keycloak-prometheus-metrics/)、[Keycloak 生产巡检与运维清单 — IAM 运维日常健康检查与应急处理](/docs/solution-blogs/keycloak-operations-checklist/)
- 工作负载身份：[SPIRE 签发 SVID 后，mTLS 仍要核对 SPIFFE ID](/docs/solution-blogs/spire-mtls-svid/)
- Authentik OIDC：[Authentik 签发 OIDC 身份后，应用仍要核对回调与声明](/docs/solution-blogs/authentik-oidc-login/)
- Casdoor OIDC：[Casdoor 签发 OIDC 身份后，应用仍要核对组织与回调](/docs/solution-blogs/casdoor-oidc-login/)

**已覆盖主题：**

| 主题 | 关键词 |
|------|--------|
| [Keycloak 社交登录配置：Google / GitHub / Apple / Microsoft 统一入口](/docs/solution-blogs/keycloak-social-identity-providers/) | Google OAuth, GitHub OAuth, Apple Sign In, Microsoft Entra ID, JIT Provisioning, 属性映射, 回调 URI 排错 |
| [Keycloak 26.7.3 安全补丁解读与 IAM 升级清单](/docs/solution-blogs/keycloak-26-7-3-security-patch/) | 26.7.3, CVE, FGAP v2 管理面越权, 授权码重定向, not-before 吊销, token exchange, DPoP, 升级优先级与回滚 |
| [Keycloak 26.7 带来 SCIM 自动配置与安全增强](/docs/solution-blogs/keycloak-26-7-whats-new/) | SCIM API, 多集群 HA, AuthZEN, OpenID SSF, SAML Step-up, Identity Brokering API V2 |
| [Keycloak 审计日志配置与 IAM 合规实践](/docs/solution-blogs/keycloak-audit-logging-compliance/) | 登录审计、管理员事件、Syslog/ELK 导出、等保 2.0 对齐、事件数据库维护 |
| [IAM 网关：Keycloak + oauth2-proxy 集成指南](/docs/solution-blogs/keycloak-oauth2-proxy/) | OIDC, audience, CSRF, redirect loop, Nginx Ingress, ForwardAuth |
| [oauth2-proxy 在应用前拦登录，本身不是 IdP](/docs/implementation/oauth2-proxy-deep-dive/) | 入口登录门，不是 IdP；部署步骤见方案笔记 |
| [Keycloak LDAP / Active Directory 用户联邦 — 配置、同步与排错](/docs/solution-blogs/keycloak-ldap-ad-federation/) | LDAPS 连接、用户搜索与同步策略、属性映射、组导入、AD 与 OpenLDAP 差异、常见错误排错 |
| [IAM：Keycloak Adapter 弃用迁移指南](/docs/solution-blogs/keycloak-adapter-migration/) | 从 Keycloak Adapter 迁移到标准 OIDC 库（Spring Security、openid-client、authlib），逐语言迁移路径、角色映射、Token Refresh、常见踩坑与回滚 |
| [Keycloak 用 Prometheus 指标做启用、采集与告警](/docs/solution-blogs/keycloak-prometheus-metrics/) | metrics 端点启用、ServiceMonitor 采集、Grafana Dashboard 21997、关键告警规则与常见排错 |
| [Keycloak 生产巡检与运维清单 — IAM 运维日常健康检查与应急处理](/docs/solution-blogs/keycloak-operations-checklist/) | 日常健康检查、监控告警阈值、证书管理、IAM 运维应急响应、月度审计与性能基线 |
| [Keycloak 高可用集群部署与灾难恢复实战](/docs/solution-blogs/keycloak-ha-dr/) | 多节点集群、JGroups 发现、InfiniSpan 缓存一致性、数据库备份恢复流程与故障演练 |
| [Keycloak IAM 细粒度权限与授权策略实战 — Groups vs Roles、Authorization Services](/docs/solution-blogs/keycloak-fine-grained-authz/) | Groups vs Roles、Composite Roles、Authorization Services、Policy Evaluation、资源级权限控制 |
| [IAM 入口认证：Traefik ForwardAuth + Keycloak + oauth2-proxy](/docs/solution-blogs/traefik-forwardauth-keycloak/) | Traefik ForwardAuth 中间件、Middleware CRD、IngressRoute TLS、多中间件链式调用、与 Nginx auth-url 对比 |
| [Dex + Keycloak 联合身份：Kubernetes 集群 OIDC 认证集成](/docs/solution-blogs/dex-keycloak-federation/) | Keycloak 上游 OIDC 源、Dex OIDC connector、Kubernetes API Server 集成、groups claim 传递、kubelogin、RBAC 绑定 |
| [Keycloak 集成企业微信 / 飞书 / 钉钉 — IAM 统一身份认证方案](/docs/solution-blogs/keycloak-wecom-feishu-dingtalk/) | 企业微信 OAuth、飞书 OIDC、钉钉 OIDC、Identity Provider Broker、回调地址配置、属性映射与 JIT Provisioning |
| [Keycloak 生产数据库配置指南 — PostgreSQL 部署与 IAM 高可用实践](/docs/solution-blogs/keycloak-postgresql-config/) | H2 迁移 PostgreSQL、Kubernetes Secret 凭据管理、连接池调优、Liquibase 自动建表、常见数据库错误排错 |
| [Keycloak 直连 Kubernetes OIDC 认证 — API Server 集成与 RBAC 绑定](/docs/solution-blogs/keycloak-kubernetes-rbac/) | kube-apiserver OIDC 参数、groups claim 映射、kubelogin 接入、RBAC 绑定、与 Dex 方案对比 |
| [Keycloak SMTP 邮件配置与密码重置完整指南](/docs/solution-blogs/keycloak-smtp-email-config/) | SMTP 配置（Gmail/企业微信/AWS SES）、忘记密码流程、邮箱验证、网络层排错、生产检查清单 |
| [Keycloak 集群缓存深度调优与排错指南](/docs/solution-blogs/keycloak-cluster-cache-tuning/) | InfiniSpan 分布式缓存、JGroups 发现、缓存穿透、会话亲和性、集群脑裂诊断 |
| [Keycloak Redis 会话缓存：Session 跨节点共享与集群性能优化](/docs/solution-blogs/keycloak-redis-session-cache/) | Redis 外部 Session 缓存、跨节点 Session 共享、Infinispan vs Redis 选型、Kubernetes 部署与排错 |
| [Supabase Auth vs Keycloak — 对比、集成与互补实践](/docs/solution-blogs/supabase-keycloak-integration/) | Supabase GoTrue、Row Level Security、Keycloak 作为外部 OIDC 源、JWT 自定义 Claims、社交登录互通 |
| [用 Dex 把 OpenLDAP 接到 Kubernetes OIDC](/docs/solution-blogs/dex-identity-federation/) | Dex OIDC Connector、Kubernetes OIDC 认证、多上游 IdP 联邦、groups claim 映射 |
| [IAM 最小权限原则落地指南 — 从理论到 Keycloak 实战](/docs/solution-blogs/iam-least-privilege-guide/) | Least Privilege、权限反模式、JIT 提权、角色粒度分层、Keycloak 权限审计、等保最小权限要求 |
| [Keycloak 条件认证与 Step-Up 实战 — 按角色/IP/场景分级认证](/docs/solution-blogs/keycloak-conditional-step-up-auth/) | Authentication Flow、条件 OTP、角色分级 MFA、IP 位置条件、Step-Up 二次认证、LoA 认证级别 |
| [Keycloak 用 Passkey 做无密码登录与回滚](/docs/solution-blogs/keycloak-passkey-webauthn/) | FIDO2 注册认证 Mermaid 流程图解、Keycloak Passkey 配置、Conditional UI 自动填充、CTAP 认证器管理、企业恢复策略与常见踩坑 |
| [SCIM 实战写供应配置与失败路径](/docs/solution-blogs/iam-scim-provisioning-guide/) | IAM 自动化供应、Joiner-Mover-Leaver、HR→IdP→应用全链路同步、Keycloak SCIM 插件、Azure AD SCIM、常见排错 |
| [Keycloak 生产环境完整部署路线图 — 从零到高可用](/docs/solution-blogs/keycloak-production-roadmap/) | 从零到高可用全景路线：部署方式选型、数据库、反向代理、集群、监控、备份、安全加固、运维巡检八步走 |
| [IAM 多协议身份映射：OIDC、SAML 与 OAuth](/docs/solution-blogs/iam-multi-protocol-integration/) | IAM 多协议架构、OIDC+SAML 共存、sub/NameID 统一、跨协议 SSO 会话、SAML 证书轮换、协议桥接排错 |
| [OAuth 2.0 设备授权流程（Device Authorization Grant）IAM 实战指南](/docs/solution-blogs/oauth2-device-authorization-grant/) | RFC 8628、CLI 工具 SSO 登录、Device Code Flow 原理与 Mermaid 时序图、Keycloak Device Flow 配置、Public Client 安全考量 |
| [OAuth 2.0 Token Introspection 实践 — API 网关验证 Token 的正确方式](/docs/solution-blogs/oauth2-token-introspection-guide/) | RFC 7662、API 网关验证 Token、Nginx auth_request 集成、Kong/APISIX 方案、Introspection 缓存策略、vs JWT 本地验证、Keycloak 配置 |
| [Keycloak 密码策略配置、校验与回滚](/docs/solution-blogs/iam-password-policy-guide/) | NIST SP 800-63B、等保 2.0 密码要求、Argon2id 哈希切换、泄露密码黑名单、分层密码策略、密码策略排错 |
| [AD FS 迁移 Microsoft Entra ID：IAM 联邦退场实战](/docs/solution-blogs/adfs-migration-entra-id/) | 域联邦转托管、staged rollout 边界、60 分钟转换窗口、NameID 受限声明集、SAML 150 组上限、回滚命令、故障对照表 |
| [Keycloak User Profile 用正则限制企业邮箱注册](/docs/solution-blogs/keycloak-user-profile-pattern-validator/) | User Profile pattern validator、邮箱后缀白名单、正则边界、验证方法、可绕开场景 |
| [Keycloak Organizations 多租户实践：B2B 身份隔离与成员生命周期](/docs/solution-blogs/keycloak-organizations-multitenancy/) | Organizations 启用、managed/unmanaged 成员、邀请与 Admin REST API、organization claim 映射、组织组、存量 Realm 认证流迁移、排错表 |
| [Keycloak Token Exchange 实战：V2 配置与 V1 迁移](/docs/solution-blogs/keycloak-token-exchange/) | Standard V2 vs Legacy V1、客户端开关、audience 只能收窄、Requested audience not available、Client is not within the token audience、报错原文对照、DPoP/mTLS 令牌换手限制、撤销链、`downscope-assertion-grant-enforcer`、FGAP 迁移 |
| [Pomerium Core 代理认证实战：Keycloak + JWT 验签保护内部应用](/docs/solution-blogs/pomerium-core-keycloak-proxy-auth/) | 开源版代理认证、`/oauth2/callback`、`claim/groups` 替代 `groups`、`X-Pomerium-Jwt-Assertion` 验签、JWKS、aud/exp 校验、排错与回滚 |
| [IAM 网关认证：Envoy Gateway 原生 OIDC + Keycloak 落地与排错](/docs/solution-blogs/envoy-gateway-oidc-keycloak/) | Gateway API、`SecurityPolicy.oidc`、redirectURL 与路由匹配约束、并发授权流导致 `pkce_verification_failed`、cookieDomain、AES-GCM 会话升级与强制重登 |
| [IAM BFF 模式与 SPA Token 安全：架构选择与并发刷新排错](/docs/solution-blogs/iam-bff-spa-token-architecture/) | RFC 10017 三种浏览器端架构（BFF / Token-Mediating Backend / 浏览器 OAuth 客户端）、Session Cookie 与 CSRF 硬性要求、Keycloak 刷新轮换的 `reuse_id` 语义、并发刷新 `invalid_grant` 排错、单飞刷新实现与回滚 |
| [IAM：Keycloak Hostname v2 配置与 v1 选项迁移](/docs/solution-blogs/keycloak-hostname-v2-config/) | hostname v1 移除清单、v1→v2 选项映射、backchannel 行为反转、四种拓扑最小配置、Operator CR 字段、启动校验错误文本、issuer/邮件链接排错与回滚 |
| [Keycloak PAR 实战：IAM 授权请求参数不该出现在浏览器 URL 里](/docs/solution-blogs/keycloak-par-pushed-authorization-requests/) | RFC 9126、`require.pushed.authorization.requests` vs fapi-2 `secure-par-content`、`request_uri` 60 秒有效期与消费时机、`Pushed Authorization Request is only allowed.` 排错、oauth2-proxy / Dex / kube-apiserver 支持现状、回滚 |
| [SPIRE 签发 SVID 后，mTLS 仍要核对 SPIFFE ID](/docs/solution-blogs/spire-mtls-svid/) | SPIRE 1.16.1、X.509-SVID、SPIFFE ID、服务间 mTLS、未证明工作负载、信任域不一致、SVID 过期、回滚 |
| [Authentik 签发 OIDC 身份后，应用仍要核对回调与声明](/docs/solution-blogs/authentik-oidc-login/) | Authentik 2026.11.1、OIDC、redirect URI、confidential / public client、Flow / Policy 拒绝、Proxy Outpost、Enterprise 许可、回滚 |
| [Casdoor 签发 OIDC 身份后，应用仍要核对组织与回调](/docs/solution-blogs/casdoor-oidc-login/) | Casdoor v4.38.0、OIDC、redirect URI、组织与应用、client secret、forward-auth、edition-required、回滚 |

## 本页停在哪

本页只列解决方案笔记的入口，不展开各篇配置。下一页读 [IAM 网关：Keycloak + oauth2-proxy 集成指南](/docs/solution-blogs/keycloak-oauth2-proxy/)。
