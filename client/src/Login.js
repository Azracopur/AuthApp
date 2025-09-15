import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import './App.css';

function Login() {
  const [mail, setMail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const navigate = useNavigate();

  const handleLogin = async (e) => {
  e.preventDefault();
  try {
    const res = await fetch("http://localhost:5000/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mail, password }),
    });

    const data = await res.json();

    if (res.ok) {
      setMessage(data.message); 
      localStorage.setItem("accessToken", data.accessToken);   
      localStorage.setItem("refreshToken", data.refreshToken); 
      navigate("/dashboard"); 
    } else {
      setMessage(data.message || "Giriş başarısız!");
    }
  } catch (err) {
    setMessage("Giriş sırasında hata oluştu!");
    console.error(err);
  }
};

  return (
    <div className="container" style={{ textAlign: "center", padding: "20px" }}>
      <h2>Login</h2>
      <input type="email" placeholder="Mail" value={mail} onChange={e => setMail(e.target.value)} /><br />
      <input type="password" placeholder="Şifre" value={password} onChange={e => setPassword(e.target.value)} /><br />
      <button onClick={handleLogin}>Giriş Yap</button>
      <p>{message}</p>
    </div>
  );
}

export default Login;
