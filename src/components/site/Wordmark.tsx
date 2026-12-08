import Image, { type StaticImageData } from "next/image";
import heartDark from "@/assets/brand/heart-dark.png";
import heartLight from "@/assets/brand/heart-light.png";
import lineDark from "@/assets/brand/wordmark-line-dark.png";
import lineLight from "@/assets/brand/wordmark-line-light.png";
import monogramDark from "@/assets/brand/monogram-dark.png";
import monogramLight from "@/assets/brand/monogram-light.png";
import stackedDark from "@/assets/brand/wordmark-stacked-dark.png";
import stackedLight from "@/assets/brand/wordmark-stacked-light.png";

// Logo artwork from the logo deck: option 3 (hand-drawn lettering) for the
// wordmarks and option 7's heart for the ornament. "light" is cream ink for
// dark backgrounds; "dark" is espresso ink for light ones.
const ART: Record<Variant, Record<Tone, StaticImageData>> = {
  stacked: { light: stackedLight, dark: stackedDark },
  line: { light: lineLight, dark: lineDark },
  monogram: { light: monogramLight, dark: monogramDark },
  heart: { light: heartLight, dark: heartDark },
};

type Variant = "stacked" | "line" | "monogram" | "heart";
type Tone = "light" | "dark";

type Props = {
  variant?: Variant;
  tone?: Tone;
  /** Rendered width in CSS pixels; height follows the artwork. */
  width: number;
  className?: string;
  preload?: boolean;
  /** Leave empty for decorative use. */
  alt?: string;
};

export function Wordmark({
  variant = "line",
  tone = "dark",
  width,
  className,
  preload,
  alt = "House of Butts",
}: Props) {
  const src = ART[variant][tone];
  return (
    <Image
      src={src}
      alt={alt}
      width={width}
      height={Math.round((src.height / src.width) * width)}
      className={className}
      preload={preload}
    />
  );
}
