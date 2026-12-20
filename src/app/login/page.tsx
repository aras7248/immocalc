"use client";

import { useState } from "react";
import { BrandMark } from "@/components/immocalc/ui";
import { ThemeToggle } from "@/context/ThemeContext";
import { supabase } from "@/lib/supabase";

function getFriendlyLoginError(message: string) {
  const normalized = message.toLowerCase();

  if (normalized.includes("invalid login") || normalized.includes("invalid credentials")) {
    return "E-Mail-Adresse oder Passwort ist falsch. Bitte prüfe deine Eingaben.";
  }

  if (normalized.includes("email not confirmed")) {
    return "Bitte bestätige zuerst deine E-Mail-Adresse.";
  }

  if (normalized.includes("too many") || normalized.includes("rate limit")) {
    return "Zu viele Anmeldeversuche. Bitte warte einen Moment und versuche es erneut.";
  }

  return "Die Anmeldung ist gerade nicht möglich. Prüfe deine Verbindung und versuche es erneut.";
}

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading) return;

    setLoading(true);
    setError(null);

    try {
      if (!navigator.onLine) {
        throw new Error("offline");
      }

      const { error: loginError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (loginError) throw loginError;
    } catch (loginError) {
      const message = loginError instanceof Error ? loginError.message : "unknown";
      setError(
        message === "offline"
          ? "Keine Internetverbindung. Bitte prüfe dein Netzwerk."
          : getFriendlyLoginError(message),
      );
      setLoading(false);
    }
  };

  return (
    <main className="ic-auth">
      <section className="ic-auth__card" aria-labelledby="login-title">
        <div className="ic-auth__top">
          <div className="ic-brand">
            <BrandMark size={36} />
            <div className="ic-brand__text">
              <strong>ImmoCalc</strong>
              <span>von ImmoCow</span>
            </div>
          </div>
          <ThemeToggle compact />
        </div>

        <header className="ic-auth__heading">
          <h1 id="login-title">Anmelden</h1>
          <p>Rechne Immobilien durch und sichere deine Kalkulationen. Dein ImmoCow-Zugang gilt auch hier.</p>
        </header>

        <form className="ic-auth__form" onSubmit={handleLogin} aria-busy={loading} noValidate>
          <div className="ic-auth__field">
            <label htmlFor="email">E-Mail-Adresse</label>
            <input
              id="email"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder="name@beispiel.de"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              disabled={loading}
            />
          </div>

          <div className="ic-auth__field">
            <label htmlFor="password">Passwort</label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              placeholder="Dein Passwort"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              disabled={loading}
            />
          </div>

          {error && (
            <p className="ic-result__warning" role="alert">
              {error}
            </p>
          )}

          <button className="ic-btn ic-btn--primary ic-auth__submit" type="submit" disabled={loading}>
            {loading && <span className="spinner-small" aria-hidden="true" />}
            <span>{loading ? "Anmeldung läuft …" : "Anmelden"}</span>
          </button>
        </form>

        <p className="ic-auth__note">Ein Konto für ImmoCalc und ImmoCow.</p>
      </section>
    </main>
  );
}
