interface WeatherIconProps {
  code: number;
  className?: string;
}

export function WeatherIcon({ code, className = "h-8 w-8" }: WeatherIconProps) {
  // Clear sky / Mainly clear
  if (code === 0 || code === 1) {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={`text-amber-300 ${className}`}
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="4.5" />
        <path d="M12 2v2.5M12 19.5V22M4.93 4.93l1.77 1.77M17.3 17.3l1.77 1.77M2 12h2.5M19.5 12H22M4.93 19.07l1.77-1.77M17.3 6.7l1.77-1.77" />
      </svg>
    );
  }

  // Partly cloudy
  if (code === 2) {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={`text-sky-200 ${className}`}
        aria-hidden="true"
      >
        <path d="M12 3v1.5M5.6 5.6l1.1 1.1M3 12h1.5M18.4 5.6l-1.1 1.1" className="text-amber-300" />
        <path d="M9.5 11.5a3.5 3.5 0 0 1 5.8-2.3" className="text-amber-300" />
        <path d="M8.5 19h8a3.5 3.5 0 0 0 .4-6.98 4.5 4.5 0 0 0-8.65-1.15A3.25 3.25 0 0 0 8.5 19Z" />
      </svg>
    );
  }

  // Overcast / Fog
  if (code === 3 || code === 45 || code === 48) {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={`text-slate-300 ${className}`}
        aria-hidden="true"
      >
        <path d="M7.5 18h9.5a3.5 3.5 0 0 0 .5-6.96 5 5 0 0 0-9.64-1.3A3.5 3.5 0 0 0 7.5 18Z" />
        {(code === 45 || code === 48) && (
          <path d="M5 21h14" className="text-slate-400" />
        )}
      </svg>
    );
  }

  // Thunderstorm
  if (code >= 95) {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={`text-amber-300 ${className}`}
        aria-hidden="true"
      >
        <path d="M7 16h10a3.5 3.5 0 0 0 .4-6.98 4.8 4.8 0 0 0-9.2-1.2A3.3 3.3 0 0 0 7 16Z" className="text-slate-300" />
        <path d="M13 13l-2.5 4.5h3L11.5 21" />
      </svg>
    );
  }

  // Snow
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={`text-cyan-200 ${className}`}
        aria-hidden="true"
      >
        <path d="M7 15h10a3.5 3.5 0 0 0 .4-6.98 4.8 4.8 0 0 0-9.2-1.2A3.3 3.3 0 0 0 7 15Z" className="text-slate-300" />
        <path d="M9 18.5h.01M12 20h.01M15 18.5h.01" strokeWidth="2.5" />
      </svg>
    );
  }

  // Rain / Drizzle / Showers
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`text-sky-300 ${className}`}
      aria-hidden="true"
    >
      <path d="M7 15h10a3.5 3.5 0 0 0 .4-6.98 4.8 4.8 0 0 0-9.2-1.2A3.3 3.3 0 0 0 7 15Z" className="text-slate-300" />
      <path d="M9 18l-1 3M13 18l-1 3M17 18l-1 3" />
    </svg>
  );
}
