# Helper script to start local PostgreSQL 16 (portable), FastAPI backend, and Vite frontend
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path

$PgBin = "$env:LOCALAPPDATA\Programs\PostgreSQL16\pgsql\bin"
$PgData = "$env:LOCALAPPDATA\Programs\PostgreSQL16\data"
$PgLog = "$env:LOCALAPPDATA\Programs\PostgreSQL16\postgres.log"

if (Test-Path "$PgBin\pg_ctl.exe") {
    $status = & "$PgBin\pg_ctl.exe" -D $PgData status 2>&1
    if ($LASTEXITCODE -ne 0) {
        Write-Host "Starting local PostgreSQL 16..."
        & "$PgBin\pg_ctl.exe" -D $PgData -l $PgLog -o "-p 5432" start
    } else {
        Write-Host "PostgreSQL 16 is already running."
    }
}

Write-Host "Starting FastAPI backend on http://127.0.0.1:8000 ..."
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$Root\backend'; .\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000"

Write-Host "Starting Vite frontend on http://127.0.0.1:5173 ..."
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$Root\frontend'; npm.cmd run dev -- --port 5173"
