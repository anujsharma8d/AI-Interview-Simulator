# 🎯 InterviewAI — AI Interview Simulator

A full-stack mock interview platform where you practice with an AI interviewer, get instant feedback, and track your progress over time.

---

## ✨ Features

- **AI-Powered Questions** — GPT-4o-mini generates role-specific questions per difficulty
- **Instant Feedback** — Score (0–10), strengths, weaknesses, improvement tips, model answers
- **Voice Input** — Answer hands-free via Web Speech API
- **Progress Dashboard** — Score trend charts, role performance, interview history
- **Leaderboard** — Global rankings by average score
- **JWT Auth** — Secure register/login with token-based sessions
- **Dark UI** — Modern, minimal SaaS-style design with Tailwind CSS

---

## 🗂️ Project Structure

```
/
├── client/                  # React + Vite frontend
│   ├── src/
│   │   ├── pages/           # Home, Login, Register, Setup, Interview, Results, Dashboard, Leaderboard
│   │   ├── components/      # Navbar, LoadingSpinner, ScoreBadge, ProtectedRoute
│   │   ├── context/         # AuthContext (JWT state)
│   │   └── lib/             # Axios API instance
│   └── ...
│
└── server/                  # Node.js + Express backend
    ├── controllers/         # authController, interviewController, dashboardController
    ├── models/              # User.js, Interview.js (Mongoose)
    ├── routes/              # auth.js, interview.js, dashboard.js
    ├── middleware/          # auth.js (JWT protect)
    └── index.js             # Entry point
```

---

## ⚙️ Prerequisites

- **Node.js** v18+
- **MongoDB** — local install or [MongoDB Atlas](https://www.mongodb.com/atlas) (free tier)
- **OpenAI API Key** — [platform.openai.com](https://platform.openai.com)

---

## 🚀 Setup & Run

### 1. Clone / open the project

```bash
# Already in the project directory
```

### 2. Configure environment variables

Edit `server/.env`:

```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/ai-interview-simulator
JWT_SECRET=your_super_secret_key_here
OPENAI_API_KEY=sk-...your_openai_key...
CLIENT_URL=http://localhost:5173
```

> **MongoDB Atlas**: Replace `MONGODB_URI` with your Atlas connection string.
> **OpenAI**: Get your key at https://platform.openai.com/api-keys

### 3. Start MongoDB (if running locally)

```bash
# macOS (Homebrew)
brew services start mongodb-community

# Windows
net start MongoDB

# Or use MongoDB Atlas — no local install needed
```

### 4. Run the backend

Open a terminal:

```bash
cd server
npm run dev
# Server starts on http://localhost:5000
```

### 5. Run the frontend

Open another terminal:

```bash
cd client
npm run dev
# App opens on http://localhost:5173
```

---

## 🔑 Environment Variables

| Variable | Description | Required |
|---|---|---|
| `PORT` | Server port (default: 5000) | No |
| `MONGODB_URI` | MongoDB connection string | Yes |
| `JWT_SECRET` | Secret for signing JWT tokens | Yes |
| `OPENAI_API_KEY` | Your OpenAI API key | Yes |
| `CLIENT_URL` | Frontend URL for CORS | Yes |

---

## 📡 API Endpoints

### Auth
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login, returns JWT |
| GET | `/api/auth/me` | Get current user (protected) |

### Interview
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/interview/start` | Start a new interview session |
| POST | `/api/interview/question` | Get next AI-generated question |
| POST | `/api/interview/evaluate` | Submit answer, get AI feedback |
| GET | `/api/interview/:id` | Get interview by ID |
| PATCH | `/api/interview/:id/abandon` | Abandon an interview |

### Dashboard
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/dashboard/stats` | Aggregated user stats + charts |
| GET | `/api/dashboard/interviews` | Paginated interview history |
| GET | `/api/dashboard/leaderboard` | Top 10 global rankings |

---

## 🧠 AI Prompt Design

**Question generation** — System prompt includes role, difficulty, mode, and previously asked questions to avoid repetition.

**Answer evaluation** — Returns structured JSON:
```json
{
  "score": 7,
  "strengths": ["Clear explanation", "Good examples"],
  "weaknesses": ["Missing edge cases"],
  "improvement": "Discuss time complexity trade-offs",
  "correct_answer": "The ideal answer would cover..."
}
```

---

## 🎤 Voice Input

Uses the browser's built-in **Web Speech API** (`webkitSpeechRecognition`). Works in Chrome and Edge. Click the microphone icon in the interview screen to start/stop recording.

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, Tailwind CSS, Recharts |
| Backend | Node.js, Express |
| Database | MongoDB, Mongoose |
| Auth | JWT (jsonwebtoken), bcryptjs |
| AI | OpenAI API (gpt-4o-mini) |
| HTTP Client | Axios |

---

## 🔒 Security Notes

- Passwords are hashed with bcrypt (12 rounds)
- JWT tokens expire after 7 days
- All interview routes are protected by auth middleware
- Users can only access their own interview data
- Input validation via express-validator

---

## 🐛 Troubleshooting

**"OpenAI quota exceeded"** — Check your OpenAI billing at platform.openai.com/usage

**MongoDB connection error** — Ensure MongoDB is running or your Atlas URI is correct

**CORS error** — Make sure `CLIENT_URL` in `.env` matches your frontend URL exactly

**Voice input not working** — Use Chrome or Edge; Safari has limited support
