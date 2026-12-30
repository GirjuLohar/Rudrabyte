import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { notFound, useRouter } from "@tanstack/react-router";
import type { QueryClient } from "@tanstack/react-query";
import { getPage } from "@backend/functions/cms.functions";
import { seo } from "@/lib/seo";
import { SectionRenderer } from "./SectionRenderer";
import { siteQuery, useSite } from "@/lib/cms/queries";
import { homepageSections } from "@/lib/cms/homepage-images";

export const pageQuery = (slug: string) =>
  queryOptions({ queryKey: ["page", slug], queryFn: () => getPage({ data: { slug } }) });

/** Route loader for a page built in the page builder. */
export async function loadCmsPage(queryClient: QueryClient, slug: string) {
  const result = await queryClient.ensureQueryData(pageQuery(slug));
  if (!result) throw notFound();
  const site = await queryClient.ensureQueryData(siteQuery);
  const sections =
    slug === "home"
      ? homepageSections(result.page.sections, site.settings.brand)
      : result.page.sections;
  return {
    title: result.page.seo_title || result.page.title,
    description: result.page.seo_description,
    image: (slug === "home"
      ? site.settings.seo.ogImage
      : sections.find((s) => s.type === "hero")?.props["image"]) as string | null | undefined,
  };
}

type Meta = Awaited<ReturnType<typeof loadCmsPage>> | undefined;
export const cmsHead = (meta: Meta, path: string) =>
  meta
    ? seo({ title: meta.title, description: meta.description, path, image: meta.image })
    : { meta: [{ title: "Rudrabyte" }, { name: "robots", content: "noindex" }] };

export function CmsPage({ slug }: { slug: string }) {
  const { data } = useSuspenseQuery(pageQuery(slug));
  const { settings } = useSite();
  if (!data) return null;
  const sections =
    slug === "home" ? homepageSections(data.page.sections, settings.brand) : data.page.sections;
  return <SectionRenderer sections={sections} data={data.data} />;
}

export function PageNotFound() {
  return (
    <div className="container-page py-24 text-center">
      <h1 className="font-display text-3xl font-semibold">Page not found</h1>
      <p className="text-muted-foreground mt-3">
        This page doesn't exist or is no longer published.
      </p>
      <a href="/" className="text-gold mt-6 inline-block underline underline-offset-4">
        Back to the homepage
      </a>
    </div>
  );
}

export function PageError({ reset }: { reset: () => void }) {
  const router = useRouter();
  return (
    <div className="container-page py-24 text-center">
      <h1 className="font-display text-3xl font-semibold">This page didn't load</h1>
      <p className="text-muted-foreground mt-3">Please try again in a moment.</p>
      <button
        type="button"
        onClick={() => {
          void router.invalidate();
          reset();
        }}
        className="text-gold mt-6 underline underline-offset-4"
      >
        Try again
      </button>
    </div>
  );
}
