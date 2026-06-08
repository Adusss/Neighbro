import { categoryIcons } from "@/assets/categories";

interface CategoryIconProps {
  categorySlug: string;
  className?: string;
}

export function CategoryIcon({ categorySlug, className = "h-5 w-5" }: CategoryIconProps) {
  const iconSrc = categoryIcons[categorySlug];

  if (!iconSrc) {
    console.warn(`No icon found for slug: ${categorySlug}`);
    return null;
  }

  return <img alt={categorySlug} className={className} src={iconSrc} />;
}
