# Printroom

[Open the studio](https://azzarett.github.io/react-kbtu/endterm/) · [Project source](https://github.com/azzarett/react-kbtu/tree/main/endterm) · [Museum API](https://api.artic.edu/docs/)

Printroom is a print curator’s studio. Explore public-domain prints from the Art Institute of Chicago, create a wall with a measured width and spacing, and try a framed print on that wall. Each placement recalculates the available space. The dashboard shows how a change affects the whole studio or one selected wall.

**Project-list entry.** Printroom — A museum-print hanging studio. Search the Art Institute of Chicago’s collection, design private gallery walls in centimetres, and place framed prints with spacing, fit checks and a scaled hanging plan.

## Run locally

Use Node.js 24. From the repository root:

~~~sh
cd endterm
npm ci
cp .env.example .env.local
npm run dev
~~~

Enable Email/Password authentication in a Firebase web project and fill the names below from its client configuration. Only Firebase web client configuration belongs in these variables. Production uses the repository’s existing coursework Firebase configuration. Check Firebase’s authorized domains if changing host or authentication provider.

| Variable | Purpose |
| --- | --- |
| VITE_FIREBASE_API_KEY | Firebase web API key |
| VITE_FIREBASE_AUTH_DOMAIN | Firebase Authentication domain |
| VITE_FIREBASE_PROJECT_ID | Firebase project ID |
| VITE_FIREBASE_APP_ID | Firebase web application ID |
| VITE_FIREBASE_STORAGE_BUCKET | Web configuration storage bucket, optional |
| VITE_FIREBASE_MESSAGING_SENDER_ID | Web configuration sender ID, optional |

Run `npm run lint`, `npm test`, and `npm run build` to check the project. Run `npm run preview` after building to exercise the production service worker. Use the URL printed by Vite, including the repository and project subdirectories.

## Study or demonstrate the workflow

1. Open the print archive. Search for **great wave**, filter the results, change the sort and page size, then refresh or use Back to restore the selection.
2. Open a print record and its artist information. Museum size describes the original object. The width you enter in your studio includes its frame.
3. Open **My walls**, create an account and make a 100 cm wall with a 5 cm gap. Hang two different prints at 45 cm and 50 cm. Together they fill the wall exactly. Try a duplicate or an oversized placement, then remove a print, edit the wall and inspect the dashboard.
4. Open **Profile**, sign out and sign back in on the same browser. Another account has its own studio. Delete a wall to remove its placements.
5. Open a print online, then use Chrome’s install action on the deployed site. Disconnect and revisit the same catalog or print. Open the offline guide from the status banner. Reconnect for fresh museum records.

## Architecture

The source follows the **Aurora Client** frontend structure. Vite and TypeScript provide the entry point and `@` alias. The layout owns the navigation and Suspense boundary. A nested React Router guard waits for Firebase before serving the studio routes. Hash URLs preserve deep links under GitHub Pages.

| Location | Responsibility |
| --- | --- |
| `src/common/api` | Shared museum HTTP client, request modules for prints, artists, auth and walls, typed responses and validation |
| `src/common/router` | Route tree, lazy pages and authenticated route guard |
| `src/common/components`, `hooks`, `styles`, `pwa` | Shared layout, debounce, styling and offline behavior |
| `src/features` | Domain-specific views, CSS Modules, forms, flow hooks and session store |
| `src/features/auth/stores` | MobX session derived from Firebase and the active user’s unlocked wall collection |
| `src/features/walls/hooks` | Read and mutate personal plans, invalidate the affected user’s TanStack Query cache |

TanStack Query separates server data from component state and cancels obsolete museum queries via AbortSignal. URL search parameters carry the catalog selection. React form state, navigation controls and confirmation prompts stay local.

## Data contracts

| Resource | Operation and fields |
| --- | --- |
| Print search | GET `https://api.artic.edu/api/v1/artworks/search?params=…`. The JSON parameter includes required text terms, public-domain print and image constraints, selected filters, sort, page and limit. Filters cover place, technique, artist, period and style. Sort by title, date or relevance. The museum currently exposes the first 1,000 matches per query. Narrow the filters to reach additional records. |
| Print | GET `/api/v1/artworks/{id}` separately requests title, artist, dates, medium, dimensions, origin, classification, department, credit and accession number. The detail service checks the record belongs in the public-domain print catalog. |
| Artist | GET `/api/v1/agents/{id}` requests the artist’s name and recorded birth/death years on demand. |
| Account | Firebase Authentication provides email/password signup, login, logout and reactive identity. Signup requires matching passwords, eight characters, a number and a special character. |
| Wall | Async personal API backed by IndexedDB. A wall has a UUID, name, width in cm, gap in cm and ordered placements. Create, list, update and delete operate on the authenticated account’s collection. |
| Placement | Hang or remove a museum print by ID. A placement stores the print ID, title, image reference and positive framed width. A print can appear once per wall. Occupied width equals the sum of framed widths plus one gap between adjacent frames. Editing the wall also checks the existing arrangement. |

The browser first requests the live museum API. When the museum is unreachable, the archive can search a bundled snapshot of 182 genuine museum prints and 96 artist records collected on December 2, 2026. From the project folder, run `node scripts/fetch-museum-snapshot.mjs` to refresh it. The snapshot applies search, filters and sorting to its complete collection before pagination. The interface identifies snapshot results. Museum image delivery can also vary by region. Several works include credited local reference impressions, and the API’s low-resolution preview is labeled when used.

### Private data and persistence

Firebase verifies the account online. Wall plans are device-local. The async wall API encrypts IndexedDB records using AES-GCM with an account-bound key derived from the login password and a random salt. Revision checks retry competing writes. Firebase local persistence and a non-extractable CryptoKey in IndexedDB restore the signed-in studio after a reload or browser restart. Signing out revokes the active unlock and clears the private query cache across active tabs. Changing accounts replaces the active unlock.

Signing back in to the same account, browser profile and site origin restores its walls. Clearing site data removes those plans. A new device starts with an empty studio. Changing the password outside Printroom does not recover plans encrypted with the original password.

### PWA and deployment

The build creates a content-versioned service worker and precaches the application shell, route chunks and bundled assets. Museum JSON uses network-first fetching with a bounded cache. Firebase requests and private records are excluded from that cache. Activating a new worker removes old Printroom caches. The manifest and worker are scoped to `/react-kbtu/endterm/`.

The existing `.github/workflows/deploy-pages.yml` builds and verifies this folder on pushes to main and adds its output alongside the earlier coursework.

### Home image credits

Reproductions are from museum open-access collections. Some show a different impression of the same print from the Chicago catalog record.

- [Under the Wave off Kanagawa, Art Institute of Chicago](https://commons.wikimedia.org/wiki/Special:Redirect/page/88691109)
- [Plum Garden at Kameido, Chester Beatty](https://commons.wikimedia.org/wiki/Special:Redirect/page/109321183)
- [The Rhinoceros, National Gallery of Art](https://commons.wikimedia.org/wiki/Special:Redirect/page/81702571)
- [Kingfisher and Iris, Metropolitan Museum of Art](https://commons.wikimedia.org/wiki/Special:Redirect/page/58787231)
