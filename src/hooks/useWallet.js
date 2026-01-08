import { useState, useEffect, useCallback } from 'react';
import { ethers } from 'ethers';
import detectEthereumProvider from '@metamask/detect-provider';

const EXPECTED_CHAIN_ID = 1337; // Ganache local network chain ID

export const useWallet = () => {
  const [walletState, setWalletState] = useState({
    address: null,
    isConnected: false,
    isAdmin: false,
    chainId: null,
    networkMismatch: false,
  });

  const [provider, setProvider] = useState(null);
  const [signer, setSigner] = useState(null);

  const checkConnection = useCallback(async () => {
    try {
      const ethereum = await detectEthereumProvider();
      if (!ethereum) return;

      const web3Provider = new ethers.BrowserProvider(ethereum);
      setProvider(web3Provider);

      const accounts = await web3Provider.listAccounts();
      if (accounts.length > 0) {
        const signer = await web3Provider.getSigner();
        setSigner(signer);
        
        const address = await signer.getAddress();
        const network = await web3Provider.getNetwork();
        const networkMismatch = Number(network.chainId) !== EXPECTED_CHAIN_ID;
        
        setWalletState(prev => ({
          ...prev,
          address,
          isConnected: true,
          chainId: Number(network.chainId),
          networkMismatch,
        }));
      } else {
        setWalletState(prev => ({
          ...prev,
          address: null,
          isConnected: false,
          chainId: null,
          networkMismatch: false,
        }));
        setSigner(null);
      }
    } catch (error) {
      console.error('Error checking wallet connection:', error);
      setWalletState(prev => ({
        ...prev,
        isConnected: false,
        networkMismatch: false,
      }));
      setProvider(null);
      setSigner(null);
    }
  }, []);

  const connectWallet = async () => {
    try {
      const ethereum = await detectEthereumProvider();
      if (!ethereum) {
        throw new Error('MetaMask not detected. Please install MetaMask.');
      }

      const web3Provider = new ethers.BrowserProvider(ethereum);
      await web3Provider.send('eth_requestAccounts', []);
      
      const signer = await web3Provider.getSigner();
      const address = await signer.getAddress();
      const network = await web3Provider.getNetwork();
      const networkMismatch = Number(network.chainId) !== EXPECTED_CHAIN_ID;

      setProvider(web3Provider);
      setSigner(signer);
      
      setWalletState(prev => ({
        ...prev,
        address,
        isConnected: true,
        chainId: Number(network.chainId),
        networkMismatch,
      }));

      return { provider: web3Provider, signer, address };
    } catch (error) {
      throw new Error(error.message || 'Failed to connect wallet');
    }
  };

  const disconnectWallet = () => {
    setWalletState({
      address: null,
      isConnected: false,
      isAdmin: false,
      chainId: null,
      networkMismatch: false,
    });
    setProvider(null);
    setSigner(null);
  };

  const switchNetwork = async (chainId) => {
    try {
      if (!provider) throw new Error('No provider available');
      
      await provider.send('wallet_switchEthereumChain', [
        { chainId: `0x${chainId.toString(16)}` }
      ]);
    } catch (error) {
      if (error.code === 4902) {
        // Network not added to MetaMask
        await provider?.send('wallet_addEthereumChain', [{
          chainId: `0x${chainId.toString(16)}`,
          chainName: import.meta.env.VITE_NETWORK_NAME || 'Local Network',
          rpcUrls: [import.meta.env.VITE_RPC_URL || 'http://127.0.0.1:8545'],
        }]);
      } else {
        throw error;
      }
    }
  };

  useEffect(() => {
    checkConnection();

    const handleAccountsChanged = (accounts) => {
      if (accounts.length === 0) {
        disconnectWallet();
      } else {
        checkConnection();
      }
    };

    const handleChainChanged = () => {
      checkConnection();
    };

    if (window.ethereum) {
      window.ethereum.on('accountsChanged', handleAccountsChanged);
      window.ethereum.on('chainChanged', handleChainChanged);

      return () => {
        window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
        window.ethereum.removeListener('chainChanged', handleChainChanged);
      };
    }
  }, [checkConnection]);

  return {
    ...walletState,
    provider,
    signer,
    connectWallet,
    disconnectWallet,
    switchNetwork,
  };
};
