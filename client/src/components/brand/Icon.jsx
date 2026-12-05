/**
 * @typedef {(
 *   | "flashcard"
 *   | "book-open"
 *   | "speaking"
 *   | "listening"
 *   | "quiz"
 *   | "streak"
 *   | "progress"
 *   | "achievement"
 *   | "language"
 *   | "conversation"
 *   | "course"
 *   | "user"
 *   | "goal"
 *   | "star"
 *   | "sprout"
 * )} IconName
 */

/**
 * Icon thương hiệu EduLingo dùng SVG sprite (/icons/sprite.svg).
 * @param {{
 *   name: IconName,
 *   size?: number,
 *   className?: string,
 *   title?: string,
 * }} props
 */
export default function Icon({ name, size = 24, className = "", title }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={`inline-block shrink-0 ${className}`.trim()}
      aria-hidden={title ? undefined : "true"}
      role={title ? "img" : undefined}
    >
      {title ? <title>{title}</title> : null}
      <use href={`/icons/sprite.svg#icon-${name}`} />
    </svg>
  );
}

