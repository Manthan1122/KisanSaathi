import { useLanguage } from "@/context/LanguageContext";
import { languageNames } from "@/data/translations";
import type { Language } from "@/types";
import { Globe, Sprout } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { LoginForm, SignupForm } from "./AuthForms";

const LANGS: Language[] = ["en", "hi", "mr", "pa", "gu"];

export function AuthPage() {
  const { t, language, setLanguage } = useLanguage();
  const [isLogin, setIsLogin] = useState(true);

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-background mesh-bg">
      <div className="relative hidden md:flex md:w-[55%] flex-col justify-end overflow-hidden">
        <img
          src="/assets/generated/farming-hero.dim_800x1000.jpg"
          alt="Lush green farming fields at sunrise"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
        <div className="absolute inset-0 bg-[url('/assets/images/grain.png')] opacity-5 mix-blend-overlay" />

        <div className="relative z-10 p-10 pb-14">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center shadow-lg">
              <Sprout className="w-6 h-6 text-primary-foreground" />
            </div>
          </div>
          <h1 className="font-display text-5xl font-bold text-white leading-tight mb-3">
            {t.auth_welcome_title}:
          </h1>
          <p className="font-display text-4xl font-semibold text-white/90 leading-tight">
            {t.auth_welcome_subtitle}
          </p>
          <p className="mt-5 text-white/70 text-sm max-w-xs leading-relaxed">
            AI-powered crop intelligence, soil analysis & live market auctions —
            all in one place for Indian farmers.
          </p>

          <div className="flex gap-3 mt-8 flex-wrap">
            {["🌾 AI Crop Advice", "🧪 Soil Analysis", "📊 Live Mandi"].map(
              (badge) => (
                <span
                  key={badge}
                  className="px-3 py-1.5 rounded-full bg-white/15 backdrop-blur-sm text-white/90 text-xs font-medium border border-white/20"
                >
                  {badge}
                </span>
              ),
            )}
          </div>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center px-4 py-8 md:py-0">
        <div className="w-full max-w-md">
          <div className="flex items-center gap-3 mb-8 md:hidden">
            <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center shadow-lg">
              <Sprout className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="font-display font-bold text-xl text-foreground">
              {t.farmer_brain}
            </span>
          </div>

          <div className="bg-card/80 backdrop-blur-md rounded-3xl shadow-elevation border border-border p-7 md:p-8">
            <div className="flex justify-end mb-5">
              <div className="relative">
                <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as Language)}
                  className="pl-9 pr-8 py-2 rounded-2xl border border-border bg-background/50 text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 cursor-pointer appearance-none"
                  data-ocid="lang-selector"
                  aria-label={t.auth_language}
                >
                  {LANGS.map((lang) => (
                    <option key={lang} value={lang}>
                      {languageNames[lang]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <AnimatePresence mode="wait">
              {isLogin ? (
                <motion.div
                  key="login"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.25, ease: "easeInOut" }}
                >
                  <LoginForm onToggle={() => setIsLogin(false)} />
                </motion.div>
              ) : (
                <motion.div
                  key="signup"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.25, ease: "easeInOut" }}
                >
                  <SignupForm onToggle={() => setIsLogin(true)} />
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <p className="text-center text-xs text-muted-foreground mt-5">
            © {new Date().getFullYear()} Farmer Brain. Built with ❤️ for Indian
            farmers.
          </p>
        </div>
      </div>
    </div>
  );
}
