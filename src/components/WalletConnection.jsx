import React, { useState } from 'react';
import { Wallet, AlertCircle, CheckCircle } from 'lucide-react';
import { useWallet } from '../hooks/useWallet';
import { Button } from './ui/Button';
import { Alert } from './ui/Alert';

export const WalletConnection = () => {
  const { 
    address, 
    isConnected, 
    chainId, 
    connectWallet, 
    disconnectWallet, 
    switchNetwork 
  } = useWallet();
  
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState(null);

  const targetChainId = Number(import.meta.env.VITE_NETWORK_ID) || 1337;
  const isWrongNetwork = isConnected && chainId !== targetChainId;

  const handleConnect = async () => {
    setIsConnecting(true);
    setError(null);
    
    try {
      await connectWallet();
    } catch (err) {
      setError(err.message);
    } finally {
      setIsConnecting(false);
    }
  };

  const handleSwitchNetwork = async () => {
    try {
      await switchNetwork(targetChainId);
      setError(null);
    } catch (err) {
      setError(err.message);
    }
  };

  const formatAddress = (addr) => {
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
  };

  if (!isConnected) {
    return (
      <div className="space-y-4">
        <div className="text-center">
          <Wallet className="w-16 h-16 mx-auto text-gray-200 mb-4" />
          <h2 className="text-2xl font-bold text-white mb-2">
            Connect Your Wallet
          </h2>
          <p className="text-gray-100 mb-6">
            Connect your MetaMask wallet to participate in the election
          </p>
          
          <Button
            onClick={handleConnect}
            loading={isConnecting}
            size="lg"
            className="w-full sm:w-auto"
          >
            <Wallet className="w-5 h-5 mr-2" />
            Connect MetaMask
          </Button>
        </div>

        {error && (
          <Alert type="error" title="Connection Failed">
            {error}
          </Alert>
        )}
      </div>
    );
  }

  if (isWrongNetwork) {
    return (
      <div className="space-y-4">
        <Alert type="warning" title="Wrong Network">
          <div className="space-y-3">
            <p>
              You're connected to the wrong network. Please switch to the correct network to continue.
            </p>
            <Button onClick={handleSwitchNetwork} variant="outline">
              Switch Network
            </Button>
          </div>
        </Alert>
        
        {error && (
          <Alert type="error">
            {error}
          </Alert>
        )}
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between p-4 bg-green-50 border border-green-200 rounded-lg">
      <div className="flex items-center space-x-3">
        <CheckCircle className="w-5 h-5 text-green-600" />
        <div>
          <p className="text-sm font-medium text-green-800">
            Wallet Connected
          </p>
          <p className="text-sm text-green-600">
            {formatAddress(address)}
          </p>
        </div>
      </div>
      
      <Button
        onClick={disconnectWallet}
        variant="outline"
        size="sm"
      >
        Disconnect
      </Button>
    </div>
  );
};