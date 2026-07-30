# Demo image provenance

The seven starter photographs in `public/media/generated/` were created with the
built-in image generation tool, then converted locally to metadata-free WebP at
quality 84. They exist to make layout, responsive behavior, and color decisions
testable before personal work is added. They are labeled sample material on the site.

Shared direction across the prompt set:

> Fine-art editorial photography with natural film character, realistic texture,
> restrained contrast and color, quiet asymmetrical composition, no logos, no text,
> no watermark, no HDR, no fantasy atmosphere, and no stock-photo gloss.

Scene prompts:

- `tidal-morning.webp` — Pale morning fog moving through low coastal marsh grass
  beside a narrow tidal inlet; wide frame, low horizon, silver dawn, warm ivory,
  weathered sage, slate, and charcoal.
- `train-window.webp` — Rain-darkened city windows at blue hour from inside an old
  train; amber platform lights through droplets, shallow focus, ink blue and tobacco
  amber, no readable signs.
- `winter-field.webp` — A tall view across a thinly snowed field toward one distant
  stand of bare trees emerging from fog; flat winter light, warm white, pale gray, and
  faded umber.
- `afternoon-room.webp` — Late afternoon sun through an old apartment window onto a
  worn wooden table with a glass of water and folded linen; broad empty wall, chalk,
  honey, flax, and blue-gray.
- `night-ferry.webp` — A nearly empty passenger ferry crossing dark water before
  dawn, small in a wide frame with two warm cabin lights; graphite, blue-gray, and
  tarnished cream.
- `field-path.webp` — Late-summer grass bending below an overcast sky, with one worn
  path curving out of view; low horizon, straw, olive, mushroom gray, and soft ivory.
- `ferry-deck.webp` — A tall view along an empty wet ferry deck and metal railing
  toward open water before sunrise; blue-black, galvanized gray, weathered cream, and
  one faint cabin glow.

The untouched generated PNG sources remain in Codex's generated-image store; the
project consumes only the optimized WebP copies.

The local WebP copies remain the repeatable import source. Public fallback copies use
the same `generated/<filename>` keys at `media.milk-yeller.com`; the Payload seed
creates Media records and uploads its managed copies under `media/`.
