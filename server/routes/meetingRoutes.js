const express = require("express");
const { protect } = require("../middleware/authMiddleware");
const {
  createMeeting,
  validateMeeting,
  closeMeeting,
} = require("../controllers/meetingController");

const router = express.Router();

router.post("/", protect, createMeeting);
router.get("/:meetingId/status", validateMeeting);
router.post("/:meetingId/close", protect, closeMeeting);

module.exports = router;
