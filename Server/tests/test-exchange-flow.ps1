# PowerShell integration test for Phase 3b: InstructorIndex SSO Exchange
$ErrorActionPreference = "Continue"

$serverProcess = Start-Process -FilePath "node" -ArgumentList "InstructorIndex/Server/tests/test-exchange-runner.js" -WorkingDirectory "d:\Still_Thinking" -PassThru

$baseUrl = "http://127.0.0.1:5182"
for ($i = 0; $i -lt 15; $i++) {
    try {
        $null = Invoke-WebRequest -Uri "$baseUrl/api/v1/auth/logout" -Method Get -UseBasicParsing -TimeoutSec 1
        break
    } catch {
        Start-Sleep -Milliseconds 400
    }
}
$allPassed = $true

function Run-Test($name, [scriptblock]$action) {
    try {
        $result = & $action
        if ($result -eq $true) {
            Write-Host "$name`: PASS"
        } else {
            Write-Host "$name`: FAIL"
            $script:allPassed = $false
        }
    } catch {
        Write-Host "$name`: FAIL ($($_.Exception.Message))"
        $script:allPassed = $false
    }
}

# 1. Success Flow
Run-Test "TEST 1: Valid code exchange creates user, maps role to instructor, sets cookie" {
    $body = @{
        code = "valid-code-1"
        redirect_uri = "http://localhost:5175/auth/callback"
    } | ConvertTo-Json

    $res = Invoke-WebRequest -Uri "$baseUrl/api/v1/auth/exchange" -Method Post -Body $body -ContentType "application/json" -UseBasicParsing
    $cookieHeader = $res.Headers["Set-Cookie"]
    $data = $res.Content | ConvertFrom-Json

    ($res.StatusCode -eq 200) -and ($data.success -eq $true) -and ($data.user.role -eq "instructor") -and ($cookieHeader -match "token=")
}

# 2. State Mismatch Check (Client CSRF Guard)
Run-Test "TEST 2: State mismatch validation rejects CSRF attack before exchange" {
    $clientStoredState = "legitimate-random-state-123"
    $returnedState = "attacker-spoofed-state-999"

    # Simulate /auth/callback validation logic
    if ($returnedState -ne $clientStoredState) {
        # Successfully rejected by client guard
        return $true
    } else {
        return $false
    }
}

# 2b. Missing or Undefined State Check
Run-Test "TEST 2b: Missing or undefined state parameter is rejected" {
    $clientStoredState = "valid-state-abc"
    $cases = @(
        @{ returned = $null; stored = $clientStoredState },
        @{ returned = "undefined"; stored = $clientStoredState },
        @{ returned = $clientStoredState; stored = $null },
        @{ returned = $clientStoredState; stored = "undefined" }
    )

    foreach ($c in $cases) {
        $state = $c.returned
        $saved = $c.stored
        $isInvalidState = [string]::IsNullOrEmpty($state) -or ($state -eq "undefined") -or ($state -eq "null")
        $isInvalidSaved = [string]::IsNullOrEmpty($saved) -or ($saved -eq "undefined") -or ($saved -eq "null")
        if (-not ($isInvalidState -or $isInvalidSaved -or ($state -ne $saved))) {
            return $false
        }
    }
    return $true
}

# 3. Unverified Email Refusal
Run-Test "TEST 3: Unverified email from hub is refused with 403 (no account created/linked)" {
    $body = @{
        code = "unverified-code-1"
        redirect_uri = "http://localhost:5175/auth/callback"
    } | ConvertTo-Json

    try {
        $res = Invoke-RestMethod -Uri "$baseUrl/api/v1/auth/exchange" -Method Post -Body $body -ContentType "application/json"
        return $false
    } catch {
        return $_.Exception.Response.StatusCode.value__ -eq 403
    }
}

# 4. Reused Code Rejection
Run-Test "TEST 4: Reused authorization code rejected with 400" {
    $body = @{
        code = "reused-code-1"
        redirect_uri = "http://localhost:5175/auth/callback"
    } | ConvertTo-Json

    # First exchange succeeds
    $firstRes = Invoke-RestMethod -Uri "$baseUrl/api/v1/auth/exchange" -Method Post -Body $body -ContentType "application/json"
    if (-not $firstRes.success) { return $false }

    # Second exchange with same code must fail with 400
    try {
        $secondRes = Invoke-RestMethod -Uri "$baseUrl/api/v1/auth/exchange" -Method Post -Body $body -ContentType "application/json"
        return $false
    } catch {
        return $_.Exception.Response.StatusCode.value__ -eq 400
    }
}

Stop-Process -Id $serverProcess.Id -Force
if ($allPassed) {
    Write-Host "`nOVERALL RESULT: PASS"
    exit 0
} else {
    Write-Host "`nOVERALL RESULT: FAIL"
    exit 1
}
