# Sample Hardhat Project

This project demonstrates a basic Hardhat use case. It comes with a sample contract, a test for that contract, and a Hardhat Ignition module that deploys that contract.

Try running some of the following tasks:

```shell
npx hardhat help
npx hardhat test
REPORT_GAS=true npx hardhat test
npx hardhat node
npx hardhat ignition deploy ./ignition/modules/Lock.js
```

## Running the System Locally

Follow these steps to get the system running on your local machine:

1. **Install dependencies**  
   Run the following command to install all required packages:  
   ```shell
   npm install
   ```

2. **Compile the smart contracts**  
   Compile the contracts using Hardhat:  
   ```shell
   npx hardhat compile
   ```

3. **Run a local blockchain node**  
   Start a local Ethereum blockchain node using Ganache with the following command:  
   ```shell
   npx ganache --server.port 8545 --chain.chainId 1337 --wallet.mnemonic "test test test test test test test test test test test junk"
   ```

4. **Deploy contracts to the local network**  
   In a new terminal, deploy the contracts to the local Ganache network using the deploy script:  
   ```shell
   npx hardhat run scripts/deploy.cjs --network ganache
   ```

5. **Run the frontend development server**  
   Start the frontend application using Vite:  
   ```shell
   npm run dev
   ```

You can now access the frontend application in your browser at `http://localhost:5173` (default Vite port).
