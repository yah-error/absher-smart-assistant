require("dotenv").config();
const express = require("express");
const multer = require("multer");
const Tesseract = require("tesseract.js");
const cors = require("cors");
const fs = require("fs");
const path = require("path");
const OpenAI = require("openai");

const PORT = process.env.PORT || 5000;

const app = express();
app.use(cors());
app.use(express.json());

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir);

// Multer setup
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadsDir);
  },
  filename: function (req, file, cb) {
    cb(null, `${Date.now()}-${file.originalname}`);
  },
});
const upload = multer({ storage });

// Root test route
app.get("/", (req, res) => {
  res.send("OCR Backend is running");
});

// OCR API

app.post("/api/ocr", upload.single("file"), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No file uploaded" });

  const filePath = path.resolve(req.file.path);

  try {
    const { data } = await Tesseract.recognize(filePath, "ara+eng", {
      logger: (m) => {},
    });

    fs.unlink(filePath, () => {}); // delete processed file
    return res.json({ text: data.text });

  } catch (err) {
    console.error("OCR error:", err);
    return res.status(500).json({ error: "OCR processing failed" });
  }
});
// Simple rule-based chat API
app.post("/api/chat", (req, res) => {
  const { message } = req.body;
  if (!message) return res.status(400).json({ reply: "أرسل رسالة" });

  const rules = {
    "ما المطلوب لتجديد الرخصة": "المتطلبات: فحص طبي، صورة شخصية، دفع الرسوم.",
    "تجديد الهوية": "المتطلبات: صورة شخصية، دفع الرسوم، مراجعة الأحوال المدنية.",
  };

  const reply = rules[message] || "عذراً، سأحتاج تفاصيل أكثر.";
  return res.json({ reply });
});

// Serve frontend build (optional)
const frontendBuildPath = path.join(__dirname, "..", "frontend", "build");

if (fs.existsSync(frontendBuildPath)) {
  app.use(express.static(frontendBuildPath));
  app.get("*", (req, res) => {
    res.sendFile(path.join(frontendBuildPath, "index.html"));
  });
}

app.listen(PORT, () =>
  console.log(`Backend running on http://localhost:${PORT}`)
);
