# NutriScanPro (TD Edition)

前端：Expo React Native（Android/iOS/Web）
后端：CVM Ubuntu 24.04（Docker Compose + MySQL 8）

- 线上后端 API：http://139.199.2.212/api
- 联调账号：	errydengbin@hotmail.com / 123456

## 快速开始（本地 Windows）

1. 在项目根写入/更新 .env
   `env
   EXPO_PUBLIC_API_URL=http://139.199.2.212/api
   `
2. 启动 Metro（端口占用按提示 Y 切换）
   `powershell
   cd F:\nutriscanpro-app
   npx expo start --port 8087 -c
   `
3. Android 模拟器内双击 R Reload（或 Ctrl+M  Reload）。
4. 调试 Console 应出现：
   `
   [API] ... http://139.199.2.212/api/...
   `

## 常见问题

- 请求超时/Aborted：
  - 确认 .env 指向 http://139.199.2.212/api，并重启 Metro（-c 清缓存）。
  - 关闭系统代理或把该域名加入直连。
- 登录被踢/401：
  - 重新登录；前端会在 401 时提示 Session Expired. Please log in again.

## 后端（已部署）

- 容器内监听：3000，对外映射：80，安全组放行：80。
- 数据库：MySQL 8，
utriscanpro。
- 生成表：prisma db push 已完成。
- AI KEY：GEMINI_API_KEY 使用占位值，后续替换为正式 key。

## 目录

- docs/DEVLOG.md：开发记录与 TODO。

## TODO（摘自 DEVLOG）
- [ ] 后端 GET /api/health 探活。
- [ ] Expo 依赖升级到提示的期望版本。
- [ ] 完成 AI 分析正式 KEY 接入与兜底。
- [ ] HTTPS 与 CORS 收敛。
- [ ] 统一错误提示、登录态过期处理。

