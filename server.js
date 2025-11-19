const express = require("express");
const multer = require("multer");
const fs = require("fs").promises;
const path = require("path");
const crypto = require("crypto");
const cors = require("cors");
const jwt = require("jsonwebtoken");
const rateLimit = require("express-rate-limit");

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.static("public"));
app.use("/uploads", express.static("uploads"));
app.use("/videos", express.static("videos"));
app.use(express.json()); // parse application/json

// Rate Limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  keyGenerator: (req) => {
    const token = req.headers.authorization?.split(" ")[1];
    if (token) {
      try {
        const decoded = jwt.verify(token, "secret-key");
        return decoded.phone;
      } catch {
        return req.ip;
      }
    }
    return req.ip;
  },
});
app.use(limiter);

const dataFile = path.join(__dirname, "data/data.json");
const interactionsFile = path.join(__dirname, "data/interactions.json");
const videosDir = path.join(__dirname, "videos");

async function initFiles() {
  try {
    await fs.mkdir("data", { recursive: true });
    await fs.mkdir("uploads", { recursive: true });
    await fs.mkdir(videosDir, { recursive: true });
    if (
      !(await fs
        .access(dataFile)
        .then(() => true)
        .catch(() => false))
    ) {
      await fs.writeFile(
        dataFile,
        JSON.stringify({ users: {} }, null, 2),
        "utf8"
      );
    }
    if (
      !(await fs
        .access(interactionsFile)
        .then(() => true)
        .catch(() => false))
    ) {
      await fs.writeFile(interactionsFile, JSON.stringify({}, null, 2), "utf8");
    }
  } catch (error) {
    console.error("Error initializing files:", error.message);
  }
}
initFiles();

// Categories
const categories = [
  "Avengers",
  "K_Drama",
  "B_comedy",
  "comedy",
  "motivation",
  "Political",
  "Sadness",
  "Bhakti",
  "Cartoon",
  "romantic",
  "education",
  "sports",
  "dance",
  "funny",
  "travel",
  "Animals",
  "food",
  "CID",
  "tech",
  "music",
  "fashion",
  "gaming",
  "lifestyle",
  "art",
  "mixer",  
  "Knowledge",
  "National",
  "News",
  "Shorts"
];
categories.forEach(async (cat) => {
  try {
    const catDir = path.join(videosDir, cat);
    await fs.mkdir(catDir, { recursive: true });
  } catch (error) {
    console.error(
      `Error creating directory for category ${cat}:`,
      error.message
    );
  }
});

// Storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "uploads/"),
  filename: (req, file, cb) =>
    cb(null, Date.now() + path.extname(file.originalname)),
});
const upload = multer({ storage });

// Middleware to verify JWT
const authenticateToken = (req, res, next) => {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) return res.status(401).json({ error: "Access denied" });
  try {
    const decoded = jwt.verify(token, "secret-key");
    req.userPhone = decoded.phone;
    next();
  } catch (error) {
    res.status(403).json({ error: "Invalid token" });
  }
};

// Debug endpoint
app.get("/debug/users", async (req, res) => {
  try {
    const data = JSON.parse(await fs.readFile(dataFile, "utf8"));
    res.json(data.users);
  } catch (error) {
    console.error("Error in /debug/users:", error.message);
    res.status(500).json({ error: "Failed to fetch users" });
  }
});

// Register
app.post("/register", upload.single("profileImage"), async (req, res) => {
  try {
    const { name, email } = req.body;
    const phoneRaw = req.body.phone || "";
    const age = req.body.age;
    const password = req.body.password;

    const normalizedPhone = String(phoneRaw)
      .replace(/^\+/, "")
      .replace(/\D/g, "")
      .slice(-10);
    console.log("Registering user with phone:", normalizedPhone);

    if (!name || !email || !normalizedPhone || !age || !password) {
      return res.status(400).json({ error: "All fields are required" });
    }
    if (!/^\d{10}$/.test(normalizedPhone)) {
      return res
        .status(400)
        .json({ error: "Invalid phone number (must be 10 digits)" });
    }
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      return res.status(400).json({ error: "Invalid email format" });
    }
    const ageNum = parseInt(age, 10);
    if (ageNum < 13 || ageNum > 120) {
      return res.status(400).json({ error: "Age must be between 13 and 120" });
    }
    if (password.length < 6) {
      return res
        .status(400)
        .json({ error: "Password must be at least 6 characters" });
    }

    const profileImage = req.file
      ? `/uploads/${req.file.filename}`
      : "/default-profile.png";
    const hashedPassword = crypto
      .createHash("sha256")
      .update(password)
      .digest("hex");
    const user = {
      name,
      email,
      phone: normalizedPhone,
      age: ageNum,
      profileImage,
      username: name.toLowerCase().replace(/\s/g, ""),
      password: hashedPassword,
      uploads: [],
      likedVideos: [],
      dislikedVideos: [],
      comments: [],
    };

    const data = JSON.parse(await fs.readFile(dataFile, "utf8"));
    if (data.users[normalizedPhone]) {
      return res.status(400).json({ error: "User already exists" });
    }
    data.users[normalizedPhone] = user;
    await fs.writeFile(dataFile, JSON.stringify(data, null, 2), "utf8");
    const token = jwt.sign({ phone: normalizedPhone }, "secret-key", {
      expiresIn: "7d",
    });
    res.json({ success: true, user, token });
  } catch (error) {
    console.error("Error in /register:", error.message);
    res.status(500).json({ error: "Registration failed" });
  }
});

// Login
app.post("/login", async (req, res) => {
  try {
    const data = JSON.parse(await fs.readFile(dataFile, "utf8"));
    const phoneRaw = req.body.phone || "";
    const password = req.body.password;
    const normalizedPhone = String(phoneRaw)
      .replace(/^\+/, "")
      .replace(/\D/g, "")
      .slice(-10);
    console.log("Logging in user with phone:", normalizedPhone);

    if (!normalizedPhone || !password) {
      return res.status(400).json({ error: "Phone and password are required" });
    }
    const hashedPassword = crypto
      .createHash("sha256")
      .update(password)
      .digest("hex");
    const user = data.users[normalizedPhone];
    if (user && user.password === hashedPassword) {
      const token = jwt.sign({ phone: normalizedPhone }, "secret-key", {
        expiresIn: "7d",
      });
      res.json({ success: true, user, token });
    } else {
      res.status(401).json({ error: "Invalid phone or password" });
    }
  } catch (error) {
    console.error("Error in /login:", error.message);
    res.status(500).json({ error: "Login failed" });
  }
});

// Get user
app.get("/user", authenticateToken, async (req, res) => {
  try {
    const normalizedPhone = req.userPhone;
    console.log("Fetching user with phone:", normalizedPhone);
    const data = JSON.parse(await fs.readFile(dataFile, "utf8"));
    const user = data.users[normalizedPhone];
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }
    res.json(user);
  } catch (error) {
    console.error("Error in /user:", error.message);
    res.status(500).json({ error: "User fetch failed" });
  }
});

// Edit profile
app.post(
  "/edit-profile",
  authenticateToken,
  upload.single("profileImage"),
  async (req, res) => {
    try {
      const data = JSON.parse(await fs.readFile(dataFile, "utf8"));
      const normalizedPhone = req.userPhone;
      console.log("Editing profile for phone:", normalizedPhone);
      const user = data.users[normalizedPhone];
      if (!user) return res.status(404).json({ error: "User not found" });

      const { name, email } = req.body;
      const age = req.body.age;
      const password = req.body.password;

      if (name) user.name = name;
      if (email && /^\S+@\S+\.\S+$/.test(email)) user.email = email;
      if (age && Number(age) >= 13 && Number(age) <= 120)
        user.age = parseInt(age, 10);
      if (password && password.length >= 6) {
        user.password = crypto
          .createHash("sha256")
          .update(password)
          .digest("hex");
      }
      if (req.file) user.profileImage = `/uploads/${req.file.filename}`;
      user.username = user.name.toLowerCase().replace(/\s/g, "");
      await fs.writeFile(dataFile, JSON.stringify(data, null, 2), "utf8");
      res.json(user);
    } catch (error) {
      console.error("Error in /edit-profile:", error.message);
      res.status(500).json({ error: "Profile update failed" });
    }
  }
);

// Upload media
app.post(
  "/upload-media",
  authenticateToken,
  upload.single("media"),
  async (req, res) => {
    try {
      const data = JSON.parse(await fs.readFile(dataFile, "utf8"));
      const normalizedPhone = req.userPhone;
      console.log("Uploading media for phone:", normalizedPhone);
      const user = data.users[normalizedPhone];
      if (!user) return res.status(404).json({ error: "User not found" });
      if (!req.file) return res.status(400).json({ error: "No file uploaded" });
      user.uploads.push(`/uploads/${req.file.filename}`);
      await fs.writeFile(dataFile, JSON.stringify(data, null, 2), "utf8");
      res.json({ success: true, path: `/uploads/${req.file.filename}` });
    } catch (error) {
      console.error("Error in /upload-media:", error.message);
      res.status(500).json({ error: "Upload failed" });
    }
  }
);

// Delete media
app.delete("/delete-media", authenticateToken, async (req, res) => {
  try {
    const { path: mediaPath } = req.body;
    if (!mediaPath) return res.status(400).json({ error: "Path required" });
    const data = JSON.parse(await fs.readFile(dataFile, "utf8"));
    const user = data.users[req.userPhone];
    if (!user) return res.status(404).json({ error: "User not found" });
    const index = user.uploads.indexOf(mediaPath);
    if (index === -1) return res.status(404).json({ error: "Media not found" });
    user.uploads.splice(index, 1);
    await fs.writeFile(dataFile, JSON.stringify(data, null, 2), "utf8");
    const fullPath = path.join(__dirname, mediaPath.slice(1)); // remove leading /
    await fs
      .unlink(fullPath)
      .catch((err) => console.error("File delete error:", err));
    res.json({ success: true });
  } catch (error) {
    console.error("Error in /delete-media:", error.message);
    res.status(500).json({ error: "Delete failed" });
  }
});

// Categories
app.get("/categories", authenticateToken, async (req, res) => {
  try {
    const dirs = (await fs.readdir(videosDir, { withFileTypes: true }))
      .filter((dirent) => dirent.isDirectory())
      .map((dirent) => dirent.name);
    res.json(dirs.length > 0 ? dirs : categories);
  } catch (error) {
    console.error("Error in /categories:", error.message);
    res.status(500).json({ error: "Categories fetch failed" });
  }
});

// Videos per category
app.get("/videos/:category", authenticateToken, async (req, res) => {
  try {
    const catDir = path.join(videosDir, req.params.category);
    if (
      await fs
        .access(catDir)
        .then(() => true)
        .catch(() => false)
    ) {
      const files = (await fs.readdir(catDir))
        .filter(
          (f) => f.endsWith(".mp4") || f.endsWith(".jpg") || f.endsWith(".png")
        )
        .map((f) => `/videos/${req.params.category}/${f}`);
      res.json(files);
    } else {
      res.json([]);
    }
  } catch (error) {
    console.error("Error in /videos:", error.message);
    res.status(500).json({ error: "Videos fetch failed" });
  }
});

// Search videos
app.get("/search", authenticateToken, async (req, res) => {
  try {
    const { query } = req.query;
    if (!query) return res.json([]);
    const videoFiles = [];
    for (const cat of categories) {
      const catDir = path.join(videosDir, cat);
      if (
        await fs
          .access(catDir)
          .then(() => true)
          .catch(() => false)
      ) {
        const files = (await fs.readdir(catDir))
          .filter(
            (f) =>
              f.toLowerCase().includes(query.toLowerCase()) &&
              (f.endsWith(".mp4") || f.endsWith(".jpg") || f.endsWith(".png"))
          )
          .map((f) => `/videos/${cat}/${f}`);
        videoFiles.push(...files);
      }
    }
    res.json(videoFiles);
  } catch (error) {
    console.error("Error in /search:", error.message);
    res.status(500).json({ error: "Search failed" });
  }
});

// Interactions (POST)
app.post("/interaction", authenticateToken, async (req, res) => {
  try {
    let interactions = JSON.parse(await fs.readFile(interactionsFile, "utf8"));
    const data = JSON.parse(await fs.readFile(dataFile, "utf8"));
    const normalizedPhone = req.userPhone;
    const user = data.users[normalizedPhone];
    if (!user) return res.status(404).json({ error: "User not found" });

    const { video, type, comment } = req.body;
    if (!video) return res.status(400).json({ error: "Video URL is required" });

    // Initialize interaction data if it doesn't exist
    if (!interactions[video]) {
      interactions[video] = {
        likes: 0,
        dislikes: 0,
        comments: [],
        likedBy: [],
        dislikedBy: [],
      };
    }

    if (comment) {
      interactions[video].comments.push(comment);
      user.comments.push({ video, comment });
    } else if (type === "add_like") {
      // Remove dislike if exists first
      if (interactions[video].dislikedBy.includes(normalizedPhone)) {
        interactions[video].dislikes--;
        interactions[video].dislikedBy = interactions[video].dislikedBy.filter(
          (id) => id !== normalizedPhone
        );
        user.dislikedVideos = user.dislikedVideos.filter((v) => v !== video);
      }
      // Toggle like: if already liked, remove it; else add
      if (interactions[video].likedBy.includes(normalizedPhone)) {
        interactions[video].likes--;
        interactions[video].likedBy = interactions[video].likedBy.filter(
          (id) => id !== normalizedPhone
        );
        user.likedVideos = user.likedVideos.filter((v) => v !== video);
      } else {
        interactions[video].likes++;
        interactions[video].likedBy.push(normalizedPhone);
        if (!user.likedVideos.includes(video)) {
          user.likedVideos.push(video);
        }
      }
    } else if (type === "remove_like") {
      // Simply remove like
      if (interactions[video].likedBy.includes(normalizedPhone)) {
        interactions[video].likes--;
        interactions[video].likedBy = interactions[video].likedBy.filter(
          (id) => id !== normalizedPhone
        );
        user.likedVideos = user.likedVideos.filter((v) => v !== video);
      }
    } else if (type === "add_dislike") {
      // Remove like if exists first
      if (interactions[video].likedBy.includes(normalizedPhone)) {
        interactions[video].likes--;
        interactions[video].likedBy = interactions[video].likedBy.filter(
          (id) => id !== normalizedPhone
        );
        user.likedVideos = user.likedVideos.filter((v) => v !== video);
      }
      // Toggle dislike: if already disliked, remove it; else add
      if (interactions[video].dislikedBy.includes(normalizedPhone)) {
        interactions[video].dislikes--;
        interactions[video].dislikedBy = interactions[video].dislikedBy.filter(
          (id) => id !== normalizedPhone
        );
        user.dislikedVideos = user.dislikedVideos.filter((v) => v !== video);
      } else {
        interactions[video].dislikes++;
        interactions[video].dislikedBy.push(normalizedPhone);
        if (!user.dislikedVideos.includes(video)) {
          user.dislikedVideos.push(video);
        }
      }
    } else if (type === "remove_dislike") {
      // Simply remove dislike
      if (interactions[video].dislikedBy.includes(normalizedPhone)) {
        interactions[video].dislikes--;
        interactions[video].dislikedBy = interactions[video].dislikedBy.filter(
          (id) => id !== normalizedPhone
        );
        user.dislikedVideos = user.dislikedVideos.filter((v) => v !== video);
      }
    } else {
      return res.status(400).json({ error: "Invalid interaction type" });
    }

    await fs.writeFile(
      interactionsFile,
      JSON.stringify(interactions, null, 2),
      "utf8"
    );
    await fs.writeFile(dataFile, JSON.stringify(data, null, 2), "utf8");
    res.json({
      likes: interactions[video].likes,
      dislikes: interactions[video].dislikes,
      comments: interactions[video].comments,
    });
  } catch (error) {
    console.error("Error in /interaction:", error.message);
    res.status(500).json({ error: "Interaction failed" });
  }
});

// Interactions GET
app.get("/interaction/:video", authenticateToken, async (req, res) => {
  try {
    const videoKey = decodeURIComponent(req.params.video);
    const interactions = JSON.parse(
      await fs.readFile(interactionsFile, "utf8")
    );
    res.json(
      interactions[videoKey] || {
        likes: 0,
        dislikes: 0,
        comments: [],
        likedBy: [],
        dislikedBy: [],
      }
    );
  } catch (error) {
    console.error("Error in /interaction:", error.message);
    res.status(500).json({ error: "Interaction fetch failed" });
  }
});

app.listen(PORT, () =>
  console.log(`Server running on http://localhost:${PORT}`)
);
