require("dotenv").config();
const express = require("express");
const cors = require("cors");
const http = require("http");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");
const { Server } = require("socket.io");

const authRoutes = require("./routes/auth");
const roomRoutes = require("./routes/rooms");
const GroupMessage = require("./models/GroupMessage");
const PrivateMessage = require("./models/PrivateMessage");

const app = express();
app.use(express.json());
app.use(cors({ origin: process.env.CLIENT_ORIGIN, credentials: true }));

app.use("/api/auth", authRoutes);
app.use("/api/rooms", roomRoutes);

app.get("/api/health", (req, res) => res.json({ ok: true }));

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: process.env.CLIENT_ORIGIN }
});


const onlineUsers = new Map(); 
const roomMembers = new Map(); 

function addMember(room, username) {
  if (!roomMembers.has(room)) roomMembers.set(room, new Set());
  roomMembers.get(room).add(username);
}
function removeMember(room, username) {
  if (!roomMembers.has(room)) return;
  roomMembers.get(room).delete(username);
}
function getMembers(room) {
  return Array.from(roomMembers.get(room) || []);
}

io.use((socket, next) => {
  try {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error("No token"));

    const payload = jwt.verify(token, process.env.JWT_SECRET);
    socket.user = { username: payload.username };
    return next();
  } catch (e) {
    return next(new Error("Auth failed"));
  }
});

io.on("connection", (socket) => {
  const username = socket.user.username;
  onlineUsers.set(username, socket.id);

  socket.on("joinRoom", ({ room }) => {
    
    for (const r of socket.rooms) {
      if (r !== socket.id) socket.leave(r);
    }

    socket.join(room);
    addMember(room, username);

    io.to(room).emit("systemMessage", { message: `${username} joined ${room}` });
    io.to(room).emit("roomMembers", { room, members: getMembers(room) });
  });

  socket.on("leaveRoom", ({ room }) => {
    socket.leave(room);
    removeMember(room, username);

    io.to(room).emit("systemMessage", { message: `${username} left ${room}` });
    io.to(room).emit("roomMembers", { room, members: getMembers(room) });
  });


  socket.on("groupMessage", async ({ room, message }) => {
    if (!room || !message) return;

    const doc = await GroupMessage.create({
      from_user: username,
      room,
      message
    });

    io.to(room).emit("groupMessage", doc);
  });


  socket.on("privateMessage", async ({ to_user, message }) => {
    if (!to_user || !message) return;

    const doc = await PrivateMessage.create({
      from_user: username,
      to_user,
      message
    });

  
    socket.emit("privateMessage", doc);
    const toSocketId = onlineUsers.get(to_user);
    if (toSocketId) io.to(toSocketId).emit("privateMessage", doc);
  });

 
  socket.on("typingPrivate", ({ to_user, isTyping }) => {
    const toSocketId = onlineUsers.get(to_user);
    if (toSocketId) {
      io.to(toSocketId).emit("typingPrivate", { from_user: username, isTyping: !!isTyping });
    }
  });

  socket.on("disconnect", () => {
    onlineUsers.delete(username);
 
    for (const [room, set] of roomMembers.entries()) {
      if (set.has(username)) {
        set.delete(username);
        io.to(room).emit("roomMembers", { room, members: getMembers(room) });
      }
    }
  });
});

async function start() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log("MongoDB connected");
  const port = process.env.PORT || 5000;
  server.listen(port, () => console.log("Server listening on", port));
}
start().catch(console.error);
