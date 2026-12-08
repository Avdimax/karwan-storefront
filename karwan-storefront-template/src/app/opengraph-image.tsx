import { ImageResponse } from "next/og";

export const alt = "KARWAN — Shop Amazon & AliExpress, delivered to Iran";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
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
          background: "#16233F",
          color: "#FFFFFF",
          position: "relative",
        }}
      >
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            width: "100%",
            height: "14px",
            background: "#D9A441",
          }}
        />
        <div style={{ fontSize: 40, color: "#D9A441", letterSpacing: 6 }}>KARWAN · کاروان</div>
        <div style={{ fontSize: 130, fontWeight: 700, marginTop: 24, lineHeight: 1 }}>KARWAN</div>
        <div style={{ fontSize: 40, marginTop: 36, color: "#EDF0F4" }}>
          Shop Amazon &amp; AliExpress · delivered to Iran
        </div>
      </div>
    ),
    { ...size },
  );
}
