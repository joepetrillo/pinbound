export const MARKETING_LINKS = [
  { href: "/features", label: "Features" },
  { href: "/pricing", label: "Pricing" },
  { href: "/blog", label: "Blog" },
  { href: "/contact", label: "Contact" },
] as const;

export const FOOTER_LINK_GROUPS = [
  {
    links: [
      { href: "/features", label: "Features" },
      { href: "/pricing", label: "Pricing" },
    ],
    title: "Product",
  },
  {
    links: [
      { href: "/blog", label: "Blog" },
      { href: "/help", label: "Help" },
    ],
    title: "Resources",
  },
  {
    links: [
      { href: "/about", label: "About" },
      { href: "/contact", label: "Contact" },
    ],
    title: "Company",
  },
  {
    links: [
      { href: "/privacy", label: "Privacy" },
      { href: "/terms", label: "Terms" },
    ],
    title: "Legal",
  },
] as const;
