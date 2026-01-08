import React, { useState, useEffect } from 'react';
import { Vote, CheckCircle, Clock, AlertCircle } from 'lucide-react';
import { useContract } from '../hooks/useContract';
import { useElectionData } from '../hooks/useElectionData';
import { useWallet } from '../hooks/useWallet';
import { Button } from './ui/Button';
import { Card, CardHeader, CardTitle } from './ui/Card';
import { Alert } from './ui/Alert';

export const VoterPanel = () => {
  const { executeTransaction, callMethod, isLoading } = useContract();
  const { 
    positions, 
    electionState, 
    voterStatus, 
    hasVotedForPosition,
    getRunoffStatus,
    refetch 
  } = useElectionData();
  const { address } = useWallet();

  const [positionCandidates, setPositionCandidates] = useState({});
  const [votedPositions, setVotedPositions] = useState({});
  const [runoffStatuses, setRunoffStatuses] = useState({});
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [votingInProgress, setVotingInProgress] = useState({}); // Track voting per position

  // Fetch all candidates and organize by position with their indices
  const fetchCandidatesWithIndices = async () => {
    try {
      const allCandidates = await callMethod('getAllCandidates');
      const candidatesByPosition = {};
      
      allCandidates.forEach((candidate, index) => {
        // Add null checks and default values
        const candidateName = candidate.name || `Candidate ${index + 1}`;
        const candidatePosition = candidate.position || 'Unknown Position';
        const candidateVoteCount = candidate.voteCount ? Number(candidate.voteCount) : 0;
        
        if (!candidatesByPosition[candidatePosition]) {
          candidatesByPosition[candidatePosition] = [];
        }
        
        candidatesByPosition[candidatePosition].push({
          name: candidateName,
          position: candidatePosition,
          voteCount: candidateVoteCount,
          ipfsHash: candidate.ipfsHash || '',
          globalIndex: index // Store the global index
        });
      });
      
      return candidatesByPosition;
    } catch (err) {
      console.error('Error fetching candidates with indices:', err);
      return {};
    }
  };

  useEffect(() => {
    const fetchPositionData = async () => {
      if (!positions.length || !address) return;

      const candidatesData = await fetchCandidatesWithIndices();
      const votedData = {};
      const runoffData = {};

      for (const position of positions) {
        try {
          const [hasVoted, runoffStatus] = await Promise.all([
            hasVotedForPosition(position),
            getRunoffStatus(position),
          ]);

          votedData[position] = hasVoted;
          runoffData[position] = runoffStatus;
        } catch (err) {
          console.error(`Error fetching data for position ${position}:`, err);
        }
      }

      setPositionCandidates(candidatesData);
      setVotedPositions(votedData);
      setRunoffStatuses(runoffData);
    };

    fetchPositionData();
  }, [positions, hasVotedForPosition, getRunoffStatus, address]);

  const handleVote = async (candidateGlobalIndex, position) => {
    setError(null);
    setSuccess(null);
    
    // Set voting in progress for this specific position
    setVotingInProgress(prev => ({ ...prev, [position]: true }));

    try {
      const runoffStatus = runoffStatuses[position];
      
      if (runoffStatus?.active) {
        await executeTransaction('castRunoffVote', [candidateGlobalIndex, position]);
        setSuccess(`Runoff vote cast successfully for ${position}!`);
      } else {
        await executeTransaction('castVote', [candidateGlobalIndex]);
        setSuccess(`Vote cast successfully for ${position}!`);
      }
      
      // Refetch all data to ensure consistency
      await refetch();
      
      // Update local state for this specific position only
      setVotedPositions(prev => ({ ...prev, [position]: true }));
      
      // Clear success message after 3 seconds
      setTimeout(() => setSuccess(null), 3000);
      
    } catch (err) {
      console.error('Voting error:', err);
      setError(err.message || 'Failed to cast vote');
      
      // Clear error message after 5 seconds
      setTimeout(() => setError(null), 5000);
    } finally {
      // Clear voting in progress for this position
      setVotingInProgress(prev => ({ ...prev, [position]: false }));
    }
  };

  // Helper function to safely get first character
  const getFirstChar = (name) => {
    if (!name || typeof name !== 'string' || name.length === 0) {
      return '?';
    }
    return name.charAt(0).toUpperCase();
  };

  // Helper function to safely display name
  const displayName = (name) => {
    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      return 'Unknown Candidate';
    }
    return name;
  };

  if (!voterStatus.isRegistered) {
    return (
      <Card>
        <div className="text-center py-8">
          <AlertCircle className="w-16 h-16 mx-auto text-yellow-500 mb-4" />
          <h3 className="text-xl font-semibold text-gray-900 mb-2">
            Not Registered
          </h3>
          <p className="text-gray-600">
            You are not registered to vote in this election. Please contact the administrator.
          </p>
        </div>
      </Card>
    );
  }

  if (!electionState.isActive) {
    return (
      <Card>
        <div className="text-center py-8">
          <Clock className="w-16 h-16 mx-auto text-gray-400 mb-4" />
          <h3 className="text-xl font-semibold text-gray-900 mb-2">
            Election Not Active
          </h3>
          <p className="text-gray-600">
            The election is not currently active. Please wait for the administrator to start the election.
          </p>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Cast Your Vote</CardTitle>
        </CardHeader>

        {error && (
          <Alert type="error" className="mb-4">
            {error}
          </Alert>
        )}

        {success && (
          <Alert type="success" className="mb-4">
            {success}
          </Alert>
        )}

        <div className="space-y-6">
          {positions.map((position) => {
            const candidates = positionCandidates[position] || [];
            const hasVoted = votedPositions[position];
            const runoffStatus = runoffStatuses[position];
            const isRunoff = runoffStatus?.active;
            const isVotingInProgress = votingInProgress[position];

            return (
              <div key={position} className="border border-gray-200 rounded-lg p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">
                    {position}
                    {isRunoff && (
                      <span className="ml-2 px-2 py-1 bg-orange-100 text-orange-800 text-xs rounded-full">
                        Runoff
                      </span>
                    )}
                  </h3>
                  {hasVoted && (
                    <div className="flex items-center text-green-600">
                      <CheckCircle className="w-5 h-5 mr-1" />
                      <span className="text-sm font-medium">Voted</span>
                    </div>
                  )}
                </div>

                {isRunoff && (
                  <Alert type="info" className="mb-4">
                    This is a runoff election between the top candidates. Please cast your vote again.
                  </Alert>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {candidates.map((candidate) => {
                    // For runoff elections, only show candidates that are in the runoff
                    if (isRunoff && runoffStatus.candidateIndices && 
                        !runoffStatus.candidateIndices.includes(candidate.globalIndex)) {
                      return null;
                    }

                    return (
                      <div
                        key={candidate.globalIndex}
                        className="border border-gray-200 rounded-lg p-4 hover:border-blue-300 transition-colors"
                      >
                        <div className="text-center">
                          <div className="w-16 h-16 bg-gray-200 rounded-full mx-auto mb-3 flex items-center justify-center">
                            <span className="text-2xl font-bold text-gray-600">
                              {getFirstChar(candidate.name)}
                            </span>
                          </div>
                          <h4 className="font-medium text-gray-900 mb-1">
                            {displayName(candidate.name)}
                          </h4>
                          <p className="text-sm text-gray-600 mb-3">
                            Votes: {candidate.voteCount || 0}
                          </p>
                          <Button
                            onClick={() => handleVote(candidate.globalIndex, position)}
                            disabled={hasVoted || isLoading || isVotingInProgress}
                            size="sm"
                            className="w-full"
                          >
                            <Vote className="w-4 h-4 mr-1" />
                            {isVotingInProgress ? 'Voting...' : hasVoted ? 'Voted' : 'Vote'}
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {candidates.length === 0 && (
                  <p className="text-center text-gray-500 py-4">
                    No candidates available for this position.
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {positions.length === 0 && (
          <div className="text-center py-8">
            <p className="text-gray-500">No positions available for voting.</p>
          </div>
        )}
      </Card>
    </div>
  );
};