import type { Metadata } from "next";
import "./globals.css";
import { Navbar } from "../components";
import { AuthProvider } from "../components/AuthProvider";
import { FirebaseProvider } from "../components/FirebaseProvider";
import { FarmerContextBootstrapper } from "../components/FarmerContextBootstrapper";

export const metadata: Metadata = {
  title: "AgriCult",
  description: "Advanced AI agricultural advisor",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`antialiased`}>
        <FirebaseProvider>
          <AuthProvider>
            <Navbar />
            <FarmerContextBootstrapper />
            {children}
          </AuthProvider>
        </FirebaseProvider>
      </body>
    </html>
  );
}
