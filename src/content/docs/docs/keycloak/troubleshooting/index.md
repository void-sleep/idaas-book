---
title: "Keycloak 常见问题排查"
description: "按症状检索 Keycloak 生产故障：HTTPS required、重定向循环、会话超时、单点登出、PgBouncer、oauth2-proxy 报错、Liquibase 与导入导出。"
date: 2024-04-01T00:00:00+08:00
sidebar:
  order: 16
---


本页是 Keycloak 生产故障的症状索引。先在「快速索引」里对上症状，再进对应博客。各故障的复现、配置和修复步骤在博客里，不在本页展开。

## 快速索引

| 症状 | 关键词 | 解决方案 |
|------|--------|----------|
| 登录后报 `HTTPS required` / `Invalid parameter: redirect_uri` | HTTPS、反向代理、proxy | [Keycloak HTTPS Required 错误与反向代理排错指南](/blog/keycloak-https-required/) |
| 启动卡在 Liquibase / 数据库初始化失败 | Liquibase、MySQL Group Replication、锁 | [Keycloak Liquibase 与 MySQL 组复制冲突排查与解决](/blog/keycloak-liquibase-mysql-group-replication/) |
| K8s 环境导入导出 Realm 迁移失败 | 导入导出、Helm、Operator | [Keycloak Kubernetes 导入导出与数据迁移实战](/blog/keycloak-export-import-on-k8s/) |
| 登录后无限重定向 / 401 Unauthorized | ERR_TOO_MANY_REDIRECTS、Cookie、SameSite | [IAM 网关 Keycloak 重定向循环与 401 排错](/blog/keycloak-redirect-loop-troubleshooting/) |
| SSO Session Idle 已改，用户仍很快被要求重新登录；Refresh Token 突然返回 `invalid_token` | SSO Session Idle/Max、Client Session、26.5 超时校验 | [IAM 会话超时排错：Keycloak SSO/Client Session 约束](/blog/keycloak-session-timeouts/) |
| 应用 A 退出后应用 B 仍登录；停在 “You are logged out”；`/oauth2/sign_out` 后再次免登 | RP-Initiated Logout、Back-Channel、`post_logout_redirect_uri` | [IAM 单点登出排错：Keycloak 登出不彻底的原因与修复](/blog/keycloak-single-logout/) |
| 接 PgBouncer 后提交失败，日志出现 `prepared statement "S_1" does not exist` | PgBouncer、`prepareThreshold`、`KC_DB_URL_PROPERTIES` | [Keycloak + PgBouncer 排错：prepared statement does not exist 与通过环境变量配 JDBC URL 参数](/blog/keycloak-pgbouncer-prepared-statement/) |
| oauth2-proxy 报 `csrf cookie not found`、`expected audience` 或 Nginx 401 | CSRF Cookie、audience、redirect loop | [IAM 网关 oauth2-proxy 常见错误排错](/blog/oauth2-proxy-common-errors/) |

## 通用排查思路

1. **看日志**：`kc.sh start --log-level=DEBUG` 或容器 `kubectl logs`，优先找 `ERROR`/`WARN` 与异常栈。
2. **分层定位**：浏览器（302/redirect_uri）→ 反代（X-Forwarded-* 头）→ Keycloak（Realm/Client 配置）→ 数据库（连接/锁/迁移）。
3. **复现**：用 `curl -v` 复现 OIDC 授权请求，观察 `Location` 头与参数。
4. **核对版本**：Keycloak 大版本间（WildFly → Quarkus）配置项与默认路径变化大，先确认版本。

## 常见根因分类

- **反向代理头缺失或未清洗**：`X-Forwarded-Proto`/`Host` 未透传，或代理追加了客户端伪造值，导致 Keycloak 生成 `http://` 回调、错误域名或错误审计来源。现代 Keycloak 按版本配置 `KC_PROXY_HEADERS`，并限制可信代理；具体检查见 [IAM 网关 Keycloak 重定向循环与 401 排错](/blog/keycloak-redirect-loop-troubleshooting/)。
- **数据库迁移锁**：Liquibase 在多节点同时启动或 MySQL Group Replication 下加锁失败。需串行启动或调整锁表配置。
- **Realm 导入格式/路径**：Helm/Operator 导入期望 `keycloakConfig` 或 volume 挂载路径，与命令行 `--import` 行为不同。
- **Client redirect_uri 不匹配**：精确匹配，避免通配；回调路径区分大小写与尾部斜杠。
- **会话超时字段互相夹住**：Client Session Max 不能大于 SSO Session Max；Refresh Token 的实际有效期受外层会话上限约束。见 [IAM 会话超时排错](/blog/keycloak-session-timeouts/)。
- **登出未通知到客户端**：未配 Back-Channel Logout URL 的客户端不会收到登出；oauth2-proxy 的 `/oauth2/sign_out` 只清自身 Cookie。见 [IAM 单点登出排错](/blog/keycloak-single-logout/)。
- **PgBouncer 事务池与 pgjdbc prepared statement**：事务级复用后，服务端 prepared statement 会丢失。见 [Keycloak + PgBouncer 排错](/blog/keycloak-pgbouncer-prepared-statement/)。
- **缓存不一致**：集群 `loginFailures`/`users` 缓存栈配置不当，导致暴力检测或用户更新跨节点不生效。

本页停在症状到文章的索引，不写各故障的配置步骤。按上表进入对应博客。会话分层见 [IAM 会话管理与 Token 生命周期](/docs/advanced-topics/iam-session-management/)；刷新后跳到另一节点又掉登录、或日志出现 `SuspectException` / `JGRP000006`，见 [Keycloak 集群缓存深度调优与排错指南](/docs/solution-blogs/keycloak-cluster-cache-tuning/)。

## 本页停在哪

本页只按症状索引故障，不展开各故障的复现与修复。下一页读 [Keycloak HTTPS Required 错误与反向代理排错指南](/blog/keycloak-https-required/)。
