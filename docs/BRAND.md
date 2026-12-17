# PostaMail visual identity

The symbol combines a folded envelope with a P silhouette and a cyan route through the fold. Use the transparent master at `public/brand/postamail-mark.png`; the application serves optimized sizes through Next Image. The wordmark uses locally bundled Space Grotesk. Persian UI uses Vazirmatn and code uses JetBrains Mono.

Palette: cobalt `#315EFF`, deep blue `#193CBA`, cyan `#30C4DF`, ink `#17274B`, ice `#F4F7FD`.

## Generation record

Mode: built-in image generation (`image_gen.imagegen`), new image, transparent background. No external reference image. The generated transparent PNG is included in the repository so independent installations require no image service.

Prompt:

> Use case: logo-brand. Asset type: production brand symbol for PostaMail, an open-source self-hosted email workspace with a bright futuristic Persian website. Create ONE final highly refined original minimalist symbol, no letters or words: a geometric folded mail envelope forming a subtle capital P through negative space, with a precise cyan message-route cut passing through a rich electric-blue folded ribbon. Strong recognizable silhouette at 24px, balanced slightly asymmetric geometry, crisp edges, restrained dimensional folded-paper shading, no thin extraneous details. Palette electric cobalt #315EFF, deep blue #193CBA and cyan #30C4DF. Transparent background, square composition, symbol occupying 85 percent of canvas, isolated with no enclosing tile, no border, no scene, no text, no mockup, no watermark. Premium developer-tool identity, confident technological and friendly.

## Interface

`/` is the public project introduction. `/app` is the administrator workspace. Landing demo data is synthetic and clearly labeled. Production counts only appear inside the authenticated workspace. Skeletons follow pending session/state requests; refresh icons follow actual requests. Animations honor `prefers-reduced-motion`.
