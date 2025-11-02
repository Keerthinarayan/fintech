import { createContext, useContext, useState, useEffect } from 'react';
import { createPublicClient, createWalletClient, custom, http, formatEther, parseEther } from 'viem';
import { baseSepolia } from 'viem/chains';

const WalletContext = createContext(null);

export const useWallet = () => {
  const context = useContext(WalletContext);
  if (!context) {
    throw new Error('useWallet must be used within WalletProvider');
  }
  return context;
};

export const WalletProvider = ({ children }) => {
  const [address, setAddress] = useState(null);
  const [smartAccountAddress, setSmartAccountAddress] = useState(null); // Will be same as address for now
  const [balance, setBalance] = useState('0');
  const [isConnected, setIsConnected] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [publicClient, setPublicClient] = useState(null);
  const [walletClient, setWalletClient] = useState(null);

  // Initialize public client
  useEffect(() => {
    const rpcUrl = 'https://base-sepolia.g.alchemy.com/v2/L0v438gDxaj2GpX7MSVaE';
    const pubClient = createPublicClient({
      chain: baseSepolia,
      transport: http(rpcUrl),
    });
    setPublicClient(pubClient);
  }, []);

  // Connect wallet function
  const connectWallet = async () => {
    setIsLoading(true);
    setError(null);

    try {
      // Check if MetaMask is installed
      if (!window.ethereum) {
        throw new Error('MetaMask is not installed. Please install MetaMask to continue.');
      }

      // Request account access
      const accounts = await window.ethereum.request({
        method: 'eth_requestAccounts',
      });

      if (!accounts || accounts.length === 0) {
        throw new Error('No accounts found. Please unlock MetaMask.');
      }

      const userAddress = accounts[0];
      setAddress(userAddress);
      setSmartAccountAddress(userAddress); // For now, same as EOA

      // Create wallet client
      const wClient = createWalletClient({
        chain: baseSepolia,
        transport: custom(window.ethereum),
      });
      setWalletClient(wClient);

      // Get balance
      await updateBalance(userAddress);

      setIsConnected(true);
      console.log('Connected! Address:', userAddress);
    } catch (err) {
      console.error('Error connecting wallet:', err);
      setError(err.message || 'Failed to connect wallet');
      setIsConnected(false);
    } finally {
      setIsLoading(false);
    }
  };

  // Update balance
  const updateBalance = async (addressToCheck) => {
    if (!publicClient || !addressToCheck) return;

    try {
      const bal = await publicClient.getBalance({
        address: addressToCheck,
      });
      setBalance(formatEther(bal));
    } catch (err) {
      console.error('Error fetching balance:', err);
    }
  };

  // Disconnect wallet
  const disconnectWallet = () => {
    setAddress(null);
    setSmartAccountAddress(null);
    setBalance('0');
    setIsConnected(false);
    setWalletClient(null);
    setError(null);
  };

  // Send transaction
  const sendTransaction = async (to, amount) => {
    if (!walletClient || !address) {
      throw new Error('Wallet not connected');
    }

    setIsLoading(true);
    setError(null);

    try {
      // Send transaction
      const hash = await walletClient.sendTransaction({
        account: address,
        to: to,
        value: parseEther(amount),
        chain: baseSepolia,
      });

      console.log('Transaction sent:', hash);

      // Wait for confirmation (optional)
      if (publicClient) {
        await publicClient.waitForTransactionReceipt({ hash });
      }

      // Update balance after transaction
      await updateBalance(address);

      return hash;
    } catch (err) {
      console.error('Error sending transaction:', err);
      setError(err.message || 'Failed to send transaction');
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  // Listen to account changes
  useEffect(() => {
    if (window.ethereum) {
      const handleAccountsChanged = (accounts) => {
        if (accounts.length === 0) {
          disconnectWallet();
        } else if (accounts[0] !== address) {
          disconnectWallet();
        }
      };

      window.ethereum.on('accountsChanged', handleAccountsChanged);

      return () => {
        window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
      };
    }
  }, [address]);

  // Auto-refresh balance
  useEffect(() => {
    if (address && publicClient) {
      updateBalance(address);
      const interval = setInterval(() => {
        updateBalance(address);
      }, 10000); // Update every 10 seconds

      return () => clearInterval(interval);
    }
  }, [address, publicClient]);

  const value = {
    address,
    smartAccountAddress,
    balance,
    isConnected,
    isLoading,
    error,
    connectWallet,
    disconnectWallet,
    sendTransaction,
    updateBalance,
  };

  return (
    <WalletContext.Provider value={value}>
      {children}
    </WalletContext.Provider>
  );
};
