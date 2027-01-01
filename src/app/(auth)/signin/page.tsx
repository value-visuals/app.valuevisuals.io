"use client";

import { Suspense, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

import {
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ArrowRight,
} from "lucide-react";

import {
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
} from "firebase/auth";

import { auth } from "@/lib/firebase";
import { authErrorMessage } from "@/lib/auth/authErrorMessage";
import Turnstile from "@/components/auth/Turnstile";

import {
  isValidAuthEmail,
  verifySignin,
  AuthValidationError,
} from "@/lib/auth/formValidation";

export default function SignInPage() {
  return (
    <Suspense fallback={<div className="min-h-[75vh]" />}>
      <SignInForm />
    </Suspense>
  );
}

function SignInForm() {
  const router = useRouter();
  const params = useSearchParams();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [turnstileToken, setTurnstileToken] = useState("");
  const [challengeVersion, setChallengeVersion] = useState(0);

  function refreshChallenge() {
    setTurnstileToken("");
    setChallengeVersion((version) => version + 1);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (loading) return;

    if (!isValidAuthEmail(email)) {
      setError("Enter a valid email address.");
      return;
    }

    if (!turnstileToken) {
      setError("Complete human verification first.");
      return;
    }

    setError("");
    setNotice("");
    setLoading(true);

    try {
      await verifySignin(email, turnstileToken);

      const credential = await signInWithEmailAndPassword(
        auth,
        email.trim(),
        password
      );

      await credential.user.getIdToken();

      router.replace("/dashboard");
      router.refresh();
    } catch (cause) {
      setError(
        cause instanceof AuthValidationError
          ? cause.message
          : authErrorMessage(cause, "signin")
      );
    } finally {
      refreshChallenge();
      setLoading(false);
    }
  }

  async function resetPassword() {
    if (loading) return;

    if (!isValidAuthEmail(email)) {
      setError("Enter a valid email address.");
      return;
    }

    if (!turnstileToken) {
      setError("Complete human verification first.");
      return;
    }

    setError("");
    setNotice("");
    setLoading(true);

    try {
      await verifySignin(email, turnstileToken);

      try {
        await sendPasswordResetEmail(auth, email.trim());
      } catch {
        // Do not reveal whether the address is registered.
      }

      setNotice(
        "If that address is registered, a reset email has been sent."
      );
    } catch (cause) {
      setError(
        cause instanceof AuthValidationError
          ? cause.message
          : "Human verification failed."
      );
    } finally {
      refreshChallenge();
      setLoading(false);
    }
  }

  return (
    <main className="auth-scene px-4 py-14 sm:py-20">
      <div className="auth-panel">
        <div className="mb-8">
          <span className="eyebrow">YOUR WORKSPACE</span>

          <h1 className="mt-2 text-3xl font-semibold tracking-tight">
            Welcome back.
          </h1>

          <p className="mt-2 text-sm text-muted-foreground">
            Sign in to access your portfolio, wallets and preferences.
          </p>
        </div>

        {params.get("expired") === "1" && (
          <p className="auth-notice">
            Your session needs to be renewed.
          </p>
        )}

        {error && (
          <p role="alert" className="auth-error">
            {error}
          </p>
        )}

        {notice && (
          <p role="status" className="auth-notice">
            {notice}
          </p>
        )}

        <form onSubmit={submit} className="space-y-4">
          <label className="block text-sm font-medium">
            Email address

            <div className="auth-field mt-2">
              <Mail size={18} />

              <input
                type="email"
                maxLength={254}
                autoCapitalize="none"
                spellCheck={false}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                placeholder="you@example.com"
                required
              />
            </div>
          </label>

          <label className="block text-sm font-medium">
            Password

            <div className="auth-field mt-2">
              <LockKeyhole size={18} />

              <input
                type={visible ? "text" : "password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
                placeholder="Enter your password"
                required
              />

              <button
                type="button"
                aria-label={
                  visible ? "Hide password" : "Show password"
                }
                onClick={() => setVisible(!visible)}
              >
                {visible ? (
                  <EyeOff size={17} />
                ) : (
                  <Eye size={17} />
                )}
              </button>
            </div>
          </label>

          <div className="flex justify-end">
            <button
              className="text-xs font-medium text-primary hover:underline"
              type="button"
              onClick={resetPassword}
              disabled={loading || !turnstileToken}
            >
              Forgot password?
            </button>
          </div>

          <Turnstile
            key={challengeVersion}
            action="signin"
            onTokenChange={setTurnstileToken}
          />

          <button
            className="btn-primary w-full justify-center"
            disabled={loading || !turnstileToken}
            type="submit"
          >
            {loading ? "Signing in…" : "Sign in"}
            <ArrowRight size={16} />
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          New to Value Visuals?{" "}

          <Link
            href="/signup"
            className="font-semibold text-foreground hover:underline"
          >
            Create an account
          </Link>
        </p>

        <p className="mt-4 text-center text-xs text-muted-foreground">
          Market prices are public.{" "}

          <Link
            href="/"
            className="underline underline-offset-4"
          >
            Explore without signing in
          </Link>
        </p>
      </div>
    </main>
  );
}