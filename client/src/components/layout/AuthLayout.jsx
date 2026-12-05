import { Link } from "react-router-dom";
import Logo from "../brand/Logo";
import Icon from "../brand/Icon";
import { BRAND } from "../../config/brand";

const BENEFITS = [
  {
    icon: "flashcard",
    text: "Ghi nhớ từ vựng thông minh với Spaced Repetition",
  },
  {
    icon: "streak",
    text: "Duy trì chuỗi ngày học và theo dõi tiến độ mỗi ngày",
  },
  {
    icon: "speaking",
    text: "Rèn luyện Nghe – Nói – Giao tiếp qua tình huống thực tế",
  },
];

/**
 * Layout dùng chung cho trang Đăng nhập và Đăng ký.
 * @param {{
 *   title: string,
 *   subtitle: string,
 *   children: import("react").ReactNode,
 * }} props
 */
export default function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="flex min-h-screen w-full bg-white font-sans overflow-x-hidden">
      {/* Left Brand Panel (Desktop lg+) */}
      <aside className="hidden lg:flex lg:w-[46%] xl:w-[48%] bg-gradient-to-br from-brand-700 to-brand-500 text-white flex-col justify-between p-10 xl:p-14 relative overflow-hidden">
        {/* CSS Decorative Shapes */}
        <div
          className="absolute inset-0 opacity-15 pointer-events-none"
          style={{
            backgroundImage: "radial-gradient(rgba(255,255,255,0.45) 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        />
        <div className="absolute -top-24 -right-24 w-80 h-80 rounded-full bg-white/10 blur-2xl pointer-events-none" />
        <div className="absolute -bottom-32 -left-24 w-96 h-96 rounded-full bg-brand-900/25 blur-3xl pointer-events-none" />

        <div className="relative z-10">
          <Link
            to="/"
            aria-label={`${BRAND.name} - Trang chủ`}
            className="inline-flex items-center min-h-[44px] hover:opacity-90 transition-opacity"
          >
            <Logo variant="full" size="lg" tone="light" />
          </Link>
        </div>

        <div className="relative z-10 max-w-lg my-auto py-8">
          <h1 className="text-3xl xl:text-4xl font-extrabold tracking-tight leading-snug mb-4">
            Học tiếng Anh mỗi ngày, tiến bộ từng chút
          </h1>
          <p className="text-green-50/90 text-base mb-8 leading-relaxed">
            {BRAND.tagline}. Xây dựng thói quen học tập bền vững cùng hàng ngàn học viên tại{" "}
            {BRAND.name}.
          </p>

          <ul className="space-y-4">
            {BENEFITS.map((item) => (
              <li key={item.icon} className="flex items-center gap-3.5">
                <span className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur-sm flex items-center justify-center shrink-0">
                  <Icon name={item.icon} size={20} className="text-white" />
                </span>
                <span className="text-sm xl:text-base font-medium text-white/95">
                  {item.text}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative z-10 text-xs text-green-100/80">
          © {new Date().getFullYear()} {BRAND.name} · {BRAND.tagline}
        </div>
      </aside>

      {/* Right Form Panel */}
      <main className="w-full lg:w-[54%] xl:w-[52%] flex flex-col items-center justify-center p-5 sm:p-10 bg-gradient-to-b from-brand-50 via-white to-white lg:bg-none">
        <div className="w-full max-w-md space-y-6 animate-fade-in-up">
          {/* Mobile Logo */}
          <div className="flex flex-col items-center text-center">
            <Link
              to="/"
              aria-label={`${BRAND.name} - Trang chủ`}
              className="lg:hidden inline-flex items-center justify-center min-h-[44px] mb-5 hover:opacity-90 transition-opacity"
            >
              <Logo variant="full" size="md" />
            </Link>

            <h2 className="text-2xl sm:text-3xl font-extrabold text-brand-900 tracking-tight">
              {title}
            </h2>
            <p className="mt-2 text-gray-600 text-sm">{subtitle}</p>
          </div>

          {children}
        </div>
      </main>
    </div>
  );
}

