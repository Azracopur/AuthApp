const express = require("express");
const cors = require("cors");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const mysql = require("mysql2");

const app = express();
app.use(cors());
app.use(express.json());

const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "",
  database: "authapp"
});

db.connect(err => {
  if (err) {
    console.error("MySQL bağlantı hatası : ", err);
    return;
  }
  console.log("MySQL'e bağlandı ");
});


function saveRefreshTokenDB(mail, token) {
  const sql = "INSERT INTO refresh_tokens (mail, token) VALUES (?, ?)";
  db.query(sql, [mail, token], (err, result) => {
    if (err) {
      console.error("Refresh Token kaydetme hatası:", err.sqlMessage);
    } else {
      console.log(`Refresh Token DB’ye kaydedildi ✅ Mail: ${mail}`);
    }
  });
}


function isValidRefreshTokenDB(token, callback) {
  const sql = "SELECT * FROM refresh_tokens WHERE token = ?";
  db.query(sql, [token], (err, results) => { //kulllanıcı bilgilerini kaydeder
    if (err) {
      console.error("Refresh Token sorgu hatası:", err);
      return callback(false); //verilen tokenın veritabanında olup olmadıgı bu fonksiyonla geri döner 
    }
    callback(results.length > 0);
  });
}


app.post("/register", async (req, res) => {
  const { name, surname, mail, password } = req.body;
  console.log("Register isteği alındı:", req.body);

  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    const sql = "INSERT INTO users (name, surname, mail, password) VALUES (?, ?, ?, ?)";
    db.query(sql, [name, surname, mail, hashedPassword], (err, result) => {
      if (err) {
        console.error("Kayıt hatası :", err); 
        return res.status(500).json({ 
          message: "Kayıt sırasında hata oluştu!", 
          error: err.sqlMessage  
        });
      }
      console.log(`Yeni kullanıcı kaydedildi ✅ Mail: ${mail}`);
      res.status(201).json({ message: "Kullanıcı başarıyla kaydedildi ✅" });
    });
  } catch (err) {
    console.error("Hashleme hatası :", err);
    res.status(500).json({ message: "Sunucu hatası!" });
  }
});


app.post("/login", (req, res) => {
  const { mail, password } = req.body;

  const sql = "SELECT * FROM users WHERE mail = ?";
  db.query(sql, [mail], (err, results) => {
    if (err) return res.status(500).json({ message: "Sunucu hatası!" });
    if (results.length === 0) return res.status(400).json({ message: "Kullanıcı bulunamadı!" });

    const user = results[0];

    bcrypt.compare(password, user.password, (err, isPasswordValid) => {
      if (err) return res.status(500).json({ message: "Sunucu hatası!" });
      if (!isPasswordValid) return res.status(400).json({ message: "Şifre yanlış!" });

      const accessToken = jwt.sign({ mail: user.mail }, "access_secret_key", { expiresIn: "1m" });
      const refreshToken = jwt.sign({ mail: user.mail }, "refresh_secret_key", { expiresIn: "7d" });

      
      saveRefreshTokenDB(user.mail, refreshToken);

      console.log("Access ve Refresh Token oluşturuldu ✅");

      res.json({ 
        message: "Giriş başarılı",
        accessToken,       
        refreshToken      
      });
    });
  });
});



app.post("/refresh-token", (req, res) => {
  const { token } = req.body; //bu kısıma çalış


  if (!token) return res.status(401).json({ message: "Token gerekli" });

  console.log("Refresh token isteği alındı");

  isValidRefreshTokenDB(token, isValid => {
    if (!isValid) return res.status(403).json({ message: "Geçersiz Refresh Token" });

    jwt.verify(token, "refresh_secret_key", (err, user) => {
      if (err) return res.status(403).json({ message: "Token doğrulanamadı" });

      const newAccessToken = jwt.sign({ mail: user.mail }, "access_secret_key", { expiresIn: "1m" });
      console.log("Yeni Access Token oluşturuldu ✅");
      res.json({ accessToken: newAccessToken });
    });
  });
});

app.get("/protected-data", (req, res) => {
  const authHeader = req.headers['authorization'];
  if (!authHeader) return res.status(401).json({ message: "Token gerekli" });

  const token = authHeader.split(' ')[1]; 

  jwt.verify(token, "access_secret_key", (err, user) => {
    if (err) return res.status(401).json({ message: "Geçersiz token" });

   
    res.json({ data: "Bu korumalı veri sadece giriş yapmış kullanıcılar için" });
  });
});


app.listen(5000, () => console.log("5000 portunda çalışıyor"));
