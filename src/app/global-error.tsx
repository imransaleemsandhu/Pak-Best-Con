"use client";

/** Last-resort boundary (root layout failed). Kept dependency-free and inline-styled. */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", display: "grid", placeItems: "center", minHeight: "100vh", margin: 0, color: "#0a1633" }}>
        <div style={{ textAlign: "center", padding: 24 }}>
          <h1 style={{ fontSize: 28 }}>PakBestCon is temporarily unavailable</h1>
          <p>Please try again in a moment.</p>
          <button onClick={reset} style={{ marginTop: 16, padding: "12px 20px", borderRadius: 10, border: 0, background: "#1f4fe0", color: "#fff", fontWeight: 600, cursor: "pointer" }}>
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
