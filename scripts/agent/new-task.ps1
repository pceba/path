<#
.SYNOPSIS
    Creates an isolated git worktree and branch for an agent task.
.DESCRIPTION
    Windows PowerShell 5.1 compatible helper that validates a clean main checkout,
    creates ..\path-wt\<Slug> on branch agent/<Slug> from main, optionally copies
    a verified staging .env.local, runs npm ci, and prints the next commands.
#>
[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)]
    [string]$Slug,

    [Parameter(Mandatory = $false)]
    [int]$Port
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

function Fail {
    param([string]$Message)
    Write-Error $Message
    exit 1
}

if ($Slug -cnotmatch '^[a-z0-9]+(-[a-z0-9]+)*$') {
    Fail "Invalid -Slug '$Slug'. Must be kebab-case matching ^[a-z0-9]+(-[a-z0-9]+)*$."
}

$hasPort = $PSBoundParameters.ContainsKey('Port')
if ($hasPort -and ($Port -lt 1 -or $Port -gt 65535)) {
    Fail "Invalid -Port '$Port'. Must be between 1 and 65535."
}

$gitCmd = Get-Command git -ErrorAction SilentlyContinue
if ($null -eq $gitCmd) {
    Fail 'git was not found on PATH.'
}

function Invoke-GitCapture {
    param([string[]]$GitArgs)
    $prevPref = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    try {
        $output = & git @GitArgs 2>&1
        $code = $LASTEXITCODE
    } finally {
        $ErrorActionPreference = $prevPref
    }
    return @{
        ExitCode = $code
        Output   = ($output | ForEach-Object { $_.ToString() })
    }
}

$topRes = Invoke-GitCapture @('rev-parse', '--show-toplevel')
if ($topRes.ExitCode -ne 0 -or [string]::IsNullOrWhiteSpace(($topRes.Output -join ''))) {
    Fail 'Must be run inside a git repository.'
}
$repoRoot = ($topRes.Output -join '').Trim()

$branchRes = Invoke-GitCapture @('-C', $repoRoot, 'rev-parse', '--abbrev-ref', 'HEAD')
if ($branchRes.ExitCode -ne 0) {
    Fail 'Failed to determine current git branch.'
}
$currentBranch = ($branchRes.Output -join '').Trim()
if ($currentBranch -cne 'main') {
    Fail "Current branch is '$currentBranch'. Switch to 'main' before running new-task.ps1."
}

$statusRes = Invoke-GitCapture @('-C', $repoRoot, 'status', '--porcelain')
if ($statusRes.ExitCode -ne 0) {
    Fail 'Failed to check git status.'
}
if (-not [string]::IsNullOrWhiteSpace(($statusRes.Output -join ''))) {
    Fail "Working tree on 'main' is not clean. Commit or stash changes before creating a task worktree."
}

$parentDir = Split-Path -Path $repoRoot -Parent
$wtRoot = Join-Path -Path $parentDir -ChildPath 'path-wt'
$wtPath = Join-Path -Path $wtRoot -ChildPath $Slug
$branchName = "agent/$Slug"

if (Test-Path -LiteralPath $wtPath) {
    Fail "Worktree directory already exists: $wtPath"
}

$refRes = Invoke-GitCapture @('-C', $repoRoot, 'show-ref', '--verify', '--quiet', "refs/heads/$branchName")
if ($refRes.ExitCode -eq 0) {
    Fail "Branch already exists: $branchName"
}

if (-not (Test-Path -LiteralPath $wtRoot)) {
    New-Item -ItemType Directory -Path $wtRoot -Force | Out-Null
}

Write-Host "Creating worktree '$wtPath' on branch '$branchName' from 'main'..."
$prevPref = $ErrorActionPreference
$ErrorActionPreference = 'Continue'
try {
    & git -C $repoRoot worktree add $wtPath -b $branchName main
    $wtCode = $LASTEXITCODE
} finally {
    $ErrorActionPreference = $prevPref
}
if ($wtCode -ne 0) {
    Fail "git worktree add failed with exit code $wtCode."
}

$stagingUrl = [Environment]::GetEnvironmentVariable('AGENT_STAGING_URL')
$srcEnvPath = Join-Path -Path $repoRoot -ChildPath '.env.local'
$copiedEnv = $false
$forbiddenSecrets = @(
    'SUPABASE_SERVICE_ROLE_KEY',
    'RESEND_API_KEY',
    'AGE_IDENTITY',
    'ADZUNA_APP_KEY',
    'DATABASE_URL',
    'SUPABASE_DB_URL'
)
$foundForbidden = New-Object System.Collections.Generic.List[string]
$matchedSupabaseUrl = $null

if (-not [string]::IsNullOrWhiteSpace($stagingUrl) -and (Test-Path -LiteralPath $srcEnvPath)) {
    $expectedStagingUrl = $stagingUrl.Trim()
    $envLines = [System.IO.File]::ReadAllLines($srcEnvPath)
    foreach ($line in $envLines) {
        $trimmed = $line.Trim()
        if ([string]::IsNullOrWhiteSpace($trimmed) -or $trimmed.StartsWith('#')) {
            continue
        }
        # Scan variable names ONLY (never log or print secret values).
        if ($line -match '^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=') {
            $varName = $Matches[1]
            if ($forbiddenSecrets -contains $varName) {
                $foundForbidden.Add($varName)
            }
        }
        if ($line -cmatch '^\s*NEXT_PUBLIC_SUPABASE_URL\s*=\s*(.+)$') {
            $val = $Matches[1].Trim()
            if ($val.Length -ge 2) {
                if (($val.StartsWith('"') -and $val.EndsWith('"')) -or ($val.StartsWith("'") -and $val.EndsWith("'"))) {
                    $val = $val.Substring(1, $val.Length - 2)
                }
            }
            $matchedSupabaseUrl = $val
        }
    }
    if ($foundForbidden.Count -eq 0 -and $null -ne $matchedSupabaseUrl -and $matchedSupabaseUrl -ceq $expectedStagingUrl) {
        $copiedEnv = $true
    }
}

if ($foundForbidden.Count -gt 0) {
    $secretList = ($foundForbidden | Sort-Object -Unique) -join ', '
    Write-Warning "Refused to copy .env.local to worktree because it defines sensitive server secret(s): $secretList. Keep only NEXT_PUBLIC_* staging keys in .env.local."
} elseif ($copiedEnv) {
    $dstEnvPath = Join-Path -Path $wtPath -ChildPath '.env.local'
    Copy-Item -LiteralPath $srcEnvPath -Destination $dstEnvPath -Force
    Write-Host 'Copied staging .env.local to worktree.'
} else {
    Write-Host 'Skipped .env.local copy (AGENT_STAGING_URL not set or NEXT_PUBLIC_SUPABASE_URL does not match staging URL).'
}

Write-Host 'Running npm ci in worktree...'
Push-Location -LiteralPath $wtPath
try {
    & npm ci
    if ($LASTEXITCODE -ne 0) {
        Fail "npm ci failed with exit code $LASTEXITCODE."
    }
} finally {
    Pop-Location
}

$effectivePort = 3000
if ($hasPort) {
    $effectivePort = $Port
}
$briefPath = "docs/briefs/$Slug.md"

Write-Host ''
Write-Host 'Worktree ready. Next commands:'
Write-Host "  cd `"$wtPath`""
Write-Host "  `$env:BASE_URL = `"http://localhost:$effectivePort`""
if ($hasPort) {
    Write-Host "  npm run dev -- --port $effectivePort"
} else {
    Write-Host '  npm run dev'
}
Write-Host "  opencode  # Brief: $briefPath"
Write-Host "  node scripts/agent/check-ownership.mjs $briefPath"
Write-Host "  node scripts/agent/check-deps.mjs $briefPath"
