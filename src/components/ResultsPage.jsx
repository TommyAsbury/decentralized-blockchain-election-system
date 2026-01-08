import React, { useState, useEffect } from 'react';
import { Trophy, Users, TrendingUp, AlertTriangle } from 'lucide-react';
import { useContract } from '../hooks/useContract';
import { useElectionData } from '../hooks/useElectionData';
import { Card, CardHeader, CardTitle } from './ui/Card';
import { Alert } from './ui/Alert';

export const ResultsPage = () => {
  const { callMethod } = useContract();
  const { positions, electionState } = useElectionData();
  
  const [results, setResults] = useState({});
  const [winners, setWinners] = useState({});
  const [tieStatuses, setTieStatuses] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Helper function to decode winner data from contract response
  const decodeWinnerData = (winnerResponse) => {
    if (!winnerResponse || typeof winnerResponse !== 'object') {
      return null;
    }

    let winner, hasTie, tieResolved, tieBreakMethod;

    // Handle array-like response [winner, hasTie, tieResolved, tieBreakMethod]
    if (Array.isArray(winnerResponse)) {
      winner = winnerResponse[0];
      hasTie = winnerResponse[1];
      tieResolved = winnerResponse[2];
      tieBreakMethod = winnerResponse[3];
    }
    // Handle object with numeric keys (Proxy object)
    else if (winnerResponse[0] !== undefined) {
      winner = winnerResponse[0];
      hasTie = winnerResponse[1];
      tieResolved = winnerResponse[2];
      tieBreakMethod = winnerResponse[3];
    }
    // Handle object with named properties
    else if (winnerResponse.winner !== undefined) {
      winner = winnerResponse.winner;
      hasTie = winnerResponse.hasTie;
      tieResolved = winnerResponse.tieResolved;
      tieBreakMethod = winnerResponse.tieBreakMethod;
    }
    else {
      console.warn('Unexpected winner response format:', winnerResponse);
      return null;
    }

    // Decode the nested winner candidate data
    const decodedWinnerCandidate = decodeCandidateData(winner);

    return {
      winner: decodedWinnerCandidate,
      hasTie: hasTie,
      tieResolved: tieResolved,
      tieBreakMethod: tieBreakMethod
    };
  };

  // Helper function to decode candidate data
  const decodeCandidateData = (candidate) => {
    if (!candidate) return null;

    // Handle array-like candidate [name, positionKey, position, ipfsHash, voteCount, addedTimestamp]
    if (Array.isArray(candidate)) {
      return {
        name: candidate[0],
        positionKey: candidate[1],
        position: candidate[2],
        ipfsHash: candidate[3],
        voteCount: candidate[4],
        addedTimestamp: candidate[5]
      };
    }

    // Handle object with numeric keys
    if (candidate[0] !== undefined) {
      return {
        name: candidate[0],
        positionKey: candidate[1],
        position: candidate[2],
        ipfsHash: candidate[3],
        voteCount: candidate[4],
        addedTimestamp: candidate[5]
      };
    }

    // Handle object with named properties
    if (candidate.name !== undefined) {
      return candidate;
    }

    return null;
  };

  useEffect(() => {
    const fetchResults = async () => {
      if (!positions.length) return;

      setIsLoading(true);
      setError(null);

      try {
        const resultsData = {};
        const winnersData = {};
        const tieData = {};

        for (const position of positions) {
          try {
            const [positionResults, winnerResponse, tieStatus] = await Promise.all([
              callMethod('getResultsByPosition', [position]),
              callMethod('getWinner', [position]),
              callMethod('getTieBreakStatus', [position]),
            ]);

            // Debug logging
            console.log(`Raw winner response for position ${position}:`, winnerResponse);
            console.log('Winner response type:', typeof winnerResponse);
            console.log('Winner response keys:', Object.keys(winnerResponse || {}));
            
            // Log the nested winner candidate structure
            if (winnerResponse && winnerResponse[0]) {
              console.log(`Raw winner candidate for position ${position}:`, winnerResponse[0]);
              console.log('Winner candidate keys:', Object.keys(winnerResponse[0] || {}));
            }

            // Decode winner data
            const decodedWinner = decodeWinnerData(winnerResponse);
            console.log(`Decoded winner data for position ${position}:`, decodedWinner);

            // Process results with proper decoding
            const processedResults = positionResults.map(candidate => {
              const decoded = decodeCandidateData(candidate);
              return decoded || candidate;
            });

            resultsData[position] = [...processedResults].sort((a, b) => 
              Number(b.voteCount) - Number(a.voteCount)
            );
            winnersData[position] = decodedWinner;
            tieData[position] = tieStatus;

          } catch (err) {
            console.error(`Error fetching results for ${position}:`, err);
          }
        }

        setResults(resultsData);
        setWinners(winnersData);
        setTieStatuses(tieData);
      } catch (err) {
        setError(err.message || 'Failed to fetch results');
      } finally {
        setIsLoading(false);
      }
    };

    fetchResults();

    // Set up polling for real-time updates
    const interval = setInterval(fetchResults, 10000);
    return () => clearInterval(interval);
  }, [positions, callMethod]);

  const calculatePercentage = (votes, totalVotes) => {
    if (totalVotes === 0) return 0;
    return ((votes / totalVotes) * 100).toFixed(1);
  };

  const getTotalVotes = (candidates) => {
    return candidates.reduce((total, candidate) => total + Number(candidate.voteCount), 0);
  };

  if (isLoading) {
    return (
      <Card>
        <div className="text-center py-8">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading results...</p>
        </div>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <Alert type="error">
          {error}
        </Alert>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <TrendingUp className="w-6 h-6 mr-2" />
            Election Results
          </CardTitle>
        </CardHeader>

        {!electionState.isActive && (
          <Alert type="info" className="mb-6">
            Election has ended. Final results are displayed below.
          </Alert>
        )}

        <div className="space-y-8">
          {positions.map((position) => {
            const positionResults = results[position] || [];
            const winnerData = winners[position];
            const tieStatus = tieStatuses[position];
            const totalVotes = getTotalVotes(positionResults);

            // Extract winner candidate data
            const winnerCandidate = winnerData?.winner;

            return (
              <div key={position} className="border border-gray-200 rounded-lg p-6">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-xl font-semibold text-gray-900">{position}</h3>
                  <div className="flex items-center text-gray-600">
                    <Users className="w-4 h-4 mr-1" />
                    <span className="text-sm">{totalVotes} total votes</span>
                  </div>
                </div>

                {/* Tie Status Alert */}
                {winnerData?.hasTie && !winnerData?.tieResolved && (
                  <Alert type="warning" className="mb-4">
                    <AlertTriangle className="w-4 h-4 mr-2" />
                    There is a tie in this position. Admin intervention may be required.
                  </Alert>
                )}

                {/* Winner Display */}
                {winnerCandidate && (
                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
                    <div className="flex items-center">
                      <Trophy className="w-6 h-6 text-yellow-600 mr-3" />
                      <div>
                        <h4 className="font-semibold text-yellow-800">Winner</h4>
                        <p className="text-yellow-700">
                          {winnerCandidate.name} with {Number(winnerCandidate.voteCount)} votes
                          {winnerData?.tieResolved && winnerData?.tieBreakMethod && 
                            ` (Tie resolved by ${winnerData.tieBreakMethod})`
                          }
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Candidates List */}
                <div className="space-y-3">
                  {positionResults.map((candidate, index) => {
                    const percentage = calculatePercentage(Number(candidate.voteCount), totalVotes);
                    const isWinner = winnerCandidate?.name === candidate.name;

                    return (
                      <div
                        key={index}
                        className={`flex items-center justify-between p-4 rounded-lg border ${
                          isWinner 
                            ? 'border-yellow-300 bg-yellow-50' 
                            : 'border-gray-200 bg-gray-50'
                        }`}
                      >
                        <div className="flex items-center space-x-4">
                          <div className="w-12 h-12 bg-gray-200 rounded-full flex items-center justify-center">
                            <span className="text-lg font-bold text-gray-600">
                              {candidate.name?.charAt(0) || '?'}
                            </span>
                          </div>
                          <div>
                            <h4 className={`font-medium ${isWinner ? 'text-yellow-800' : 'text-gray-900'}`}>
                              {candidate.name}
                              {isWinner && (
                                <Trophy className="w-4 h-4 inline ml-2 text-yellow-600" />
                              )}
                            </h4>
                            <p className="text-sm text-gray-600">
                              {Number(candidate.voteCount)} votes ({percentage}%)
                            </p>
                          </div>
                        </div>

                        <div className="w-32">
                          <div className="bg-gray-200 rounded-full h-2">
                            <div
                              className={`h-2 rounded-full transition-all duration-500 ${
                                isWinner ? 'bg-yellow-500' : 'bg-blue-500'
                              }`}
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {positionResults.length === 0 && (
                  <p className="text-center text-gray-500 py-4">
                    No candidates or votes for this position.
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {positions.length === 0 && (
          <div className="text-center py-8">
            <p className="text-gray-500">No positions available.</p>
          </div>
        )}
      </Card>
    </div>
  );
};