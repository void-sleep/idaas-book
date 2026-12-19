---
title: "Keycloak 排障先分清症状再进对应博客"
description: "先用 issuer、redirect_uri 和登录错误把 Keycloak 故障分层，再按症状进入对应博客。本页不写各故障的修复步骤，只避免一上来就改错地方。"
date: 2024-04-01T00:00:00+08:00
lastmod: 2026-12-19T00:00:00+08:00
sidebar:
  order: 16
---

排障先确认 Keycloak 这个 Realm 还活着，再看失败停在浏览器、反代、客户端配置还是数据库。症状对上后再进博客。本页不搬那些博客里的修复步骤。

下面两条本地检查在 Keycloak 26.8.3、`start-dev` 上跑过，日期 2026-12-19。生产地址把 `localhost:8080` 换成你的主机名。

## 先做这两次请求

```bash
curl -s -o /tmp/issuer.json -w '%{http_code}\n' \
  http://localhost:8080/realms/myrealm/.well-known/openid-configuration
python3 -c 'import json; print(json.load(open("/tmp/issuer.json")).get("issuer"))'

curl -s -o /tmp/missing.json -w '%{http_code}\n' \
  http://localhost:8080/realms/nosuch/.well-known/openid-configuration
cat /tmp/missing.json
```

业务 Realm 正常时，第一条返回 200，`issuer` 是 `http://localhost:8080/realms/myrealm`。第二条用来对照：HTTP 404，正文是 `{"error":"Realm does not exist"}`。第一条如果也是这个错，先核对 Realm 名，不要去改客户端。

进程没起来时，`curl` 会连不上。先看日志里有没有 `started in`。入门核对见 [Keycloak 入门先跑通 start-dev 和管理控制台](/docs/keycloak/getting-started/)。

再故意用一个没登记的回调打授权端点：

```bash
curl -s 'http://localhost:8080/realms/myrealm/protocol/openid-connect/auth?client_id=myclient&redirect_uri=https%3A%2F%2Fevil.example%2Fcb&response_type=code&scope=openid'
```

客户端存在、但 redirect URI 不在白名单时，HTTP 400，页面上是 `Invalid parameter: redirect_uri`。如果这里已经是这个错，问题在客户端回调，不在密码或会话超时。

本地用 HTTP 打开 `localhost` 的登录页，默认 `Require SSL` 为 `external requests`，通常不会出现 `HTTPS required`。生产或反代之后才看到这句，进 [Keycloak HTTPS Required 错误与反向代理排错指南](/blog/keycloak-https-required/)。

## 按症状进博客

| 症状 | 先排除 | 再读 |
|------|--------|------|
| 登录页报 `HTTPS required`，或授权请求报 `Invalid parameter: redirect_uri` | Realm 是否存在；回调是否登记 | [Keycloak HTTPS Required 错误与反向代理排错指南](/blog/keycloak-https-required/) |
| 登录成功后在 Keycloak 和应用之间反复跳，或浏览器报 `ERR_TOO_MANY_REDIRECTS` / 401 | 用户名密码是否正确；这不是 HTTPS required 那一页 | [IAM 网关 Keycloak 重定向循环与 401 排错](/blog/keycloak-redirect-loop-troubleshooting/) |
| SSO Session Idle 已改，用户仍很快要重新登录；Refresh Token 突然 `invalid_token` | 不要先改暴力破解锁定 | [IAM 会话超时排错：Keycloak SSO/Client Session 约束](/blog/keycloak-session-timeouts/) |
| 应用 A 退出后应用 B 仍登录；停在 “You are logged out”；`/oauth2/sign_out` 后又免登 | 这不是会话 Idle 配短了 | [IAM 单点登出排错：Keycloak 登出不彻底的原因与修复](/blog/keycloak-single-logout/) |
| 启动卡在 Liquibase，数据库初始化失败 | 进程根本没在听 8080 | [Keycloak Liquibase 与 MySQL 组复制冲突排查与解决](/blog/keycloak-liquibase-mysql-group-replication/) |
| Kubernetes 上导入导出 Realm 失败 | 本地 `kc.sh export` 能成功、集群挂载路径不对 | [Keycloak Kubernetes 导入导出与数据迁移实战](/blog/keycloak-export-import-on-k8s/) |
| 接 PgBouncer 后出现 `prepared statement "S_1" does not exist` | 这不是 Realm 导入问题 | [Keycloak + PgBouncer 排错：prepared statement does not exist 与通过环境变量配 JDBC URL 参数](/blog/keycloak-pgbouncer-prepared-statement/) |
| oauth2-proxy 报 `csrf cookie not found`、`expected audience`，或 Nginx 401 | Keycloak 登录页本身能打开 | [IAM 网关 oauth2-proxy 常见错误排错](/blog/oauth2-proxy-common-errors/) |

正确密码却提示 `Invalid username or password.`，先查是不是暴力破解锁定，见 [Keycloak 锁定后仍提示用户名或密码错误](/docs/keycloak/security-features/brute-force-detection/)。刷新后跳到另一节点又掉登录，或日志出现 `SuspectException` / `JGRP000006`，见 [Keycloak 集群缓存深度调优与排错指南](/docs/solution-blogs/keycloak-cluster-cache-tuning/)。

## 不要先做的事

- 不要因为登录失败就先关 `Require SSL`。本地私有地址本来就可以走 HTTP。
- 不要把会话超时、单点登出和 redirect URI 配错当成同一件事。Idle 改了没效果，先看超时博客；退出后另一个应用还在，先看登出博客。
- 不要在本页找各故障的完整配置。博客才写复现和修复。

会话三层怎么夹住 Token，见 [IAM 会话管理与 Token 生命周期](/docs/advanced-topics/iam-session-management/)。

## 本页停在哪

本页停在两次连通检查、redirect URI 对照，以及按症状选博客。下一页读 [Keycloak HTTPS Required 错误与反向代理排错指南](/blog/keycloak-https-required/)。
