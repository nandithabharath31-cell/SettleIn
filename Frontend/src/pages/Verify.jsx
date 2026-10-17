// Verify.jsx: enter the 6-digit code sent to the PES email (prototype screen 03).
// The account only works after the right code. "Resend code" unlocks after
// 60 seconds. In demo mode (no email set up) the code is in the backend console.

import { useEffect, useRef, useState } from "react";
import { requestLoginCode, resendCode, verifyCode } from "../api";
import AuthLayout from "./AuthLayout";

// Verify
// Props:
//   pending: { login, email, demoMode } from Register or Login (login = SRN or faculty email)
//   onVerified(user): called when the code is right (the token is already saved)
//   onBack(): go back to Login
//   onHome(), onEmergency(): passed to the layout
function Verify({ pending, onVerified, onBack, onHome, onEmergency }) {
  const [digits, setDigits] = useState(["", "", "", "", "", ""]);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(60);

  // useRef keeps a list of the 6 input boxes so we can move the cursor between them.
  const boxes = useRef([]);

  // Count down once a second until "Resend code" is allowed.
  // The function returned at the end stops the timer when the page closes.
  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  // typeDigit: puts one digit in box i and jumps to the next box.
  // If several digits are pasted, they fill the boxes from i onwards.
  function typeDigit(i, value) {
    const typed = value.replace(/\D/g, "");
    const next = [...digits];
    if (typed.length > 1) {
      typed.slice(0, 6 - i).split("").forEach((d, k) => (next[i + k] = d));
      setDigits(next);
      boxes.current[Math.min(i + typed.length, 5)]?.focus();
      return;
    }
    next[i] = typed;
    setDigits(next);
    if (typed && i < 5) boxes.current[i + 1].focus();
  }

  // Backspace in an empty box moves back to the previous one.
  function handleKey(i, event) {
    if (event.key === "Backspace" && !digits[i] && i > 0) boxes.current[i - 1].focus();
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const code = digits.join("");
    if (code.length < 6) return setError("Enter all 6 digits");
    setError("");
    setBusy(true);
    try {
      const data = await verifyCode(pending.login, code);
      onVerified(data.user);
    } catch (err) {
      setError(err.message);
      setDigits(["", "", "", "", "", ""]);
      boxes.current[0]?.focus();
    } finally {
      setBusy(false);
    }
  }

  async function handleResend() {
    setError("");
    try {
      // Login codes are re-requested the same way; sign-up codes use /resend.
      const data = pending.purpose === "login" ? await requestLoginCode(pending.email) : await resendCode(pending.login);
      setInfo(data.demo_mode ? "New code sent (demo mode: see the backend console)." : "New code sent.");
      setWait(60);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <AuthLayout
      title={pending.purpose === "login" ? "Enter your login code" : "Check your PES Outlook"}
      subtitle={`We sent a 6-digit code to ${pending.email}. Open Outlook (check Junk too) and enter it here. It works once and expires in 10 minutes.`}
      onHome={onHome}
      onEmergency={onEmergency}
    >
      {pending.demoMode && (
        <p className="demo-note">
          Demo mode: email isn't set up, so the code is printed in the backend terminal.
        </p>
      )}

      <form onSubmit={handleSubmit} className="auth-form">
        <div className="code-boxes">
          {digits.map((digit, i) => (
            <input
              key={i}
              ref={(el) => (boxes.current[i] = el)}
              value={digit}
              onChange={(e) => typeDigit(i, e.target.value)}
              onKeyDown={(e) => handleKey(i, e)}
              inputMode="numeric"
              autoFocus={i === 0}
              aria-label={`Digit ${i + 1}`}
            />
          ))}
        </div>

        {error && <p className="auth-error">{error}</p>}
        {info && <p className="auth-info">{info}</p>}

        <button className="auth-submit" disabled={busy}>
          {busy ? "Checking…" : "Verify and continue"}
        </button>
      </form>

      <p className="auth-switch">
        {wait > 0 ? (
          <>Resend code in {wait}s</>
        ) : (
          <button onClick={handleResend}>Resend code</button>
        )}
        {" · "}
        <button onClick={onBack}>Back to log in</button>
      </p>
    </AuthLayout>
  );
}

export default Verify;
