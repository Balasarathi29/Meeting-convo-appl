const Meeting = require("../models/Meeting");

// POST /api/meetings
// Creates a meeting owned by the authenticated user.
const createMeeting = async (req, res) => {
  try {
    const hostId = req.user._id;
    const providedId = req.body?.meetingId;
    const meetingId = providedId || Math.random().toString(36).substring(2, 8);

    const existing = await Meeting.findOne({ meetingId });
    if (existing && !existing.endTime) {
      return res
        .status(400)
        .json({ message: "Active meeting with this ID already exists" });
    }

    const meeting = await Meeting.create({
      meetingId,
      host: hostId,
      participants: [hostId],
    });

    return res.status(201).json({
      meetingId: meeting.meetingId,
      host: meeting.host,
      startTime: meeting.startTime,
    });
  } catch (err) {
    console.error("createMeeting error", err);
    return res.status(500).json({ message: "Unable to create meeting" });
  }
};

// GET /api/meetings/:meetingId/status
// Validates whether the meeting exists and is active.
const validateMeeting = async (req, res) => {
  try {
    const { meetingId } = req.params;
    const meeting = await Meeting.findOne({ meetingId });

    if (!meeting) {
      return res.status(404).json({ message: "Meeting not found" });
    }

    if (meeting.endTime) {
      return res.status(410).json({ message: "Meeting has ended" });
    }

    return res.json({
      active: true,
      meetingId: meeting.meetingId,
      host: meeting.host,
      startTime: meeting.startTime,
    });
  } catch (err) {
    console.error("validateMeeting error", err);
    return res.status(500).json({ message: "Unable to validate meeting" });
  }
};

// POST /api/meetings/:meetingId/close
// Marks the meeting as ended (host only).
const closeMeeting = async (req, res) => {
  try {
    const { meetingId } = req.params;
    const meeting = await Meeting.findOne({ meetingId });

    if (!meeting) {
      return res.status(404).json({ message: "Meeting not found" });
    }

    if (String(meeting.host) !== String(req.user._id)) {
      return res.status(403).json({ message: "Only the host can end this meeting" });
    }

    if (meeting.endTime) {
      return res.json({ message: "Meeting already ended" });
    }

    meeting.endTime = new Date();
    await meeting.save();

    return res.json({ message: "Meeting ended" });
  } catch (err) {
    console.error("closeMeeting error", err);
    return res.status(500).json({ message: "Unable to end meeting" });
  }
};

module.exports = { createMeeting, validateMeeting, closeMeeting }; 
