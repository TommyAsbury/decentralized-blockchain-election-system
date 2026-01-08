import React, { useState, useEffect } from 'react';
import { Vote, BarChart3, Settings, Wallet } from 'lucide-react';
import { useWallet } from './hooks/useWallet';
import { useContract } from './hooks/useContract';
import { WalletConnection } from './components/WalletConnection';
import { AdminPanel } from './components/AdminPanel';
import { VoterPanel } from './components/VoterPanel';
import { ResultsPage } from './components/ResultsPage';
import { Button } from './components/ui/Button';
import { Alert } from './components/ui/Alert';

function App() {
  const { address, isConnected } = useWallet();
  const { callMethod } = useContract();
  const [activeTab, setActiveTab] = useState('vote');
  const [isAdmin, setIsAdmin] = useState(false);
  const [isCheckingAdmin, setIsCheckingAdmin] = useState(false);

  useEffect(() => {
    const checkAdminStatus = async () => {
      if (!address || !isConnected) {
        setIsAdmin(false);
        return;
      }

      setIsCheckingAdmin(true);
      try {
        const adminAddress = await callMethod('admin');
        setIsAdmin(address.toLowerCase() === adminAddress.toLowerCase());
      } catch (err) {
        console.error('Error checking admin status:', err);
        setIsAdmin(false);
      } finally {
        setIsCheckingAdmin(false);
      }
    };

    checkAdminStatus();
  }, [address, isConnected, callMethod]);

  const tabs = [
    { id: 'vote', label: 'Vote', icon: Vote },
    { id: 'results', label: 'Results', icon: BarChart3 },
    ...(isAdmin ? [{ id: 'admin', label: 'Admin', icon: Settings }] : []),
  ];

  if (!isConnected) {
    return (
      <div className="min-h-screen bg-gray-900 text-white flex flex-col items-center justify-center p-4 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-gray-800 to-gray-900 opacity-50"></div>
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-500 rounded-full mix-blend-screen filter blur-3xl opacity-20 animate-pulse"></div>
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-500 rounded-full mix-blend-screen filter blur-3xl opacity-20 animate-pulse animation-delay-2000"></div>
        
        <div className="relative z-10 flex flex-col items-center text-center">
          <div className="w-24 h-24 bg-white bg-opacity-10 rounded-full flex items-center justify-center mx-auto mb-6 backdrop-blur-sm border border-white border-opacity-20">
            <Wallet className="w-12 h-12 text-white" />
          </div>
          <h1 className="text-5xl font-bold text-white mb-4">
            Connect Your Wallet
          </h1>
          <p className="text-gray-400 max-w-md mb-8">
            To get started, please connect your wallet. This will allow you to vote and participate in the decentralized election process.
          </p>
          <WalletConnection />
        </div>

        <div className="absolute bottom-4 text-gray-400 text-sm z-10">
          <p>Powered by Ethereum • Built with React & Vite</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
                <Vote className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">
                  Decentralized Voting
                </h1>
                <p className="text-sm text-gray-600">
                  Blockchain-powered elections
                </p>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              {isAdmin && (
                <span className="px-3 py-1 bg-purple-100 text-purple-800 text-sm font-medium rounded-full">
                  Admin
                </span>
              )}
              <WalletConnection />
            </div>
          </div>
        </div>
      </header>

      {/* Navigation */}
      <nav className="bg-white border-b border-gray-200">
        <div className="container mx-auto px-4">
          <div className="flex space-x-8">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center space-x-2 py-4 px-2 border-b-2 font-medium text-sm transition-colors ${
                    activeTab === tab.id
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {isCheckingAdmin ? (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Checking permissions...</p>
          </div>
        ) : (
          <>
            {activeTab === 'vote' && <VoterPanel />}
            {activeTab === 'results' && <ResultsPage />}
            {activeTab === 'admin' && isAdmin && <AdminPanel />}
            {activeTab === 'admin' && !isAdmin && (
              <Alert type="error">
                You don't have admin permissions to access this section.
              </Alert>
            )}
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 mt-12">
        <div className="container mx-auto px-4 py-6">
          <div className="text-center text-gray-600 text-sm">
            <p>
              Powered by Ethereum blockchain • Built with React & JavaScript
            </p>
            <p className="mt-1">
              Secure • Transparent • Decentralized
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
