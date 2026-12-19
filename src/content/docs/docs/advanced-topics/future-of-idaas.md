---
title: "DID 与 VC 改变去中心化身份的信任模型"
description: "DID 与 VC 定义标识和凭证数据。OpenID4VCI 用 OAuth 2.0 签发凭证，OpenID4VP 向钱包请求出示。两份协议都不替代企业 IAM、SSO 或授权策略。"
date: 2024-05-04T00:00:00+08:00
sidebar:
  order: 54
---

本页讲 DID 与 VC 的数据模型。钱包从签发方取凭证走 OpenID4VCI，验证方请求出示走 OpenID4VP。OAuth 2.0 的授权模式和令牌见 [OAuth 2.0 用授权模式签发和约束令牌](/docs/protocols/oauth2-deep-dive/)。

## 当前身份模型的根本缺陷

当前的"中心化 + 联邦"身份模型有三个根本问题：

1. **身份数据被平台控制**：用户的数据存在各个 IdP 上，用户没有真正的所有权。
2. **身份孤岛**：每个平台的用户身份独立存在，无法跨平台携带。
3. **隐私不足**：用户登录行为被 IdP 完全可见（IdP 知道你访问了哪些应用）。

去中心化身份（Decentralized Identity）试图从根本上改变这种模式。

## 去中心化身份的核心理念

```
传统模型：                     去中心化模型：
                                
  [IdP] 持有你的数据             你持有你的数据
    │                           │
    ├── [App1]                  ├── [App1]
    ├── [App2]        vs.       ├── [App2]
    └── [App3]                  └── [App3]
                                
IdP 是必需的中间人              没有必需的中间人
```

核心理念：
- **用户拥有并控制自己的身份数据**
- **无需依赖中心化的身份提供方**
- **选择性披露**：用户决定分享哪些信息
- **零知识证明**：可以在不泄露信息的情况下证明某件事

## DID（Decentralized Identifier，去中心化标识符）

DID 是 W3C 推荐标准（DID Core 1.0，2021 年成为 W3C Recommendation），是一种新型的全球唯一标识符，不由任何中心机构签发。

### DID 的格式

```
did:example:123456789abcdefghi
│   │       │
│   │       └── 方法特定标识符
│   └────────── DID 方法（指定了如何解析 DID）
└────────────── Scheme（固定为 did）
```

### DID 方法

不同的 DID 方法对应不同的底层技术：

| DID 方法 | 底层技术 | 特点 |
|---------|---------|------|
| did:ethr | 以太坊 | 成熟生态，但有 Gas 成本 |
| did:web | HTTPS | 使用现有 Web 基础设施 |
| did:key | 无 | 仅使用公钥，最简单 |
| did:ion | Bitcoin (Sidetree) | 微软主导，高性能 |
| did:indy | Hyperledger Indy | 专为身份设计 |
| did:plc | 无许可账本 | Bluesky 使用的 DID 方法 |

### DID Document

每个 DID 解析到一个 DID Document（JSON）：

```json
{
  "@context": "https://www.w3.org/ns/did/v1",
  "id": "did:example:123456789abcdefghi",
  "verificationMethod": [
    {
      "id": "did:example:123#keys-1",
      "type": "Ed25519VerificationKey2020",
      "controller": "did:example:123",
      "publicKeyMultibase": "zH3C2AVvLMv6gmMNam3uVAjZpfkcJCwDwnZn6z3wXmqPV"
    }
  ],
  "authentication": ["did:example:123#keys-1"],
  "service": [
    {
      "id": "did:example:123#vcs",
      "type": "VerifiableCredentialService",
      "serviceEndpoint": "https://example.com/vc/"
    }
  ]
}
```

## 可验证凭证（Verifiable Credentials, VC）

### 概念模型

VC 是物理世界凭证（护照、驾照、学位证）的数字等价物：

```
物理世界：                      数字世界：
                               
  [签发者]                        [签发者 DID]
   (政府)                          (政府 DID)
     │                    签署        │
  [驾照]           ←──────→    [可验证凭证]
     │                              │
  [持有者]                        [持有者 DID]
     │                              │
  [出示给酒吧]                    [出示给应用]
                                (ZKP 可选)
```

### VC 的结构

```json
{
  "@context": [
    "https://www.w3.org/2018/credentials/v1"
  ],
  "id": "http://example.com/credentials/3732",
  "type": ["VerifiableCredential", "UniversityDegreeCredential"],
  "issuer": "did:example:university",
  "issuanceDate": "2024-01-01T00:00:00Z",
  "credentialSubject": {
    "id": "did:example:student",
    "degree": {
      "type": "BachelorDegree",
      "name": "计算机科学学士学位"
    }
  },
  "proof": {
    "type": "Ed25519Signature2020",
    "created": "2024-01-01T00:00:00Z",
    "verificationMethod": "did:example:university#keys-1",
    "proofValue": "z5pGNgqhr..."
  }
}
```

### 可验证表达（Verifiable Presentation, VP）

持有者将多个 VC 打包成一个 VP 出示给验证者：

```json
{
  "@context": [
    "https://www.w3.org/2018/credentials/v1"
  ],
  "type": "VerifiablePresentation",
  "verifiableCredential": [
    // {大学学位 VC},
    // {身份证 VC}
  ],
  "proof": {
    // 持有者对 VP 的签名，证明他们确实是 VC 的合法持有者
  }
}
```

## 数据模型不管签发和出示怎么走网

[DID Core 1.0](https://www.w3.org/TR/did-1.0/) 的摘要写明，这份规范规定的是 DID 语法、数据模型、核心属性、序列化表示、DID 操作，以及把 DID 解析成资源的过程。钱包怎么向签发方取回凭证，不在这份规范里。

[VC Data Model 2.0](https://www.w3.org/TR/vc-data-model-2.0/) 的摘要写明，它描述可验证凭证的数据模型、防篡改方式，以及签发方、持有者、验证者三方生态。凭证长什么样、出示物长什么样，停在这份规范。验证方怎么在网上向钱包要出示，也不在这份规范里。

这两步由 OpenID 基金会的两份 Final 规范补上。本页只划边界，不列端点清单。

[OpenID for Verifiable Credential Issuance 1.0](https://openid.net/specs/openid-4-verifiable-credential-issuance-1_0.html)（2025-09-16 Final）的摘要是：“This specification defines an API for the issuance of Verifiable Credentials.” 引言写明：“This specification defines an OAuth-protected API for the issuance of Verifiable Credentials.” 凭证格式可以是 IETF SD-JWT VC、ISO mdoc、W3C VCDM 等。格式定义本身不在这份规范范围里；规范提供 Credential Format Profiles。

访问这套 API 用 OAuth 2.0 授权：“the Wallet uses OAuth 2.0 to obtain authorization to receive Verifiable Credentials.” 钱包在这里是 OAuth 2.0 Client，Credential Issuer 作为 Resource Server。流程包括 Authorization Code Flow 和 Pre-Authorized Code Flow。签发完成后，这份规范停住。出示不归它管。

[OpenID for Verifiable Presentations 1.0](https://openid.net/specs/openid-4-verifiable-presentations-1_0.html)（2025-07-09 Final）的摘要是：“This specification defines a protocol for requesting and presenting Credentials.” 引言：“This specification defines a mechanism on top of OAuth 2.0 for requesting and delivering Presentations of Credentials.”

验证方（Verifier）向钱包发 Authorization Request，请求里带 DCQL 查询；钱包返回 `vp_token`。Overview 写明结果是 Presentation，不是 Access Token：“the result of an OpenID4VP interaction is one or more Verifiable Presentations and/or Presentations instead of an Access Token.” 同设备和跨设备流程都有。规范同时写明 OpenID4VP 是框架，互操作需要 profiling。它可以和 SIOPv2 组合，也有 Digital Credentials API 附录。出示完成后停住。签发不归它管。

| 层 | 管什么 | 停在哪 |
| --- | --- | --- |
| DID Core / VC Data Model | 标识、凭证和出示的数据 | 不规定钱包如何取凭证、验证方如何要出示 |
| OpenID4VCI 1.0 | 钱包用 OAuth 2.0 向 Credential Issuer 取凭证 | 停在签发 |
| OpenID4VP 1.0 | 验证方向钱包请求出示，收回 VP Token | 停在出示 |

两份 OpenID 规范都不替代企业 IAM、SSO 或授权策略。员工登录、会话、角色和策略仍走现有身份提供方与授权模型。

## 关键特性

### 选择性披露（Selective Disclosure）

用户可以选择只披露凭证中的部分信息：

"我持有有效的驾照" → 只证明"持有驾照"这个事实，不暴露具体驾照号码、地址等信息。

选择性披露有两类主流技术路线：(1) 基于 ZKP 的签名方案——BBS+（对应 W3C BBS Cryptosuite / BBS-BLS 签名）和 CL 签名（Idemix/Hyperledger Indy 生态）；(2) 基于哈希披露的非 ZKP 方案——**SD-JWT**（IETF 标准化中，已被欧盟 EUDI Wallet 采纳为可验证凭证格式之一）。

### 可撤销

签发者可以撤销已签发的 VC（类似于驾照吊销）。撤销方式包括：

- **撤销列表（Revocation List）**：定期发布的二进制位图
- **Bitstring Status List**（曾名 StatusList2021）：基于压缩位图的高效撤销/状态机制，是 VC 2.0 推荐方式
- **累加器（Accumulator）**：零知识友好的撤销方式

### 过期与续期

VC 可以设置有效期，过期后需要签发者重新签发。

## 欧盟 eIDAS 2.0 与 EUDI Wallet

欧盟已通过 eIDAS 2.0 法规（[Regulation (EU) 2024/1183](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=OJ:L_202401183)，修订 Regulation (EU) No 910/2014）推动数字身份钱包（EUDI Wallet）。要求包括：

- 每个成员国提供数字身份钱包
- 钱包能存储和出示可验证凭证
- 公私部门都必须接受 EUDI Wallet
- 隐私和选择性披露是核心要求

EUDI Wallet 的 [Architecture and Reference Framework](https://eu-digital-identity-wallet.github.io/eudi-doc-architecture-and-reference-framework/latest/main/05-data-model-and-data-exchange-protocols/) 第 5.8 节写明，PID 和 attestation 的签发走 OpenID4VCI。第 5.7 节写明，远程出示走 OpenID4VP；近场出示另走 ISO/IEC 18013-5。OpenID4VP 本身是框架，ARF 要求用 HAIP 这类 profile 才能互操作。本页不把这两份协议写成中国落地路径。中国落地约束见 [中国落地要单独核对等保、信创和工作入口](/docs/advanced-topics/china-landing-constraints/)。

## 对 IDaaS 的影响

### 短期（3-5 年）

- IDaaS 平台逐步支持 DID/VC 作为"另一种认证方式"
- 大企业试点员工数字身份（取代工牌、权限卡）
- 教育和政府领域率先采用 VC

### 中期（5-10 年）

- IDaaS 从"身份数据的保管者"转型为"身份信任的协调者"
- 密码的使用大幅减少，VC 成为 Web 认证的主要方式
- 跨组织、跨国的身份互认大幅简化

### 长期（10 年+）

- 中心化的身份提供方不再是必需品
- 每个个体拥有完全自主的数字身份
- IDaaS 的形态可能从根本上改变

## 当前挑战

1. **用户体验**：管理私钥对普通用户来说仍然困难
2. **配套规范并不齐步**：DID Core 1.0（2021 Recommendation）、VC Data Model 1.1（2022）与 2.0（2024 Recommendation）已是正式推荐标准。OpenID4VCI 1.0 与 OpenID4VP 1.0 已是 Final。选择性披露、BBS、状态机制等配套规范仍在演进
3. **恢复机制**：设备丢失后如何安全地恢复身份？
4. **法规合规**：GDPR 的被遗忘权与区块链的不可篡改性之间的矛盾
5. **大规模采用**：从"早期采用者"到"主流"还有很长的路

## 实践建议

对于 IDaaS 实践者：
1. 关注 W3C CCG（Credentials Community Group）和 DIF（Decentralized Identity Foundation）的动态
2. 了解主流实现：Microsoft Entra Verified ID、Hyperledger Aries、Spruce
3. 在 B2B 和合规要求高的场景（如教育、医疗）优先试验 VC
4. 保持务实：DID/VC 是大趋势，但不急着在生产中大规模替换现有体系

## 小结

去中心化身份代表了身份管理的范式转变——从"平台拥有你的身份"到"你拥有你的身份"。虽然全面采用还需要时间，但 DID 和 VC 提供的隐私保护、数据自主权和跨域互操作性，正在逐步成为 IDaaS 必须正视的未来方向。关注标准进展、参与社区讨论、适时进行 POC 验证，是务实的前进方式。

> 去中心化身份与「身份即控制平面」的理念相呼应——无论身份载体如何演进，它都是零信任架构的基石。相关内容见[零信任](/docs/advanced-topics/zero-trust-identity/)。

## 本页停在哪

本页停在 DID、VC 的数据模型，以及 OpenID4VCI 签发、OpenID4VP 出示各停在哪。下一页读 [零信任 IAM 架构](/docs/advanced-topics/zero-trust-identity/)。
