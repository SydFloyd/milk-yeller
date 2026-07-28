# Authoring

The authoring loop is deliberately small:

1. Copy the relevant template from `content/templates/`.
2. Name the file with the URL slug you want, such as `a-road-after-rain.mdx`.
3. Write with normal Markdown and preview with `npm run dev`.
4. Leave `draft: true` while working.
5. Change it to `draft: false`, run `npm run check`, and commit.

Frontmatter is checked during the build. Missing alt text, malformed dates, invalid
image dimensions, or unknown layout values fail loudly before deployment.

## Essays

Create `content/writing/my-essay.mdx`. Ordinary Markdown supports:

- headings, paragraphs, **bold**, and _italic_
- links, ordered and unordered lists
- blockquotes and horizontal rules
- fenced code blocks and tables
- custom wide photographs with the `Figure` component

The URL will be `/writing/my-essay`.

Use a figure inside the body when an image belongs to the argument:

```mdx
<Figure
  src="essays/my-photo.webp"
  alt="Concrete steps descending toward calm gray water."
  width="2400"
  height="1600"
  caption="Low tide, October."
/>
```

`alt` describes what is visible for someone who cannot see the image. A caption adds
context; it is not a substitute for alt text.

## Photo collections

Create `content/photography/my-collection.mdx`. The short MDX body introduces the
sequence. The `photos` array is the editorial order; changing screen size never
changes it.

Each photo requires:

- a stable `id`
- `src`, relative to the media root
- meaningful `alt`
- actual pixel `width` and `height`
- `display`: `wide`, `standard`, or `portrait`

Caption, date, broad location, camera, lens, focal length, aperture, shutter speed, and
ISO are optional. Omit metadata that is not useful. Never publish exact GPS data by
accident.

## Publishing choices

- `featured: true` makes an entry eligible for curated homepage placement.
- `draft: true` includes an entry locally but removes it from production.
- `sample: true` labels starter material; remove the field or set it to `false` for
  personal work.
- Dates use quoted `YYYY-MM-DD` values.

The homepage remains intentionally curated. It selects featured material, while index
and archive pages sort by publication date.
