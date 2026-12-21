# Launch PostgreSQL 16, Shared FastAPI Backend, all 4 Savora Portals, and open the Unified Hub
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path

$PgBin = "$env:LOCALAPPDATA\Programs\PostgreSQL16\pgsql\bin"
$PgData = "$env:LOCALAPPDATA\Programs\PostgreSQL16\data"
$PgLog = "$env:LOCALAPPDATA\Programs\PostgreSQL16\postgres.log"

if (Test-Path "$PgBin\pg_ctl.exe") {
    & "$PgBin\pg_ctl.exe" -D $PgData status *> $null
    if ($LASTEXITCODE -ne 0) {
        Write-Host "Starting PostgreSQL 16..."
        & "$PgBin\pg_ctl.exe" -D $PgData -l $PgLog -o "-p 5432" start
    } else {
        Write-Host "PostgreSQL 16 is already running."
    }
}

Write-Host "Starting Shared FastAPI Backend (http://127.0.0.1:8000)..."
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$Root\customer-portal\backend'; .\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000"

Write-Host "Starting Customer Portal (http://127.0.0.1:5173)..."
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$Root\customer-portal\frontend'; npm.cmd run dev -- --port 5173"

Write-Host "Starting Admin Portal (http://127.0.0.1:5174)..."
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$Root\admin-portal'; npm.cmd run dev -- --port 5174"

Write-Host "Starting Restaurant Portal (http://127.0.0.1:5175)..."
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$Root\restaurant-portal'; npm.cmd run dev -- --port 5175"

Write-Host "Starting Delivery Partner Portal (http://127.0.0.1:5176)..."
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$Root\delivery-portal'; npm.cmd run dev -- --port 5176"

Start-Sleep -Seconds 3
Start-Process "http://127.0.0.1:8000/hub"
