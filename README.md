# Pinbound

Next.js 16 and React 19, with TypeScript. Styling is Tailwind CSS 4, and UI components come from shadcn/ui on top of Base UI. Bun is the package manager. Ultracite handles formatting and linting through Oxlint and Oxfmt.

Install dependencies, then start the dev server:

```bash
bun install
bun dev
```

Open [http://localhost:3000](http://localhost:3000). The dev server reloads as you edit files under `src/`.

`bun run build` creates a production build, and `bun start` serves that build locally. Before committing, `bun run check` reports formatting and lint issues, and `bun run fix` applies the ones Ultracite can correct.
