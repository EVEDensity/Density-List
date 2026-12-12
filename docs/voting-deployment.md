# 正式投票部署

GitHub Pages 提供档案、视频和投票界面。Cloudflare Worker 处理 GitHub 与 X 授权、校验投票身份，并用 SQLite Durable Object 保存选票。授权完成后，访客返回 GitHub Pages 上刚才查看的版本。GitHub 与 X 的票合并统计，同一平台账号的同一卷投票可以改选。

## 首次上线

1. 在 Cloudflare 账号启用 Workers 的 `workers.dev` 地址，部署仓库根目录的 Worker。

   ```sh
   node scripts/vote-catalog.js
   npx --yes wrangler@4.172.1 deploy
   ```

2. 用部署后显示的 HTTPS 域名配置平台 OAuth 回调。GitHub OAuth App 的回调路径为 `/api/votes/callback/github`，X 应用的回调路径为 `/api/votes/callback/x`。回调必须使用投票站的域名。X 使用 OAuth 2.0 Client ID，应用需能访问 `GET /2/users/me`。
3. 在 Worker 的 **Settings → Variables and Secrets** 设置 `GITHUB_VOTE_CLIENT_ID`、`GITHUB_VOTE_CLIENT_SECRET`、`X_VOTE_CLIENT_ID`；X 应用为 Web App 时再配置 `X_VOTE_CLIENT_SECRET`。把密钥存为 **Secret**。
4. 将 Worker 的 HTTPS 地址添加为 GitHub 仓库变量 `DENSITY_VOTING_URL`，重新运行 GitHub Pages 部署。原站票单会直接显示票数和可用的登录入口。浏览器授权后用一次性凭证换取当前标签页的投票会话，允许在同一标签内继续投票。

如需在 Pages 更新后自动部署 Worker，设置仓库变量 `CLOUDFLARE_ACCOUNT_ID` 和 Actions Secret `CLOUDFLARE_API_TOKEN`，令牌需要对应账号的 Workers Scripts 编辑权限。凭证只通过服务后台配置。

## 合并后核对投票目录

每次新增、改名或移除踢馆目录，都要检查 Pages 工作流中的 `voting` 任务。若显示跳过，请按上方第一步重新生成目录并部署 Worker。只更新视频注记、模型、显示名或头像不会改变投票用的版本 ID。

以 02 号为例，读取投票服务的 `/api/votes/?reel=02`，确认 `counts` 的键包含 `original` 和每个已收录版本的目录名。缺少版本时，即使网站选票能看到它，服务也可能拒绝该版本的投票。检查目录无需登录或投票。

用 02 号测试 GitHub 和 X 登录，确认授权后回到正在看的版本，并测试投票和改投。
