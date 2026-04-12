param(
  [int]$Port = 8080,
  [string]$JavaHome
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

function Resolve-JavaHome {
  param([string]$RequestedJavaHome)

  $candidates = @()

  if ($RequestedJavaHome) {
    $candidates += $RequestedJavaHome
  }

  if ($env:JAVA_HOME) {
    $candidates += $env:JAVA_HOME
  }

  $latestJava = "C:\Program Files\Java\latest"
  if (Test-Path $latestJava) {
    $candidates += $latestJava
  }

  $javaRoot = "C:\Program Files\Java"
  if (Test-Path $javaRoot) {
    $jdkHomes = Get-ChildItem $javaRoot -Directory -ErrorAction SilentlyContinue |
      Where-Object { $_.Name -like "jdk-*" } |
      Sort-Object Name -Descending |
      Select-Object -ExpandProperty FullName
    $candidates += $jdkHomes
  }

  foreach ($candidate in $candidates | Select-Object -Unique) {
    if ($candidate -and (Test-Path (Join-Path $candidate "bin\java.exe"))) {
      return (Resolve-Path $candidate).Path
    }
  }

  throw "Could not find a JDK. Install Java 21+ or pass -JavaHome 'C:\Path\To\JDK'."
}

function Get-PortOwner {
  param([int]$LocalPort)

  $listener = Get-NetTCPConnection -LocalPort $LocalPort -State Listen -ErrorAction SilentlyContinue |
    Select-Object -First 1

  if (-not $listener) {
    return $null
  }

  $process = Get-Process -Id $listener.OwningProcess -ErrorAction SilentlyContinue
  $commandLine = (Get-CimInstance Win32_Process -Filter "ProcessId = $($listener.OwningProcess)" -ErrorAction SilentlyContinue).CommandLine

  return [pscustomobject]@{
    ProcessId = $listener.OwningProcess
    ProcessName = if ($process) { $process.ProcessName } else { "Unknown" }
    CommandLine = $commandLine
  }
}

$resolvedJavaHome = Resolve-JavaHome -RequestedJavaHome $JavaHome
$portOwner = Get-PortOwner -LocalPort $Port

if ($portOwner) {
  Write-Host "Port $Port is already in use by PID $($portOwner.ProcessId) ($($portOwner.ProcessName))." -ForegroundColor Yellow

  if ($portOwner.CommandLine) {
    Write-Host $portOwner.CommandLine -ForegroundColor DarkYellow
  }

  Write-Host "Stop that process first, or start this backend on another port:" -ForegroundColor Yellow
  Write-Host "  .\run-backend.ps1 -Port 8081" -ForegroundColor Cyan
  exit 1
}

$env:JAVA_HOME = $resolvedJavaHome
$env:Path = "$resolvedJavaHome\bin;$env:Path"
$env:SERVER_PORT = "$Port"

Write-Host "Using JAVA_HOME: $resolvedJavaHome" -ForegroundColor Green
Write-Host "Starting backend on port $Port..." -ForegroundColor Green

& ".\maven\apache-maven-3.9.5\bin\mvn.cmd" "spring-boot:run"
