## Prerequisites
- Node.js 
- A MongoDB Atlas cluster (free tier is fine)
1.
git clone 
cd chat-app/server
2.
npm install

3.create env file

PORT=5000
JWT_SECRET=your_secret_here
CLIENT_ORIGIN=http://127.0.0.1:5500
MONGO_URI=mongodb+srv://<USER>:<PASS>@<CLUSTER>.mongodb.net/chatdb?retryWrites=true&w=majority&appName=Cluster0

4. 
From chat-app/server:

npm run dev
5. for frotend
Use VS Code Live Server:

Open view/login.html with Live Server