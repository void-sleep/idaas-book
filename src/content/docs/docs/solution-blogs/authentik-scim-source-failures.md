---
title: "Authentik 接收 SCIM 用户时，先核对 token、冲突和停用"
description: "用 Authentik 2026.11.1 建 SCIM Source，创建、过滤、停用和删除用户，并记录缺 token、错误 token、缺 userName、重复用户和未设 Base URL 的失败与回滚。"
date: 2026-12-20T00:00:00+08:00
lastmod: 2026-12-20T00:00:00+08:00
sidebar:
  order: 90
---

Authentik 的 SCIM Source 让别的系统把用户和组推进 Authentik。客户端拿 Source 的 Bearer token 去打 `/source/scim/<slug>/v2`。创建成功只说明 Authentik 收下了这条 SCIM 资源。停用要看 `active`，删除会去掉 Authentik 里的用户对象。token 不对、`userName` 缺失、用户已存在时，请求会失败。SCIM Source 和 SCIM Provider 是两个方向：前者收用户，后者把用户供应到下游。见 [SCIM source](https://docs.goauthentik.io/users-sources/sources/protocols/scim/) 和 [SCIM Provider](https://docs.goauthentik.io/docs/add-secure-apps/providers/scim/)。

写作环境里跑过一次最小路径：Docker 24.0.6、Compose v2.23.0、`ghcr.io/goauthentik/server:2026.11.1`、`postgres:16-alpine`。`GET /api/v3/admin/version/` 返回 `version_current` 为 `2026.11.1`。Authentik 定位见 [Authentik 用 Flow 编排认证，本身不是反代网关](/docs/implementation/authentik-deep-dive/)。OIDC 登录笔记见 [Authentik 签发 OIDC 身份后，应用仍要核对回调与声明](/docs/solution-blogs/authentik-oidc-login/)。协议字段见 [SCIM 2.0 是跨域身份同步标准](/docs/protocols/scim-protocol/)。Keycloak 侧的供应笔记见 [SCIM 实战写供应配置与失败路径](/docs/solution-blogs/iam-scim-provisioning-guide/)。

SCIM Source 的 token 能管理这个 Source 下的用户和组。官方把它写成高信任的供应凭据。不要把 token 写进仓库或日志。

## 场景

你有一台 Authentik，上游人事或目录系统要用 SCIM 把账号推进来。先在本机确认：带对 token 能创建用户，过滤能找回这个用户，把 `active` 改成 `false` 后 Authentik 里该用户也停用。再故意走错，看失败响应。

跑完这条路径，你应该能看到：

1. `POST /Users` 返回 `201`，`userName` 是 `demo-user`。
2. `filter=userName eq "demo-user"` 能找回这个用户。
3. `PATCH` 把 `active` 设为 `false` 后，管理 API 里该用户 `is_active` 也是 `false`。
4. `DELETE` 返回 `204`，再 `GET` 得到 `404`，管理 API 里这个用户也不在了。

## 适用 / 不适用

| 适用 | 不适用 |
|------|--------|
| 上游系统要把用户推进 Authentik | 要把 Authentik 的用户推到下游应用 |
| 要一条可回滚的本机 SCIM 演示 | 要写 SCIM Provider、OAuth 供应认证或企业功能 |
| 要分清创建、停用、删除和认证失败 | 已经在用 Keycloak SCIM，只缺 Keycloak 那篇笔记 |

下游供应看 SCIM Provider 文档。Keycloak 供应看上面的 SCIM 实战页。

## 最小配置

官方 Compose 和启动方式见 Authentik OIDC 笔记。本次额外做了两件事：把镜像钉在 `2026.11.1`，并设置 `AUTHENTIK_WEB__BASE_URL=http://localhost:9000`。

第一次启动时没有设这个变量，服务一度可用，随后 worker 起不来。日志是 `ImproperlyConfigured: No base URL is configured. Set AUTHENTIK_WEB__BASE_URL to the URL under which authentik is reachable`。健康检查随后变成连接被重置。补上 Base URL 并重建 server / worker 后，`/-/health/ready/` 回到 `200`。

密码、`AUTHENTIK_SECRET_KEY` 和 bootstrap token 在运行时生成。

```bash
# 在已启动的 Authentik 上，用 bootstrap token 建 SCIM Source
curl -sS -X POST http://127.0.0.1:9000/api/v3/sources/scim/ \
  -H "Authorization: Bearer ${AUTHENTIK_BOOTSTRAP_TOKEN}" \
  -H 'Content-Type: application/json' \
  -d '{"name":"demo-scim","slug":"demo-scim","enabled":true}'
```

本次返回 `201`。响应里的 `root_url` 是 `http://127.0.0.1:9000/source/scim/demo-scim/v2`。`token_obj.identifier` 是这个 Source 的服务账号 token 标识。再用管理 API 取出 token 值：

```bash
curl -sS -H "Authorization: Bearer ${AUTHENTIK_BOOTSTRAP_TOKEN}" \
  "http://127.0.0.1:9000/api/v3/core/tokens/<token identifier>/view_key/"
```

后面把这个值记成 `$SCIM_TOKEN`。不要打印它。

带 token 读能力文档：

```bash
curl -sS -H "Authorization: Bearer ${SCIM_TOKEN}" \
  http://127.0.0.1:9000/source/scim/demo-scim/v2/ServiceProviderConfig
```

本次 `patch.supported` 为 `true`，`filter.supported` 为 `true`，`filter.maxResults` 为 `20`，`bulk.supported` 为 `false`，`changePassword.supported` 为 `false`。认证方案是 `oauthbearertoken`。

## 验证

```bash
curl -sS -X POST http://127.0.0.1:9000/source/scim/demo-scim/v2/Users \
  -H "Authorization: Bearer ${SCIM_TOKEN}" \
  -H 'Content-Type: application/scim+json' \
  -d '{
    "schemas":["urn:ietf:params:scim:schemas:core:2.0:User"],
    "userName":"demo-user",
    "name":{"givenName":"Demo","familyName":"User"},
    "emails":[{"value":"demo-user@example.com","primary":true}],
    "active":true
  }'
```

本次返回 `201`，正文带 `id`、`userName: demo-user`、`active: true`。把 `Content-Type` 换成 `application/json` 再创建 `json-user`，本次也是 `201`。

```bash
curl -sS -H "Authorization: Bearer ${SCIM_TOKEN}" \
  'http://127.0.0.1:9000/source/scim/demo-scim/v2/Users?filter=userName%20eq%20%22demo-user%22'
```

本次 `totalResults` 为 `1`。

```bash
curl -sS -X PATCH "http://127.0.0.1:9000/source/scim/demo-scim/v2/Users/<id>" \
  -H "Authorization: Bearer ${SCIM_TOKEN}" \
  -H 'Content-Type: application/scim+json' \
  -d '{"schemas":["urn:ietf:params:scim:api:messages:2.0:PatchOp"],"Operations":[{"op":"replace","path":"active","value":false}]}'
```

本次返回 `200`，`active` 为 `false`。管理 API `GET /api/v3/core/users/?username=demo-user` 里，该用户 `is_active` 为 `false`，`path` 为 `goauthentik.io/sources/demo-scim`。

`DELETE` 同一用户本次返回 `204`。再 `GET` 得到 `404`，`detail` 是 `User not found.`。管理 API 按用户名搜索，`count` 为 `0`。官方写明：SCIM DELETE 会去掉底层 Authentik 用户，不只是去掉 Source 链接。本次结果与这句话一致。

`POST /Groups` 创建 `displayName: app-users`，本次返回 `201`。

SCIM 创建成功只说明 Authentik 目录里有了这个用户。这个人怎么登录、能进哪些应用，还要 Authentik 的 Flow、Policy 和应用绑定来判。

## 常见错误表

| 症状 | 根因 | 处理 |
|------|------|------|
| worker 起不来，日志 `No base URL is configured. Set AUTHENTIK_WEB__BASE_URL` | 这版 Authentik 要求配置对外 Base URL。本次第一次没设，随后健康检查连接被重置 | 把 `AUTHENTIK_WEB__BASE_URL` 设成客户端实际访问的地址，再重建 server 和 worker |
| `GET /ServiceProviderConfig` 或 `/Users` 不带 token，返回 `403`，`Authentication credentials were not provided.` | SCIM Source 要 Bearer token | 带上该 Source 的 token |
| 带了错误 token，本次仍是 `403`，正文同样是 `Authentication credentials were not provided.` | 错误 token 和缺失 token 这次返回了同一句话 | 不要靠这句区分“没带”和“带错”。先在管理界面核对该 Source 的 token |
| 请求 `/source/scim/no-such/v2/Users`，本次也是 `403`，同一句认证失败 | slug 不存在时，这次没有先返回 404 | slug 必须和 Source 的 `root_url` 一致 |
| `POST /Users` 不带 `userName`，返回 `400`，正文 `["Invalid user"]` | 用户资源缺少必填的 `userName` | 每条用户都带 `userName` |
| 再次创建同一个 `userName`，返回 `409`，`scimType` 为 `uniqueness`，`detail` 却是 `Group with ID exists already.` | 用户已存在。本次冲突响应的 `detail` 写成了 Group | 先按 `userName` 过滤，再决定更新还是换名。不要只看这句 `detail` 判断冲突对象是组 |
| `GET` 已删除用户返回 `404`，`User not found.` | 用户已经删掉 | 需要保留账号时用 `PATCH active=false`，不要先 DELETE |

官方还写了两条默认行为，本页没有逐条打穿：用户按整个租户的 `userName` 关联，不只关联本 Source 已有用户；组按 `displayName` 关联，可能碰到默认的 `authentik Admins`。上线前按官方 Trust model 收紧网络和 token。

## 回滚

```bash
# 1. 用 SCIM token 删掉演示用户和组，或在管理界面删除
# 2. 删除 SCIM Source
#    DELETE /api/v3/sources/scim/demo-scim/
# 3. 停掉 Compose 并丢掉数据卷
docker compose down -v
# 4. 丢掉本地 .env 和 token 文件
```

上游系统停止向这个 `root_url` 推送，并作废旧 token。确认 Authentik 里不再出现演示用的 `demo-user`。演示用的 `localhost`、bootstrap token 和 SCIM token 不要带进生产。

下一步：协议字段回到 SCIM 章。Keycloak 供应看 SCIM 实战页。Authentik 登录看 OIDC 笔记。
