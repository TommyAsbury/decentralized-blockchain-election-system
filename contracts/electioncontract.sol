// SPDX-License-Identifier: MIT
pragma solidity ^0.8.17;

contract DecentralizedVoting {
    /* ========== STRUCTS ========== */
    struct Candidate {
        string name;
        bytes32 positionKey;
        string position;
        string ipfsHash;
        uint256 voteCount;
        uint256 addedTimestamp; // For tie-breaking
    }

    struct TieBreakResult {
        uint256[] tiedCandidateIndices;
        uint256 winnerIndex;
        string method; // "timestamp", "admin", "runoff"
        bool resolved;
    }

    /* ========== STATE VARIABLES ========== */
    uint256 public constant MAX_CANDIDATES = 100;
    uint256 public constant MAX_VOTERS_BATCH = 50;
    uint256 public currentElectionRound;
    
    Candidate[] public candidates;
    address[] public voterAddresses;
    
    // Gas optimization: Track candidates by position
    mapping(bytes32 => uint256[]) public candidatesPerPosition; // positionKey => candidate indices
    mapping(bytes32 => bool) public positionExists;
    
    mapping(address => bool) public registeredVoters;
    mapping(bytes32 => bool) public candidateExists;
    // voter => electionRound => positionKey => hasVoted
    mapping(address => mapping(uint256 => mapping(bytes32 => bool))) public hasVotedPerPosition;
    
    // Tie-breaking state
    mapping(uint256 => mapping(bytes32 => TieBreakResult)) public tieBreakResults; // round => positionKey => result
    mapping(uint256 => mapping(bytes32 => uint256)) public adminTieBreakWinner; // round => positionKey => candidateIndex
    mapping(uint256 => mapping(bytes32 => bool)) public runoffActive; // round => positionKey => active
    mapping(uint256 => mapping(bytes32 => uint256[])) public runoffCandidates; // round => positionKey => candidate indices
    
    bool public electionActive;
    address public admin;
    address public pendingAdmin;

    /* ========== EVENTS ========== */
    event CandidateAdded(string name, string position, string ipfsHash, uint256 index);
    event VoterRegistered(address voter);
    event VoteCast(address voter, uint256 candidateIndex, string candidateName, uint256 round);
    event ElectionStarted(uint256 round);
    event ElectionEnded(uint256 round);
    event ElectionReset(uint256 newRound);
    event OwnershipTransferStarted(address indexed previousAdmin, address indexed newAdmin);
    event OwnershipTransferred(address indexed previousAdmin, address indexed newAdmin);
    event OwnershipTransferCancelled();
    
    // Tie-breaking events
    event TieDetected(uint256 round, string position, uint256[] tiedCandidates, uint256 voteCount);
    event TieBrokenByTimestamp(uint256 round, string position, uint256 winnerIndex, string winnerName);
    event AdminTieBreakSet(uint256 round, string position, uint256 winnerIndex, string winnerName);
    event RunoffStarted(uint256 round, string position, uint256[] candidateIndices);
    event RunoffVoteCast(address voter, uint256 candidateIndex, string position, uint256 round);
    event RunoffEnded(uint256 round, string position, uint256 winnerIndex);

    /* ========== MODIFIERS ========== */
    modifier onlyAdmin() {
        require(msg.sender == admin, "Only admin");
        _;
    }

    modifier whenElectionInactive() {
        require(!electionActive, "Election active");
        _;
    }

    modifier whenElectionActive() {
        require(electionActive, "Election inactive");
        _;
    }

    /* ========== CONSTRUCTOR ========== */
    constructor() {
        admin = msg.sender;
        currentElectionRound = 1;
        emit OwnershipTransferred(address(0), admin);
    }

    /* ========== ADMIN FUNCTIONS ========== */
    function addCandidate(string calldata name, string calldata position, string calldata ipfsHash)
        external
        onlyAdmin
        whenElectionInactive
    {
        require(candidates.length < MAX_CANDIDATES, "Max candidates reached");
        require(bytes(name).length > 0 && bytes(position).length > 0, "Empty field");
        
        // Normalize position for consistent handling
        string memory normalizedPosition = _toLower(position);
        
        // FIX: Use helper function for consistent ID generation
        bytes32 candidateId = _generateCandidateId(name, normalizedPosition, currentElectionRound);
        require(!candidateExists[candidateId], "Duplicate candidate");
        
        bytes32 positionKey = keccak256(abi.encodePacked(normalizedPosition));
        candidates.push(Candidate(
            name, 
            positionKey, 
            normalizedPosition, 
            ipfsHash, 
            0, 
            block.timestamp // Add timestamp for tie-breaking
        ));
        candidateExists[candidateId] = true;
        
        // Gas optimization: Track candidate by position
        uint256 candidateIndex = candidates.length - 1;
        candidatesPerPosition[positionKey].push(candidateIndex);
        if (!positionExists[positionKey]) {
            positionExists[positionKey] = true;
        }
        
        emit CandidateAdded(name, normalizedPosition, ipfsHash, candidateIndex);
    }

    function registerVoter(address wallet)
        external
        onlyAdmin
        whenElectionInactive
    {
        require(wallet != address(0), "Invalid address");
        require(wallet != admin, "Admin cannot be voter");
        require(!registeredVoters[wallet], "Already registered");
        
        registeredVoters[wallet] = true;
        voterAddresses.push(wallet);
        emit VoterRegistered(wallet);
    }

    function registerVoters(address[] calldata wallets)
        external
        onlyAdmin
        whenElectionInactive
    {
        require(wallets.length > 0, "No wallets provided");
        require(wallets.length <= MAX_VOTERS_BATCH, "Too many wallets");
        
        for (uint256 i = 0; i < wallets.length; i++) {
            address wallet = wallets[i];
            if (wallet != address(0) && wallet != admin && !registeredVoters[wallet]) {
                registeredVoters[wallet] = true;
                voterAddresses.push(wallet);
                emit VoterRegistered(wallet);
            }
        }
    }

    function startElection()
        external
        onlyAdmin
        whenElectionInactive
    {
        require(candidates.length > 0, "No candidates");
        require(voterAddresses.length > 0, "No voters");
        electionActive = true;
        emit ElectionStarted(currentElectionRound);
    }

    function endElection()
        external
        onlyAdmin
        whenElectionActive
    {
        electionActive = false;
        
        // Process all ties after election ends
        _processAllTies();
        
        emit ElectionEnded(currentElectionRound);
    }

    // Admin tie-breaking: Admin manually selects winner from tied candidates
    function breakTieByAdmin(string calldata position, uint256 candidateIndex) 
        external 
        onlyAdmin 
        whenElectionInactive 
    {
        bytes32 positionKey = keccak256(abi.encodePacked(_toLower(position)));
        TieBreakResult storage tieResult = tieBreakResults[currentElectionRound][positionKey];
        
        require(tieResult.tiedCandidateIndices.length > 1, "No tie to break");
        require(!tieResult.resolved, "Tie already resolved");
        
        // Verify candidate is in the tie
        bool validCandidate = false;
        for (uint256 i = 0; i < tieResult.tiedCandidateIndices.length; i++) {
            if (tieResult.tiedCandidateIndices[i] == candidateIndex) {
                validCandidate = true;
                break;
            }
        }
        require(validCandidate, "Candidate not in tie");
        
        tieResult.winnerIndex = candidateIndex;
        tieResult.method = "admin";
        tieResult.resolved = true;
        adminTieBreakWinner[currentElectionRound][positionKey] = candidateIndex;
        
        emit AdminTieBreakSet(currentElectionRound, position, candidateIndex, candidates[candidateIndex].name);
    }

    // Start runoff election for tied candidates
    function startRunoff(string calldata position) 
        external 
        onlyAdmin 
        whenElectionInactive 
    {
        bytes32 positionKey = keccak256(abi.encodePacked(_toLower(position)));
        TieBreakResult storage tieResult = tieBreakResults[currentElectionRound][positionKey];
        
        require(tieResult.tiedCandidateIndices.length > 1, "No tie to break");
        require(!tieResult.resolved, "Tie already resolved");
        require(!runoffActive[currentElectionRound][positionKey], "Runoff already active");
        
        // Reset vote counts for tied candidates only
        for (uint256 i = 0; i < tieResult.tiedCandidateIndices.length; i++) {
            uint256 candidateIndex = tieResult.tiedCandidateIndices[i];
            candidates[candidateIndex].voteCount = 0;
        }
        
        runoffActive[currentElectionRound][positionKey] = true;
        runoffCandidates[currentElectionRound][positionKey] = tieResult.tiedCandidateIndices;
        
        // Reset voter eligibility for this position only
        for (uint256 i = 0; i < voterAddresses.length; i++) {
            hasVotedPerPosition[voterAddresses[i]][currentElectionRound][positionKey] = false;
        }
        
        emit RunoffStarted(currentElectionRound, position, tieResult.tiedCandidateIndices);
    }

    function endRunoff(string calldata position) 
        external 
        onlyAdmin 
    {
        bytes32 positionKey = keccak256(abi.encodePacked(_toLower(position)));
        require(runoffActive[currentElectionRound][positionKey], "No active runoff");
        
        runoffActive[currentElectionRound][positionKey] = false;
        
        // Determine runoff winner
        uint256[] memory runoffIndices = runoffCandidates[currentElectionRound][positionKey];
        uint256 maxVotes = 0;
        uint256 winnerIndex = runoffIndices[0];
        
        for (uint256 i = 0; i < runoffIndices.length; i++) {
            uint256 candidateIndex = runoffIndices[i];
            if (candidates[candidateIndex].voteCount > maxVotes) {
                maxVotes = candidates[candidateIndex].voteCount;
                winnerIndex = candidateIndex;
            }
        }
        
        TieBreakResult storage tieResult = tieBreakResults[currentElectionRound][positionKey];
        tieResult.winnerIndex = winnerIndex;
        tieResult.method = "runoff";
        tieResult.resolved = true;
        
        emit RunoffEnded(currentElectionRound, position, winnerIndex);
    }

    function resetElection()
        external
        onlyAdmin
        whenElectionInactive
    {
        // Clear candidate existence records with consistent ID generation
        uint256 toClear = candidates.length > 50 ? 50 : candidates.length;
        for (uint256 i = 0; i < toClear; i++) {
            // FIX: Use helper function for consistent ID generation
            bytes32 candidateId = _generateCandidateId(
                candidates[i].name, 
                candidates[i].position,  // Already normalized from addCandidate
                currentElectionRound
            );
            delete candidateExists[candidateId];
        }
        
        // Clear position mappings
        for (uint256 i = 0; i < candidates.length; i++) {
            bytes32 positionKey = candidates[i].positionKey;
            delete candidatesPerPosition[positionKey];
            delete positionExists[positionKey];
        }
        
        // Remove cleared candidates
        if (candidates.length > 50) {
            for (uint256 i = 0; i < 50; i++) {
                candidates[i] = candidates[candidates.length - 1];
                candidates.pop();
            }
        } else {
            delete candidates;
        }
        
        // Reset voter registration
        for (uint256 i = 0; i < voterAddresses.length; i++) {
            registeredVoters[voterAddresses[i]] = false;
        }
        delete voterAddresses;
        
        currentElectionRound++;
        emit ElectionReset(currentElectionRound);
    }

    function transferOwnership(address newAdmin)
        external
        onlyAdmin
    {
        require(newAdmin != address(0), "Invalid address");
        require(newAdmin != admin, "Same admin");
        pendingAdmin = newAdmin;
        emit OwnershipTransferStarted(admin, newAdmin);
    }

    function cancelOwnershipTransfer() external onlyAdmin {
        require(pendingAdmin != address(0), "No pending transfer");
        pendingAdmin = address(0);
        emit OwnershipTransferCancelled();
    }

    function claimOwnership() external {
        require(msg.sender == pendingAdmin, "Not pending admin");
        address previousAdmin = admin;
        admin = pendingAdmin;
        pendingAdmin = address(0);
        emit OwnershipTransferred(previousAdmin, admin);
    }

    /* ========== VOTER FUNCTIONS ========== */
    function castVote(uint256 candidateIndex)
        external
        whenElectionActive
    {
        require(registeredVoters[msg.sender], "Not registered");
        require(msg.sender != admin, "Admin cannot vote");
        require(candidateIndex < candidates.length, "Invalid candidate");
        
        Candidate storage candidate = candidates[candidateIndex];
        bytes32 positionKey = candidate.positionKey;
        
        require(
            !hasVotedPerPosition[msg.sender][currentElectionRound][positionKey],
            "Already voted for position"
        );

        candidate.voteCount += 1;
        hasVotedPerPosition[msg.sender][currentElectionRound][positionKey] = true;
        emit VoteCast(msg.sender, candidateIndex, candidate.name, currentElectionRound);
    }

    function castRunoffVote(uint256 candidateIndex, string calldata position)
        external
    {
        require(registeredVoters[msg.sender], "Not registered");
        require(msg.sender != admin, "Admin cannot vote");
        require(candidateIndex < candidates.length, "Invalid candidate");
        
        bytes32 positionKey = keccak256(abi.encodePacked(_toLower(position)));
        require(runoffActive[currentElectionRound][positionKey], "No active runoff");
        
        // Check if candidate is in runoff
        uint256[] memory runoffIndices = runoffCandidates[currentElectionRound][positionKey];
        bool validCandidate = false;
        for (uint256 i = 0; i < runoffIndices.length; i++) {
            if (runoffIndices[i] == candidateIndex) {
                validCandidate = true;
                break;
            }
        }
        require(validCandidate, "Candidate not in runoff");
        
        require(
            !hasVotedPerPosition[msg.sender][currentElectionRound][positionKey],
            "Already voted in runoff"
        );

        candidates[candidateIndex].voteCount += 1;
        hasVotedPerPosition[msg.sender][currentElectionRound][positionKey] = true;
        emit RunoffVoteCast(msg.sender, candidateIndex, position, currentElectionRound);
    }

    /* ========== VIEW FUNCTIONS ========== */
    function getAllCandidates() external view returns (Candidate[] memory) {
        return candidates;
    }

    // Gas-optimized version using position mapping
    function getCandidatesByPosition(string calldata position) 
        external 
        view 
        returns (Candidate[] memory) 
    {
        bytes32 positionKey = keccak256(abi.encodePacked(_toLower(position)));
        uint256[] memory indices = candidatesPerPosition[positionKey];
        
        Candidate[] memory result = new Candidate[](indices.length);
        for (uint256 i = 0; i < indices.length; i++) {
            result[i] = candidates[indices[i]];
        }
        return result;
    }

    // Get all unique positions in the election
    function getAllPositions() external view returns (string[] memory) {
        // Count unique positions
        uint256 positionCount = 0;
        bytes32[] memory seenPositions = new bytes32[](candidates.length);
        
        for (uint256 i = 0; i < candidates.length; i++) {
            bytes32 positionKey = candidates[i].positionKey;
            bool found = false;
            
            for (uint256 j = 0; j < positionCount; j++) {
                if (seenPositions[j] == positionKey) {
                    found = true;
                    break;
                }
            }
            
            if (!found) {
                seenPositions[positionCount] = positionKey;
                positionCount++;
            }
        }
        
        // Build result array
        string[] memory positions = new string[](positionCount);
        uint256 resultIndex = 0;
        
        for (uint256 i = 0; i < candidates.length; i++) {
            bytes32 positionKey = candidates[i].positionKey;
            bool alreadyAdded = false;
            
            for (uint256 j = 0; j < resultIndex; j++) {
                if (keccak256(abi.encodePacked(positions[j])) == positionKey) {
                    alreadyAdded = true;
                    break;
                }
            }
            
            if (!alreadyAdded) {
                positions[resultIndex] = candidates[i].position;
                resultIndex++;
            }
        }
        
        return positions;
    }

    function getElectionStatus() external view returns (bool) {
        return electionActive;
    }

    function getResults() external view returns (Candidate[] memory) {
        return candidates;
    }

    function getResultsByPosition(string calldata position) 
        external 
        view 
        returns (Candidate[] memory) 
    {
        return this.getCandidatesByPosition(position);
    }

    function getVoterStatus(address voter) external view returns (bool) {
        return registeredVoters[voter];
    }

    function hasVotedForPosition(address voter, string calldata position) 
        external 
        view 
        returns (bool) 
    {
        bytes32 positionKey = keccak256(abi.encodePacked(_toLower(position)));
        return hasVotedPerPosition[voter][currentElectionRound][positionKey];
    }

    function hasVotedForPositionInRound(address voter, string calldata position, uint256 round) 
        external 
        view 
        returns (bool) 
    {
        bytes32 positionKey = keccak256(abi.encodePacked(_toLower(position)));
        return hasVotedPerPosition[voter][round][positionKey];
    }

    function getTotalVoters() external view returns (uint256) {
        return voterAddresses.length;
    }

    function getTotalCandidates() external view returns (uint256) {
        return candidates.length;
    }

    function getAllVoters() external view returns (address[] memory) {
        return voterAddresses;
    }

    // Enhanced getWinner with tie-breaking information
    // More efficient getWinner using candidatesPerPosition mapping
    function getWinner(string calldata position) 
        external 
        view 
        returns (Candidate memory winner, bool hasTie, bool tieResolved, string memory tieBreakMethod) 
    {
        bytes32 positionKey = keccak256(abi.encodePacked(_toLower(position)));
        TieBreakResult memory tieResult = tieBreakResults[currentElectionRound][positionKey];
        
        if (tieResult.resolved) {
            return (
                candidates[tieResult.winnerIndex], 
                true, 
                true, 
                tieResult.method
            );
        }
        
        // Use the position mapping for efficiency
        uint256[] memory positionCandidateIndices = candidatesPerPosition[positionKey];
        require(positionCandidateIndices.length > 0, "No candidates for position");
        
        uint256 maxVotes = candidates[positionCandidateIndices[0]].voteCount;
        uint256 winnerIndex = positionCandidateIndices[0];
        uint256 tieCount = 1;
        
        // Check remaining candidates
        for (uint256 i = 1; i < positionCandidateIndices.length; i++) {
            uint256 candidateIndex = positionCandidateIndices[i];
            uint256 votes = candidates[candidateIndex].voteCount;
            
            if (votes > maxVotes) {
                maxVotes = votes;
                winnerIndex = candidateIndex;
                tieCount = 1;
            } else if (votes == maxVotes) {
                tieCount++;
            }
        }
        
        return (candidates[winnerIndex], tieCount > 1, false, "");
    }

    function getTieBreakStatus(string calldata position) 
        external 
        view 
        returns (
            bool hasTie,
            bool resolved,
            uint256[] memory tiedCandidates,
            uint256 winnerIndex,
            string memory method
        ) 
    {
        bytes32 positionKey = keccak256(abi.encodePacked(_toLower(position)));
        TieBreakResult memory result = tieBreakResults[currentElectionRound][positionKey];
        
        return (
            result.tiedCandidateIndices.length > 1,
            result.resolved,
            result.tiedCandidateIndices,
            result.winnerIndex,
            result.method
        );
    }

    function getRunoffStatus(string calldata position)
        external
        view
        returns (bool active, uint256[] memory candidateIndices)
    {
        bytes32 positionKey = keccak256(abi.encodePacked(_toLower(position)));
        return (
            runoffActive[currentElectionRound][positionKey],
            runoffCandidates[currentElectionRound][positionKey]
        );
    }

    function getCurrentElectionRound() external view returns (uint256) {
        return currentElectionRound;
    }

    function getPendingAdmin() external view returns (address) {
        return pendingAdmin;
    }

    function getMaxCandidates() external pure returns (uint256) {
        return MAX_CANDIDATES;
    }

    function getMaxVotersBatch() external pure returns (uint256) {
        return MAX_VOTERS_BATCH;
    }

    /* ========== PRIVATE HELPERS ========== */
    
    // Helper function to generate consistent candidate IDs
    function _generateCandidateId(string memory name, string memory position, uint256 round) 
        private 
        pure 
        returns (bytes32) 
    {
        return keccak256(abi.encodePacked(name, position, round));
    }
    
    function _toLower(string memory str) private pure returns (string memory) {
        bytes memory bStr = bytes(str);
        bytes memory bLower = new bytes(bStr.length);
        for (uint i = 0; i < bStr.length; i++) {
            // Uppercase ASCII (A-Z only)
            if ((uint8(bStr[i]) >= 65) && (uint8(bStr[i]) <= 90)) {
                bLower[i] = bytes1(uint8(bStr[i]) + 32);
            } else {
                bLower[i] = bStr[i];
            }
        }
        return string(bLower);
    }

    function _processAllTies() private {
        // Use position mapping for efficient processing
        string[] memory positions = this.getAllPositions();
        
        for (uint256 p = 0; p < positions.length; p++) {
            bytes32 positionKey = keccak256(abi.encodePacked(_toLower(positions[p])));
            uint256[] memory positionCandidateIndices = candidatesPerPosition[positionKey];
            
            if (positionCandidateIndices.length <= 1) continue;
            
            // Find max votes for this position
            uint256 maxVotes = 0;
            for (uint256 i = 0; i < positionCandidateIndices.length; i++) {
                uint256 candidateIndex = positionCandidateIndices[i];
                if (candidates[candidateIndex].voteCount > maxVotes) {
                    maxVotes = candidates[candidateIndex].voteCount;
                }
            }
            
            if (maxVotes == 0) continue; // No votes cast for this position
            
            // Count tied candidates
            uint256[] memory tiedCandidateIndices = new uint256[](positionCandidateIndices.length);
            uint256 tiedCount = 0;
            
            for (uint256 j = 0; j < positionCandidateIndices.length; j++) {
                uint256 candidateIndex = positionCandidateIndices[j];
                if (candidates[candidateIndex].voteCount == maxVotes) {
                    tiedCandidateIndices[tiedCount] = candidateIndex;
                    tiedCount++;
                }
            }
            
            if (tiedCount > 1) {
                // Tie detected - break by timestamp
                uint256 earliestTimestamp = type(uint256).max;
                uint256 winnerIndex = tiedCandidateIndices[0];
                
                for (uint256 k = 0; k < tiedCount; k++) {
                    uint256 candidateIndex = tiedCandidateIndices[k];
                    if (candidates[candidateIndex].addedTimestamp < earliestTimestamp) {
                        earliestTimestamp = candidates[candidateIndex].addedTimestamp;
                        winnerIndex = candidateIndex;
                    }
                }
                
                // Create final tied candidates array
                uint256[] memory finalTiedCandidates = new uint256[](tiedCount);
                for (uint256 m = 0; m < tiedCount; m++) {
                    finalTiedCandidates[m] = tiedCandidateIndices[m];
                }
                
                tieBreakResults[currentElectionRound][positionKey] = TieBreakResult({
                    tiedCandidateIndices: finalTiedCandidates,
                    winnerIndex: winnerIndex,
                    method: "timestamp",
                    resolved: true
                });
                
                emit TieDetected(currentElectionRound, positions[p], finalTiedCandidates, maxVotes);
                emit TieBrokenByTimestamp(currentElectionRound, positions[p], winnerIndex, candidates[winnerIndex].name);
            }
        }
    }
}