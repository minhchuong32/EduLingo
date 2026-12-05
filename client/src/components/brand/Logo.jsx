import logoFull from "../../assets/brand/logo-full.svg";
import logoFullWhite from "../../assets/brand/logo-full-white.svg";
import logoIcon from "../../assets/brand/logo-icon.svg";
import { BRAND } from "../../config/brand";

const SIZE_MAP = {
  sm: { height: 28, fullWidth: 109, iconWidth: 28, heightClass: "h-7" },
  md: { height: 36, fullWidth: 140, iconWidth: 36, heightClass: "h-9" },
  lg: { height: 56, fullWidth: 218, iconWidth: 56, heightClass: "h-14" },
};

/**
 * Logo thương hiệu EduLingo.
 * @param {{
 *   variant?: "full" | "icon",
 *   size?: "sm" | "md" | "lg",
 *   tone?: "default" | "light",
 *   className?: string,
 * }} props
 */
export default function Logo({
  variant = "full",
  size = "md",
  tone = "default",
  className = "",
}) {
  const dimensions = SIZE_MAP[size] || SIZE_MAP.md;

  let src = logoFull;
  let width = dimensions.fullWidth;

  if (variant === "icon") {
    src = logoIcon;
    width = dimensions.iconWidth;
  } else if (tone === "light") {
    src = logoFullWhite;
  }

  return (
    <img
      src={src}
      alt={BRAND.name}
      width={width}
      height={dimensions.height}
      className={`${dimensions.heightClass} w-auto select-none shrink-0 ${className}`.trim()}
    />
  );
}

