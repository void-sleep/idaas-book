---
title: "ZTNA 换的是接入路径，不是零信任本身"
description: "VPN 和 ZTNA 都是主体到达资源的接入方式。用 ZTNA 替换 VPN 只改接入路径，并不因此实现零信任。零信任仍要身份、设备信号、策略组件和持续评估。"
date: 2026-12-20T00:00:00+08:00
sidebar:
  order: 64
---

虚拟专用网（virtual private network，VPN）和零信任网络访问（Zero Trust Network Access，ZTNA）回答的是同一类问题：主体怎么到达资源。把 VPN 换成 ZTNA，改的是接入路径。零信任架构还要身份、设备信号、策略引擎 / 策略管理器 / 策略执行点（PE / PA / PEP）和持续评估。取消 VPN 可以是落地结果，它本身不是零信任的定义。

零信任架构以及 PE、PA、PEP 各停在哪，见 [零信任 IAM 架构 — 身份驱动的持续安全验证体系](/docs/advanced-topics/zero-trust-identity/)。按当前信号决定放行、拦截或加验，见 [IAM 条件访问与自适应认证策略设计 — 从策略模型到落地实践](/docs/advanced-topics/iam-conditional-access/)。设备信号从哪来，见 [设备身份与设备信任核对设备，不是人的登录](/docs/core-capabilities/device-trust/)。入口网关干什么、不干什么，见 [Pomerium 把认证授权做进反向代理，本身不是 IdP](/docs/implementation/pomerium-deep-dive/) 和 [oauth2-proxy 在应用前拦登录，本身不是 IdP](/docs/implementation/oauth2-proxy-deep-dive/)。本页不写 VPN 部署，也不写产品手册。

## VPN 和 ZTNA 都是接入方式

NIST SP 800-215（2022 年 11 月）把 VPN 写成传统网络接入手段：“A VPN allows organizations to extend perimeter-based security across a public network.” 远程用户的 VPN 连接终止在企业网边缘的 VPN 集中器上。见 [NIST SP 800-215](https://doi.org/10.6028/NIST.SP.800-215)。

同一出版物第 5 节写明：实现零信任目标的蓝图是零信任架构（zero trust architecture，ZTA），“the consequent paradigm for network communication flows is Zero Trust Network Access (ZTNA)”。摘要把 ZTNA 写成把若干网络配置整合起来的安全框架。第 5 节把客户端或浏览器、控制器、网关写成 ZTA 的三个构件：客户端或浏览器是入口；控制器是策略决策点（policy decision point，PDP），按策略、条件和权限评估访问请求；网关是策略执行点（policy enforcement point，PEP），控制流向受保护资源的访问。微隔离和软件定义边界（software-defined perimeter，SDP）是实现 ZTNA 的两种既有网络配置。

NIST 在这里用的是 PDP/PEP。零信任架构章按 SP 800-207 用 PE/PA/PEP。两套名字不要混用。构件怎么落到身份提供方（Identity Provider，IdP）、网关和应用，见零信任页。本页只用这段判断：ZTNA 描述的是网络通信怎么到达资源。

## 把人送进内网的 VPN 还不是 ZTNA

VPN 把用户接到企业网络上。SP 800-215 写明，这类接入延伸的是基于边界的安全。人进了隧道，后续访问仍可能按“已经在内网”来放行。

NIST SP 800-207 的前提是：“Zero trust assumes there is no implicit trust granted to assets or user accounts based solely on their physical or network location (i.e., local area networks versus the internet).” 第 2.1 节第二条写明：“Network location alone does not imply trust.” 见 [NIST SP 800-207](https://doi.org/10.6028/NIST.SP.800-207)。

VPN 连上了，只说明这条隧道通了。主体是谁、设备是否可信、这次请求能不能碰这个资源，仍要另核。把人放进内网的 VPN，不是 ZTNA。

## 换成 ZTNA，改的是路径

用 ZTNA 替换 VPN，主体不再先进入整张内网，再去找应用。请求按具体资源到达，网关按策略放行或拒绝。路径变了。

路径变了，零信任还没有因此落地。SP 800-215 把零信任写成一组安全原语，把 ZTA 写成用这些原则规划基础设施和流程的蓝图，把 ZTNA 写成随之而来的网络通信范式。ZTNA 可以是 ZTA 在网络侧的一种落地形态。接入换成了 ZTNA，仍要核对身份、设备、策略组件和持续评估有没有接上。

Google 的 BeyondCorp 是把企业应用从特权内网搬到互联网上的做法。Rory Ward 与 Betsy Beyer 在 2014 年 12 月的 *;login:* 文章里写明：员工可以从任意网络工作，“without the need for a traditional VPN connection into the privileged network”。访问取决于设备和用户凭证，不管用户在企业办公网、家庭网络，还是酒店或咖啡店。见 [BeyondCorp: A New Approach to Enterprise Security](https://www.usenix.org/publications/login/dec14/ward)。零信任页已经写过这次迁移：先让应用经过执行点，再收缩 VPN。本页只用它说明：取消传统 VPN 是接入方式变化的结果。

## 按应用核对身份的网关，仍不是 IdP

按应用核对身份的网关，可以成为 ZTNA 路径上的执行点。SP 800-215 把网关写成 PEP。NIST SP 800-207 也把资源前的网关写成 PEP 的一种形态。请求先到网关，网关决定这次访问能不能进这个资源。

网关自己不是 IdP。用户在哪登录、密码和多因素怎么管，仍在你接上的 IdP。Pomerium 和 oauth2-proxy 的定位页写过同一边界。网关放行，也不等于整套零信任架构已经齐了：控制器怎么决策、设备信号从哪来、会话中途要不要再评估，都不由网关单独完成。

## 零信任还要这些页已经写过的东西

接入路径改完之后，下面这些仍要单独成立。本页只给入口，不重讲。

身份：人怎么登录、令牌怎么签发，仍在 IdP。Keycloak 签发令牌，所以它不是 PEP。见零信任页。

设备信号：人登录成功，所用设备仍要单独核对。见设备信任页。

PE / PA / PEP：谁做决定、谁开闭路径、谁在请求上执行，见零信任页。

持续评估：登录成功不是后续请求的通行证。按当前信号放行、拦截或加验，见条件访问页。

缺这些输入时，把 VPN 换成另一条接入，只是换了一条路。

## 这些边界不在本页

设备清单、移动设备管理（mobile device management，MDM）和设备状态从哪来，见设备信任页。本页不写 MDM 部署。

服务间双向 TLS（mTLS）和工作负载身份，本页不写。

RFC 9470 的认证不足挑战、`acr` 和 `max_age`，本页不写。

服务网格和 SPIRE 的可复现笔记，本页不写。

## 一次能判断的接入边界

1. 主体到达的是整张网络，还是某一个资源
2. 放行依据是“已经进了内网”，还是这次请求上的身份、设备和策略
3. 网关是不是还在向 IdP 要身份，而不是自己当 IdP
4. 取消 VPN 之后，PE / PA / PEP、设备信号和持续评估有没有接上

缺第 1 项，就会把“连上了 VPN”当成 ZTNA。缺第 4 项，就会把换接入方式当成已经实现零信任。

## 本页停在哪

本页写 VPN 和 ZTNA 都是接入方式，以及替换接入并不等于实现零信任。下一页读 [零信任 IAM 架构 — 身份驱动的持续安全验证体系](/docs/advanced-topics/zero-trust-identity/)。
