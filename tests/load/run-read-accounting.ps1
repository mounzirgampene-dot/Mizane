# Lance un test k6 avec une session Supabase fraîche.
# Le mot de passe est demandé de façon masquée et n'est jamais écrit dans le dépôt.

$ErrorActionPreference = "Stop"

$env:SUPABASE_URL = "https://rudsovhdvinvyrwjamfo.supabase.co"
$env:SUPABASE_ANON_KEY = "sb_publishable_5cImmW9yyPsBMz931gxAiA_U3D9sJaa"

if (-not $env:COMPANY_ID) {
    $env:COMPANY_ID = "8867da86-27cc-4160-8b55-949e29418cdc"
}
if (-not $env:MIZANE_TEST_EMAIL) {
    $env:MIZANE_TEST_EMAIL = Read-Host "Adresse e-mail du compte de test MIZANE DEV"
}

if (-not (Get-Command k6 -ErrorAction SilentlyContinue)) {
    throw "k6 n'est pas installé ou n'est pas disponible dans PATH."
}

$securePassword = Read-Host "Mot de passe du compte de test" -AsSecureString
$passwordPointer = [IntPtr]::Zero
$exitCode = 1

try {
    $passwordPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)
    $env:MIZANE_TEST_PASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($passwordPointer)

    & k6 run (Join-Path $PSScriptRoot "read-accounting.k6.js") @args
    $exitCode = $LASTEXITCODE
}
finally {
    Remove-Item Env:MIZANE_TEST_PASSWORD -ErrorAction SilentlyContinue
    if ($passwordPointer -ne [IntPtr]::Zero) {
        [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($passwordPointer)
    }
}

$global:LASTEXITCODE = $exitCode
if ($exitCode -ne 0) {
    Write-Host "k6 a terminé avec le code $exitCode." -ForegroundColor Red
}
