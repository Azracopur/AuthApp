const express = require("express");
const cors = require("cors");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const mysql = require("mysql2");

const app = express();


app.use(cors({ origin: "http://localhost:3000", credentials: true }));
app.use(express.json());

const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "",
  database: "authapp"
});

db.connect(err => {
  if (err) return console.error("MySQL bağlantı hatası:", err);
  console.log("MySQL'e bağlandı ✅");
});

// Refresh token kaydet
function saveRefreshTokenDB(mail, token) {
  const sql = "INSERT INTO refresh_tokens (mail, token) VALUES (?, ?)";
  db.query(sql, [mail, token], (err) => {
    if (err) console.error("Refresh Token kaydetme hatası:", err.sqlMessage);
  });
}

// Refresh token geçerli mi kontrol
function isValidRefreshTokenDB(token, callback) {
  const sql = "SELECT * FROM refresh_tokens WHERE token = ?";
  db.query(sql, [token], (err, results) => {
    if (err) return callback(false);
    callback(results.length > 0);
  });
}

// Register endpoint
app.post("/register", async (req, res) => {
  const { name, surname, mail, password } = req.body;
  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    const sql = "INSERT INTO users (name, surname, mail, password) VALUES (?, ?, ?, ?)";
    db.query(sql, [name, surname, mail, hashedPassword], (err) => {
      if (err) return res.status(500).json({ message: "Kayıt hatası", error: err.sqlMessage });
      res.status(201).json({ message: "Kullanıcı kaydedildi ✅" });
    });
  } catch (err) {
    res.status(500).json({ message: "Sunucu hatası" });
  }
});


app.post("/login", (req, res) => {
  const { mail, password } = req.body;
  const sql = "SELECT * FROM users WHERE mail = ?";
  db.query(sql, [mail], (err, results) => {
    if (err) return res.status(500).json({ message: "Sunucu hatası" });
    if (results.length === 0) return res.status(400).json({ message: "Kullanıcı bulunamadı" });

    const user = results[0];
    bcrypt.compare(password, user.password, (err, isPasswordValid) => {
      if (err) return res.status(500).json({ message: "Sunucu hatası" });
      if (!isPasswordValid) return res.status(400).json({ message: "Şifre yanlış" });

      const accessToken = jwt.sign({ mail: user.mail }, "access_secret_key", { expiresIn: "1m" });
      const refreshToken = jwt.sign({ mail: user.mail }, "refresh_secret_key",/* { expiresIn: "7d" }*/);

      saveRefreshTokenDB(user.mail, refreshToken);

      res.json({ accessToken, refreshToken });
    });
  });
});

app.post("/refresh-token", (req, res) => {
  const { token } = req.body;
  if (!token) return res.status(401).json({ message: "Token gerekli" });

  isValidRefreshTokenDB(token, (isValid) => {
    if (!isValid) return res.status(403).json({ message: "Geçersiz refresh token" });

    jwt.verify(token, "refresh_secret_key", (err, user) => {
      if (err) return res.status(403).json({ message: "Token doğrulanamadı" });

      const newAccessToken = jwt.sign({ mail: user.mail }, "access_secret_key", { expiresIn: "1m" });
      const newRefreshToken = jwt.sign({ mail: user.mail }, "refresh_secret_key", { expiresIn: "7d" });

      const sql = "UPDATE refresh_tokens SET token = ? WHERE token = ?";
      db.query(sql, [newRefreshToken, token], (err) => {
        if (err) console.error("Refresh token güncellenemedi:", err);
      });

      res.json({ accessToken: newAccessToken, refreshToken: newRefreshToken });
    });
  });
});

// Protected data endpoint
app.get("/protected-data", (req, res) => {
  const authHeader = req.headers['authorization'];
  if (!authHeader) return res.status(401).json({ message: "Token gerekli" });

  const token = authHeader.split(' ')[1];
  jwt.verify(token, "access_secret_key", (err, user) => {
    if (err) return res.status(401).json({ message: "Geçersiz token" });

    res.json({ data: "Bu veri sadece giriş yapmış kullanıcılar için" });
  });
});

app.listen(5000, () => console.log("5000 portunda çalışıyor ✅"));
