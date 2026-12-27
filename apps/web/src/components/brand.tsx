import Link from "next/link";

export const BrandMark = () => (
  <span className="flex items-center gap-2 font-semibold">
    <span aria-hidden className="size-2.5 rounded-full bg-primary" />
    <span translate="no">Pinbound</span>
  </span>
);

export const Brand = ({ href }: { href: "/" | "/home" }) => (
  <Link className="flex w-fit active:text-muted-foreground" href={href}>
    <BrandMark />
  </Link>
);
