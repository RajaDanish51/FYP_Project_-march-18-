import express from "express";
import multer from "multer";
import { spawn } from "child_process";
import path from "path";
import cors from "cors";
import fs from "fs";
import mongoose from "mongoose";

const app = express();
app.use(cors());
app.use(express.json());

// =========================
// MongoDB Atlas Connection
// =========================
const mongoURI =
  "mongodb+srv://rajadaanish9:%23Badri313%23@fyp.pl9x5kv.mongodb.net/fight_detection?retryWrites=true&w=majority";

mongoose
  .connect(mongoURI)
  .then(() => console.log("✅ MongoDB Atlas Connected"))
  .catch((err) => console.error("❌ MongoDB Connection Error:", err));

// =========================
// Schema
// =========================
const detectionSchema = new mongoose.Schema({
  userEmail: { type: String, required: true },
  detectionType: String,
  result: String,
  detection_time: String,
  confidence: Number,
  segments: [{ start: Number, end: Number }],
  proof_frame: String,
  createdAt: { type: Date, default: Date.now },
});

const Detection = mongoose.model("Detection", detectionSchema);

// =========================
// Multer Setup
// =========================
const uploadFolder = "uploads";
if (!fs.existsSync(uploadFolder)) fs.mkdirSync(uploadFolder);

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadFolder),
  filename: (req, file, cb) =>
    cb(null, Date.now() + "-" + file.originalname),
});

const upload = multer({ storage });

// =========================
// Helper: Run Python Script
// =========================
function runPython(script, videoPath) {
  return new Promise((resolve, reject) => {
    const python = spawn("python", [script, videoPath]);

    let output = "";
    let errorOutput = "";

    python.stdout.on("data", (data) => {
      output += data.toString();
    });

    python.stderr.on("data", (data) => {
      errorOutput += data.toString();
    });

    python.on("close", () => {
      const match = output.match(/RESULT_FILE:\s*(.*\.json)/);

      if (!match) {
        return reject(errorOutput);
      }

      try {
        const filePath = match[1].trim();
        const data = fs.readFileSync(filePath, "utf-8");
        resolve(JSON.parse(data));
      } catch (err) {
        reject(err);
      }
    });
  });
}

// =========================
// API: Upload Video
// =========================
app.post("/upload-video", upload.single("video"), async (req, res) => {
  if (!req.file)
    return res.status(400).json({ error: "No video uploaded" });

  const videoPath = path.resolve(req.file.path);
  const detectionType = req.body.detection_type || "fight";
  const userEmail = req.body.userEmail;

  if (!userEmail)
    return res.status(400).json({ error: "User email missing" });

  console.log("📹 Video:", videoPath, "| Type:", detectionType);

  try {
    let fightResult = null;
    let smokingResult = null;

    if (detectionType === "fight") {
      fightResult = await runPython("fight_detection.py", videoPath);
    } 
    else if (detectionType === "smoking") {
      smokingResult = await runPython("smoking_detection.py", videoPath);
    } 
    else if (detectionType === "both") {
      fightResult = await runPython("fight_detection.py", videoPath);
      smokingResult = await runPython("smoking_detection.py", videoPath);
    } 
    else {
      return res.status(400).json({ error: "Invalid detection type" });
    }

    const fightDetected =
      !fightResult?.result?.toUpperCase().includes("NO FIGHT");

    const smokingDetected =
      !smokingResult?.result?.toUpperCase().includes("NO SMOKING");

    // ✅ FIXED LOGIC
    let isDetected = false;

    if (detectionType === "fight") {
      isDetected = fightDetected;
    } 
    else if (detectionType === "smoking") {
      isDetected = smokingDetected;
    } 
    else if (detectionType === "both") {
      isDetected = fightDetected || smokingDetected;
    }

    if (isDetected) {
      try {
        let saveData = {
          userEmail,
          detectionType,
          detection_time:
            fightResult?.detection_time ||
            smokingResult?.detection_time,
          segments: [
            ...(fightResult?.segments || []),
            ...(smokingResult?.segments || []),
          ],
          proof_frame: null,
        };

        if (detectionType !== "both") {
          const singleResult = fightResult || smokingResult;
          saveData.result = singleResult.result;
          saveData.confidence = singleResult.confidence;
        } else {
          saveData.result = JSON.stringify({
            fight: fightResult
              ? {
                  result: fightResult.result,
                  confidence: fightResult.confidence,
                }
              : null,
            smoking: smokingResult
              ? {
                  result: smokingResult.result,
                  confidence: smokingResult.confidence,
                }
              : null,
          });
          saveData.confidence = null;
        }

        await Detection.create(saveData);
        console.log("✅ Saved correctly (based on detection)");
      } catch (dbErr) {
        console.log("⚠️ Mongo Save Failed:", dbErr.message);
      }
    } else {
      console.log("ℹ️ Not saved (No detection)");
    }

    if (detectionType === "both") {
      return res.json({
        success: true,
        fight: fightResult,
        smoking: smokingResult,
        detectionType: "both",
      });
    }

    return res.json({
      success: true,
      ...(fightResult || smokingResult),
      detectionType,
    });

  } catch (err) {
    console.error("❌ Server Error:", err);
    return res.status(500).json({ error: "Processing failed" });
  }
});

// =========================
// API: Get History
// =========================
app.get("/get-detections", async (req, res) => {
  const userEmail = req.query.userEmail;

  if (!userEmail)
    return res.status(400).json({ error: "User email missing" });

  try {
    const data = await Detection.find({ userEmail }).sort({ createdAt: -1 });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch data" });
  }
});


// Home Screen Dashboard API
app.get("/dashboard", async (req, res) => {
  const userEmail = req.query.userEmail;

  if (!userEmail) {
    return res.status(400).json({ error: "User email missing" });
  }

  try {
    const lastDetection = await Detection.findOne({ userEmail })
      .sort({ createdAt: -1 });

    return res.json({
      lastActivity: lastDetection?.result || "No Activity Yet",
      lastTime: lastDetection?.createdAt || null,
    });

  } catch (err) {
    res.status(500).json({ error: "Dashboard fetch failed" });
  }
});

// =========================
// START SERVER
// =========================
app.listen(5000, () => {
  console.log("🚀 Server running on port 5000");
});