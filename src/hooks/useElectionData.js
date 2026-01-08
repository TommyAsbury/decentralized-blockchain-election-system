import { useState, useEffect, useCallback } from 'react';
import { useContract } from './useContract';
import { useWallet } from './useWallet';

export const useElectionData = () => {
  const { contract, error: contractError } = useContract();
  const { address, isConnected, networkMismatch } = useWallet();
  
  const [candidates, setCandidates] = useState([]);
  const [positions, setPositions] = useState([]);
  const [electionState, setElectionState] = useState({
    isActive: false,
    currentRound: 0,
    totalCandidates: 0,
    totalVoters: 0,
  });
  const [voterStatus, setVoterStatus] = useState({
    isRegistered: false,
    hasVoted: false,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchElectionData = useCallback(async () => {
    if (!contract || networkMismatch) {
      setError('Contract not available or network mismatch');
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const [
        candidatesData,
        positionsData,
        isActive,
        currentRound,
        totalCandidates,
        totalVoters,
      ] = await Promise.all([
        contract.getAllCandidates(),
        contract.getAllPositions(),
        contract.getElectionStatus(),
        contract.getCurrentElectionRound(),
        contract.getTotalCandidates(),
        contract.getTotalVoters(),
      ]);

      setCandidates(candidatesData);
      setPositions(positionsData);
      setElectionState({
        isActive,
        currentRound: Number(currentRound),
        totalCandidates: Number(totalCandidates),
        totalVoters: Number(totalVoters),
      });

      // Fetch voter status if connected
      if (address && isConnected) {
        const [isRegistered] = await Promise.all([
          contract.getVoterStatus(address),
        ]);

        setVoterStatus({
          isRegistered,
          hasVoted: false, // Will be updated per position
        });
      }
    } catch (err) {
      setError(err.message || 'Failed to fetch election data');
      console.error('Error fetching election data:', err);
    } finally {
      setIsLoading(false);
    }
  }, [contract, address, isConnected, networkMismatch]);

  const getCandidatesByPosition = useCallback(async (position) => {
    if (!contract || networkMismatch) return [];
    
    try {
      return await contract.getCandidatesByPosition(position);
    } catch (err) {
      let errorMessage = 'Error fetching candidates by position';
      if (err.error && err.error.data) {
        errorMessage = err.error.data.message || err.error.message || errorMessage;
      } else if (err.data && err.data.message) {
        errorMessage = err.data.message;
      } else if (err.reason) {
        errorMessage = err.reason;
      } else if (err.message) {
        errorMessage = err.message;
      }
      console.error(errorMessage, err);
      return [];
    }
  }, [contract, networkMismatch]);

  const hasVotedForPosition = useCallback(async (position) => {
    if (!contract || !address || networkMismatch) return false;
    
    try {
      return await contract.hasVotedForPosition(address, position);
    } catch (err) {
      console.error('Error checking vote status:', err);
      return false;
    }
  }, [contract, address, networkMismatch]);

  const getRunoffStatus = useCallback(async (position) => {
    if (!contract || networkMismatch) return { active: false, candidateIndices: [] };
    
    try {
      return await contract.getRunoffStatus(position);
    } catch (err) {
      console.error('Error fetching runoff status:', err);
      return { active: false, candidateIndices: [] };
    }
  }, [contract, networkMismatch]);

  useEffect(() => {
    fetchElectionData();
  }, [fetchElectionData]);

  // Set up event listeners
  useEffect(() => {
    if (!contract || networkMismatch) return;

    const handleVoteCast = () => {
      fetchElectionData();
    };

    const handleCandidateAdded = () => {
      fetchElectionData();
    };

    const handleElectionStatusChange = () => {
      fetchElectionData();
    };

    const handleVoterRegistered = () => {
      fetchElectionData();
    };

    contract.on('VoteCast', handleVoteCast);
    contract.on('CandidateAdded', handleCandidateAdded);
    contract.on('ElectionStarted', handleElectionStatusChange);
    contract.on('ElectionEnded', handleElectionStatusChange);
    contract.on('VoterRegistered', handleVoterRegistered);

    return () => {
      contract.off('VoteCast', handleVoteCast);
      contract.off('CandidateAdded', handleCandidateAdded);
      contract.off('ElectionStarted', handleElectionStatusChange);
      contract.off('ElectionEnded', handleElectionStatusChange);
      contract.off('VoterRegistered', handleVoterRegistered);
    };
  }, [contract, fetchElectionData, networkMismatch]);

  useEffect(() => {
    if (contractError) {
      setError(contractError);
    }
  }, [contractError]);

  return {
    candidates,
    positions,
    electionState,
    voterStatus,
    isLoading,
    error,
    refetch: fetchElectionData,
    getCandidatesByPosition,
    hasVotedForPosition,
    getRunoffStatus,
  };
};
