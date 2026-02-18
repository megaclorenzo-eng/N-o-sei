# ⚡ PokéMMO Online

A Pokémon-style multiplayer browser game with real-time rooms, wild battles, PvP, shop, and progression.

## 🚀 Deploy on Replit (Recommended — Free Public URL)

1. Go to https://replit.com and sign up/log in
2. Click **"+ Create Repl"**
3. Choose **"Import from GitHub"** or click **"Upload folder"**
4. Upload all files in this folder (or paste code manually)
5. Make sure `package.json` and `server.js` are in the root
6. Click the **Run** button
7. Replit will install dependencies and start the server
8. Your public URL appears at the top: `https://your-repl-name.yourusername.repl.co`
9. Share that URL — anyone can open it in a browser!

## 🚀 Deploy on Railway (Alternative)

1. Go to https://railway.app and sign up
2. Click **"New Project" → "Deploy from GitHub repo"**
3. Push this folder to GitHub first, then connect repo
4. Railway auto-detects Node.js and runs `npm start`
5. Go to Settings → Domains → Generate Domain for public URL

## 🚀 Deploy on Render

1. Go to https://render.com → New → Web Service
2. Connect your GitHub repo
3. Build Command: `npm install`
4. Start Command: `node server.js`
5. Free tier gives you a public URL

## 🖥 Run Locally

```bash
npm install
node server.js
# Open http://localhost:3000
```

## 🎮 How to Play

### Single Player
1. Enter your trainer name
2. Pick a starter Pokémon (Bulbasaur, Charmander, Squirtle, or Pikachu)
3. Click **"PLAY SOLO"** to start immediately

### Multiplayer
1. Player 1: Register → **"CREATE ROOM"** → share the 6-character code
2. Player 2+: Register → enter code → **"JOIN ROOM"**
3. Host clicks **"START GAME"** (up to 8 players)

### Gameplay
- **WORLD tab**: Search for wild Pokémon → Attack/Capture/Flee
- **TEAM tab**: View your Pokémon, click to set active
- **SHOP tab**: Buy Poké Balls, potions, XP boosts with coins
- **PVP tab**: Challenge other players in your room to battles

### Battle System
- Attack deals damage → Pokémon gain EXP and level up
- Capture chance improves after dealing damage
- Defeating wild Pokémon gives coins + XP
- PvP winner gets 100 coins + 50 XP

### Progression
- Pokémon gain XP and level up automatically
- Pokémon evolve at certain levels (e.g. Charmander→Charmeleon at Lv.16)
- Higher level = better stats

## 📁 File Structure

```
pokemon-mmo/
├── server.js          # Node.js multiplayer server
├── package.json       # Dependencies
├── .replit            # Replit config
├── README.md          # This file
└── public/
    └── index.html     # Full game client (single file)
```

## 🔧 Tech Stack
- **Backend**: Node.js + Express + Socket.io (WebSockets)
- **Frontend**: Vanilla HTML/CSS/JS (no build step needed)
- **Sprites**: PokeAPI public sprites (loaded from CDN)
- **Multiplayer**: Real-time via Socket.io rooms
