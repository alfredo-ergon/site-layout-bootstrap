# Past sites

`registry.json` records the visual signature of every site built from this
bootstrap. `npm run identity` reads it and, once a site's identity is
`"defined"`, fails when:

- its accent is within dE00 12 of a past site's accent;
- its ground, text and accent are all within dE00 10 of a past site's;
- its display typeface is a past site's display typeface.

The `signatures` list is for people and for the `brand-identity` skill: the
devices someone would recognise a site by. None may be reused.

## Adding a site after launch

```json
{
  "name": "Client name",
  "url": "https://client.example",
  "launched": "YYYY-MM",
  "roles": { "ground": "#", "surface": "#", "text": "#", "accent": "#" },
  "otherColours": [],
  "fonts": { "display": "Family", "text": "Family" },
  "signatures": ["..."]
}
```

Add it here, in the bootstrap repo, so every later site is checked against it.
