import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

function App() {
  const [open, setOpen] = useState(false);
  const reduceMotion = useReducedMotion();

  return (
    <main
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
        type="button"
        aria-expanded={open}
        aria-controls="animation-panel"
        onClick={() => setOpen((previous) => !previous)}
        style={{
          marginTop: "20px",
          padding: "10px 20px",
          fontSize: "16px",
          cursor: "pointer",
        }}
      >
        Toggle Animation
      </button>

      <section id="animation-panel" aria-live="polite">
        <AnimatePresence>
          {open && (
            <motion.div
              key="message"
              initial={{ opacity: 0, y: reduceMotion ? 0 : 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: reduceMotion ? 0 : -8 }}
              transition={{ duration: reduceMotion ? 0 : 0.2 }}
              style={{
                marginTop: "20px",
                padding: "20px",
                background: "#111",
                color: "#fff",
                borderRadius: "10px",
              }}
            >
              🔥 Animatsiya ishlayapti!
            </motion.div>
          )}
        </AnimatePresence>
      </section>
    </main>
  );
}

export default App;
