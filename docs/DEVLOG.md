# 开发记录（Dev Log）

时间：2025-08-13（UTC+8）

后端：`http://139.199.2.212/api`（CVM Ubuntu 24.04，Docker + Compose，MySQL 8）

前端：Expo（Metro 当前端口：8087）

登录账号用于联调：`terrydengbin@hotmail.com / 123456`

---

## 本次修复与变更（前端）

1. `services/api.ts`
   - 支持通过 `EXPO_PUBLIC_API_URL` 注入后端地址（已设为 `http://139.199.2.212/api`）。
   - 增强请求层：默认超时提升、GET 请求超时重试 1 次、详细错误透传（优先展示后端 `message`）。
   - 登录/注册单独拉长超时到 60s，打印 `[API]` 级别日志便于调试。

2. `app/add-meal/index.tsx`
   - 修复：当未有 `mealId` 时，点击方式卡片会先创建 meal 再跳转；失败会有提示，避免“点了没反应”。

3. `app/(tabs)/index.tsx`
   - 修复删除餐食条目后本地状态错删：以服务端结果为准再刷新列表；增加对 `items` 为空的保护。

4. `app/add-meal/barcode.tsx`
   - 头部条改为绝对定位，确保返回按钮不被摄像头层遮挡，可点击。

5. `app/(tabs)/exercises.tsx`
   - 健壮化渲染：对 `muscle/equipment/image/description` 做空值保护与占位，避免因空字段卡死在加载。

## 本次修复与变更（后端部署）

1. 服务器：腾讯云 CVM（Ubuntu 24.04 LTS）。
2. 运行环境：Docker + Compose。
3. 数据库：MySQL 8（`nutriscanpro`），通过 `prisma db push` 生成表（`User/Meal/MealItem/Food/Exercise/Goal/WeightLog` 等）。
4. 端口：容器内 3000，对外映射 80；安全组放行 80。
5. AI 分析：`GEMINI_API_KEY` 先填占位值，待提供正式 key 后再开启图像/文本分析。
6. 已验证接口：
   - `GET /api/exercises/examples?limit=1`（未登录返回 401，携带 token 返回 200）
   - `POST /api/auth/login`、`POST /api/auth/register`（同邮箱返回 409）

## 线上问题排查与结论

- Android 模拟器“Aborted/超时”多由代理/CORS 或指向无效域名引起。已将前端切换到自建后端并清缓存重启，问题消除。
- `exercises/history` 卡在加载：由空字段渲染异常/请求超时引起，已在组件与请求层分别修复。
- 注册 500：后端最初未建表，`prisma db push` 后恢复。
- Prisma 报错 `provider = "mysql"` 但用的是 Postgres：已改为 MySQL 服务，并迁移 schema。

## 已知风险/待办（TODO）

1. 后端
   - [ ] 增加 `GET /api/health` 健康检查，便于前端与监控探活。
   - [ ] CORS 从 `*` 收紧为正式域名/来源；上线前务必收敛。
   - [ ] 配置 Nginx + HTTPS（Let’s Encrypt），并把前端地址切为 https。
   - [ ] 补充账号删除/数据导出接口（App Store 要求）。
   - [ ] 为 AI 分析接口接入正式 `GEMINI_API_KEY`，并做超时/失败兜底。

2. 前端
   - [ ] 升级 Expo 相关包到脚手架期望版本（见 Metro 启动提示）。
   - [ ] 统一环境配置：`dev/staging/prod` 三套 `.env`，并在 `services/api.ts` 中明确 fallback 策略。
   - [ ] 登录态过期的统一处理（集中跳转登录 + 轻提示），避免多处重复提示。
   - [ ] 错误 UI 友好化（如 401/409/500 的分场景提示）。
   - [ ] 结果页/添加流程的异常回退与重试体验优化。

3. 工程化
   - [ ] CI：PR 构建与自动 Lint/TypeCheck。
   - [ ] EAS Build 打包到 TestFlight/内部测试渠道。
   - [ ] 日志与监控：前端 Sentry、后端基础监控 + 慢查询观测。

## 运行方式（本地 Windows）

1. 项目根写入/更新 `.env`
   ```bash
   EXPO_PUBLIC_API_URL=http://139.199.2.212/api
   ```
2. 启动 Metro（如端口占用按提示 Y 更换）
   ```powershell
   cd F:\nutriscanpro-app
   npx expo start --port 8087 -c
   ```
3. 模拟器 Reload（双击 R 或 Ctrl+M → Reload）。
4. 调试 Console 应该能看到：
   ```
   [API] ... http://139.199.2.212/api/...
   ```

## 验收清单（Smoke Test）

- [ ] 用 `terrydengbin@hotmail.com / 123456` 登录成功。
- [ ] `Exercises` 页面能加载并进入详情。
- [ ] `History` 页面能加载（无数据亦可，有数据时分组显示）。
- [ ] “添加餐次”三种方式入口可点击（拍照/文本分析在未配置 AI Key 时可能返回空/提示，属预期）。
- [ ] Profile 可切换语言与退出登录。


