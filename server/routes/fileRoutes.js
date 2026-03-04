const express = require("express");
const multer = require("multer");
const path = require("path");
const { uploadFile, getFiles } = require("../controllers/fileController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

const storage = multer.diskStorage({
  destination(req, file, cb) {
    cb(null, "uploads/");
  },
  filename(req, file, cb) {
    cb(
      null,
      `${file.fieldname}-${Date.now()}${path.extname(file.originalname)}`,
    );
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10000000 }, // 10MB limit
});

router.post("/upload", protect, upload.single("file"), (req, res, next) => {
  // Controller logic expects req.file and req.body
  uploadFile(req, res);
});
router.get("/:meetingId", protect, getFiles);

module.exports = router;
