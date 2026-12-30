---
title: "Kubernetes 生产部署：以 Keycloak 为例"
description: "在 Kubernetes 上部署自建 Keycloak：Operator CR 用 v2beta1，社区 Helm 先核 appVersion，并写外部数据库、反向代理和健康检查。"
date: 2024-04-06T00:00:00+08:00
lastmod: 2026-12-30T00:00:00+08:00
sidebar:
  order: 46
---

在 Kubernetes 上部署自己值守的 Keycloak，要跟官方稳定版就用 Operator，并把 Keycloak CR 写成 `k8s.keycloak.org/v2beta1`。26.8.4 的 CRD 仍接收 `v2alpha1`，但已标记弃用，提示迁移到 `v2beta1`。

## 部署方式选择

部署自己值守的 Keycloak，可以走官方 Operator、社区 Helm chart，或自己维护 YAML。自己部署并升级的 Keycloak 是自建 IAM。交付边界见 [什么是 IDaaS](/docs/fundamentals/what-is-idaas/)。

| 方式 | 适用 | 你要自己核对的事 |
|-----|------|------|
| Keycloak Operator | 要跟官方发行版和 CRD | 先装 CRD 和 Operator；数据库仍要自己准备 |
| 社区 Helm chart | 团队已经用 Helm 交付 | chart 里的 Keycloak 版本可能落后官方稳定版 |
| 手写 YAML | Operator 和现有 chart 都不适用 | 升级、探针和回滚都要自己写 |

要跟当前 Keycloak 稳定版，用 Operator，并把镜像、CRD 和 Operator 固定到同一版本。团队已经用 Helm 时可以继续用社区 chart，但安装前先核对该 chart 的 `appVersion`。不要用 Operator 和 Helm 同时管同一个 Keycloak 实例。

### 生产部署快速决策表

| 问题 | 推荐做法 | 风险提示 |
|-----|---------|---------|
| Operator 还是 Helm？ | 要跟官方稳定版时用 Operator。已有 Helm 平台可以用社区 chart，但先核对 `appVersion` | 不要同时用 Operator 和 Helm 管理同一个 Keycloak 实例。官方另有 experimental 的 Operator Helm chart，装的是 Operator，不是 Keycloak 服务器 |
| 数据库放哪里？ | 使用外部 PostgreSQL 或云数据库，独立备份与监控 | Operator 不创建、也不维护生产数据库。数据库若跟无状态发布包一起删掉，恢复时没有独立备份点 |
| TLS 在哪里终结？ | 通常在 Ingress/LB 终结 TLS，Keycloak 只解析可信代理头 | `proxy.headers: xforwarded` 只信任受控代理。不要把 management 端口暴露到公网 |
| 版本如何选择？ | Keycloak 镜像、Operator 资源和 CRD 使用同一稳定版本，并先在预发环境演练升级 | 跳版本升级前先读 release notes 和迁移指南，准备数据库备份与回滚窗口。新写的 Keycloak CR 用 `v2beta1` |

## 使用 Keycloak Operator

> 版本提示：2026-12-21 发布的 26.8.4 修了重定向 URI 域名允许列表绕过（CVE-2026-118425）、部分登录入口未强制 PKCE（CVE-2026-125652），以及用户停用后完成 consent 仍可能签发令牌（CVE-2026-133220）。完整列表见 [26.8.4 发布说明](https://www.keycloak.org/2026/12/keycloak-2684-released)。下面示例固定 26.8.4。上线前仍以 [keycloak.org/downloads](https://www.keycloak.org/downloads) 和 [Keycloak Releases](https://github.com/keycloak/keycloak/releases) 的当前稳定版为准，并把 `keycloak-k8s-resources`、CRD 和 Keycloak 镜像固定到同一版本。Operator 安装见 [Operator 安装文档](https://www.keycloak.org/operator/installation)。

### 安装 Operator

官方现在用 kustomize 安装 Operator，不再提供旧的单文件 `keycloak-operator.yml` 地址。见 Operator 安装文档。

```bash
# 安装 Operator（示例使用 26.8.4；生产环境先确认版本与 Operator/CRD 兼容）
kubectl create namespace keycloak
kubectl apply -k 'github.com/keycloak/keycloak-k8s-resources/kubernetes?ref=26.8.4'
# 官方推荐在 Kubernetes 环境优先通过 Operator Lifecycle Manager（OLM）安装；裸 Kubernetes 也可按上面的 kubectl 方式安装。
```

安装后至少确认 CRD、Operator Pod 和版本：

```bash
kubectl get crd | grep k8s.keycloak.org
kubectl -n keycloak rollout status deploy/keycloak-operator
kubectl -n keycloak logs deploy/keycloak-operator --tail=50
```

### 部署 Keycloak

下面示例按 26.8.4 的 CRD 写。`v2beta1` 是当前存储版本；`v2alpha1` 仍能提交，但 CRD 已标记弃用。

```yaml
apiVersion: k8s.keycloak.org/v2beta1
kind: Keycloak
metadata:
  name: production-keycloak
  namespace: keycloak
  labels:
    app: keycloak
spec:
  instances: 3
  image: quay.io/keycloak/keycloak:26.8.4   # 示例版本；上线前复核当前稳定版
  hostname:
    hostname: auth.example.com
  http:
    httpEnabled: true        # Ingress/LB 终结 TLS 后以明文转发到 Keycloak
  ingress:
    enabled: false  # 使用独立的 Ingress 配置（在 Ingress 层终结 TLS）
  db:
    vendor: postgres
    host: postgres-postgresql.keycloak-db.svc.cluster.local
    port: 5432
    database: keycloak
    usernameSecret:
      name: keycloak-db-secret
      key: username
    passwordSecret:
      name: keycloak-db-secret
      key: password
  proxy:
    headers: xforwarded  # 信任外部 Ingress/LB 转发的 X-Forwarded-* 头
  cache:
    configMapFile:
      name: keycloak-cache-config
      key: cache-ispn.xml
  features:
    enabled:
      - authorization
      - token-exchange
      - admin-fine-grained-authz
  additionalOptions:
    - name: log-level
      value: INFO
    - name: metrics-enabled
      value: "true"
    - name: health-enabled
      value: "true"   # 启用 /health/* 端点（见「健康检查」）
```

> 拓扑说明：上面采用「Ingress/LB 终结 TLS → 明文转发到 Keycloak」的常见部署，故 `httpEnabled: true` + `proxy.headers: xforwarded`；若改为「Keycloak 自身终结 TLS」，则 `httpEnabled: false` + `http.tlsSecret` 指定证书，通常不再需要 `proxy.headers`（除非前面还有一层 LB 转发头）。两种拓扑二选一，不要混用。Keycloak 官方反向代理文档还强调：只代理 8443（或启用 HTTP 后的 8080）业务端口，不要把 9000 management 端口暴露给外部调用者，健康检查和 metrics 应在集群内采集。

### 数据库配置

生产环境必须使用外部数据库：

```yaml
# 使用 Bitnami PostgreSQL HA 或 Cloud SQL
apiVersion: apps/v1
kind: Secret
metadata:
  name: keycloak-db-secret
  namespace: keycloak
stringData:
  username: keycloak
  password: <strong-random-password>
```

## 使用 Helm Chart

Bitnami chart 是社区打包，不是 Keycloak 官方发行渠道。2026-12-28 核对时，`bitnami/keycloak` chart 25.2.0 的 `appVersion` 是 26.3.3，落后于当时的 26.8.4。安装前执行 `helm search repo bitnami/keycloak`，确认 `appVersion`。chart 仍停在旧版本时，这条命令不会带上 26.8.4 的安全修复。

```bash
helm repo add bitnami https://charts.bitnami.com/bitnami
helm search repo bitnami/keycloak
helm install keycloak bitnami/keycloak \
  --set auth.adminUser=admin \
  --set auth.adminPassword=<password> \
  --set production=true \
  --set proxyHeaders=xforwarded \   # Keycloak 24+ 用 proxyHeaders 取代已废弃的 proxy=edge
  --set replicaCount=2 \
  --set postgresql.enabled=false \
  --set externalDatabase.host=postgres-host \
  --set externalDatabase.database=keycloak \
  --set metrics.enabled=true
```

## 高可用配置

### 多副本 + 反亲和

```yaml
affinity:
  podAntiAffinity:
    requiredDuringSchedulingIgnoredDuringExecution:
    - labelSelector:
        matchExpressions:
        - key: app
          operator: In
          values:
          - keycloak
      topologyKey: kubernetes.io/hostname
```

### Pod 中断预算

```yaml
apiVersion: policy/v1
kind: PodDisruptionBudget
metadata:
  name: keycloak-pdb
spec:
  maxUnavailable: 1
  selector:
    matchLabels:
      app: keycloak
```

### 健康检查

> 需先启用健康端点：Operator CR 的 `additionalOptions` 设 `health-enabled: "true"`，或环境变量 `KC_HEALTH_ENABLED=true`，否则 `/health/*` 返回 404、probe 失败。端点位于 management 端口 9000。

```yaml
livenessProbe:
  httpGet:
    path: /health/live
    port: 9000
  initialDelaySeconds: 30
  periodSeconds: 10
readinessProbe:
  httpGet:
    path: /health/ready
    port: 9000
  initialDelaySeconds: 10
  periodSeconds: 5
```

## 数据库优化

### 连接池

```yaml
additionalOptions:
  - name: db-pool-initial-size
    value: "10"
  - name: db-pool-min-size
    value: "10"
  - name: db-pool-max-size
    value: "40"
```

### Session 清理

Keycloak 会自动清理过期的 Session 与离线 Token，主要通过内置配置项控制，无需手写清理脚本：

- `KC_OFFLINE_SESSION_MAX_LIFESPAN` / `KC_OFFLINE_SESSION_IDLE_TIMEOUT`：离线会话的最大寿命与空闲超时，到期后由 Keycloak 内部任务自动清理。
- `KC_SESSION_MAX_LIFESPAN` / `KC_SESSION_IDLE_TIMEOUT`：普通会话的最大寿命与空闲超时。

如需手动维护个别会话，通过 Admin REST API（如 `DELETE /admin/realms/{realm}/sessions/{session}`）。早期草稿中曾误用 `kcadm.sh set-password` 清理 Session——该命令实际是重置用户密码，与 Session 清理无关，请勿照搬。

## 备份策略

### 数据库备份

```yaml
apiVersion: batch/v1
kind: CronJob
metadata:
  name: keycloak-db-backup
spec:
  schedule: "0 1 * * *"
  jobTemplate:
    spec:
      containers:
      - name: backup
        image: postgres:16
        env:
        - name: PGPASSWORD
          valueFrom:
            secretKeyRef:
              name: keycloak-db-secret
              key: password
        command:
        - /bin/sh
        - -c
        - |
          pg_dump -h postgres-host -U keycloak -d keycloak \
            | gzip > /backup/keycloak-$(date +%Y%m%d).sql.gz
        volumeMounts:
        - name: backup
          mountPath: /backup
      volumes:
      - name: backup
        persistentVolumeClaim:
          claimName: backup-pvc
```

### Keycloak 自身的导出

通过 Admin API 也可以导出 Realm 配置（该接口为**异步任务**，返回任务状态后需轮询取回导出结果）：

```bash
curl -X POST "https://auth.example.com/admin/realms/myrealm/partial-export" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"exportClients": true, "exportGroupsAndRoles": true}'
```

## 监控与可观测性

> 生产监控先配采集和告警。指标解读、ServiceMonitor、Grafana Dashboard 和排错，见 [Keycloak 用 Prometheus 指标做启用、采集与告警](/docs/solution-blogs/keycloak-prometheus-metrics/)。

### Prometheus Metrics

Keycloak 22+ 支持直接暴露 Prometheus 指标（需 `KC_METRICS_ENABLED=true`），端点为**全局**路径：

```
https://auth.example.com/metrics
```

> 注意：Keycloak 不存在 `/realms/{realm}/metrics` 这类按 Realm 暴露的 metrics 端点。

### Grafana Dashboard

推荐导入与 Keycloak 版本匹配的社区 Grafana Dashboard——Keycloak 22+ 改用 Micrometer 指标命名（`keycloak_*` 前缀），需选择对应版本的 dashboard，旧版（如 ID 10441）可能指标不匹配。

### 关键告警规则

```yaml
groups:
- name: keycloak
  rules:
  - alert: KeycloakHighAuthLatency
    expr: rate(keycloak_request_duration_seconds_sum[5m]) / rate(keycloak_request_duration_seconds_count[5m]) > 2
    for: 5m
    labels:
      severity: warning
    annotations:
      summary: "Keycloak 认证延迟超过 2 秒"
  
  - alert: KeycloakHighLoginFailureRate
    expr: rate(keycloak_failed_login_attempts_total[5m]) > 10
    for: 5m
    labels:
      severity: warning
    annotations:
      summary: "登录失败率异常升高"
  
  - alert: KeycloakDown
    expr: up{job="keycloak"} == 0
    for: 1m
    labels:
      severity: critical
    annotations:
      summary: "Keycloak 实例不可用"
```

## 安全加固

### NetworkPolicy

```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: keycloak-network-policy
spec:
  podSelector:
    matchLabels:
      app: keycloak
  policyTypes:
  - Ingress
  - Egress
  ingress:
  - from:
    - namespaceSelector:
        matchLabels:
          name: ingress-nginx
    ports:
    - port: 8443
      protocol: TCP
    - port: 9000  # management
      protocol: TCP
  egress:
  - to:
    - podSelector:
        matchLabels:
          app.kubernetes.io/name: postgresql
    ports:
    - port: 5432
```

### Secrets 管理

使用 External Secrets Operator 或 Sealed Secrets 管理敏感信息：

```yaml
apiVersion: external-secrets.io/v1beta1
kind: ExternalSecret
metadata:
  name: keycloak-db-credentials
spec:
  refreshInterval: 1h
  secretStoreRef:
    name: vault-backend
    kind: SecretStore
  target:
    name: keycloak-db-secret
  data:
  - secretKey: username
    remoteRef:
      key: secret/data/keycloak/db
      property: username
  - secretKey: password
    remoteRef:
      key: secret/data/keycloak/db
      property: password
```

## TLS 配置

### 使用 cert-manager

```yaml
apiVersion: cert-manager.io/v1
kind: Certificate
metadata:
  name: keycloak-tls
  namespace: keycloak
spec:
  secretName: keycloak-tls-secret
  dnsNames:
    - auth.example.com
  issuerRef:
    name: letsencrypt-prod
    kind: ClusterIssuer
```

## 生产上线检查清单

上线前至少完成以下检查，避免“能登录一次”被误判为生产就绪：

- [ ] Keycloak 镜像、Operator CRD 与 Operator Deployment 使用同一稳定版本；升级前已读 release notes。新写的 Keycloak CR 使用 `apiVersion: k8s.keycloak.org/v2beta1`。
- [ ] 若走社区 Helm chart，已核对该 chart 的 `appVersion`，没有把它默认当成官方当前稳定版。
- [ ] 外部 PostgreSQL 已启用备份、恢复演练、连接池上限和慢查询监控。
- [ ] Realm、Client、Identity Provider、认证流等配置有导出或 IaC 管理方式。
- [ ] Ingress/LB 的 TLS 终结与 `proxy.headers` 配置一致，只信任受控代理来源。
- [ ] 9000 management 端口仅供集群内健康检查和 Prometheus 抓取，不对公网开放。
- [ ] 多副本、反亲和、PDB、资源 requests/limits 和滚动升级策略已验证。
- [ ] 监控覆盖登录失败率、请求延迟、Pod 重启、数据库连接池、证书过期和磁盘/备份状态。
- [ ] 回滚方案包含数据库备份点、旧版本镜像、旧 Operator 资源和变更冻结窗口。

## 小结

生产部署先把版本钉住，再谈副本和监控。

- 要跟官方稳定版，用 Operator，镜像、CRD 和 Operator 同一版本。Keycloak CR 用 `v2beta1`。社区 Helm chart 先看 `appVersion`。
- 数据库用外部 PostgreSQL，并单独备份。Operator 不替你建库。
- 至少 2 个副本，加上反亲和和 PDB。
- 定期备份数据库，并导出 Realm 配置。
- 在集群内采集 Prometheus 指标，management 端口不对公网开放。
- 用 NetworkPolicy 限制入口，数据库密码放进 Secret，不要写进清单正文。

## 延伸阅读

- [Keycloak 的身份配置按 Realm 隔离，扩展走 SPI](/docs/implementation/keycloak-architecture/)：Realm、认证流、SPI 和集群缓存
- [Keycloak 高可用集群部署与灾难恢复实战](/docs/solution-blogs/keycloak-ha-dr/)：多节点、缓存和备份恢复
- [Keycloak 用 Prometheus 指标做启用、采集与告警](/docs/solution-blogs/keycloak-prometheus-metrics/)：指标采集和告警
- [IAM 高可用与 IDaaS 性能扩展](/docs/advanced-topics/performance-and-scaling/)：缓存策略与容量规划
