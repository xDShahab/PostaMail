import Image from "next/image";
import Link from "next/link";
export function BrandMark({
  size = 44,
  priority = false,
}: {
  size?: number;
  priority?: boolean;
}) {
  return (
    <Image
      src={`${process.env.NEXT_PUBLIC_BASE_PATH || ""}/brand/postamail-mark.png`}
      alt=""
      width={size}
      height={size}
      loading={priority ? "eager" : undefined}
      className="postamail-mark"
    />
  );
}
export default function Brand({
  href = "/",
  compact = false,
}: {
  href?: string;
  compact?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`brand brand-v2 ${compact ? "compact" : ""}`}
      aria-label="PostaMail"
    >
      <BrandMark priority />
      <span className="brand-wordmark" dir="ltr">
        Posta<span>Mail</span>
        <small>YOUR MAIL. YOUR INFRASTRUCTURE.</small>
      </span>
    </Link>
  );
}
