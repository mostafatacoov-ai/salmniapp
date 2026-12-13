// Presentational building blocks. No hooks here, so they work in Server and Client Components.
import Link from "next/link";
import clsx from "clsx";

export function cn(...args) {
  return clsx(...args);
}

const BUTTON_VARIANTS = {
  primary: "bg-primary text-white hover:bg-primary-dark shadow-sm shadow-primary/25",
  secondary: "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 hover:border-slate-300",
  "outline-inverse": "border border-white/50 bg-transparent text-white hover:bg-white/10",
  // Approval Amber Gold: the main call to action (e.g. "create a client account").
  accent: "bg-accent text-ink hover:bg-accent-dark shadow-sm shadow-accent/30",
  danger: "bg-red-600 text-white hover:bg-red-700 shadow-sm",
  "danger-soft": "bg-red-50 text-red-700 border border-red-200 hover:bg-red-100",
  success: "bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm",
  ghost: "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
  link: "text-primary hover:text-primary-dark underline-offset-4 hover:underline px-0! py-0!",
};

const BUTTON_SIZES = {
  sm: "px-3 py-1.5 text-sm gap-1.5 rounded-lg",
  md: "px-4 py-2.5 text-sm gap-2 rounded-xl",
  lg: "px-6 py-3 text-base gap-2 rounded-xl",
};

export function Button({ href, variant = "primary", size = "md", className, children, loading, disabled, ...props }) {
  const classes = cn(
    "inline-flex items-center justify-center font-bold transition active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none whitespace-nowrap",
    BUTTON_VARIANTS[variant],
    BUTTON_SIZES[size],
    className
  );
  if (href) {
    const isNative = /^(mailto:|tel:|https?:\/\/)/i.test(href) || props.target === "_blank";
    if (isNative) {
      return (
        <a href={href} className={classes} {...props}>
          {children}
        </a>
      );
    }
    return (
      <Link href={href} className={classes} {...props}>
        {children}
      </Link>
    );
  }
  return (
    <button type="button" className={classes} disabled={disabled || loading} {...props}>
      {loading && <Spinner className="size-4" />}
      {children}
    </button>
  );
}

export function Spinner({ className }) {
  return (
    <svg className={cn("animate-spin", className)} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-25" />
      <path d="M22 12a10 10 0 0 0-10-10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function Card({ className, children, ...props }) {
  return (
    <div className={cn("card", className)} {...props}>
      {children}
    </div>
  );
}

export function CardHeader({ title, subtitle, action, icon: Icon, className }) {
  return (
    <div className={cn("flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4", className)}>
      <div className="flex min-w-0 items-center gap-3">
        {Icon && (
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary-50 text-primary">
            <Icon className="size-5" />
          </span>
        )}
        <div className="min-w-0">
          <h2 className="truncate text-base font-bold text-slate-900">{title}</h2>
          {subtitle && <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function PageHeader({ title, subtitle, actions, back }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {back}
        <h1 className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1.5 max-w-2xl text-slate-500">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

const TONES = {
  gray: "bg-slate-100 text-slate-700 ring-slate-200",
  teal: "bg-primary-50 text-primary-dark ring-primary-100",
  amber: "bg-amber-50 text-amber-800 ring-amber-200",
  red: "bg-red-50 text-red-700 ring-red-200",
  // Emerald Petrol: verified / approved stages.
  green: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  ink: "bg-slate-100 text-ink ring-slate-200",
};

export function Badge({ tone = "gray", className, children }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset",
        TONES[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

export function Stat({ label, value, icon: Icon, tone = "teal", hint, href }) {
  const iconTones = {
    teal: "bg-primary-50 text-primary",
    amber: "bg-amber-50 text-amber-600",
    red: "bg-red-50 text-red-600",
    green: "bg-emerald-50 text-emerald-600",
    ink: "bg-slate-100 text-ink",
  };
  const body = (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-slate-500">{label}</p>
        <p className="mt-1 truncate text-2xl font-extrabold tracking-tight text-ink">{value}</p>
        {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
      </div>
      {Icon && (
        <span className={cn("grid size-11 shrink-0 place-items-center rounded-2xl", iconTones[tone])}>
          <Icon className="size-5" />
        </span>
      )}
    </div>
  );
  if (href) {
    return (
      <Link href={href} className="card block p-5 transition hover:-translate-y-0.5 hover:shadow-md">
        {body}
      </Link>
    );
  }
  return <div className="card p-5">{body}</div>;
}

export function EmptyState({ icon: Icon, title, text, action, className }) {
  return (
    <div className={cn("flex flex-col items-center justify-center px-6 py-12 text-center", className)}>
      {Icon && (
        <span className="mb-4 grid size-14 place-items-center rounded-2xl bg-slate-100 text-slate-400">
          <Icon className="size-7" />
        </span>
      )}
      <h3 className="text-base font-bold text-slate-800">{title}</h3>
      {text && <p className="mt-1 max-w-sm text-sm text-slate-500">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Field({ label, hint, error, children, className, htmlFor }) {
  return (
    <div className={className}>
      {label && (
        <label className="label" htmlFor={htmlFor}>
          {label}
        </label>
      )}
      {children}
      {hint && !error && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
      {error && <p className="mt-1 text-xs font-semibold text-red-600">{error}</p>}
    </div>
  );
}

export function Input({ className, ...props }) {
  return <input className={cn("input", className)} {...props} />;
}

export function Textarea({ className, rows = 3, ...props }) {
  return <textarea rows={rows} className={cn("input resize-y", className)} {...props} />;
}

export function Select({ className, children, ...props }) {
  return (
    <select className={cn("input appearance-auto pe-8", className)} {...props}>
      {children}
    </select>
  );
}

export function Progress({ value, total, className }) {
  const pct = total ? Math.round((value / total) * 100) : 0;
  return (
    <div className={cn("h-2 w-full overflow-hidden rounded-full bg-slate-100", className)}>
      <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${pct}%` }} />
    </div>
  );
}

export function Avatar({ name = "", className }) {
  const letters = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
  return (
    <span
      className={cn(
        "grid size-9 shrink-0 place-items-center rounded-full bg-primary-100 text-sm font-bold text-ink",
        className
      )}
    >
      {letters || "?"}
    </span>
  );
}

export function Alert({ tone = "amber", icon: Icon, title, children, className }) {
  const tones = {
    amber: "border-amber-200 bg-amber-50 text-amber-900",
    red: "border-red-200 bg-red-50 text-red-900",
    teal: "border-primary-100 bg-primary-50 text-primary-dark",
    green: "border-emerald-200 bg-emerald-50 text-emerald-900",
  };
  return (
    <div className={cn("flex gap-3 rounded-2xl border p-4 text-sm", tones[tone], className)}>
      {Icon && <Icon className="mt-0.5 size-5 shrink-0" />}
      <div className="min-w-0">
        {title && <p className="font-bold">{title}</p>}
        {children && <div className={cn(title && "mt-1", "opacity-90")}>{children}</div>}
      </div>
    </div>
  );
}

export function InfoRow({ label, children }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5 text-sm">
      <dt className="text-slate-500">{label}</dt>
      <dd className="text-end font-semibold text-slate-800">{children}</dd>
    </div>
  );
}
