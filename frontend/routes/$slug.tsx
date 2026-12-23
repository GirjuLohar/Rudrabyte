import { createFileRoute, type ErrorComponentProps } from "@tanstack/react-router";
import { CmsPage, PageError, PageNotFound, cmsHead, loadCmsPage } from "@/components/cms/CmsPage";

/** Pages created in the page builder live at /their-slug. */
export const Route = createFileRoute("/$slug")({
  loader: ({ context, params }) => loadCmsPage(context.queryClient, params.slug),
  head: ({ loaderData, params }) => cmsHead(loaderData, `/${params.slug}`),
  component: BuiltPage,
  notFoundComponent: PageNotFound,
  errorComponent: ({ reset }: ErrorComponentProps) => <PageError reset={reset} />,
});

function BuiltPage() {
  const { slug } = Route.useParams();
  return <CmsPage slug={slug} />;
}
