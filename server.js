const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const app = express();

app.use(express.static("public"));
app.use("/uploads", express.static("uploads"));
app.use(express.urlencoded({ extended: true }));

// ADMIN PAGE ROUTE (IMPORTANT)
app.get("/admin", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "admin.html"));
});

// upload storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "uploads/"),
  filename: (req, file, cb) => cb(null, Date.now() + "-" + file.originalname)
});

const upload = multer({ storage });

// 🟢 FIXED SAFE UPLOAD API (NO MULTER ERROR GUARANTEE)
app.post("/upload", (req, res, next) => {
  const uploader = upload.fields([
    { name: "video", maxCount: 1 },
    { name: "thumbnail", maxCount: 1 }
  ]);

  uploader(req, res, function (err) {
    if (err) {
      return res.send("Upload Error ❌: " + err.message);
    }

    let movies = [];

    if (fs.existsSync("movies.json")) {
      movies = JSON.parse(fs.readFileSync("movies.json"));
    }

    movies.push({
      title: req.body.title,
      file: req.files.video[0].filename,
      thumb: req.files.thumbnail[0].filename
    });

    fs.writeFileSync("movies.json", JSON.stringify(movies));

    res.send("Upload Successful ✔");
  });
});

// GET MOVIES
app.get("/movies", (req, res) => {
  if (fs.existsSync("movies.json")) {
    res.json(JSON.parse(fs.readFileSync("movies.json")));
  } else {
    res.json([]);
  }
});

// 🟢 SOFT DELETE (RECYCLE BIN SYSTEM)
app.post("/delete", (req, res) => {
  const file = req.body.file;

  let movies = [];
  let trash = [];

  if (fs.existsSync("movies.json")) {
    movies = JSON.parse(fs.readFileSync("movies.json"));
  }

  if (fs.existsSync("trash.json")) {
    trash = JSON.parse(fs.readFileSync("trash.json"));
  }

  const movie = movies.find(m => m.file === file);

  if (movie) {
    trash.push(movie);
  }

  movies = movies.filter(m => m.file !== file);

  fs.writeFileSync("movies.json", JSON.stringify(movies));
  fs.writeFileSync("trash.json", JSON.stringify(trash));

  res.send("Moved to Recycle Bin ✔");
});

// 🟢 RESTORE API
app.post("/restore", (req, res) => {
  const file = req.body.file;

  let movies = [];
  let trash = [];

  if (fs.existsSync("movies.json")) {
    movies = JSON.parse(fs.readFileSync("movies.json"));
  }

  if (fs.existsSync("trash.json")) {
    trash = JSON.parse(fs.readFileSync("trash.json"));
  }

  const movie = trash.find(m => m.file === file);

  if (movie) {
    movies.push(movie);
  }

  trash = trash.filter(m => m.file !== file);

  fs.writeFileSync("movies.json", JSON.stringify(movies));
  fs.writeFileSync("trash.json", JSON.stringify(trash));

  res.send("Restored ✔");
});

app.listen(3000, () => {
  console.log("Server running on http://localhost:3000");
});