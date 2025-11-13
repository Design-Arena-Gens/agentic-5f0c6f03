import "./globals.css";

export const metadata = {
  title: "Ultra Realistic Image Generator",
  description: "On-device WebGPU image generation with Transformers.js",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        {children}
      </body>
    </html>
  );
}
