# Brand and identity brief

> Status: **DRAFT** (change to APPROVED, with the date and who approved it)
>
> Fill this in before any page is designed. Skill: `brand-identity`.
> The tokens in `src/styles/global.css` are derived from this document, not
> the other way round.

## 1. Subject

Who or what the site is about, in plain words. Facts only, each one
confirmed by the client.

- **Who:**
- **What they do:**
- **Where:**
- **What makes them different from peers:**

## 2. Audience and the one job

- **Primary visitors:**
- **What they came for:**
- **The one action we want:** (it becomes the primary CTA and enquiry type)

## 3. Positioning

One sentence a visitor should be able to repeat after ten seconds on the
site.

> 

## 4. Character

Three words the site must feel like, and three it must never feel like.

| Is | Is not |
| --- | --- |
|  |  |
|  |  |
|  |  |

## 5. Material we have

What exists already and must be respected or reused: logo, brand colours,
photography (style, quality, how much), video, illustration, past print work.
Note what is missing.

## 6. References

Sites, print, film, architecture, packaging: anything the client or we
point at, with one line on what to take from each. Peers to stand apart
from go here too.

## 7. Divergence from past sites

Compare against every entry in `docs/past-sites/registry.json`. The new site
must differ on **at least four** axes, including **at least one** of ground,
type genre and layout grammar.

| Axis | Options (not exhaustive) | Past site(s) | This site |
| --- | --- | --- | --- |
| Ground | dark / light / colour field / photographic | Rui Botelho: near-black | |
| Type genre | serif / grotesk / geometric / humanist / slab / mono / display condensed / script | Rui Botelho: condensed grotesk | |
| Case and weight | uppercase heavy / sentence case light / mixed | Rui Botelho: uppercase 900 | |
| Colour strategy | mono + one accent / duotone / full palette / tonal | Rui Botelho: mono + red | |
| Layout grammar | editorial columns / Swiss grid / asymmetric collage / centred classic / modular / long-form story | Rui Botelho: full-bleed cinematic bands | |
| Imagery | cinematic photo / documentary colour / illustration / product cut-outs / type only / texture | Rui Botelho: monochrome action photography | |
| Motion | none / quiet fades / kinetic type / scroll-scrub / physical | Rui Botelho: reveals + scroll parallax | |
| Density | airy / dense | Rui Botelho: airy | |
| Shape language | sharp / rounded / organic | Rui Botelho: sharp, no radius | |
| Signature device | the one memorable thing | Rui Botelho: chapter-plate headers, grain | |

Axes where this site differs: **_ / 10**

## 8. Identity

### Colour

Roles map one-to-one to the tokens in `global.css`. `npm run identity`
reports the contrast; paste its output here.

| Role | Token | Value | Use |
| --- | --- | --- | --- |
| Ground | `--color-ground` | | |
| Surface | `--color-surface` | | |
| Text | `--color-text` | | |
| Text muted | `--color-text-muted` | | |
| Text faint | `--color-text-faint` | | |
| Accent | `--color-accent` | | graphics only if < 4.5:1 |
| On accent | `--color-on-accent` | | |
| Rule | `--color-rule` | | |
| Rule strong | `--color-rule-strong` | | |

### Typography

| Voice | Family | Source and licence | Weights/axes | Use |
| --- | --- | --- | --- | --- |
| Display | | | | |
| Text | | | | |
| Utility (optional) | | | | |

### Layout grammar

How pages are built: grid, measure, how sections start and end, how images
sit against type.

### Imagery

Treatment (colour, crop, grain or none), ratios, what is never shown.

### Motion

What moves, how, and what never moves. Curves and durations come from the
`emil-design-eng` skill. Reduced motion keeps opacity and colour, drops movement.

### Signature device

The one thing someone remembers. It must not be on the registry already.

## 9. Avoid

Specific to this client, plus anything from section 7 that would make this
read as a past site.

## 10. Approval

- Directions shown: (link to the three options)
- Chosen: 
- Approved by / date: 
