import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import './App.css';

function Register() {
  const [name, setName] = useState("");
  const [surname, setSurname] = useState("");
  const [mail, setMail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const navigate = useNavigate();

  const handleRegister = async (e) => {
     e.preventDefault();
   
    try {
      const res = await fetch("http://localhost:5000/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, surname, mail, password }),
      });

      const data = await res.json();
      setMessage(data.message);

      if (res.ok) {
        navigate("/login"); 
      }
    } catch (err) {
      setMessage("Kayıt sırasında hata oluştu!");
    }
  };

  return (
    <form onSubmit={handleRegister}>
    <div className="container" style={{ textAlign: "center", padding: "20px" }}>
      <h2>Register</h2>
      <input type="text" placeholder="Ad" value={name} onChange={e => setName(e.target.value)} /><br />
      <input type="text" placeholder="Soyad" value={surname} onChange={e => setSurname(e.target.value)} /><br />
      <input type="email" placeholder="Mail" value={mail} onChange={e => setMail(e.target.value)} /><br />
      <input type="password" placeholder="Şifre" value={password} onChange={e => setPassword(e.target.value)} /><br />
      <button type="submit">Kayıt Ol</button>
      <p>{message}</p>
      <button onClick={() => navigate("/login")}>Giriş Yap</button>

    </div>
    
    </form>
    
    
  );
}
export default Register;
