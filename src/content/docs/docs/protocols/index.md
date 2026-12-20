---
title: "协议与标准"
description: "IDaaS 核心协议深度解读：OAuth 2.0、OpenID Connect、SAML 2.0、LDAP、SCIM 与 DPoP 的设计原理与安全考量"
sidebar:
  order: 20
  collapsed: true
---

协议部分讲身份系统怎么互相说话：授权、认证、联邦、目录和令牌约束。现有这些页：

- [OAuth 2.0 用授权模式签发和约束令牌](/docs/protocols/oauth2-deep-dive/)
- [OAuth 2.0 授权码流程与 PKCE — IAM 认证授权核心协议图解](/docs/protocols/oauth2-authorization-code-pkce/)
- [OAuth 2.1 收紧授权码和客户端约束](/docs/protocols/oauth2.1-changes/)
- [OAuth 2.0 攻击面与防护 — IAM 安全威胁分析与防御指南](/docs/protocols/oauth2-attack-surface/)
- [DPoP 把令牌绑到持有证明](/docs/protocols/oauth2-dpop/)
- [OpenID Connect 用 ID Token 证明登录](/docs/protocols/openid-connect/)
- [IAM SAML 2.0 身份联邦 — 断言、绑定、元数据与 SSO 流程图解](/docs/protocols/saml2/)
- [SAML 2.0 攻击面与安全防护 — IAM 身份联邦安全深度分析](/docs/protocols/saml2-attack-surface/)
- [LDAP 用 Bind 访问目录，Kerberos 另算](/docs/protocols/ldap-directory-services/)
- [SCIM 2.0 是跨域身份同步标准](/docs/protocols/scim-protocol/)
- [JWT 深入解读 — 结构、声明、验证与安全最佳实践](/docs/protocols/jwt-deep-dive/)
- [SPIFFE 给工作负载签发可验证身份](/docs/protocols/spiffe/)
- [AuthZEN 用标准接口询问授权决策](/docs/protocols/authzen/)
- [SSF 传递安全事件，CAEP 不代替会话吊销](/docs/protocols/shared-signals-caep/)
- [PAR 改授权请求投递，JAR 签请求，JARM 封装响应](/docs/protocols/par-jar-jarm/)
- [Token Exchange 用已有令牌换受众与 scope](/docs/protocols/oauth2-token-exchange/)

协议怎么选，见 [IAM 认证协议选型：OAuth、OIDC、SAML、LDAP、SCIM](/docs/advanced-topics/iam-protocol-selection-guide/)。
