import React, { useState } from "react";
import { AnimatePresence } from "framer-motion";

function App() {
  const [open, setOpen] = useState(false);

  return (
    <div
      style={{
        padding: "40px",
        fontFamily: "sans-serif",
        textAlign: "center",
      }}
    >
      <h1>🚀 GrandHub ishlayapti!</h1>

      <p style={{ marginTop: "10px" }}>
        Siz GitHub orqali React appni muvaffaqiyatli boshladingiz 🎉
      </p>

      <button
        onClick={() => setOpen(!open)}
        style={{
          marginTop: "20px",
          padding: "10px 20px",
          fontSize: "16px",
          cursor: "pointer",
        }}
      >
        Toggle Animation
      </button>

      <AnimatePresence>
        {open && (
          <div
            style={{
              marginTop: "20px",
              padding: "20px",
              background: "#111",
              color: "#fff",
              borderRadius: "10px",
            }}
          >
            🔥 Animatsiya ishlayapti!
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default App;
