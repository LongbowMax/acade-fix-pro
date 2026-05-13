# FacadeFix Pro - GitHub 推送脚本
# 运行前请确保已在 GitHub 创建仓库: https://github.com/new?name=facade-fix-pro
# 或让豆豆帮你创建后修改下面的 URL

$repoUrl = Read-Host "请输入你的 GitHub 仓库地址 (如 https://github.com/你的用户名/facade-fix-pro.git)"

if (-not $repoUrl) {
    Write-Host "❌ 错误: 需要提供 GitHub 仓库地址" -ForegroundColor Red
    Write-Host "步骤:"
    Write-Host "  1. 访问 https://github.com/new?name=facade-fix-pro"
    Write-Host "  2. 创建仓库后复制地址"
    Write-Host "  3. 重新运行此脚本"
    exit 1
}

Set-Location $PSScriptRoot

Write-Host "📦 正在推送到 GitHub..." -ForegroundColor Cyan
Write-Host "仓库: $repoUrl" -ForegroundColor Gray

# 关联远程仓库
git remote add origin $repoUrl 2>$null
if ($LASTEXITCODE -ne 0) {
    git remote set-url origin $repoUrl
}

# 推送
git push -u origin master

if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ 推送成功!" -ForegroundColor Green
    Write-Host "🌐 查看仓库: $repoUrl"
} else {
    Write-Host "❌ 推送失败，请检查:" -ForegroundColor Red
    Write-Host "   - 是否已在 GitHub 创建仓库"
    Write-Host "   - 是否有推送权限"
    Write-Host "   - 是否正确配置了 Git 凭据"
}
