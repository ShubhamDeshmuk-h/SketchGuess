# SketchGuess Deployment Guide (Render)

This guide walks you through deploying the SketchGuess multiplayer game on Render. The game consists of a **Node.js + Socket.IO backend** and a **Next.js frontend**. For MVP purposes, both can be deployed easily.

## 🏗️ Architecture Choices for WebSocket Deployment
For this MVP, the easiest approach is to deploy the backend on a **Render Web Service**. WebSockets are fully supported on Render. 
- **Current MVP:** Uses in-memory state and basic Socket.IO. This is perfect for a single server instance.
- **Scaling Up (Future):** If you need to handle thousands of concurrent users, you will need multiple backend instances. At that point, you should add a **Redis** instance (also available on Render) and configure Socket.IO to use the `socket.io-redis` adapter to sync events across servers.
- **Alternatives:** Platforms like **Railway.app** or **Fly.io** are also excellent for WebSocket servers, sometimes offering lower latency edge deployments compared to Render.

---

## Step 1: Deploy the Backend (Socket.IO Server)

1. Create a GitHub repository and push the entire project.
2. Log into [Render](https://render.com/) and click **New +** > **Web Service**.
3. Connect your GitHub repository.
4. Configure the Web Service:
   - **Name:** `sketchguess-server`
   - **Root Directory:** `server`
   - **Environment:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `node index.js`
5. **Environment Variables:**
   - Add `PORT` = `3001` (or let Render assign one).
   - *Note:* CORS is already set to `*` in the code, so it will accept connections from anywhere.
6. Click **Create Web Service**. Wait for the deployment to finish and copy the deployed URL (e.g., `https://sketchguess-server.onrender.com`).

---

## Step 2: Deploy the Frontend (Next.js)

Since Next.js is full-stack framework but we are only using the React side, we deploy it as another Web Service on Render (or ideally Vercel, which is free and optimized for Next.js).

### Option A: Deploy Frontend on Vercel (Recommended, Better UX)
1. Go to [Vercel](https://vercel.com/) and create a new project.
2. Select your repository.
3. Set the **Root Directory** to `client`.
4. Add Environment Variable:
   - `NEXT_PUBLIC_SOCKET_URL` = `https://sketchguess-server.onrender.com` (Your backend URL from Step 1).
5. Click **Deploy**.

### Option B: Deploy Frontend on Render
1. In Render, click **New +** > **Web Service**.
2. Configure the Web Service:
   - **Name:** `sketchguess-client`
   - **Root Directory:** `client`
   - **Environment:** `Node`
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `npm start`
3. Add Environment Variable:
   - `NEXT_PUBLIC_SOCKET_URL` = `https://sketchguess-server.onrender.com` (Your backend URL).
4. Click **Create Web Service**.

---

## Step 3: Test the MVP
1. Open the frontend URL provided by Vercel/Render.
2. Create a room.
3. Share the **Room Code** (using the new Copy button) with a friend on another device.
4. Verify that real-time drawing, chat, and scoring work seamlessly.

## Notes for Production MVP
- **Room Code Sharing:** The frontend now uses a robust fallback mechanism to copy the 6-character room code to the clipboard, resolving issues in non-HTTPS environments.
- **Icons & UI:** The UI has been polished with custom minimalist SVG icons (no emojis), matching modern, human-centric design patterns.
- **Server State:** The game state resets if the server restarts. To fix this in the future, migrate `roomManager.js` to store state in Redis.
