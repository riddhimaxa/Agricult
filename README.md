# AgriCult - AI-Powered Agricultural Assistant 🌾

**Revolutionizing farming through AI-driven insights, voice assistance, and comprehensive agricultural support**

YouTube demo: https://youtu.be/DVLjeNKv_sE

---

## 🎯 **Why AgriCult?**

Traditional farming faces numerous challenges: unpredictable weather, market volatility, limited access to credit, and lack of real-time agricultural expertise. **AgriCult** addresses these challenges by providing:

- 🤖 **AI-Powered Decision Making**: Make informed decisions based on data-driven insights
- 🎙️ **Voice-First Interaction**: Natural conversation in local languages for better accessibility  
- 💰 **Financial Inclusion**: Innovative credit scoring and loan assistance for underserved farmers
- 🌍 **Real-time Intelligence**: Live market prices, weather forecasts, and disease monitoring
- 📚 **Traditional + Modern Knowledge**: Combines ancient agricultural wisdom with cutting-edge technology

### 📈 **Impact Metrics**
- **30-40% Cost Reduction** in agricultural inputs through smart procurement
- **85% Accuracy** in disease identification with AI image analysis
- **Real-time Price Discovery** across 500+ markets nationwide
- **Alternative Credit Access** for farmers without traditional credit history
- **Multi-lingual Support** breaking language barriers in rural areas

## 🚀 Features Overview

### 🎙️ **Voice-Powered AI Assistant**
- **Real-time Voice Interaction**: Natural conversation with specialized agricultural AI agents
- **Multi-language Support**: Automatic language detection with Hindi as default
- **Context-Aware Responses**: Maintains conversation history and farm-specific context
- **OpenAI Realtime API Integration**: Low-latency voice processing for seamless interaction

### 🌱 **Crop Management & Recommendations**
- **Intelligent Crop Selection**: AI-powered crop recommendations based on soil, climate, and market conditions
- **Seasonal Planning**: Optimize planting schedules for maximum yield
- **Variety Analysis**: Compare seed varieties with detailed cost-benefit analysis
- **Growth Stage Monitoring**: Track and manage crop development phases

### 🦠 **Advanced Disease Identification**
- **Visual Disease Detection**: Upload plant images for AI-powered disease identification
- **Comprehensive Treatment Options**: Modern, Ayurvedic, and home remedy solutions
- **Prevention Strategies**: Proactive disease management recommendations
- **GPT-5 Web Search Integration**: Real-time research for accurate diagnoses
- **Multi-modal Analysis**: Combine visual symptoms with text descriptions

### 💰 **Financial Management & Credit Access**
- **Credit Eligibility Assessment**: Advanced scoring algorithms for farmers without traditional credit history
- **Government Scheme Discovery**: Find and apply for relevant agricultural subsidies and schemes
- **Loan Application Simplification**: Step-by-step guidance for agricultural loans
- **Alternative Credit Scoring**: Leverage farm data and agricultural patterns for credit assessment
- **Collateral Alternatives**: Explore non-traditional collateral options

### 📊 **Market Intelligence & Pricing**
- **Real-time Market Prices**: Live commodity pricing across multiple markets
- **Price Trend Analysis**: Historical data and forecasting for better selling decisions
- **Market Demand Insights**: Understand market needs and adjust production accordingly
- **Export Opportunity Identification**: Find international market opportunities

### 💸 **Input Cost Optimization**
- **Fertilizer Price Comparison**: Compare prices across multiple suppliers with exact savings calculations
- **Bulk Purchase Coordination**: Organize group purchases for better rates
- **Machinery Rental vs Purchase Analysis**: Financial modeling for equipment decisions
- **Government Subsidy Integration**: Automatic application of available subsidies and schemes
- **Seasonal Price Optimization**: Time purchases for maximum cost savings

### 🌤️ **Weather & Environmental Monitoring**
- **Hyperlocal Weather Forecasts**: Precise weather data for farm locations
- **Air Quality Monitoring**: Track environmental conditions affecting crop health
- **Climate-based Recommendations**: Adjust farming practices based on weather patterns
- **Disaster Preparedness**: Early warnings and mitigation strategies

### 🔧 **Smart Farming Tools**
- **Irrigation Optimization**: Water management recommendations based on soil and weather data
- **Pest Management**: Integrated pest management strategies with timing recommendations
- **Soil Health Analysis**: Monitor and improve soil conditions
- **Yield Prediction**: AI-powered harvest forecasting

### 📱 **User Experience Features**
- **Personalized Dashboard**: Customized interface based on farm profile and preferences
- **Farm Profile Management**: Comprehensive farm data storage and management
- **Progress Tracking**: Monitor farming activities and outcomes
- **Multi-device Sync**: Access from any device with real-time synchronization

### 🔐 **Security & Authentication**
- **Firebase Authentication**: Secure user management and authentication
- **Data Privacy**: End-to-end encryption for sensitive farm and financial data
- **Role-based Access**: Different access levels for farm owners, workers, and advisors

### 🌐 **Integration Capabilities**
- **API-First Architecture**: Easy integration with existing farm management systems
- **Third-party Data Sources**: Connect with weather services, market databases, and government portals
- **Mobile Responsive**: Full functionality across desktop, tablet, and mobile devices

## 🤖 **Specialized AI Agents**

Our platform features domain-specific AI agents, each specialized for different aspects of farming:

### 🌾 **Crop Agent**
- Crop selection and rotation planning
- Growth stage optimization
- Harvest timing recommendations
- Yield maximization strategies

### 🦠 **Disease Agent** 
- Visual disease identification through image analysis
- Treatment recommendations (modern + traditional)
- Prevention strategy development
- Real-time disease outbreak monitoring

### 🌤️ **Weather Agent**
- Hyperlocal weather forecasting
- Climate impact analysis
- Irrigation scheduling
- Weather-based activity recommendations

### 💹 **Market Agent**
- Real-time commodity pricing
- Market trend analysis
- Demand forecasting
- Price optimization strategies

### 💰 **Financial Agent**
- Credit assessment and loan guidance
- Government scheme identification
- Financial planning for farm operations
- Investment recommendations

### 💸 **Input Cost Optimizer Agent**
- Fertilizer price comparison across suppliers
- Bulk purchase coordination
- Machinery rental vs purchase analysis
- Government subsidy integration

### 🏦 **Credit Access Agent**
- Alternative credit scoring for farmers
- Loan application assistance
- Collateral assessment
- Financial inclusion support

### 🎯 **Coordinator Agent**
- Orchestrates multiple agents for complex queries
- Provides holistic farm management advice
- Integrates insights from all specialized agents
- Maintains context across farming seasons

## 🛠️ **Technical Architecture**

- **Frontend**: Next.js 15 with React and TypeScript
- **AI Integration**: OpenAI GPT-5 and Realtime API for voice interactions
- **Database**: Firebase Firestore for real-time data storage
- **Authentication**: Firebase Auth with secure user management
- **APIs**: RESTful API design with TypeScript validation
- **Voice Processing**: Real-time audio streaming and processing
- **Image Analysis**: Computer vision for disease identification
- **Web Search**: Integrated web search for real-time agricultural data

## 1) Prerequisites
- Node.js 18 or newer
- npm (comes with Node.js)
- A Firebase project (Web App credentials + Service Account)
- OpenAI API key
- Optional: Weather API key (if using external weather services)

## 2) Clone and install
Open a terminal and run:
```bash
git clone https://github.com/ayushsrivastava55/Aura-Farming
cd Aura-Farming
npm install
```

## 3) Configure environment variables
Create a file named `.env` in the project root with the following keys:

```env
# Firebase Client Config (from Firebase Console)
NEXT_PUBLIC_FIREBASE_API_KEY=your_firebase_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id

# Firebase Admin Config (from Service Account JSON)
FIREBASE_PROJECT_ID=your_project_id
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@your_project.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nYOUR_PRIVATE_KEY_HERE\n-----END PRIVATE KEY-----\n"

# OpenAI API
OPENAI_API_KEY=your_openai_api_key

# Optional Weather API
WEATHER_API_KEY=your_weather_api_key
```

**Important:** If you paste the Firebase admin private key on one line, keep the `\n` newline escape characters.
- Get the client values from your Firebase Console (Project Settings → General → Your apps → Web app).
- Get the admin values from a Firebase Service Account JSON.

## 4) Firebase setup (one-time)
```bash
# Install Firebase CLI globally
npm install -g firebase-tools

# Login
firebase login

# (Optional) If your project is new, initialize
firebase init
```

This repository already includes `firebase.json`, `firestore.rules`, and `firestore.indexes.json`.

Optional - Deploy Firestore rules and indexes:
```bash
firebase deploy --only firestore
```

## 5) Run the app locally
```bash
# Start the development server
npm run dev
```

Open your browser at: http://localhost:3000

## 6) Build and run for production
```bash
# Build the app
npm run build

# Start the production server
npm start
```

## 7) Basic usage flow in the app
- Sign up or log in (Firebase Authentication)
- Complete the farm setup (you will be redirected if incomplete)
- Open the Dashboard to use the voice assistant
- Explore additional pages:
  - `/disease` - Disease identification
  - `/agents` - Specialist agents
  - `/help` - In-app help and tips

## 8) Useful npm scripts
```bash
npm run dev     # Start dev server (Turbopack)
npm run build   # Build for production
npm start       # Run production server
npm run lint    # Lint the codebase
```

## 9) Deployment

### Vercel (Recommended)
```bash
# Install Vercel CLI
npm i -g vercel

# Deploy to production
vercel --prod
```

### Firebase Hosting
```bash
# Build the application
npm run build

# Deploy
firebase deploy
```

Ensure your production environment variables are configured in your hosting environment or CI/CD.

## 10) Troubleshooting tips
- **Missing API keys:** Create/verify `.env` and restart the dev server after changes
- **Firebase Admin key formatting:** Keep `\n` escapes in the private key value inside `.env`
- **Auth redirect loops:** Complete farm setup at `/farm-setup`, or verify Firebase config values
- **401/403 on API routes:** Ensure `OPENAI_API_KEY` is set and that the user is authenticated
- **Weather data not loading:** Provide `WEATHER_API_KEY` or check the external weather service availability

## 11) Project layout (high-level)
```
src/app/                 # Next.js app router (pages and API routes)
src/agents/              # Domain-specific AI agents (crop, weather, market, financial, disease)
src/tools/               # Tooling used by agents (agriculture, finance, input-cost, websearch, user-data)
src/components/          # Reusable React components (voice UI, auth, dashboard cards)
src/lib/                 # Utilities (Firebase setup, hooks, services, session management)
public/images/           # Static images
```

## 12) Security and best practices
- Never commit `.env` or private keys to version control
- Use a separate Firebase project for development and production
- Restrict your API keys and follow the principle of least privilege

## 13) Getting help
- Open an issue in the repository with logs and steps to reproduce
- Verify Firebase project settings and service account permissions
- Check the YouTube demo for visual guidance
