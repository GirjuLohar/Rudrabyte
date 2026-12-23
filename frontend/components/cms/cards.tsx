import { Link } from "@tanstack/react-router";
import { ArrowRight, Check } from "lucide-react";
import type { PostSummary, Project, Service } from "@backend/shared/cms/types";

/** Photographic frame: fills a fixed shape, so cards line up. */
export function Photo({
  src,
  alt,
  ratio = "aspect-[16/10]",
  eager = false,
}: {
  src: string | null | undefined;
  alt: string;
  ratio?: string;
  eager?: boolean;
}) {
  if (!src) return <div className={`${ratio} bg-surface-2 w-full`} aria-hidden="true" />;
  return (
    <div className={`${ratio} bg-surface w-full overflow-hidden`}>
      <img
        src={src}
        alt={alt}
        loading={eager ? "eager" : "lazy"}
        {...(eager ? { fetchPriority: "high" as const } : {})}
        decoding="async"
        className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
      />
    </div>
  );
}

const card =
  "group bg-card flex h-full flex-col overflow-hidden rounded-lg border transition-shadow hover:shadow-md";

export function ServiceCard({ service, image = true }: { service: Service; image?: boolean }) {
  return (
    <article className={card}>
      {image ? <Photo src={service.hero_image} alt="" /> : null}
      <div className="flex flex-1 flex-col p-6">
        <h3 className="font-display text-lg font-semibold">{service.title}</h3>
        <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
          {service.short_description}
        </p>
        {service.benefits.length ? (
          <ul className="mt-4 space-y-1.5 text-sm">
            {service.benefits.slice(0, 3).map((b) => (
              <li key={b} className="flex gap-2">
                <Check className="text-gold mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>{b}</span>
              </li>
            ))}
          </ul>
        ) : null}
        <div className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-2 pt-6 text-sm font-medium">
          <Link
            to="/services/$slug"
            params={{ slug: service.slug }}
            className="text-foreground hover:text-gold inline-flex items-center gap-1.5"
          >
            Learn more
            <span className="sr-only"> about {service.title}</span>
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
          <Link
            to="/quote"
            search={{ service: service.title }}
            className="text-gold hover:underline"
          >
            Enquire
            <span className="sr-only"> about {service.title}</span>
          </Link>
        </div>
      </div>
    </article>
  );
}

export function ProjectCard({ project }: { project: Project }) {
  return (
    <article className={card}>
      <div className="relative">
        <Photo src={project.main_image} alt="" />
        {project.is_demo ? (
          <span className="bg-foreground text-background absolute top-3 left-3 rounded-sm px-2 py-1 text-xs font-medium">
            Demo content
          </span>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col p-6">
        {project.category ? (
          <p className="text-gold text-xs tracking-[0.18em] uppercase">{project.category}</p>
        ) : null}
        <h3 className="font-display mt-2 text-lg font-semibold">{project.title}</h3>
        <p className="text-muted-foreground mt-2 line-clamp-3 text-sm leading-relaxed">
          {project.overview}
        </p>
        {project.technologies.length || project.services.length ? (
          <ul className="mt-4 flex flex-wrap gap-1.5 text-xs">
            {[...project.services, ...project.technologies].slice(0, 5).map((t) => (
              <li key={t} className="bg-surface rounded-sm border px-2 py-1">
                {t}
              </li>
            ))}
          </ul>
        ) : null}
        <Link
          to="/projects/$slug"
          params={{ slug: project.slug }}
          className="hover:text-gold mt-auto inline-flex items-center gap-1.5 pt-6 text-sm font-medium"
        >
          View project
          <span className="sr-only">: {project.title}</span>
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}

export const formatDate = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      })
    : "";

export function PostCard({ post }: { post: PostSummary }) {
  return (
    <article className={card}>
      <Photo src={post.cover_image} alt="" />
      <div className="flex flex-1 flex-col p-6">
        <p className="text-muted-foreground text-xs">
          {post.category ? <span className="text-gold font-medium">{post.category} · </span> : null}
          <time dateTime={post.published_at ?? undefined}>{formatDate(post.published_at)}</time>
          {" · "}
          {post.minutes} min read
        </p>
        <h3 className="font-display mt-2 text-lg font-semibold">{post.title}</h3>
        <p className="text-muted-foreground mt-2 line-clamp-3 text-sm leading-relaxed">
          {post.excerpt}
        </p>
        <Link
          to="/blog/$slug"
          params={{ slug: post.slug }}
          className="hover:text-gold mt-auto inline-flex items-center gap-1.5 pt-6 text-sm font-medium"
        >
          Read more
          <span className="sr-only">: {post.title}</span>
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
