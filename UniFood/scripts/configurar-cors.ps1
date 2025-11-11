# Script para configurar CORS en Firebase Storage
# Ejecuta este script desde PowerShell para configurar CORS automáticamente

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Configurar CORS en Firebase Storage" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Verificar si gcloud está instalado
$gcloudInstalled = Get-Command gcloud -ErrorAction SilentlyContinue

if (-not $gcloudInstalled) {
    Write-Host "ERROR: Google Cloud SDK no está instalado." -ForegroundColor Red
    Write-Host ""
    Write-Host "Opciones para instalarlo:" -ForegroundColor Yellow
    Write-Host "1. Instalar con Chocolatey:" -ForegroundColor Yellow
    Write-Host "   choco install gcloudsdk" -ForegroundColor White
    Write-Host ""
    Write-Host "2. Descargar manualmente:" -ForegroundColor Yellow
    Write-Host "   https://cloud.google.com/sdk/docs/install" -ForegroundColor White
    Write-Host ""
    Write-Host "Después de instalar, ejecuta este script de nuevo." -ForegroundColor Yellow
    exit 1
}

Write-Host "✓ Google Cloud SDK encontrado" -ForegroundColor Green
Write-Host ""

# Crear archivo cors.json temporal
$corsConfig = @'
[
  {
    "origin": ["http://localhost:8081", "http://localhost:19006", "http://localhost:3000"],
    "method": ["GET", "POST", "PUT", "DELETE", "HEAD", "OPTIONS"],
    "maxAgeSeconds": 3600,
    "responseHeader": ["Content-Type", "Authorization", "X-Requested-With"]
  }
]
'@

$corsFile = Join-Path $PSScriptRoot "..\cors.json"
$corsConfig | Out-File -FilePath $corsFile -Encoding UTF8

Write-Host "✓ Archivo cors.json creado" -ForegroundColor Green
Write-Host ""

# Configurar proyecto
Write-Host "Configurando proyecto..." -ForegroundColor Yellow
gcloud config set project unifood-4de21

if ($LASTEXITCODE -ne 0) {
    Write-Host ""
    Write-Host "ERROR: No se pudo configurar el proyecto." -ForegroundColor Red
    Write-Host "Asegúrate de estar autenticado:" -ForegroundColor Yellow
    Write-Host "  gcloud auth login" -ForegroundColor White
    exit 1
}

Write-Host "✓ Proyecto configurado" -ForegroundColor Green
Write-Host ""

# Aplicar configuración CORS
Write-Host "Aplicando configuración CORS a Firebase Storage..." -ForegroundColor Yellow
gsutil cors set "$corsFile" gs://unifood-4de21.firebasestorage.app

if ($LASTEXITCODE -eq 0) {
    Write-Host ""
    Write-Host "========================================" -ForegroundColor Green
    Write-Host "✓ CORS configurado exitosamente!" -ForegroundColor Green
    Write-Host "========================================" -ForegroundColor Green
    Write-Host ""
    Write-Host "Ahora puedes intentar subir imágenes desde web." -ForegroundColor Yellow
    Write-Host "Si el error persiste, espera 1-2 minutos para que los cambios se propaguen." -ForegroundColor Yellow
} else {
    Write-Host ""
    Write-Host "ERROR: No se pudo configurar CORS." -ForegroundColor Red
    Write-Host ""
    Write-Host "Verifica que:" -ForegroundColor Yellow
    Write-Host "1. Estás autenticado: gcloud auth login" -ForegroundColor White
    Write-Host "2. Tienes permisos en el proyecto Firebase" -ForegroundColor White
    Write-Host "3. El bucket existe: gs://unifood-4de21.firebasestorage.app" -ForegroundColor White
}

Write-Host ""
Write-Host "Presiona cualquier tecla para continuar..."
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")

