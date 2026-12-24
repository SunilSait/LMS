import Link from "next/link";

export function AcademyLogo({ inverse = false }: { inverse?: boolean }) {
  return (
    <Link
      href="/"
      className={`inline-flex shrink-0 items-center gap-2.5 ${inverse ? "text-[#fffbf2]" : "text-[#16382e]"}`}
      aria-label="MAGTAN Academy home"
    >
      <svg aria-hidden="true" viewBox="0 0 48 42" fill="currentColor" className="h-10 w-11">
        <path d="M2 6.5 9 9v22l14 6v4L2 33zm44 0L39 9v22l-14 6v4l21-8z" />
        <path d="M11.5 3 24 11l12.5-8v26l-6 2.7V14.3L24 18.8l-6.5-4.5v17.4l-6-2.7z" />
        <path d="M20.5 19.5 24 22l3.5-2.5V33L24 34.6 20.5 33z" fill="#bc8a38" />
      </svg>
      <span className="flex flex-col gap-1 leading-none">
        <span className="font-display text-xl font-extrabold tracking-[0.035em]">MAGTAN</span>
        <span className="text-center text-[10px] font-semibold tracking-[0.37em] uppercase">Academy</span>
      </span>
    </Link>
  );
}
