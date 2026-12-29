# GitLab 开发与 GitHub 评审

`github` 指向 `https://github.com/phoenixjyb/virtualTour.git`，`gitlab` 使用私有服务器上的个人项目地址。地址和凭据留在本机。新克隆先用 `git remote rename origin github`，添加经核对的 `gitlab`，再用 `git config remote.pushDefault gitlab`。私有仓库采用同一份 Git 历史，单独保存训练数据。

`python3 tools/sync.py` 的写入动作默认预演，`--dry-run` 优先于 `--apply`。使用已登录对应主机的 glab 核对私有项目。仅当该项目尚不存在时使用 `create-private --apply`，只允许在当前用户的命名空间创建空的私有仓库。已有项目不要重新初始化。

1. `python3 tools/sync.py fetch --apply` 取回分支，打印两端独有的提交数。首次空库可直接从已核对的本地 main 推送。
2. 在私有工作区 main 执行 `git merge --ff-only gitlab/main`（已有远程分支时），再执行 `python3 tools/sync.py integrate --apply`。若出现分叉，检查 `git log --left-right --oneline github/main...gitlab/main`，单独建分支解决冲突并评审，保留双方历史。
3. `python3 tools/sync.py private-push --dry-run` 核对命令，配合 `--apply` 时重新检查项目可见性，按普通快进规则推送 main。独立成果分支需在私有库经评审合入。
4. 对外发布前执行 `python3 tools/sync.py public-worktree --branch review/route01 --apply`，只在新工作树中应用经审核的文件差异，核对 `git diff --cached`，写一个不含内部信息的提交。在该工作树执行 `python3 tools/sync.py publish --branch review/route01 --apply`，重新核对 GitHub 基线、路径、消息、内容及测试，只推到新评审分支。
5. 在 GitHub 发起评审后再合入。不得镜像私有仓库或强推。若上游前移，重新从最新上游生成独立补丁。

`check --base github/main` 逐提交检查，连后来已删除的新增文件也会审查。规则只覆盖常见风险，发布前仍须核对版权、凭据、主机记录、定位和作者元数据。公开版保留关闭照片的默认设置。视频、抽帧、数据库、权重和模型均在仓库以外保存。
