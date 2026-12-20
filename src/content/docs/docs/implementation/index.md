---
title: "实现与实践"
description: "本部分列出已有实现页：市场分层、开源身份软件定位、集成模式，以及以 Keycloak 为例的 Kubernetes 生产部署。"
sidebar:
  order: 40
  collapsed: true
---

先看交付形态，再进具体软件。市场怎么分成托管与自建，见 [IDaaS 市场先分成托管服务与开源自建](/docs/implementation/other-idaas-solutions/)。已经决定自建之后怎么按职责选型，见 [开源身份软件按职责选型，不按功能多少排名](/docs/advanced-topics/opensource-iam-comparison/)。

现有产品页：

- [Keycloak 的身份配置按 Realm 隔离，扩展走 SPI](/docs/implementation/keycloak-architecture/)
- [CAS 用服务票据做 Web SSO，不签发 ID Token](/docs/implementation/cas-apereo/)
- [Dex 把上游身份转成 OIDC，不接管用户库](/docs/implementation/dex-identity/)
- [Authentik 用 Flow 编排认证，本身不是反代网关](/docs/implementation/authentik-deep-dive/)
- [Casdoor 自己存用户并签发令牌，不是认证代理](/docs/implementation/casdoor-deep-dive/)
- [Zitadel 用组织隔离租户，本身不是反代网关](/docs/implementation/zitadel-deep-dive/)
- [Logto 面向 SaaS 客户身份，不是企业目录 IAM](/docs/implementation/logto-deep-dive/)
- [Ory 按组件拼认证与授权，不是开箱即用 IAM](/docs/implementation/ory-deep-dive/)
- [Pomerium 把认证授权做进反向代理，本身不是 IdP](/docs/implementation/pomerium-deep-dive/)
- [oauth2-proxy 在应用前拦登录，本身不是 IdP](/docs/implementation/oauth2-proxy-deep-dive/)
- [SuperTokens 把登录和会话做进应用，不是完整 IdP](/docs/implementation/supertokens-deep-dive/)
- [Hanko 把 Passkey 登录做进应用，不是完整 IdP](/docs/implementation/hanko-deep-dive/)
- [OpenBao 管机器密钥，不是给人登录的身份提供方](/docs/implementation/openbao-deep-dive/)
- [Istio 终止网格 mTLS 并做授权，本身不是 IdP](/docs/implementation/istio-deep-dive/)
- [Authelia 给反向代理补登录和二次验证](/docs/implementation/authelia-deep-dive/)
- [MaxKey 自己存用户并签发令牌，是完整 IAM](/docs/implementation/maxkey-deep-dive/)
- [Vault 管机器密钥，当前许可证是 BSL](/docs/implementation/vault-deep-dive/)
- [SPIRE 给已证明的工作负载签发 SVID](/docs/implementation/spire-deep-dive/)
- [OpenFGA 按关系回答授权，不负责登录](/docs/implementation/openfga-deep-dive/)
- [SpiceDB 用关系库回答权限，不负责登录](/docs/implementation/spicedb-deep-dive/)
- [OPA 按策略回答决策，不负责登录](/docs/implementation/opa-deep-dive/)
- [Casbin 把授权规则做进应用，不是身份服务器](/docs/implementation/casbin-deep-dive/)
- [Cedar 用策略语言判定授权，不是身份服务器](/docs/implementation/cedar-deep-dive/)
- [FreeIPA 给 Linux 域提供目录、Kerberos 和证书](/docs/implementation/freeipa-deep-dive/)
- [OpenLDAP 用 slapd 存目录，本身不是身份服务器](/docs/implementation/openldap-deep-dive/)
- [LLDAP 用简化 LDAP 管用户，不是完整目录](/docs/implementation/lldap-deep-dive/)
- [Shibboleth IdP 签发 SAML 断言，面向联邦](/docs/implementation/shibboleth-idp-deep-dive/)
- [WSO2 Identity Server 自己存用户并签发令牌](/docs/implementation/wso2-identity-server-deep-dive/)
- [Teleport 管基础设施访问，本身不是通用 IdP](/docs/implementation/teleport-deep-dive/)
- [step-ca 签发短期证书，不是给人登录的 IdP](/docs/implementation/step-ca-deep-dive/)

集成见 [IDaaS 集成模式与实践 — 网关、BFF 与 Sidecar 架构模式](/docs/implementation/integration-patterns/)。生产部署见 [Kubernetes 生产部署：以 Keycloak 为例](/docs/implementation/kubernetes-production/)。架构决策见 [IAM 架构设计指南 — 从单体到零信任的演进](/docs/advanced-topics/iam-architecture-design/)。可复现的配置与失败路径见[解决方案](/docs/solution-blogs/)。

