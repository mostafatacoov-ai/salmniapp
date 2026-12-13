import { Cairo } from "next/font/google";
import { getDictionary } from "@/lib/dictionaries";
import { TranslationProvider } from "@/components/TranslationProvider";
import { ToastProvider } from "@/components/Toast";
import "../globals.css";

// Cairo is the brand typeface for Arabic and display text (400 body, 600 labels, 700 headers, 800 headlines).
const cairo = Cairo({ subsets: ["arabic", "latin"], display: "swap", variable: "--font-cairo" });

export const viewport = {
  themeColor: "#ffffff",
};

export async function generateMetadata({ params }) {
  const { lang } = await params;
  const dict = await getDictionary(lang);
  return {
    title: { default: dict.meta.title, template: `%s · ${dict.meta.brand}` },
    description: dict.meta.description,
  };
}

export default async function RootLayout({ children, params }) {
  const { lang: requested } = await params;
  const lang = requested === "en" ? "en" : "ar";
  const dict = await getDictionary(lang);

  return (
    <html lang={lang} dir={lang === "ar" ? "rtl" : "ltr"}>
      <body className={cairo.variable}>
        <TranslationProvider dict={dict} lang={lang}>
          <ToastProvider>{children}</ToastProvider>
        </TranslationProvider>
      </body>
    </html>
  );
}
