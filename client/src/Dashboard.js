import React, { useState } from "react";

function Dashboard() {
  const [protectedData, setProtectedData] = useState("");
  const [notification, setNotification] = useState(""); 

  const apiRequest = async (url, options = {}) => {
    try {
      const accessToken = localStorage.getItem("accessToken");
      options.headers = {
        ...options.headers,
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      };

      let res = await fetch(url, options);

      if (res.status === 401) {
        const refreshToken = localStorage.getItem("refreshToken");
        if (!refreshToken) throw new Error("Refresh token yok!");

        const refreshRes = await fetch("http://localhost:5000/refresh-token", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token: refreshToken }),
        });

        if (!refreshRes.ok) throw new Error("Refresh token geçersiz!");
        const refreshData = await refreshRes.json();

        
        localStorage.setItem("accessToken", refreshData.accessToken);

        setNotification("Access Token yenilendi ✅");

        
        setTimeout(() => setNotification(""), 3000);

        options.headers.Authorization = `Bearer ${refreshData.accessToken}`;
        res = await fetch(url, options);
      }

      const data = await res.json();
      return data;
    } catch (err) {
      console.error(err);
      return { error: err.message };
    }
  };

  const getProtectedData = async () => {
    setProtectedData(""); 
    const data = await apiRequest("http://localhost:5000/protected-data");
    if (data.error) {
      setProtectedData("Veri alınamadı: " + data.error);
    } else {
      setProtectedData(JSON.stringify(data, null, 2));
    }
  };

  return (
    <div style={{ textAlign: "center", marginTop: "50px" }}>
      <h2>Anasayfaya Hoşgeldiniz!</h2>
      <p>Giriş başarılı oldu.</p>

      <button onClick={getProtectedData}>Veriyi Getir</button>

      
      {notification && (
        <div style={{ marginTop: "20px", color: "green", fontWeight: "bold" }}>
          {notification}
        </div>
      )}

      {protectedData && (
        <pre
          style={{
            textAlign: "left",
            margin: "20px auto",
            width: "60%",
            background: "#f5f5f5",
            padding: "10px",
            borderRadius: "8px",
          }}
        >
          {protectedData}
        </pre>
      )}
    </div>
  );
}

export default Dashboard;
