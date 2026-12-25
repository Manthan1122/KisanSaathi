import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";
import {
  getLanguageForState,
  getStateLabel,
  indianStates,
} from "@/data/states";
import { languageNames } from "@/data/translations";
import { requireFirebase } from "@/lib/firebase";
import type { Language, UserProfile } from "@/types";
import { useNavigate } from "@tanstack/react-router";
import { type ConfirmationResult, RecaptchaVerifier } from "firebase/auth";
import { motion } from "motion/react";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

const LANGS: Language[] = ["en", "hi", "mr", "pa", "gu"];
const OTP_SLOT_IDS = ["first", "second", "third", "fourth", "fifth", "sixth"];
const inputCls =
  "w-full px-4 py-3 rounded-2xl border border-border bg-background/50 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-smooth text-sm";

type WindowWithRecaptcha = Window & {
  grecaptcha?: {
    reset: (widgetId?: number) => void;
  };
};

function resetRecaptchaWidget(widgetId: number): void {
  const grecaptcha = (window as WindowWithRecaptcha).grecaptcha;
  if (!grecaptcha) {
    throw new Error("reCAPTCHA is unavailable. Reload the page and try again.");
  }
  grecaptcha.reset(widgetId);
}

function getOtpErrorMessage(error: unknown, fallback: string): string {
  const code =
    error && typeof error === "object" && "code" in error
      ? String(error.code)
      : "";

  const messages: Record<string, string> = {
    "auth/billing-not-enabled":
      "Firebase billing is not enabled for phone authentication. Enable billing in Firebase Console to send OTPs.",
    "auth/captcha-check-failed":
      "The reCAPTCHA challenge expired or failed. Please try sending the OTP again.",
    "auth/invalid-app-credential":
      "The reCAPTCHA verification expired. Please resend the OTP.",
    "auth/missing-app-credential":
      "The reCAPTCHA verification is missing. Please retry the OTP request.",
    "auth/code-expired": "This OTP has expired. Request a new code.",
    "auth/invalid-verification-code":
      "That OTP is incorrect. Check the code or request a new one.",
    "auth/too-many-requests":
      "Too many OTP requests. Wait a while before trying again.",
  };

  if (messages[code]) return messages[code];
  return error instanceof Error ? error.message : fallback;
}

function usePhoneOtp() {
  const { sendOtp } = useAuth();
  const captchaContainer = useRef<HTMLDivElement>(null);
  const verifier = useRef<RecaptchaVerifier | null>(null);
  const widgetId = useRef<number | null>(null);
  const requestInFlight = useRef<Promise<ConfirmationResult> | null>(null);
  const hasRequestedOtp = useRef(false);
  const needsChallengeReset = useRef(false);

  useEffect(
    () => () => {
      verifier.current?.clear();
      verifier.current = null;
      widgetId.current = null;
    },
    [],
  );

  async function getVerifier(): Promise<RecaptchaVerifier> {
    const { auth } = requireFirebase();
    if (!captchaContainer.current) {
      throw new Error(
        "Phone verification could not be initialized. Please try again.",
      );
    }

    if (!verifier.current) {
      verifier.current = new RecaptchaVerifier(auth, captchaContainer.current, {
        size: "invisible",
        "expired-callback": () => {
          needsChallengeReset.current = true;
        },
      });
    }

    if (widgetId.current === null) {
      widgetId.current = await verifier.current.render();
    }

    return verifier.current;
  }

  function resetChallenge(): void {
    if (widgetId.current === null) {
      needsChallengeReset.current = true;
      return;
    }
    resetRecaptchaWidget(widgetId.current);
    needsChallengeReset.current = false;
  }

  function resetPhoneFlow(): void {
    hasRequestedOtp.current = false;
    needsChallengeReset.current = true;
    if (widgetId.current !== null && typeof window !== "undefined") {
      const grecaptcha = (window as WindowWithRecaptcha).grecaptcha;
      if (grecaptcha) {
        try {
          grecaptcha.reset(widgetId.current);
          needsChallengeReset.current = false;
        } catch (error) {
          toast.error(getOtpErrorMessage(error, "Could not reset reCAPTCHA."));
        }
      }
    }
  }

  async function requestOtp(phoneNumber: string): Promise<ConfirmationResult> {
    if (requestInFlight.current) return requestInFlight.current;

    const request = (async () => {
      try {
        const appVerifier = await getVerifier();
        if (hasRequestedOtp.current || needsChallengeReset.current) {
          resetChallenge();
        }
        hasRequestedOtp.current = true;
        return await sendOtp(phoneNumber, appVerifier);
      } catch (error) {
        needsChallengeReset.current = true;
        throw error;
      }
    })();

    requestInFlight.current = request;
    try {
      return await request;
    } finally {
      if (requestInFlight.current === request) {
        requestInFlight.current = null;
      }
    }
  }

  return { captchaContainer, requestOtp, resetPhoneFlow };
}

function useResendCountdown() {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (seconds === 0) return;
    const timer = window.setTimeout(
      () => setSeconds((remaining) => remaining - 1),
      1000,
    );
    return () => window.clearTimeout(timer);
  }, [seconds]);

  return {
    seconds,
    start: () => setSeconds(30),
    reset: () => setSeconds(0),
  };
}

function PhoneNumberField({
  phone,
  onChange,
  disabled,
}: {
  phone: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  const { t } = useLanguage();

  return (
    <div>
      <label
        htmlFor="auth-phone-input"
        className="block text-sm font-medium text-foreground mb-1.5"
      >
        {t.auth_phone}
      </label>
      <div className="flex gap-2">
        <span className="inline-flex items-center px-4 rounded-2xl border border-border bg-background/50 text-foreground text-sm font-medium">
          +91
        </span>
        <input
          type="tel"
          id="auth-phone-input"
          disabled={disabled}
          inputMode="numeric"
          autoComplete="tel-national"
          value={phone}
          onChange={(event) =>
            onChange(event.target.value.replace(/\D/g, "").slice(0, 10))
          }
          placeholder="10-digit phone number"
          className={inputCls}
          maxLength={10}
          aria-label={`${t.auth_phone} +91`}
          required
        />
      </div>
    </div>
  );
}

function OtpVerificationForm({
  phone,
  code,
  setCode,
  seconds,
  loading,
  onVerify,
  onResend,
  onChangePhone,
}: {
  phone: string;
  code: string;
  setCode: (code: string) => void;
  seconds: number;
  loading: boolean;
  onVerify: () => void;
  onResend: () => void;
  onChangePhone: () => void;
}) {
  const { t } = useLanguage();

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onVerify();
      }}
      className="space-y-5"
    >
      <div>
        <h3 className="font-display text-lg font-semibold text-foreground">
          {t.auth_otp_sent_to}
        </h3>
        <p className="text-sm text-muted-foreground mt-1">+91 {phone}</p>
      </div>

      <div>
        <label
          htmlFor="auth-otp-input"
          className="block text-sm font-medium text-foreground mb-2"
        >
          {t.auth_enter_otp}
        </label>
        <InputOTP
          maxLength={6}
          pattern="[0-9]*"
          inputMode="numeric"
          autoComplete="one-time-code"
          id="auth-otp-input"
          value={code}
          onChange={(value) => setCode(value.replace(/\D/g, ""))}
          disabled={loading}
          aria-label={t.auth_enter_otp}
        >
          <InputOTPGroup className="w-full justify-between">
            {OTP_SLOT_IDS.map((slotId, index) => (
              <InputOTPSlot
                key={slotId}
                index={index}
                className="h-12 w-12 rounded-xl border border-border text-base"
              />
            ))}
          </InputOTPGroup>
        </InputOTP>
      </div>

      <button
        type="submit"
        disabled={loading || code.length !== 6}
        className="w-full py-3 rounded-2xl bg-primary text-primary-foreground font-semibold text-sm transition-smooth hover:opacity-90 active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed shadow-md"
      >
        {loading ? t.auth_verifying_otp : t.auth_verify_otp}
      </button>

      <div className="flex items-center justify-between gap-3 text-sm">
        <button
          type="button"
          onClick={onChangePhone}
          className="text-primary font-semibold hover:underline"
        >
          {t.auth_change_phone}
        </button>
        <button
          type="button"
          onClick={onResend}
          disabled={loading || seconds > 0}
          className="text-primary font-semibold hover:underline disabled:text-muted-foreground disabled:no-underline"
        >
          {seconds > 0
            ? `${t.auth_resend_in} 00:${String(seconds).padStart(2, "0")}`
            : t.auth_resend_otp}
        </button>
      </div>
    </form>
  );
}

export function LoginForm({ onToggle }: { onToggle: () => void }) {
  const { guestLogin, verifyLoginOtp } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { captchaContainer, requestOtp, resetPhoneFlow } = usePhoneOtp();
  const countdown = useResendCountdown();
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [confirmation, setConfirmation] = useState<ConfirmationResult | null>(
    null,
  );
  const [loading, setLoading] = useState(false);

  async function sendPhoneOtp() {
    if (phone.length !== 10) {
      toast.error("Please enter a valid 10-digit phone number.");
      return;
    }

    setLoading(true);
    try {
      const result = await requestOtp(`+91${phone}`);
      setConfirmation(result);
      setOtp("");
      countdown.start();
      toast.success("Verification code sent.");
    } catch (error) {
      toast.error(getOtpErrorMessage(error, "Could not send OTP."));
    } finally {
      setLoading(false);
    }
  }

  async function handleVerify() {
    if (!confirmation || otp.length !== 6) return;
    setLoading(true);
    try {
      await verifyLoginOtp(confirmation, otp);
      await navigate({ to: "/" });
    } catch (error) {
      toast.error(getOtpErrorMessage(error, "OTP verification failed."));
    } finally {
      setLoading(false);
    }
  }

  function changePhone() {
    resetPhoneFlow();
    setConfirmation(null);
    setOtp("");
    countdown.reset();
  }

  return (
    <motion.div>
      <div className="mb-6">
        <h2 className="font-display text-2xl font-bold text-foreground">
          Welcome back, Farmer 👋
        </h2>
        <p className="text-muted-foreground text-sm mt-1">
          Sign in to your farm dashboard.
        </p>
      </div>

      {confirmation ? (
        <OtpVerificationForm
          phone={phone}
          code={otp}
          setCode={setOtp}
          seconds={countdown.seconds}
          loading={loading}
          onVerify={() => void handleVerify()}
          onResend={() => void sendPhoneOtp()}
          onChangePhone={changePhone}
        />
      ) : (
        <form
          onSubmit={(event: FormEvent) => {
            event.preventDefault();
            void sendPhoneOtp();
          }}
          className="space-y-4"
        >
          <PhoneNumberField
            phone={phone}
            onChange={setPhone}
            disabled={loading}
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-2xl bg-primary text-primary-foreground font-semibold text-sm transition-smooth hover:opacity-90 active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed shadow-md"
          >
            {loading ? t.auth_sending_otp : t.auth_send_otp}
          </button>
        </form>
      )}

      <button
        type="button"
        onClick={() => {
          guestLogin();
          void navigate({ to: "/" });
        }}
        className="w-full py-3 mt-4 rounded-2xl border-2 border-primary text-primary font-semibold text-sm transition-smooth hover:bg-primary/5 active:scale-[0.98]"
      >
        🎯 {t.auth_guest_demo}
      </button>

      <p className="text-center text-sm text-muted-foreground mt-4">
        {t.auth_no_account}{" "}
        <button
          type="button"
          onClick={onToggle}
          className="text-primary font-semibold hover:underline"
        >
          {t.auth_signup}
        </button>
      </p>

      <div ref={captchaContainer} />
    </motion.div>
  );
}

export function SignupForm({ onToggle }: { onToggle: () => void }) {
  const { verifyRegistrationOtp } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { captchaContainer, requestOtp, resetPhoneFlow } = usePhoneOtp();
  const countdown = useResendCountdown();
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [state, setState] = useState("");
  const [village, setVillage] = useState("");
  const [lang, setLang] = useState<Language>("hi");
  const [otp, setOtp] = useState("");
  const [confirmation, setConfirmation] = useState<ConfirmationResult | null>(
    null,
  );
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (state) setLang(getLanguageForState(state));
  }, [state]);

  async function sendPhoneOtp() {
    if (phone.length !== 10) {
      toast.error("Please enter a valid 10-digit phone number.");
      return;
    }
    if (name.trim().length < 2) {
      toast.error("Please enter your full name.");
      return;
    }
    if (!state) {
      toast.error("Please select your state.");
      return;
    }

    setLoading(true);
    try {
      const result = await requestOtp(`+91${phone}`);
      setConfirmation(result);
      setOtp("");
      countdown.start();
      toast.success("Verification code sent.");
    } catch (error) {
      toast.error(getOtpErrorMessage(error, "Could not send OTP."));
    } finally {
      setLoading(false);
    }
  }

  async function handleVerify() {
    if (!confirmation || otp.length !== 6) return;
    const stateLabel = getStateLabel(state);
    const location = village.trim()
      ? `${village.trim()}, ${stateLabel}`
      : stateLabel;
    const profile: UserProfile = {
      phoneNumber: `+91${phone}`,
      name: name.trim(),
      location,
      preferredLanguage: lang,
    };

    setLoading(true);
    try {
      await verifyRegistrationOtp(confirmation, otp, profile);
      toast.success("Phone verified and farmer profile created.");
      await navigate({ to: "/" });
    } catch (error) {
      toast.error(getOtpErrorMessage(error, "OTP verification failed."));
    } finally {
      setLoading(false);
    }
  }

  function changePhone() {
    resetPhoneFlow();
    setConfirmation(null);
    setOtp("");
    countdown.reset();
  }

  return (
    <div>
      <div className="mb-6">
        <h2 className="font-display text-2xl font-bold text-foreground">
          Join Farmer Brain 🌱
        </h2>
        <p className="text-muted-foreground text-sm mt-1">
          Create your account to get started
        </p>
      </div>

      {confirmation ? (
        <OtpVerificationForm
          phone={phone}
          code={otp}
          setCode={setOtp}
          seconds={countdown.seconds}
          loading={loading}
          onVerify={() => void handleVerify()}
          onResend={() => void sendPhoneOtp()}
          onChangePhone={changePhone}
        />
      ) : (
        <form
          onSubmit={(event: FormEvent) => {
            event.preventDefault();
            void sendPhoneOtp();
          }}
          className="space-y-4"
        >
          <div>
            <label
              htmlFor="signup-name"
              className="block text-sm font-medium text-foreground mb-1.5"
            >
              {t.auth_name}
            </label>
            <input
              type="text"
              id="signup-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Your full name"
              className={inputCls}
              autoComplete="name"
              required
            />
          </div>

          <PhoneNumberField
            phone={phone}
            onChange={setPhone}
            disabled={loading}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="signup-state"
                className="block text-sm font-medium text-foreground mb-1.5"
              >
                {t.auth_state}
              </label>
              <select
                id="signup-state"
                value={state}
                onChange={(event) => setState(event.target.value)}
                className={inputCls}
                required
              >
                <option value="">Select your state</option>
                {indianStates.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="signup-village"
                className="block text-sm font-medium text-foreground mb-1.5"
              >
                {t.auth_village}
              </label>
              <input
                type="text"
                id="signup-village"
                value={village}
                onChange={(event) => setVillage(event.target.value)}
                placeholder="Village or town"
                className={inputCls}
                autoComplete="address-level2"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="signup-language"
              className="block text-sm font-medium text-foreground mb-1.5"
            >
              {t.auth_language}
            </label>
            <select
              id="signup-language"
              value={lang}
              onChange={(event) => setLang(event.target.value as Language)}
              className={inputCls}
            >
              {LANGS.map((language) => (
                <option key={language} value={language}>
                  {languageNames[language]}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-2xl bg-primary text-primary-foreground font-semibold text-sm transition-smooth hover:opacity-90 active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed shadow-md"
          >
            {loading ? t.auth_sending_otp : t.auth_send_otp}
          </button>
        </form>
      )}

      <p className="text-center text-sm text-muted-foreground mt-4">
        {t.auth_have_account}{" "}
        <button
          type="button"
          onClick={onToggle}
          className="text-primary font-semibold hover:underline"
        >
          {t.auth_login}
        </button>
      </p>

      <div ref={captchaContainer} />
    </div>
  );
}
