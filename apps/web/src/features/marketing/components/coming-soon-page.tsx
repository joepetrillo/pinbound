interface ComingSoonPageProps {
  description: string;
  title: string;
}

/** Stands in for a marketing page until its content is written. */
export const ComingSoonPage = ({ description, title }: ComingSoonPageProps) => (
  <div className="flex flex-col gap-4 py-12 md:py-20">
    <h1 className="text-4xl font-semibold tracking-tight md:text-5xl">
      {title}
    </h1>
    <p className="max-w-xl text-lg text-pretty text-muted-foreground">
      {description}
    </p>
  </div>
);
