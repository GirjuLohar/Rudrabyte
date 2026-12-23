import { createFileRoute, type ErrorComponentProps } from "@tanstack/react-router";
import { CmsPage, PageError, PageNotFound, cmsHead, loadCmsPage } from "@/components/cms/CmsPage";
import { JsonLd } from "@/components/cms/JsonLd";
import { organizationJsonLd, pageUrl } from "@/lib/seo";
import { site } from "@backend/shared/site";
import { useScrollDepth } from "@/lib/analytics";

export const Route = createFileRoute("/")({
  loader: ({ context }) => loadCmsPage(context.queryClient, "home"),
  head: ({ loaderData }) => cmsHead(loaderData, "/"),
  component: Home,
  notFoundComponent: PageNotFound,
  errorComponent: ({ reset }: ErrorComponentProps) => <PageError reset={reset} />,
});

function Home() {
  useScrollDepth("home");
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            organizationJsonLd,
            {
              "@type": "WebSite",
              "@id": `${pageUrl("/")}#website`,
              url: pageUrl("/"),
              name: site.name,
              publisher: { "@id": `${pageUrl("/")}#organization` },
            },
          ],
        }}
      />
      <CmsPage slug="home" />
    </>
  );
}
