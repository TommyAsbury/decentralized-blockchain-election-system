import React, { useState } from 'react';
import { Plus, Users, Play, Square, RotateCcw, AlertTriangle } from 'lucide-react';
import { useContract } from '../hooks/useContract';
import { useElectionData } from '../hooks/useElectionData';
import { useWallet } from '../hooks/useWallet';
import { Button } from './ui/Button';
import { Card, CardHeader, CardTitle } from './ui/Card';
import { Input, Textarea } from './ui/Input';
import { Modal } from './ui/Modal';
import { Alert } from './ui/Alert';

export const AdminPanel = () => {
  const { executeTransaction, isLoading } = useContract();
  const { electionState, refetch } = useElectionData();
  const { address } = useWallet();

  const [showAddCandidate, setShowAddCandidate] = useState(false);
  const [showRegisterVoter, setShowRegisterVoter] = useState(false);
  const [candidateForm, setCandidateForm] = useState({
    name: '',
    position: '',
    ipfsHash: '',
  });
  const [voterAddress, setVoterAddress] = useState('');
  const [bulkVoters, setBulkVoters] = useState('');
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const handleAddCandidate = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    try {
      await executeTransaction('addCandidate', [
        candidateForm.name,
        candidateForm.position,
        candidateForm.ipfsHash || 'QmDefault',
      ]);
      
      setSuccess('Candidate added successfully!');
      setCandidateForm({ name: '', position: '', ipfsHash: '' });
      setShowAddCandidate(false);
      refetch();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleRegisterVoter = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    try {
      await executeTransaction('registerVoter', [voterAddress]);
      setSuccess('Voter registered successfully!');
      setVoterAddress('');
      setShowRegisterVoter(false);
      refetch();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleBulkRegisterVoters = async () => {
    setError(null);
    setSuccess(null);

    const addresses = bulkVoters
      .split('\n')
      .map(addr => addr.trim())
      .filter(addr => addr.length > 0);

    if (addresses.length === 0) {
      setError('Please enter at least one address');
      return;
    }

    if (addresses.length > 50) {
      setError('Maximum 50 addresses allowed per batch');
      return;
    }

    try {
      await executeTransaction('registerVoters', [addresses]);
      setSuccess(`${addresses.length} voters registered successfully!`);
      setBulkVoters('');
      refetch();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleStartElection = async () => {
    setError(null);
    setSuccess(null);

    try {
      await executeTransaction('startElection');
      setSuccess('Election started successfully!');
      refetch();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleEndElection = async () => {
    setError(null);
    setSuccess(null);

    try {
      await executeTransaction('endElection');
      setSuccess('Election ended successfully!');
      refetch();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleResetElection = async () => {
    setError(null);
    setSuccess(null);

    if (!confirm('Are you sure you want to reset the election? This action cannot be undone.')) {
      return;
    }

    try {
      await executeTransaction('resetElection');
      setSuccess('Election reset successfully!');
      refetch();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Admin Panel</CardTitle>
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

        {/* Election Status */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-blue-50 p-4 rounded-lg">
            <div className="text-2xl font-bold text-blue-600">
              {electionState.totalCandidates}
            </div>
            <div className="text-sm text-blue-800">Total Candidates</div>
          </div>
          <div className="bg-green-50 p-4 rounded-lg">
            <div className="text-2xl font-bold text-green-600">
              {electionState.totalVoters}
            </div>
            <div className="text-sm text-green-800">Registered Voters</div>
          </div>
          <div className="bg-purple-50 p-4 rounded-lg">
            <div className="text-2xl font-bold text-purple-600">
              {electionState.currentRound}
            </div>
            <div className="text-sm text-purple-800">Current Round</div>
          </div>
          <div className="bg-yellow-50 p-4 rounded-lg">
            <div className={`text-2xl font-bold ${electionState.isActive ? 'text-green-600' : 'text-red-600'}`}>
              {electionState.isActive ? 'Active' : 'Inactive'}
            </div>
            <div className="text-sm text-gray-600">Election Status</div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <Button
            onClick={() => setShowAddCandidate(true)}
            className="w-full"
            disabled={electionState.isActive}
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Candidate
          </Button>

          <Button
            onClick={() => setShowRegisterVoter(true)}
            variant="secondary"
            className="w-full"
            disabled={electionState.isActive}
          >
            <Users className="w-4 h-4 mr-2" />
            Register Voter
          </Button>

          {!electionState.isActive ? (
            <Button
              onClick={handleStartElection}
              variant="primary"
              className="w-full"
              loading={isLoading}
              disabled={electionState.totalCandidates === 0 || electionState.totalVoters === 0}
            >
              <Play className="w-4 h-4 mr-2" />
              Start Election
            </Button>
          ) : (
            <Button
              onClick={handleEndElection}
              variant="danger"
              className="w-full"
              loading={isLoading}
            >
              <Square className="w-4 h-4 mr-2" />
              End Election
            </Button>
          )}

          <Button
            onClick={handleResetElection}
            variant="outline"
            className="w-full md:col-span-2 lg:col-span-1"
            loading={isLoading}
            disabled={electionState.isActive}
          >
            <RotateCcw className="w-4 h-4 mr-2" />
            Reset Election
          </Button>
        </div>

        {electionState.isActive && (
          <Alert type="info" className="mt-4">
            <AlertTriangle className="w-4 h-4 mr-2" />
            Election is currently active. Some admin functions are disabled.
          </Alert>
        )}
      </Card>

      {/* Bulk Voter Registration */}
      <Card>
        <CardHeader>
          <CardTitle>Bulk Voter Registration</CardTitle>
        </CardHeader>
        
        <div className="space-y-4">
          <Textarea
            label="Voter Addresses (one per line)"
            placeholder="0x1234...&#10;0x5678...&#10;0x9abc..."
            value={bulkVoters}
            onChange={(e) => setBulkVoters(e.target.value)}
            rows={6}
            disabled={electionState.isActive}
          />
          
          <Button
            onClick={handleBulkRegisterVoters}
            loading={isLoading}
            disabled={electionState.isActive || !bulkVoters.trim()}
            className="w-full"
          >
            Register Voters
          </Button>
        </div>
      </Card>

      {/* Add Candidate Modal */}
      <Modal
        isOpen={showAddCandidate}
        onClose={() => setShowAddCandidate(false)}
        title="Add New Candidate"
      >
        <form onSubmit={handleAddCandidate} className="space-y-4">
          <Input
            label="Candidate Name"
            value={candidateForm.name}
            onChange={(e) => setCandidateForm(prev => ({ ...prev, name: e.target.value }))}
            required
            placeholder="Enter candidate name"
          />
          
          <Input
            label="Position"
            value={candidateForm.position}
            onChange={(e) => setCandidateForm(prev => ({ ...prev, position: e.target.value }))}
            required
            placeholder="e.g., President, Vice President"
          />
          
          <Input
            label="IPFS Hash (optional)"
            value={candidateForm.ipfsHash}
            onChange={(e) => setCandidateForm(prev => ({ ...prev, ipfsHash: e.target.value }))}
            placeholder="QmHash... (for candidate image)"
            helperText="Leave empty to use default placeholder"
          />
          
          <div className="flex space-x-3 pt-4">
            <Button type="submit" loading={isLoading} className="flex-1">
              Add Candidate
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowAddCandidate(false)}
              className="flex-1"
            >
              Cancel
            </Button>
          </div>
        </form>
      </Modal>

      {/* Register Voter Modal */}
      <Modal
        isOpen={showRegisterVoter}
        onClose={() => setShowRegisterVoter(false)}
        title="Register New Voter"
      >
        <form onSubmit={handleRegisterVoter} className="space-y-4">
          <Input
            label="Voter Address"
            value={voterAddress}
            onChange={(e) => setVoterAddress(e.target.value)}
            required
            placeholder="0x..."
            pattern="^0x[a-fA-F0-9]{40}$"
            helperText="Enter a valid Ethereum address"
          />
          
          <div className="flex space-x-3 pt-4">
            <Button type="submit" loading={isLoading} className="flex-1">
              Register Voter
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowRegisterVoter(false)}
              className="flex-1"
            >
              Cancel
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};