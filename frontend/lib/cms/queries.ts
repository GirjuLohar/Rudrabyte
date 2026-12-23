import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { getProjects, getSite } from "@backend/functions/cms.functions";

/** Settings (brand, navigation, footer, theme, SEO) plus the service menu. */
export const siteQuery = queryOptions({
  queryKey: ["site"],
  queryFn: () => getSite(),
  staleTime: 60_000,
});

export function useSite() {
  return useSuspenseQuery(siteQuery).data;
}

export const whatsappHref = (
  phone: string,
  message = "Hi Rudrabyte, I'd like to discuss a project.",
) => `https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent(message)}`;

export const projectsQuery = queryOptions({
  queryKey: ["projects"],
  queryFn: () => getProjects(),
});
