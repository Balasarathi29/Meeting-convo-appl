const File = require("../models/File");
const path = require("path");
const fs = require("fs");

const uploadFile = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }

    const { meetingId } = req.body;
    const userId = req.user._id;
    const fileUrl = `${req.protocol}://${req.get("host")}/uploads/${req.file.filename}`;

    const newFile = await File.create({
      meetingId,
      uploadedBy: userId,
      filename: req.file.originalname,
      fileUrl,
      size: req.file.size,
    });

    res.status(201).json(newFile);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

const getFiles = async (req, res) => {
  try {
    const { meetingId } = req.params;
    const files = await File.find({ meetingId }).populate(
      "uploadedBy",
      "username",
    );
    res.json(files);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

module.exports = { uploadFile, getFiles };
