# AI Interview Simulator 🎯

Full-stack AI-powered interview practice platform with real-time face analysis, voice input, and instant feedback.

## ✨ Features

- 🤖 **AI-Generated Questions** - Role-specific interview questions powered by Groq AI
- 🎤 **Voice Input** - Answer questions using speech-to-text
- 📹 **Face Analysis** - Real-time facial expression and eye contact tracking
- 📊 **Instant Feedback** - Detailed evaluation with strengths, weaknesses, and improvements
- 🔐 **OTP Authentication** - Secure email verification for registration and login
- 📈 **Progress Tracking** - Dashboard with performance analytics
- 🏆 **Leaderboard** - Compare your scores with other users

## 🚀 Quick Start (Local Development)

### Prerequisites
- Node.js 18+
- MongoDB (local or Atlas)
- Gmail account (for OTP emails)

### Installation

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd ai-interview-simulator
   ```

2. **Install dependencies**
   ```bash
   npm run install:all
   ```

3. **Configure environment variables**
   
   Create `server/.env`:
   ```bash
   PORT=8000
   MONGODB_URI=mongodb://localhost:27017/ai-interview-simulator
   JWT_SECRET=your_secret_key_here
   GROQ_API_KEY=your_groq_api_key
   EMAIL_SERVICE=gmail
   EMAIL_USER=your_gmail@gmail.com
   EMAIL_PASS=your_gmail_app_password
   CLIENT_URL=http://localhost:3000
   ```

4. **Download face analysis models**
   ```bash
   cd client
   npm run download-models
   cd ..
   ```

5. **Start development servers**
   ```bash
   # Terminal 1 - Backend
   npm run dev:server

   # Terminal 2 - Frontend
   npm run dev:client
   ```

6. **Open browser**
   - Frontend: http://localhost:3000
   - Backend: http://localhost:8000

## 📦 Deployment

### Vercel (Recommended)

See [VERCEL_DEPLOYMENT.md](./VERCEL_DEPLOYMENT.md) for detailed instructions.

**Quick Steps:**
1. Deploy backend to Vercel (root: `server`)
2. Deploy frontend to Vercel (root: `client`)
3. Set environment variables in Vercel dashboard
4. Update `CLIENT_URL` in backend and `VITE_API_URL` in frontend

## 🛠️ Tech Stack

### Frontend
- React 18
- Vite
- TailwindCSS
- TensorFlow.js + face-api.js
- Recharts
- React Router
- Axios

### Backend
- Node.js + Express
- MongoDB + Mongoose
- JWT Authentication
- Nodemailer (OTP emails)
- Groq AI SDK
- Express Validator

## 📁 Project Structure

```
ai-interview-simulator/
├── client/                 # Frontend React app
│   ├── public/
│   │   └── models/        # Face-api.js models (auto-downloaded)
│   ├── src/
│   │   ├── components/    # Reusable components
│   │   ├── context/       # React context (Auth)
│   │   ├── lib/           # Utilities (API, face analysis)
│   │   └── pages/         # Route pages
│   └── package.json
├── server/                # Backend Express API
│   ├── controllers/       # Route controllers
│   ├── middleware/        # Auth middleware
│   ├── models/           # MongoDB models
│   ├── routes/           # API routes
│   ├── services/         # Email service
│   └── package.json
└── package.json          # Root package.json
```

## 🔑 Environment Variables

### Backend (`server/.env`)
- `MONGODB_URI` - MongoDB connection string
- `JWT_SECRET` - Secret for JWT tokens
- `GROQ_API_KEY` - Groq AI API key
- `EMAIL_USER` - Gmail address
- `EMAIL_PASS` - Gmail app password
- `CLIENT_URL` - Frontend URL
- `PORT` - Server port (default: 8000)

### Frontend (`client/.env.production`)
- `VITE_API_URL` - Backend API URL

## 🧪 Testing

```bash
# Test backend health
curl http://localhost:8000/api/health

# Test frontend build
cd client && npm run build

# Test production build locally
npm run build
npm start
```

## 📝 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/verify-otp` - Verify OTP
- `POST /api/auth/resend-otp` - Resend OTP
- `GET /api/auth/me` - Get current user

### Interview
- `POST /api/interview/start` - Start new interview
- `POST /api/interview/question` - Get next question
- `POST /api/interview/evaluate` - Submit answer for evaluation
- `GET /api/interview/:id` - Get interview details

### Dashboard
- `GET /api/dashboard/stats` - Get user statistics
- `GET /api/dashboard/history` - Get interview history
- `GET /api/dashboard/leaderboard` - Get leaderboard

## 🎨 Features in Detail

### Face Analysis
- Real-time facial expression detection (7 emotions)
- Eye contact tracking using facial landmarks
- Confidence scoring based on expressions
- Engagement metrics during answers
- Combined with AI feedback for comprehensive evaluation

### OTP Authentication
- Secure email verification for registration
- Two-factor authentication for login
- 10-minute OTP expiry
- Rate limiting and attempt tracking
- Beautiful HTML email templates

### AI Feedback
- Detailed scoring (0-10)
- Strengths and weaknesses analysis
- Actionable improvement suggestions
- Model answers for comparison
- Non-verbal communication insights

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Open a Pull Request

## 📄 License

MIT License - feel free to use this project for learning or commercial purposes.

## 🆘 Support

For deployment issues, see:
- [VERCEL_DEPLOYMENT.md](./VERCEL_DEPLOYMENT.md) - Vercel deployment guide
- [DEPLOYMENT.md](./DEPLOYMENT.md) - General deployment guide

## 🎯 Roadmap

- [ ] Video recording of interview sessions
- [ ] Advanced analytics dashboard
- [ ] Custom question banks
- [ ] Interview scheduling
- [ ] Peer review system
- [ ] Mobile app

---

Built with ❤️ using React, Node.js, and AI
