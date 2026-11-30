import { useState, type FormEvent, type ReactNode } from "react";
import { FiAlertCircle, FiCheck, FiEye, FiEyeOff, FiX } from "react-icons/fi";
import { Link, Navigate, useLocation, useNavigate } from "react-router";
import { Spinner } from "../components/ui";
import { useAuth } from "../context/auth";
import { getErrorMessage, getFieldErrors } from "../lib/api";

function AuthLayout({ title, subtitle, children }: { title: string; subtitle: ReactNode; children: ReactNode }) {
  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <h1 className="font-serif text-3xl font-medium tracking-tight">{title}</h1>
          <p className="mt-2 text-sm text-slate-500">{subtitle}</p>
        </div>
        <div className="card p-6 sm:p-8">{children}</div>
      </div>
    </div>
  );
}

function Field({ label, error, hint, valid, describedBy, children, ...props }: React.InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  error?: string;
  hint?: string;
  /** Show the input in a "looks good" state. */
  valid?: boolean;
  /** Id of extra helper content (rendered as children) that describes the input. */
  describedBy?: string;
  children?: ReactNode;
}) {
  const id = props.id ?? props.name;
  const [revealed, setRevealed] = useState(false);
  const isPassword = props.type === "password";
  const described = [error && `${id}-error`, describedBy].filter(Boolean).join(" ") || undefined;
  const state = error
    ? "border-red-400 focus:border-red-500 focus:ring-red-100"
    : valid
      ? "border-emerald-500 focus:border-emerald-600 focus:ring-emerald-100"
      : "";
  return (
    <div>
      <label htmlFor={id} className="label">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          className={`input ${isPassword ? "pr-11" : ""} ${state}`}
          aria-invalid={!!error}
          aria-describedby={described}
          {...props}
          type={isPassword && revealed ? "text" : props.type}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setRevealed((r) => !r)}
            aria-label={revealed ? "Hide password" : "Show password"}
            aria-pressed={revealed}
            aria-controls={id}
            title={revealed ? "Hide password" : "Show password"}
            className="absolute inset-y-0 right-0 grid w-11 cursor-pointer place-items-center rounded-r-lg text-slate-400 hover:text-slate-700 focus-visible:text-slate-700"
          >
            {revealed ? <FiEyeOff className="h-4 w-4" /> : <FiEye className="h-4 w-4" />}
          </button>
        )}
      </div>
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-sm text-red-600">
          {error}
        </p>
      ) : (
        hint && <p className="mt-1.5 text-xs text-slate-500">{hint}</p>
      )}
      {children}
    </div>
  );
}

function useRedirectTarget() {
  const location = useLocation();
  return (location.state as { from?: string } | null)?.from ?? "/portfolio";
}

export function LoginPage() {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const target = useRedirectTarget();
  const [form, setForm] = useState({ login: "", password: "" });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (isAuthenticated && !busy) return <Navigate to={target} replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await login(form.login.trim(), form.password);
      navigate(target, { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, "Sign in failed."));
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle={
        <>
          New to MarketLens?{" "}
          <Link to="/register" state={{ from: target }} className="link">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        {error && <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{error}</p>}
        <Field
          label="Username or email"
          name="login"
          autoComplete="username"
          required
          value={form.login}
          onChange={(e) => setForm({ ...form, login: e.target.value })}
        />
        <Field
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
        />
        <button className="btn-primary w-full" disabled={busy || !form.login || !form.password}>
          {busy && <Spinner className="h-4 w-4" />} Sign in
        </button>
      </form>
    </AuthLayout>
  );
}

/** Mirrors the API's Identity password options. */
const passwordRules = [
  { label: "8+ characters", test: (pw: string) => pw.length >= 8 },
  { label: "Uppercase letter", test: (pw: string) => /[A-Z]/.test(pw) },
  { label: "Lowercase letter", test: (pw: string) => /[a-z]/.test(pw) },
  { label: "Number", test: (pw: string) => /\d/.test(pw) },
];

const barColor = ["", "bg-red-500", "bg-amber-500", "bg-amber-500", "bg-emerald-500"];

/** Live checklist of password requirements with a segmented progress bar. */
function PasswordRequirements({ id, password, showMissing }: { id: string; password: string; showMissing: boolean }) {
  const results = passwordRules.map((r) => ({ ...r, met: r.test(password) }));
  const metCount = results.filter((r) => r.met).length;

  return (
    <div id={id} className="mt-2.5">
      <div className="flex gap-1" aria-hidden="true">
        {results.map((r, i) => (
          <span
            key={r.label}
            className={`h-1 flex-1 rounded-full transition-colors duration-200 ${i < metCount ? barColor[metCount] : "bg-slate-200"}`}
          />
        ))}
      </div>
      <p className="sr-only" aria-live="polite">
        {metCount} of {results.length} password requirements met.
      </p>
      <ul className="mt-2.5 grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
        {results.map(({ label, met }) => (
          <li
            key={label}
            className={`flex items-center gap-1.5 transition-colors ${
              met ? "text-emerald-700" : showMissing ? "text-red-600" : "text-slate-500"
            }`}
          >
            {met ? (
              <FiCheck className="h-3.5 w-3.5 shrink-0" />
            ) : showMissing ? (
              <FiX className="h-3.5 w-3.5 shrink-0" />
            ) : (
              <span className="mx-[3px] h-2 w-2 shrink-0 rounded-full border border-slate-300" />
            )}
            {label}
            <span className="sr-only">{met ? "(met)" : "(not met)"}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Live "do the passwords match" message for the confirm field. */
function MatchStatus({ id, password, confirm }: { id: string; password: string; confirm: string }) {
  if (!confirm) return null;
  const match = confirm === password;
  const typing = !match && password.startsWith(confirm);
  return (
    <p
      id={id}
      aria-live="polite"
      className={`mt-1.5 flex items-center gap-1.5 text-xs ${
        match ? "text-emerald-700" : typing ? "text-slate-500" : "text-red-600"
      }`}
    >
      {match ? (
        <>
          <FiCheck className="h-3.5 w-3.5" /> Passwords match
        </>
      ) : typing ? (
        "Keep typing…"
      ) : (
        <>
          <FiAlertCircle className="h-3.5 w-3.5" /> Passwords don't match
        </>
      )}
    </p>
  );
}

export function RegisterPage() {
  const { register, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const target = useRedirectTarget();
  const [form, setForm] = useState({ username: "", email: "", password: "", confirmPassword: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  if (isAuthenticated && !busy) return <Navigate to={target} replace />;

  const validate = () => {
    const next: Record<string, string> = {};
    if (!/^[a-zA-Z0-9_.-]{3,32}$/.test(form.username))
      next.username = "3–32 characters: letters, numbers, '.', '_' or '-'.";
    if (!/^\S+@\S+\.\S+$/.test(form.email)) next.email = "Enter a valid email address.";
    if (!passwordRules.every((r) => r.test(form.password)))
      next.password = "Your password doesn't meet all the requirements below.";
    if (!form.confirmPassword) next.confirmPassword = "Re-enter your password.";
    else if (form.confirmPassword !== form.password) next.confirmPassword = "Passwords don't match.";
    return next;
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const clientErrors = validate();
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length) return;

    setBusy(true);
    try {
      await register(form.username.trim(), form.email.trim(), form.password);
      navigate(target, { replace: true });
    } catch (err) {
      const fields = getFieldErrors(err);
      setErrors(Object.keys(fields).length ? fields : { form: getErrorMessage(err, "Registration failed.") });
      setBusy(false);
    }
  };

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [key]: e.target.value });
    // Editing either password field clears a stale "don't match" message.
    const stale = key === "password" ? ["password", "confirmPassword"] : [key];
    if (stale.some((k) => errors[k])) setErrors({ ...errors, ...Object.fromEntries(stale.map((k) => [k, ""])) });
  };

  const passwordOk = passwordRules.every((r) => r.test(form.password));
  const confirmOk = passwordOk && !!form.confirmPassword && form.confirmPassword === form.password;

  return (
    <AuthLayout
      title="Create your account"
      subtitle={
        <>
          Already have one?{" "}
          <Link to="/login" state={{ from: target }} className="link">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        {errors.form && <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{errors.form}</p>}
        <Field label="Username" name="username" autoComplete="username" value={form.username} onChange={set("username")} error={errors.username} />
        <Field label="Email" name="email" type="email" autoComplete="email" value={form.email} onChange={set("email")} error={errors.email} />
        <Field
          label="Password"
          name="password"
          type="password"
          autoComplete="new-password"
          value={form.password}
          onChange={set("password")}
          error={errors.password}
          valid={passwordOk}
          describedBy="password-requirements"
        >
          <PasswordRequirements id="password-requirements" password={form.password} showMissing={!!errors.password} />
        </Field>
        <Field
          label="Confirm password"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          value={form.confirmPassword}
          onChange={set("confirmPassword")}
          error={errors.confirmPassword}
          valid={confirmOk}
          describedBy="confirm-status"
        >
          {!errors.confirmPassword && (
            <MatchStatus id="confirm-status" password={form.password} confirm={form.confirmPassword} />
          )}
        </Field>
        <button className="btn-primary w-full" disabled={busy}>
          {busy && <Spinner className="h-4 w-4" />} Create account
        </button>
      </form>
    </AuthLayout>
  );
}
