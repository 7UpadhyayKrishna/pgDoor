import { ImageResponse } from "next/og";

export const alt = "pgDoor — Find your next PG by your daily commute";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "80px",
          background: "#f3f6f4",
          color: "#0f172a",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", fontSize: 72, fontWeight: 700, color: "#557a5c" }}>
          pgDoor
        </div>
        <div style={{ display: "flex", marginTop: 28, fontSize: 64, fontWeight: 700, lineHeight: 1.15 }}>
          Find your next PG by your daily commute
        </div>
        <div style={{ display: "flex", marginTop: 28, fontSize: 32, color: "#475569" }}>
          Real photos, listed rent and true monthly cost for PGs in Gurgaon and NCR
        </div>
      </div>
    ),
    size,
  );
}
