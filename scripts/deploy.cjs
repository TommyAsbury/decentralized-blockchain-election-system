const { ethers, hre } = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  console.log("🗳️  Starting DecentralizedVoting deployment...\n");

  // Get the deployer account
  const [deployer] = await ethers.getSigners();
  console.log("📝 Deploying with account:", deployer.address);
  
  // Check balance
  const balance = await deployer.provider.getBalance(deployer.address);
  console.log("💰 Account balance:", ethers.formatEther(balance), "ETH\n");

  // Deploy the contract
  console.log("🚀 Deploying DecentralizedVoting contract...");
  const DecentralizedVoting = await ethers.getContractFactory("DecentralizedVoting");
  
  // Estimate gas for deployment
  const deploymentData = DecentralizedVoting.getDeployTransaction();
  const estimatedGas = await deployer.estimateGas(deploymentData);
  console.log("⛽ Estimated gas for deployment:", estimatedGas.toString());

  const votingContract = await DecentralizedVoting.deploy();
  
  console.log("⏳ Waiting for deployment to be mined...");
  await votingContract.waitForDeployment();
  
  const contractAddress = await votingContract.getAddress();
  console.log("✅ DecentralizedVoting deployed successfully!");
  console.log("📍 Contract address:", contractAddress);
  console.log("🔗 Transaction hash:", votingContract.deploymentTransaction().hash);
  
  // Get deployment receipt for more details
  const receipt = await votingContract.deploymentTransaction().wait();
  console.log("📊 Actual gas used:", receipt.gasUsed.toString());
  console.log("🧱 Block number:", receipt.blockNumber);
  console.log("🏷️  Admin address:", deployer.address);

  // Verify contract constants
  console.log("\n📋 Contract Configuration:");
  const maxCandidates = await votingContract.getMaxCandidates();
  const maxVotersBatch = await votingContract.getMaxVotersBatch();
  const currentRound = await votingContract.getCurrentElectionRound();
  const electionStatus = await votingContract.getElectionStatus();
  
  console.log("👥 Max candidates:", maxCandidates.toString());
  console.log("📦 Max voters per batch:", maxVotersBatch.toString());
  console.log("🔄 Current election round:", currentRound.toString());
  console.log("🗳️  Election active:", electionStatus);

  // Get network name safely
  const networkName = "ganache";

  // Save deployment info
  const deploymentInfo = {
    network: networkName,
    contractAddress: contractAddress,
    adminAddress: deployer.address,
    transactionHash: votingContract.deploymentTransaction().hash,
    blockNumber: receipt.blockNumber,
    gasUsed: receipt.gasUsed.toString(),
    timestamp: new Date().toISOString(),
    maxCandidates: maxCandidates.toString(),
    maxVotersBatch: maxVotersBatch.toString(),
    currentRound: currentRound.toString()
  };

  // Create deployments directory if it doesn't exist
  const deploymentsDir = path.join(__dirname, "../deployments");
  if (!fs.existsSync(deploymentsDir)) {
    fs.mkdirSync(deploymentsDir, { recursive: true });
  }

  // Save deployment info to file
  const deploymentFile = path.join(deploymentsDir, `${networkName}.json`);
  fs.writeFileSync(deploymentFile, JSON.stringify(deploymentInfo, null, 2));
  console.log("💾 Deployment info saved to:", deploymentFile);

  // Generate ABI file
  const artifactPath = path.join(__dirname, "../artifacts/contracts/DecentralizedVoting.sol/DecentralizedVoting.json");
  if (fs.existsSync(artifactPath)) {
    const artifact = JSON.parse(fs.readFileSync(artifactPath, "utf8"));
    const abiFile = path.join(deploymentsDir, `DecentralizedVoting-${networkName}-abi.json`);
    fs.writeFileSync(abiFile, JSON.stringify(artifact.abi, null, 2));
    console.log("📄 ABI saved to:", abiFile);
  }

  // Wait for additional confirmations on mainnet
  if (networkName === "mainnet" || networkName === "polygon") {
    console.log("\n⏳ Waiting for additional confirmations...");
    await votingContract.deploymentTransaction().wait(5);
    console.log("✅ Additional confirmations completed");
  }

  console.log("\n🎉 Deployment completed successfully!");
  console.log("\n📚 Next steps:");
  console.log("1. Verify the contract on block explorer");
  console.log("2. Add candidates using addCandidate()");
  console.log("3. Register voters using registerVoter() or registerVoters()");
  console.log("4. Start the election using startElection()");
  
  return {
    contract: votingContract,
    address: contractAddress,
    deployer: deployer.address
  };
}

// Error handling
main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Deployment failed:");
    console.error(error);
    process.exit(1);
  });
