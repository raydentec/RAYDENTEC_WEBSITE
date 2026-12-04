import { defineCollection } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { gameCategoryNames } from './lib/game-categories';
import { projectCategoryNames } from './lib/project-categories';

/**
 * Each handoff JSON file is `{ page, items: [...] }`. The file() loader needs
 * one entry per item with a unique id, so the parser unwraps `items` and adds
 * `position` (array index) — container numbers are `position + 1`.
 */
const itemsParser = (text: string) =>
  (JSON.parse(text) as { items: Record<string, unknown>[] }).items.map((item, position) => ({
    ...item,
    id: String(position + 1).padStart(2, '0'),
    position,
  }));

/** Asset paths are relative to the public folder, e.g. "assets/placeholder-render.jpg". */
const assetPath = z.string().regex(/^assets\//, 'must start with "assets/"');
/**
 * Posted date as YYYY-MM-DD: orders Games rows and Projects groups, newest first (equal
 * dates by title, A–Z; lib/content.ts newestFirst).
 */
const postedDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'must be a date as YYYY-MM-DD');
/** Real URL, site route, mailto — or a "[PLACEHOLDER]" that renders as a disabled button. */
const href = z.string().min(1);

const site = defineCollection({
  loader: file('src/content/site.json', {
    parser: (text) => [{ id: 'site', ...(JSON.parse(text) as Record<string, unknown>) }],
  }),
  schema: z.object({
    name: z.string(),
    handle: z.string(),
    tagline: z.string(),
    bio: z.string(),
    joinPrompt: z.string(),
    ctas: z
      .array(z.object({ label: z.string(), href, variant: z.enum(['primary', 'secondary']) }))
      .length(2),
    sidebarSocials: z.array(z.object({ icon: z.string(), label: z.string(), href })),
    pages: z.array(z.object({ id: z.enum(['start', 'games', 'projects', 'community']), label: z.string() })),
    footer: z.object({ copyright: z.string(), legalLabel: z.string(), legalHref: href }),
    /** The logo image's text alternative (Profile, LowerThird, Rail, pages/links.astro). */
    logoAlt: z.string(),
    /** Share previews (Open Graph site name, X account): Shell.astro, pages/links.astro. */
    share: z.object({ siteName: z.string(), xAccount: z.string() }),
    /** The /links page's section headings (pages/links.astro). */
    linksPage: z.object({ linksTitle: z.string(), moreTitle: z.string() }),
  }),
});

const cta = z.object({ label: z.string(), href, variant: z.enum(['primary', 'secondary']) });

/** Start page (pages/index.astro): one entry — the hero, then the explore row. */
const start = defineCollection({
  loader: file('src/content/start.json', {
    parser: (text) => [{ id: 'start', ...(JSON.parse(text) as Record<string, unknown>) }],
  }),
  schema: z.object({
    hero: z.object({
      /**
       * Slider images (StartHero.astro), shown in this order: a path, or
       * { src, mobilePosition, portrait, portraitPosition }: mobilePosition gives that slide
       * its own mobile object-position (otherwise imagePosition.mobile); portrait is an
       * upright image shown instead in the mobile layout (under 768px wide), placed by
       * portraitPosition (default center). Normalised to { src, mobilePosition?, portrait?,
       * portraitPosition? }.
       */
      images: z
        .array(
          z.union([
            assetPath.transform((src) => ({
              src,
              mobilePosition: undefined as string | undefined,
              portrait: undefined as string | undefined,
              portraitPosition: undefined as string | undefined,
            })),
            z.object({
              src: assetPath,
              mobilePosition: z.string().optional(),
              portrait: assetPath.optional(),
              portraitPosition: z.string().optional(),
            }),
          ]),
        )
        .min(1),
      imageAlt: z.string(),
      /** CSS object-position per layout (mobile: per slide in images, if set). */
      imagePosition: z.object({ desktop: z.string(), tablet: z.string(), mobile: z.string() }),
      name: z.string(),
      tagline: z.string(),
      handle: z.string(),
      bio: z.string(),
      joinPrompt: z.string(),
      ctas: z.array(cta).length(2),
    }),
    explore: z.object({
      title: z.string(),
      items: z
        .array(
          z.object({
            number: z.number().int().positive(),
            icon: z.string(),
            title: z.string(),
            description: z.string(),
            image: assetPath,
            href,
            linkLabel: z.string(),
          }),
        )
        .min(1),
    }),
    /** "About me" section (StartAbout.astro): image, headline, lead paragraphs, body and link. */
    about: z.object({
      title: z.string(),
      /** 16:9 image at the top of the panel. */
      image: assetPath,
      imageAlt: z.string(),
      /** First line: the container's headline; each further line ("\n") a lead paragraph. */
      lead: z.string(),
      /** Button to the links (Community page) with a short caption beside it ("\n": line break). */
      body: z.string(),
      href,
      linkLabel: z.string(),
    }),
  }),
});

const games = defineCollection({
  loader: file('src/content/games.json', { parser: itemsParser }),
  schema: z.object({
    position: z.number(),
    /**
     * Shown on the site when true. Set false to keep the entry in the content but hide it;
     * a category with no active entries isn't shown either. Defaults to true.
     */
    active: z.boolean().default(true),
    /**
     * One row per category, headed by it (pages/games.astro); a game in several
     * categories shows in each of their rows. Must be names from lib/game-categories.ts,
     * which also sets the row order. Not shown on the card itself.
     */
    categories: z.array(z.enum(gameCategoryNames)).min(1),
    /** Free-text labels shown as grey tags on the game's art. Informative only. */
    tags: z.array(z.string()).default([]),
    title: z.string(),
    postedDate,
    description: z.string(),
    platform: z.string(),
    href,
    buttonLabel: z.string(),
    /** Show the ↗ icon on the button (default true). */
    showIcon: z.boolean().default(true),
    /** First line of the caption beside the button; `platform` is the second line. */
    caption: z.string().optional(),
    image: assetPath,
    /**
     * Optional logo / icon centred over the picture (ArtLogo.astro), e.g. a transparent PNG;
     * `logoSize` is its height in percent of the picture's height (default 50). A logo too
     * wide for that shrinks to fit the picture.
     */
    logo: assetPath.optional(),
    logoSize: z.number().min(1).max(100).default(50),
  }),
});

const projects = defineCollection({
  loader: file('src/content/projects.json', { parser: itemsParser }),
  schema: z.object({
    position: z.number(),
    /**
     * Shown on the site when true. Set false to keep the entry in the content but hide it;
     * a category with no active entries isn't shown either. Defaults to true.
     */
    active: z.boolean().default(true),
    /** Group and filter on the Projects page (pages/projects.astro). */
    category: z.enum(projectCategoryNames),
    title: z.string(),
    postedDate,
    /** Optional white line under the title. */
    tagline: z.string().optional(),
    /** Optional grey text under the tagline (same style); takes its place without one. */
    description: z.string().optional(),
    /**
     * Two-line caption beside the button: `caption` on top (e.g. "Tech used:"), `note` under
     * it (e.g. the tools / engine). Both optional; with both empty or left out, nothing shows
     * beside the button.
     */
    caption: z.string().optional(),
    note: z.string().optional(),
    href,
    buttonLabel: z.string(),
    /** Show the ↗ icon on the button (default true). */
    showIcon: z.boolean().default(true),
    image: assetPath,
    /**
     * Optional logo / icon centred over the picture (ArtLogo.astro), e.g. a transparent PNG;
     * `logoSize` is its height in percent of the picture's height (default 50). A logo too
     * wide for that shrinks to fit the picture.
     */
    logo: assetPath.optional(),
    logoSize: z.number().min(1).max(100).default(50),
  }),
});

const community = defineCollection({
  loader: file('src/content/community.json', { parser: itemsParser }),
  schema: z.union([
    z.object({
      position: z.number(),
      type: z.literal('linkGrid'),
      /** Headline above the container (pages/community.astro). */
      title: z.string(),
      links: z.array(z.object({ icon: z.string().optional(), label: z.string(), href })),
    }),
    z.object({
      position: z.number(),
      type: z.literal('link').default('link'),
      platform: z.string(),
      icon: z.string(),
      color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
      title: z.string(),
      description: z.string(),
      caption: z.string(),
      /** Short address shown under its button on the /links page (pages/links.astro), e.g.
          "@raydentec"; else that page shows `caption`. */
      handle: z.string().optional(),
      /** null = not published yet → button renders disabled (HANDOFF §11). */
      href: href.nullable(),
      image: assetPath,
      buttonLabel: z.string(),
      todo: z.string().optional(),
    }),
  ]),
});

/**
 * Legal documents (pages/legal): one Markdown file each in src/content/legal, listed on the
 * Legal page by group and order and shown on /legal/<file name>. Section headings carry ids
 * for the table of contents.
 */
const legal = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/legal' }),
  schema: z.object({
    title: z.string(),
    /** What it applies to, shown in brackets after the title: "Terms of Use (Website)". */
    subject: z.string(),
    group: z.enum(['agreements', 'policies']),
    order: z.number(),
    /** As written in the document, e.g. "July 24, 2026". */
    updated: z.string(),
  }),
});

export const collections = { site, start, games, projects, community, legal };
