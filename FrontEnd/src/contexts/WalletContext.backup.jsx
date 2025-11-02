import { createContext, useContext, useState, useEffect } from 'react';
import { createPublicClient, createWalletClient, custom, http, formatEther, parseEther } from 'viem';
import { baseSepolia } from 'viem/chains';
import { 
  createModularAccountAlchemyClient 
} from '@alchemy/aa-alchemy';
import { 
  LocalAccountSigner 
} from '@alchemy/aa-core';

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
  const [smartAccountAddress, setSmartAccountAddress] = useState(null);
  const [balance, setBalance] = useState('0');
  const [isConnected, setIsConnected] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [client, setClient] = useState(null);
  const [publicClient, setPublicClient] = useState(null);

  // Initialize public client
  useEffect(() => {
    const rpcUrl = import.meta.env.VITE_ALCHEMY_RPC_URL || 'https://base-sepolia.g.alchemy.com/v2/L0v438gDxaj2GpX7MSVaE';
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

      // Create a signer from the EOA (MetaMask account)
      const walletClient = createWalletClient({
        chain: baseSepolia,
        transport: custom(window.ethereum),
      });

      // Create the signer for the smart account
      const eoaSigner = new LocalAccountSigner(
        walletClient.account || {
          address: userAddress,
          signMessage: async ({ message }) => {
            return await window.ethereum.request({
              method: 'personal_sign',
              params: [message, userAddress],
            });
          },
          signTransaction: async (tx) => {
            return await window.ethereum.request({
              method: 'eth_signTransaction',
              params: [tx],
            });
          },
          signTypedData: async (typedData) => {
            return await window.ethereum.request({
              method: 'eth_signTypedData_v4',
              params: [userAddress, JSON.stringify(typedData)],
            });
          },
        }
      );

      // Create the Alchemy smart account client
      const apiKey = import.meta.env.VITE_ALCHEMY_API_KEY || 'L0v438gDxaj2GpX7MSVaE';
      const rpcUrl = import.meta.env.VITE_ALCHEMY_RPC_URL || 'https://base-sepolia.g.alchemy.com/v2/L0v438gDxaj2GpX7MSVaE';
      
      const smartAccountClient = await createModularAccountAlchemyClient({
        apiKey: apiKey,
        chain: baseSepolia,
        signer: eoaSigner,
        opts: {
          txMaxRetries: 10,
        },
      });

      setClient(smartAccountClient);
      
      // Get the smart account address
      const scaAddress = await smartAccountClient.getAddress();
      setSmartAccountAddress(scaAddress);

      // Get balance
      await updateBalance(scaAddress);

      setIsConnected(true);
      console.log('Connected! EOA:', userAddress, 'Smart Account:', scaAddress);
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
    setClient(null);
    setError(null);
  };

  // Send transaction
  const sendTransaction = async (to, amount) => {
    if (!client || !smartAccountAddress) {
      throw new Error('Wallet not connected');
    }

    setIsLoading(true);
    setError(null);

    try {
      // Send user operation using the smart account
      const { hash } = await client.sendUserOperation({
        uo: {
          target: to,
          data: '0x',
          value: parseEther(amount),
        },
      });

      // Wait for the user operation to be mined
      const txHash = await client.waitForUserOperationTransaction({
        hash,
      });

      // Update balance after transaction
      await updateBalance(smartAccountAddress);

      return txHash;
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
    if (smartAccountAddress && publicClient) {
      updateBalance(smartAccountAddress);
      const interval = setInterval(() => {
        updateBalance(smartAccountAddress);
      }, 10000); // Update every 10 seconds

      return () => clearInterval(interval);
    }
  }, [smartAccountAddress, publicClient]);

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
