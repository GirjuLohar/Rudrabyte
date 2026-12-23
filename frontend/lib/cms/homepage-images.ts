import type { Section } from "@backend/shared/cms/blocks";

/** Only the first homepage hero uses the optional site-wide branding override. */
export function homepageSections(
  sections: readonly Section[],
  brand: { homeImage: string; homeImageAlt: string },
): Section[] {
  const heroIndex = sections.findIndex((section) => section.type === "hero");
  return sections.map((section, index) =>
    index === heroIndex && brand.homeImage
      ? {
          ...section,
          props: { ...section.props, image: brand.homeImage, imageAlt: brand.homeImageAlt },
        }
      : section,
  );
}
