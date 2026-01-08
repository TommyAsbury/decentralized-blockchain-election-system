// Type definitions as JSDoc comments for better IDE support

/**
 * @typedef {Object} Candidate
 * @property {string} name
 * @property {string} positionKey
 * @property {string} position
 * @property {string} ipfsHash
 * @property {number} voteCount
 * @property {number} addedTimestamp
 */

/**
 * @typedef {Object} VoterStatus
 * @property {boolean} isRegistered
 * @property {boolean} hasVoted
 */

/**
 * @typedef {Object} ElectionState
 * @property {boolean} isActive
 * @property {number} currentRound
 * @property {number} totalCandidates
 * @property {number} totalVoters
 */

/**
 * @typedef {Object} RunoffStatus
 * @property {boolean} active
 * @property {number[]} candidateIndices
 */

/**
 * @typedef {Object} TieBreakStatus
 * @property {boolean} hasTie
 * @property {boolean} resolved
 * @property {number[]} tiedCandidates
 * @property {number} winnerIndex
 * @property {string} method
 */

/**
 * @typedef {Object} WalletState
 * @property {string|null} address
 * @property {boolean} isConnected
 * @property {boolean} isAdmin
 * @property {number|null} chainId
 */

/**
 * @typedef {Object} TransactionState
 * @property {boolean} loading
 * @property {string|null} hash
 * @property {string|null} error
 */

export {};