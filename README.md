# Finatics.AI - Next-Generation Financial Technology Platform

> **A comprehensive fintech platform that combines traditional banking services with cutting-edge blockchain technology and AI-powered financial intelligence.**

Finatics.AI is a modern financial management platform that empowers users to take control of their finances through intelligent automation, blockchain integration, and AI-driven insights. Whether you're tracking expenses, managing investments, setting financial goals, or exploring decentralized finance, Finatics.AI provides a unified, secure, and intelligent solution.

---

## 🌟 Key Features

### 🔗 **Blockchain Integration**

Finatics.AI seamlessly integrates blockchain technology to provide secure, decentralized financial services:

- **Smart Wallet Integration**: Connect your MetaMask wallet and manage crypto assets directly from the platform
- **Base Sepolia Testnet Support**: Built on Ethereum-compatible Base Sepolia network for fast, low-cost transactions
- **Blockchain Transactions**: Send and receive cryptocurrency directly through the platform with real-time balance tracking
- **Alchemy Integration**: Powered by Alchemy's reliable infrastructure for seamless blockchain connectivity
- **Web3 Wallet Support**: Full support for Ethereum-compatible wallets with secure transaction signing
- **Transaction History**: Track all your blockchain transactions with detailed transaction hashes and block explorer links

The platform uses **Viem** for type-safe Ethereum interactions, ensuring security and reliability in all blockchain operations.

### 🤖 **AI-Powered Financial Intelligence**

Leverage Google Gemini AI to get personalized financial insights and recommendations:

- **AI-Powered Goal Analysis**: Set financial goals and receive AI-generated investment plans with three risk profiles (Low, Medium, High)
  - Personalized SIP recommendations
  - Portfolio allocation strategies
  - Risk-adjusted return projections
  - Time horizon calculations

- **Intelligent Loan Analyzer**: Get AI-driven loan analysis with multiple repayment options
  - Credit score analysis based on financial history
  - EMI calculations with optimal tenure suggestions
  - Risk assessment for different loan amounts
  - Personalized repayment recommendations

- **Market Insights Generation**: Receive AI-generated market insights for Indian stock markets
  - Weekly market analysis and summaries
  - Technical pattern recognition
  - Sentiment analysis from news and social media
  - Quantitative market indicators
  - Sectoral trend predictions

- **Financial Chatbot**: 24/7 AI assistant for instant financial advice and guidance
- **Smart Recommendations**: AI-driven personalized suggestions based on your spending patterns and financial goals

All AI requests are logged and analyzed to continuously improve the quality of financial advice.

### 💰 **Comprehensive Financial Management**

- **Multi-Account Dashboard**: Unified view of all your financial accounts in one place
- **Real-Time Transaction Tracking**: Monitor income, expenses, and savings with automatic categorization
- **Investment Portfolio Management**: 
  - Track stocks and equity holdings
  - Monitor mutual funds
  - Fixed deposits tracking
  - Real-time stock price updates from NSE
  - Portfolio performance analytics

- **Smart Budgeting**: AI-powered budget analysis with spending pattern recognition
- **Financial Goals**: Set, track, and achieve your financial objectives with AI-driven planning
- **Expense Analytics**: Detailed reports and visualizations of your spending habits
- **Bank Account Linking**: Securely connect multiple bank accounts for comprehensive financial overview

---

## 🏗️ Architecture

### Backend
- **Framework**: Node.js with Express.js
- **Databases**: Dual Supabase architecture
  - **Banking DB**: Financial data (accounts, transactions, investments, holdings)
  - **Application DB**: User profiles, preferences, account mappings, AI request logs
- **AI Services**: Google Gemini AI integration for financial intelligence
- **Blockchain Services**: Alchemy RPC for Ethereum/Base network connectivity
- **Stock Data**: NSE (National Stock Exchange) integration for real-time prices

### Frontend
- **Framework**: React 18 with Vite
- **UI Library**: Tailwind CSS with custom components
- **Blockchain Integration**: Viem for Ethereum interactions
- **State Management**: React Context API for wallet and authentication state
- **Routing**: React Router for navigation

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ and npm
- MetaMask browser extension (for blockchain features)
- Supabase accounts (Banking DB and Application DB)
- Google Gemini API key

### Installation

1. **Clone the repository**
```bash
git clone <repository-url>
cd fintech.ai
```

2. **Backend Setup**
```bash
cd BackEnd
npm install
```

Create a `.env` file:
```env
# Banking Database
BANKING_DB_URL=your_banking_db_supabase_url

# Application Database
APP_DB_URL=your_app_db_supabase_url
APP_DB_ANON_KEY=your_app_db_anon_key

# Server Configuration
PORT=3000
NODE_ENV=development
FRONTEND_URL=http://localhost:5173

# AI Services
GEMINI_API_KEY=your_gemini_api_key
```

Start the backend server:
```bash
npm run dev
```

3. **Frontend Setup**
```bash
cd FrontEnd
npm install
```

Start the development server:
```bash
npm run dev
```

4. **Connect Your Wallet**
   - Install MetaMask browser extension
   - Switch to Base Sepolia testnet
   - Connect your wallet through the platform's wallet interface

---

## 📡 API Endpoints

### Dashboard
- `GET /api/dashboard?accountNumber=xxx` - Get comprehensive dashboard data
- `GET /api/dashboard/accounts` - Get account summaries
- `GET /api/dashboard/spending` - Get spending analysis

### AI Services
- `GET /api/ai-insights` - Get AI-powered market insights
- `POST /api/goals` - Create goal with AI analysis
- `POST /api/loan-analyzer` - Analyze loan with AI recommendations

### Blockchain & Investments
- `GET /api/investments?userId=xxx` - Get investment portfolio
- `GET /api/holdings/user/:userId` - Get stock holdings
- Real-time stock prices via NSE integration

### User Management
- `GET /api/users/:userId/profile` - Get user profile
- `POST /api/users/:userId/linked-accounts` - Link bank account

See `BackEnd/docs/API_DOCUMENTATION.md` for complete API documentation.

---

## 🛡️ Security Features

- **Bank-Level Encryption**: All financial data encrypted in transit and at rest
- **Secure Authentication**: Supabase Auth with PIN-based additional security
- **Wallet Security**: Transactions require explicit MetaMask approval
- **API Security**: Secure endpoints with proper authentication middleware
- **Data Privacy**: User data isolated across separate database schemas

---

## 🧪 Testing

The project includes comprehensive test suites:
- Dashboard endpoint tests
- Loan analyzer tests
- Goal analyzer tests
- Holdings integration tests
- AI insights tests

Run tests from the `BackEnd/test` directory using the provided PowerShell scripts.

---

## 📚 Documentation

- [API Documentation](./BackEnd/docs/API_DOCUMENTATION.md)
- [Database Schema](./BackEnd/docs/DATABASE_SCHEMA.md)
- [Goals API](./BackEnd/docs/GOALS_API_DOCUMENTATION.md)
- [Holdings API](./BackEnd/docs/HOLDINGS_API.md)
- [Real-time Stock Prices](./BackEnd/docs/REALTIME_STOCK_PRICES.md)

---

## 🛠️ Tech Stack

### Backend
- Node.js, Express.js
- Supabase (PostgreSQL)
- Google Gemini AI
- Alchemy (Blockchain RPC)
- NSE Stock API

### Frontend
- React 18, Vite
- Tailwind CSS
- Viem (Ethereum library)
- React Router
- React Context API

---

## 🎯 Use Cases

- **Personal Finance Management**: Track expenses, income, and savings across multiple accounts
- **Investment Tracking**: Monitor stocks, mutual funds, and other investments with real-time data
- **Goal Planning**: Set financial goals and get AI-powered investment strategies
- **Loan Analysis**: Evaluate loan options with AI-driven recommendations
- **Blockchain Finance**: Manage cryptocurrency assets alongside traditional finances
- **Market Intelligence**: Stay informed with AI-generated market insights and analysis

---

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

---

## 📝 License

This project is licensed under the MIT License.

---

## 📞 Support

For support, feature requests, or bug reports, please open an issue in the repository.

---

**Built with ❤️ using React, Node.js, Blockchain, and AI**

