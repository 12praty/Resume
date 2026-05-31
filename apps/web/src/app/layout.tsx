import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { ToastProvider } from "@/components/ui/toast";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap"
});

// Cal Sans isn't on Google Fonts — Plus Jakarta Sans gives the same friendly,
// geometric display feel and is the closest production-ready alternative.
const display = Plus_Jakarta_Sans({
  variable: "--font-display-stack",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  display: "swap"
});

export const metadata: Metadata = {
  metadataBase: new URL("http://localhost:3000"),
  title: {
    default: "Resume Builder — AI-tailored resumes & cover letters",
    template: "%s · Resume Builder"
  },
  description:
    "Paste a job description, upload your resume, and get a tailored resume, cover letter, and ATS score in seconds.",
  applicationName: "Resume Builder",
  keywords: [
    "resume",
    "cover letter",
    "ATS",
    "job application",
    "AI resume builder"
  ],
  icons: {
    icon: "/favicon.ico"
  },
  openGraph: {
    title: "Resume Builder",
    description:
      "AI-tailored resumes and cover letters that beat ATS filters.",
    type: "website"
  }
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f6f4" },
    { media: "(prefers-color-scheme: dark)", color: "#111015" }
  ]
};

export default function RootLayout({
  children
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${display.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full bg-surface-1 text-fg font-sans">
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          <ToastProvider>{children}</ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
