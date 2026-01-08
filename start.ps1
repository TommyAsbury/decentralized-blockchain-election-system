# PowerShell script to start the complete blockchain voting system
# Opens each service in separate windows

param(
    [switch]$NoCompile,
    [switch]$NoGanache,
    [switch]$NoDeploy,
    [switch]$NoDev
)

Write-Host "Starting Blockchain Voting System..." -ForegroundColor Green
Write-Host "=================================" -ForegroundColor Green

# Step 1: Compile contracts
if (-not $NoCompile) {
    Write-Host "Step 1/4: Compiling smart contracts..." -ForegroundColor Yellow
    Start-Process "powershell" -ArgumentList "-Command", "Write-Host 'Compiling contracts...'; npx hardhat compile; Write-Host 'Press any key to close...'; Read-Host" -WindowStyle Normal
    Start-Sleep -Seconds 2
}

# Step 2: Start Ganache
if (-not $NoGanache) {
    Write-Host "Step 2/4: Starting Ganache blockchain..." -ForegroundColor Yellow
    Start-Process "powershell" -ArgumentList "-Command", "Write-Host 'Starting Ganache...'; npx ganache --server.port 8545 --chain.chainId 1337 --wallet.mnemonic 'test test test test test test test test test test test junk'; Write-Host 'Press any key to close...'; Read-Host" -WindowStyle Normal
    Start-Sleep -Seconds 2
}

# Step 3: Deploy contracts
if (-not $NoDeploy) {
    Write-Host "Step 3/4: Deploying smart contracts..." -ForegroundColor Yellow
    Start-Process "powershell" -ArgumentList "-Command", "Write-Host 'Deploying contracts...'; npx hardhat run scripts/deploy.cjs --network ganache; Write-Host 'Press any key to close...'; Read-Host" -WindowStyle Normal
    Start-Sleep -Seconds 2
}

# Step 4: Start development server
if (-not $NoDev) {
    Write-Host "Step 4/4: Starting development server..." -ForegroundColor Yellow
    Start-Process "powershell" -ArgumentList "-Command", "Write-Host 'Starting dev server...'; npm run dev; Write-Host 'Press any key to close...'; Read-Host" -WindowStyle Normal
}

Write-Host ""
Write-Host "System startup initiated!" -ForegroundColor Green
Write-Host "=================================" -ForegroundColor Blue
Write-Host "All services are starting in separate windows" -ForegroundColor Yellow
Write-Host "Ganache: http://localhost:8545" -ForegroundColor Cyan
Write-Host "Frontend: http://localhost:5173" -ForegroundColor Cyan
Write-Host "Contract: Check deployments/ganache.json" -ForegroundColor Cyan
