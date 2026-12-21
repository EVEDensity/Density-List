# 视频存储与发布

投稿目录和本地开发流程不变。原片保存在 Git 中，普通构建仍可独立使用。GitHub Pages 的生产构建设置 ARCHIVE_MEDIA=release，将视频放在 GitHub Releases，网页只引用地址。不要删除 archive-media-v 系列发布或附件，旧版网站仍可能引用它们。

- Pages 先运行 media.yml。每个原片按 SHA-256 命名，按每 100 个磁带编号分组。内容相同的文件复用同一分组内的附件。更新视频会生成新地址，旧文件保留。
- 每次部署核对 GitHub 的文件摘要、字节数及 HTTP 分段读取。失败时停止部署，保留已上线版本。上传中断超过 15 分钟后重跑，可清理同名未完成记录。
- 播放器优先请求 Release，加载报错或 12 秒还没有首帧时尝试同一次提交的仓库原片。README 使用独立预览和原片链接。替换原片会触发预览更新。
- 本地检查用 npm run archive:check 和 npm run build。线上检查查看 Actions 中 Deploy GitHub Pages 和 Update README champions 的记录。
- 该方案减小 Pages 部署包，不会缩小 Git 历史。提交单个新文件仍须遵守 GitHub 的文件大小限制。以前带构建哈希的 Pages MP4 地址会失效，对外分享请用站点入口或 Release 附件链接。
