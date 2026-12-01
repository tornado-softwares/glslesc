// deno-fmt-ignore-file
// biome-ignore-all format: generated types do not need formatting
// prettier-ignore
import type { PathsForPages } from 'waku/router';

// prettier-ignore
import type { getConfig as File_Layout_getConfig } from './pages/_layout';

// prettier-ignore
type Page =
| { path: '/cards/layers'; render: 'static' }
| { path: '/cards/pipes'; render: 'static' }
| { path: '/cards/venus'; render: 'static' }
| { path: '/dither/clouds'; render: 'static' }
| { path: '/dither'; render: 'static' }
| { path: '/dither/ripples'; render: 'static' }
| { path: '/documentation'; render: 'static' }
| { path: '/effects/clouds'; render: 'static' }
| { path: '/effects/new'; render: 'static' }
| { path: '/effects/planet'; render: 'static' }
| { path: '/effects/wave-1'; render: 'static' }
| { path: '/effects/wave'; render: 'static' }
| { path: '/gallery'; render: 'static' }
| { path: '/images/cloud'; render: 'static' }
| { path: '/'; render: 'static' }
| { path: '/space/moon-stars'; render: 'static' }
| { path: '/space/moon'; render: 'static' }
| { path: '/space/moons'; render: 'static' }
| { path: '/space/satelite'; render: 'static' }
| { path: '/space/stars'; render: 'static' };

// prettier-ignore
type Layout =
| ({ path: '/' } & Awaited<ReturnType<typeof File_Layout_getConfig>>);

// prettier-ignore
declare module 'waku/router' {
  interface RouteConfig {
    paths: PathsForPages<Page>;
  }
  interface CreatePagesConfig {
    pages: Page;
    layouts: Layout;
  }
}
