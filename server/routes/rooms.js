const express = require("express");
const GroupMessage = require("../models/GroupMessage");
const PrivateMessage = require("../models/PrivateMessage");

const router = express.Router();

const ROOMS = ["devops", "cloud computing", "covid19", "sports", "nodeJS"];

router.get("/", (req, res) => res.json({ rooms: ROOMS }));

router.get("/group/:room", async (req, res) => {
  const room = req.params.room;
  const msgs = await GroupMessage.find({ room }).sort({ date_sent: 1 }).limit(200);
  res.json({ messages: msgs });
});

router.get("/private/:a/:b", async (req, res) => {
  const { a, b } = req.params;
  const msgs = await PrivateMessage.find({
    $or: [
      { from_user: a, to_user: b },
      { from_user: b, to_user: a }
    ]
  }).sort({ date_sent: 1 }).limit(200);
  res.json({ messages: msgs });
});

module.exports = router;
