import { createFileRoute, type ErrorComponentProps } from "@tanstack/react-router";
import { CmsPage, PageError, PageNotFound, cmsHead, loadCmsPage } from "@/components/cms/CmsPage";

export const Route = createFileRoute("/about")({
  loader: ({ context }) => loadCmsPage(context.queryClient, "about"),
  head: ({ loaderData }) => cmsHead(loaderData, "/about"),
  component: () => <CmsPage slug="about" />,
  notFoundComponent: PageNotFound,
  errorComponent: ({ reset }: ErrorComponentProps) => <PageError reset={reset} />,
});
