import { Cairo, Inter } from "next/font/google";
import { getDictionary } from "@/lib/dictionaries";
import { TranslationProvider } from "@/components/TranslationProvider";
import { ToastProvider } from "@/components/Toast";
import "../globals.css";

const inter = Inter({ subsets: ["latin"], display: "swap" });
const cairo = Cairo({ subsets: ["arabic", "latin"], display: "swap" });

export const viewport = {
  themeColor: "#0097a7",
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
      <body className={lang === "ar" ? cairo.className : inter.className}>
        <TranslationProvider dict={dict} lang={lang}>
          <ToastProvider>{children}</ToastProvider>
        </TranslationProvider>
      </body>
    </html>
  );
}
