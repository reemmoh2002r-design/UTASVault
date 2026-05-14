const express = require("express");
const mongoose = require("mongoose");
const multer = require("multer");
const bcrypt = require("bcryptjs");
const cors = require("cors");
const path = require("path");

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(__dirname));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

const UserSchema = new mongoose.Schema({
  name: String,
  email: { type: String, unique: true },
  password: String,
});

const User = mongoose.model("User", UserSchema);

app.post("/signup", async (req, res) => {
  const { name, email, password } = req.body;

  const hashedPassword = await bcrypt.hash(password, 10);

  try {
    await User.create({
      name,
      email,
      password: hashedPassword,
    });
    res.json({ success: true });
  } catch (err) {
    res.status(400).json({ error: "Email already exists" });
  }
});

app.post("/login", async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email });
  if (!user) {
    return res.status(401).json({ error: "User not found" });
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    return res.status(401).json({ error: "Wrong password" });
  }

  res.json({
    success: true,
    name: user.name,
    email: user.email,
  });
});

/* to upload files-------------*/

const storage = multer.diskStorage({
  destination: "uploads/",
  filename: (req, file, cb) => {
    cb(null, Date.now() + "-" + file.originalname);
  },
});

const upload = multer({ storage });

/*  Model للملفات----------------*/
const MaterialSchema = new mongoose.Schema({
  title: String,
  description: String,
  filePath: String,
  uploadedBy: String,
  createdAt: { type: Date, default: Date.now },
});

const Material = mongoose.model("Material", MaterialSchema);

/*----------------------------------حفظ الملفات المرفوعة في الداتبيس-------------------------------------------*/
app.post("/upload", upload.single("file"), async (req, res) => {
  try {
    const newMaterial = new Material({
      title: req.body.title,
      description: req.body.description,
      category: req.body.category,
      topic: req.body.topic,
      type: req.body.type, // ✅ هنا
      path: req.file.path,
    });

    await newMaterial.save();

    res.json({ message: "File uploaded successfully ✅" });
  } catch (err) {
    res.status(500).json({ message: "Upload failed ❌" });
  }
});

/*DB Atlas connection------------------------------------------*/

mongoose
  .connect(
    "mongodb://Admin:Admin@ac-wkr8ici-shard-00-00.g0airsb.mongodb.net:27017,ac-wkr8ici-shard-00-01.g0airsb.mongodb.net:27017,ac-wkr8ici-shard-00-02.g0airsb.mongodb.net:27017/?ssl=true&replicaSet=atlas-nueml3-shard-0&authSource=admin&appName=UTASVaultMain",
  )
  .then(() => {
    console.log("✅ MongoDB Connected Successfully");
  })
  .catch((err) => {
    console.error("❌ MongoDB Error:", err);
  });
/* ------------------------------الاستماع للداتابيس-------------------------------*/
app.listen(3000, () => {
  console.log("Server running on http://localhost:3000");
});

//* ----------------------------U can upload file in DB------------------------------- */
app.use("/uploads", express.static("uploads"));

/* Get files OR access to Files */
app.get("/materials", async (req, res) => {
  const materials = await Material.find();
  res.json(materials);
});

/* ----------------------------Get materials by CATEGORY + TOPIC (Popup → Files)-------------------- */
app.get("/materials/:category/:topic", async (req, res) => {
  const { category, topic } = req.params;

  const materials = await Material.find({
    category: category,
    topic: topic,
  });

  res.json(materials);
});

/* -----------------------------Search API---------------------------------------- */
app.get("/search", async (req, res) => {
  const q = req.query.q;

  const materials = await Material.find({
    title: { $regex: q, $options: "i" },
  });

  res.json(materials);
});

/* ----------------------------  إنشاء API خاص بالامتحانات ------------------------------ */

app.get("/exams", async (req, res) => {
  const exams = await Material.find({ type: "exam" });
  res.json(exams);
});
