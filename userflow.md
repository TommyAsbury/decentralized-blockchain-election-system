# User Flow and Use Cases for Decentralized Voting DApp

## Overview
This decentralized voting application enables an admin to manage elections by adding candidates and registering voters, and allows registered voters to cast votes for candidates. The system handles election rounds, tie-breaking, and displays results in real-time.

---

## User Roles
- **Admin**
- **Voter**

---

## Admin User Flow

1. **Login / Connect Wallet**
   - Admin connects their Ethereum wallet.
   - Wallet connection and network are verified.

2. **Manage Candidates**
   - Add new candidates with name, position, and optional IPFS hash for image.
   - Candidates are stored and indexed by position.

3. **Manage Voters**
   - Register individual voters by Ethereum address.
   - Bulk register voters by submitting multiple addresses (max 50 per batch).

4. **Control Election**
   - Start the election once candidates and voters are registered.
   - End the election when voting period is over.
   - Reset the election to clear data and start a new round.

5. **Tie-Breaking**
   - Detect ties automatically after election ends.
   - Admin can manually break ties by selecting a winner.
   - Admin can start runoff elections for tied candidates.
   - End runoff elections and declare winners.

6. **View Election Status**
   - Monitor total candidates, registered voters, current round, and election active status.
   - Receive alerts for election state changes and errors.

---

## Voter User Flow

1. **Login / Connect Wallet**
   - Voter connects their Ethereum wallet.
   - Wallet connection and network are verified.
   - Voter registration status is checked.

2. **View Election Status**
   - If election is inactive, voter is informed to wait.
   - If not registered, voter is informed to contact admin.

3. **View Positions and Candidates**
   - Voter sees all positions available for voting.
   - Candidates are grouped by position with vote counts.

4. **Cast Votes**
   - Voter casts vote for one candidate per position.
   - If runoff election is active for a position, voter can cast runoff vote.
   - Voting buttons are disabled after vote is cast.
   - Success and error messages are displayed.

---

## Results Viewing Flow

1. **View Election Results**
   - Results page displays all positions with candidates and vote counts.
   - Winners are highlighted with trophy icons.
   - Total votes per position are shown.
   - Tie status alerts are displayed if applicable.
   - Results update in real-time every 10 seconds.

---

## Use Cases Summary

- **Admin Use Cases**
  - Add candidate
  - Register voter(s)
  - Start election
  - End election
  - Reset election
  - Break ties (manual or runoff)
  - View election statistics

- **Voter Use Cases**
  - Connect wallet
  - Check registration status
  - View candidates by position
  - Cast vote
  - Participate in runoff election if applicable

- **General Use Cases**
  - View election results
  - Handle tie-breaking scenarios
  - Real-time updates on election state and results

---

## Notes

- The system requires wallet connection and correct network (Ganache local network with chainId 1337).
- Admin functions are disabled during active elections.
- Voters cannot vote more than once per position per election round.
- Tie-breaking is handled automatically or by admin intervention.
- Runoff elections allow voters to re-cast votes for tied positions.

This user flow document can be used to create flowcharts illustrating the interactions and processes within the decentralized voting system.
