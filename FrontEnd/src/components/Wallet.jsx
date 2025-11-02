import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Wallet as WalletIcon, Send, RefreshCw, Copy, ExternalLink, AlertCircle } from "lucide-react";
import { useWallet } from "@/contexts/WalletContext";
import { useState } from "react";
import { toast } from "react-toastify";

const Wallet = () => {
  const {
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
  } = useWallet();

  const [sendTo, setSendTo] = useState('');
  const [sendAmount, setSendAmount] = useState('');
  const [isSending, setIsSending] = useState(false);

  const handleConnect = async () => {
    try {
      await connectWallet();
      toast.success('Wallet connected successfully!');
    } catch (err) {
      toast.error(err.message || 'Failed to connect wallet');
    }
  };

  const handleDisconnect = () => {
    disconnectWallet();
    toast.info('Wallet disconnected');
  };

  const handleSend = async () => {
    if (!sendTo || !sendAmount) {
      toast.error('Please enter recipient address and amount');
      return;
    }

    if (parseFloat(sendAmount) <= 0) {
      toast.error('Amount must be greater than 0');
      return;
    }

    if (parseFloat(sendAmount) > parseFloat(balance)) {
      toast.error('Insufficient balance');
      return;
    }

    setIsSending(true);
    try {
      const txHash = await sendTransaction(sendTo, sendAmount);
      toast.success('Transaction sent successfully!');
      console.log('Transaction hash:', txHash);
      setSendTo('');
      setSendAmount('');
    } catch (err) {
      toast.error(err.message || 'Failed to send transaction');
    } finally {
      setIsSending(false);
    }
  };

  const copyToClipboard = (text, label) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copied to clipboard!`);
  };

  const truncateAddress = (addr) => {
    if (!addr) return '';
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
  };

  return (
    <Card className="border-0 shadow-lg">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-xl text-foreground flex items-center gap-2">
              <WalletIcon className="w-5 h-5 text-primary" />
              Smart Wallet
            </CardTitle>
            <CardDescription>Blockchain wallet powered by Alchemy</CardDescription>
          </div>
          {isConnected && (
            <button
              onClick={() => updateBalance(smartAccountAddress)}
              className="p-2 hover:bg-muted rounded-lg transition-colors"
              disabled={isLoading}
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && (
          <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-lg flex items-start gap-2">
            <AlertCircle className="w-5 h-5 text-destructive mt-0.5" />
            <p className="text-sm text-destructive">{error}</p>
          </div>
        )}

        {!isConnected ? (
          <div className="text-center py-8">
            <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <WalletIcon className="w-8 h-8 text-primary" />
            </div>
            <h3 className="text-lg font-semibold mb-2">Connect Your Wallet</h3>
            <p className="text-sm text-muted-foreground mb-6">
              Connect MetaMask to access your smart wallet on Base Sepolia testnet
            </p>
            <button
              onClick={handleConnect}
              disabled={isLoading}
              className="px-6 py-3 bg-gradient-to-r from-primary to-primary-glow text-white rounded-lg font-medium hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? 'Connecting...' : 'Connect Wallet'}
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Wallet Info */}
            <div className="space-y-3">
              <div className="p-4 bg-gradient-to-br from-primary/10 to-success/10 rounded-lg">
                <p className="text-xs text-muted-foreground mb-1">Wallet Address</p>
                <div className="flex items-center justify-between">
                  <p className="font-mono text-sm">{truncateAddress(address)}</p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => copyToClipboard(address, 'Address')}
                      className="p-1.5 hover:bg-muted rounded transition-colors"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                    <a
                      href={`https://sepolia.basescan.org/address/${address}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-1.5 hover:bg-muted rounded transition-colors"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>
                </div>
              </div>
            </div>

            {/* Balance */}
            <div className="p-6 bg-gradient-to-br from-primary to-primary-glow rounded-lg text-white">
              <p className="text-sm opacity-90 mb-1">Balance</p>
              <p className="text-3xl font-bold">{parseFloat(balance).toFixed(6)} ETH</p>
              <p className="text-xs opacity-75 mt-1">Base Sepolia Testnet</p>
            </div>

            {/* Send Transaction */}
            <div className="space-y-3">
              <h4 className="font-semibold text-sm">Send Transaction</h4>
              <div className="space-y-3">
                <div>
                  <label className="text-xs text-muted-foreground mb-1.5 block">
                    Recipient Address
                  </label>
                  <input
                    type="text"
                    value={sendTo}
                    onChange={(e) => setSendTo(e.target.value)}
                    placeholder="0x..."
                    className="w-full px-3 py-2 bg-muted/30 border border-border rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground mb-1.5 block">
                    Amount (ETH)
                  </label>
                  <input
                    type="number"
                    value={sendAmount}
                    onChange={(e) => setSendAmount(e.target.value)}
                    placeholder="0.0"
                    step="0.001"
                    min="0"
                    className="w-full px-3 py-2 bg-muted/30 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <button
                  onClick={handleSend}
                  disabled={isSending || !sendTo || !sendAmount}
                  className="w-full px-4 py-3 bg-primary text-white rounded-lg font-medium hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  <Send className="w-4 h-4" />
                  {isSending ? 'Sending...' : 'Send Transaction'}
                </button>
              </div>
            </div>

            {/* Disconnect Button */}
            <button
              onClick={handleDisconnect}
              className="w-full px-4 py-2 border border-border rounded-lg text-sm hover:bg-muted/50 transition-colors"
            >
              Disconnect Wallet
            </button>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default Wallet;
