# script to create staggered commits for GitHub contribution graph
# Dates: March 5 to March 10, 2026

$batches = @(
    @{
        Date = "2026-03-05 10:00:00"
        Files = @(".gitignore", "README.md", "PROJECT_DETAILS.md", "PRESENTATION.md", "IMPLEMENTATION_SUMMARY.md", "CREDENTIALS_DOCUMENTATION.md")
        Message = "chore: initial project setup and documentation"
    },
    @{
        Date = "2026-03-06 11:30:00"
        Files = @("server/package.json", "server/models/*", "server/utils/*")
        Message = "feat(backend): implement core models and utilities"
    },
    @{
        Date = "2026-03-07 14:15:00"
        Files = @("server/controllers/*", "server/routes/*", "server/services/*", "server/server.js")
        Message = "feat(backend): implement api routes and business logic"
    },
    @{
        Date = "2026-03-08 09:45:00"
        Files = @("client/package.json", "client/public/*", "client/src/hooks/*", "client/src/services/*", "client/src/contexts/*")
        Message = "feat(frontend): setup core services, hooks and context providers"
    },
    @{
        Date = "2026-03-09 16:20:00"
        Files = @("client/src/components/ui/*", "client/src/components/layout/*", "client/src/utils/*", "client/src/assets/*", "client/src/index.css")
        Message = "feat(ui): implement base components and design system"
    },
    @{
        Date = "2026-03-10 13:10:00"
        Files = @("client/src/pages/*", "client/src/components/ai/*", "client/src/App.tsx", "client/src/index.tsx", "client/src/store/*")
        Message = "feat(ai): integrate ai assistant and finalize app features"
    }
)

Write-Host "Starting staggered commits..." -ForegroundColor Cyan

foreach ($batch in $batches) {
    $env:GIT_AUTHOR_DATE = $batch.Date
    $env:GIT_COMMITTER_DATE = $batch.Date
    
    Write-Host "Committing batch for $($batch.Date)..." -ForegroundColor Yellow
    
    foreach ($filePattern in $batch.Files) {
        git add $filePattern
    }
    
    git commit -m $batch.Message
}

# Add remaining files if any
$remaining = git status --porcelain
if ($remaining) {
    Write-Host "Committing remaining files..." -ForegroundColor Green
    $env:GIT_AUTHOR_DATE = "2026-03-10 18:00:00"
    $env:GIT_COMMITTER_DATE = "2026-03-10 18:00:00"
    git add -A
    git commit -m "chore: final project polish and miscellaneous files"
}

# Clear env variables
Remove-Item Env:GIT_AUTHOR_DATE
Remove-Item Env:GIT_COMMITTER_DATE

Write-Host "All commits created successfully!" -ForegroundColor Cyan
Write-Host "Next step: git remote add origin <URL> && git push -u origin main" -ForegroundColor Yellow
