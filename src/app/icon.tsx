import { ImageResponse } from "next/og";

export const size = { width: 64, height: 64 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", alignItems: "center", justifyContent: "center", background: "#fde047", border: "5px solid #000", borderRadius: 16, fontSize: 40 }}>
        📞
      </div>
    ),
    size,
  );
}
