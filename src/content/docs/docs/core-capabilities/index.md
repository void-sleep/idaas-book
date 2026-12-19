---
title: "核心能力"
description: "本部分现有单点登录、密码策略、多因素认证、联邦、审计、IGA、PAM、机器身份、密钥证书、设备信任与服务间 mTLS。用户供应见生命周期与 SCIM 协议及实战。"
sidebar:
  order: 30
---

本部分现有十一页：[IAM 单点登录（SSO）架构模式、会话管理与跨域方案](/docs/core-capabilities/sso-single-sign-on/)、[密码策略只约束口令，不替代 MFA 与 Passkey](/docs/core-capabilities/password-policy/)、[多因素认证要求至少两类不同因素](/docs/core-capabilities/multi-factor-authentication/)、[身份联邦与代理 — 跨域身份互信、联邦拓扑与协议桥接](/docs/core-capabilities/identity-federation-brokering/)、[IDaaS 审计与合规 — 等保、ISO 27001 与异常检测实践](/docs/core-capabilities/audit-and-compliance/)、[IGA 审查账号与权限是否仍该保留](/docs/core-capabilities/identity-governance/)、[PAM 管特权账号和特权会话，不是最小权限本身](/docs/core-capabilities/privileged-access/)、[机器身份证明非人客户端是谁，不是人的登录](/docs/core-capabilities/machine-identity/)、[密钥与证书证明来源和对端，不是会话本身](/docs/core-capabilities/keys-and-certificates/)、[设备身份与设备信任核对设备，不是人的登录](/docs/core-capabilities/device-trust/)、[服务间 mTLS 核对持钥对端，工作负载身份另核](/docs/core-capabilities/mtls-workload-identity/)。

用户供应没有本部分专页。先判断要读哪一层：从创建到注销的阶段见 [身份生命周期从创建管到注销](/docs/fundamentals/identity-lifecycle/)；跨域同步协议见 [SCIM 2.0 是跨域身份同步标准](/docs/protocols/scim-protocol/)；Keycloak 与应用的配置和失败路径见 [SCIM 实战写供应配置与失败路径](/docs/solution-blogs/iam-scim-provisioning-guide/)。

密码策略的能力边界见 [密码策略只约束口令，不替代 MFA 与 Passkey](/docs/core-capabilities/password-policy/)。Keycloak 内置策略何时生效见 [Keycloak 密码策略只在改密时生效](/docs/keycloak/security-features/password-policies/)。配置、校验和回滚见 [Keycloak 密码策略配置、校验与回滚](/docs/solution-blogs/iam-password-policy-guide/)。

本页只列出已有入口，不展开供应流程或口令规则。

## 本页停在哪

本页只列出已有入口，不展开供应流程或口令规则。下一页读 [IAM 单点登录（SSO）](/docs/core-capabilities/sso-single-sign-on/)。
