import { useState, useEffect, useMemo, useCallback } from 'react';
import { ethers } from 'ethers';
import { useWallet } from './useWallet';
import contractABI from '../abi/DecentralizedVoting.json';

export const useContract = () => {
  const { provider, signer, isConnected, networkMismatch } = useWallet();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const contractAddress = import.meta.env.VITE_CONTRACT_ADDRESS;

  const contract = useMemo(() => {
    if (!provider || !contractAddress || networkMismatch) return null;
    
    try {
      return new ethers.Contract(
        contractAddress,
        contractABI.abi,
        signer || provider
      );
    } catch (err) {
      console.error('Error creating contract instance:', err);
      return null;
    }
  }, [provider, signer, contractAddress, networkMismatch]);

  const executeTransaction = useCallback(
    async (method, args = [], options = {}) => {
      if (!contract || !signer) {
        const errorMessage = 'Contract or signer not available';
        setError(errorMessage);
        throw new Error(errorMessage);
      }

      setIsLoading(true);
      setError(null);

      try {
        const tx = await contract[method](...args, options);
        const receipt = await tx.wait();
        return receipt;
      } catch (err) {
        console.error('Transaction error:', err);
        const errorMessage = err.reason || err.message || 'Transaction failed';
        setError(errorMessage);
        throw new Error(errorMessage);
      } finally {
        setIsLoading(false);
      }
    },
    [contract, signer]
  );

  const callMethod = useCallback(
    async (method, args = []) => {
      if (!contract) {
        const errorMessage = 'Contract not available';
        setError(errorMessage);
        throw new Error(errorMessage);
      }

      try {
        return await contract[method](...args);
      } catch (err) {
        console.error('Call method error:', err);
        // Try to extract revert reason from error data if available
        let errorMessage = 'Call failed';
        if (err.error && err.error.data) {
          errorMessage = err.error.data.message || err.error.message || errorMessage;
        } else if (err.data && err.data.message) {
          errorMessage = err.data.message;
        } else if (err.reason) {
          errorMessage = err.reason;
        } else if (err.message) {
          errorMessage = err.message;
        }
        setError(errorMessage);
        throw new Error(errorMessage);
      }
    },
    [contract]
  );

  useEffect(() => {
    if (!isConnected || networkMismatch) {
      setError('Wallet not connected or network mismatch. Please connect to the correct network.');
    } else {
      setError(null);
    }
  }, [isConnected, networkMismatch]);

  return {
    contract,
    executeTransaction,
    callMethod,
    isLoading,
    error,
    clearError: () => setError(null),
  };
};
