# ReklamFiks · Stack

The same stack as TerminFiks, so everything you know there works here too.

| Part | Choice | Why |
|---|---|---|
| **Front end** | Vite + React + TypeScript (`frontend/`) | One app for three places: the landing page, the studio and the owner's private page. |
| **Ads and Reel** | Drawn in the browser on a canvas (`frontend/src/ads/`) | Free, works offline and looks the same in the preview and in the file. No image AI, so no strange hands and no misspelled signs. |
| **Video** | WebCodecs + [Mediabunny](https://mediabunny.dev) | The browser makes the MP4 itself. No video server. |
| **Back end** | ASP.NET Core minimal API on .NET 10 (`backend/ReklamFiks.Api/`) | Login, payments lock, to-do list, files and the AI key. |
| **Database** | SQLite through Entity Framework Core 10 | One file, nothing to install. |
| **Files** | A folder next to the database | Database, pictures, Reels and login keys are in one folder, so a backup is one copy. |
| **AI** | Claude, through the official `Anthropic` package | Writes the texts, changes them on request and reads screenshots. Without a key the built-in texts are used. |

## Ports (development)

| What | URL |
|---|---|
| Landing page | http://localhost:5174 |
| Studio | http://localhost:5174/studio |
| API | http://localhost:5081 (health check: `/health`) |

TerminFiks uses 5173 and 5080, so both can run at the same time.

## Settings

Put them into `.env` (copy `.env.example`). Online, set them at the host.

| Name | What it does |
|---|---|
| `Studio__Password` | The password for the studio, at least 10 characters. On your own computer it can stay empty. Online the server doesn't start without it. |
| `ANTHROPIC_API_KEY` | Turns the AI on. It stays on the server, the browser never sees it. |
| `Ai__Model` | Another Claude model. Default: `claude-opus-5-6`. |
| `Data__Path` | Where the data folder is. Default: `backend/ReklamFiks.Api/storage`, in the container `/data`. |
| `ASPNETCORE_FORWARDEDHEADERS_ENABLED` | `true` behind a proxy that speaks https. The container sets it already. |

## The AI

- **What it does:** three texts for one pack, changes on request ("funnier"), and filling in the form from a screenshot. For that the shop's details go to Anthropic (name, address, phone, offer). There is nothing about the shop's customers in the app, so nothing about them can go anywhere.
- **What it must not do:** write prices or services. The app takes those from the shop's details and checks every number in the texts (rule A1).
- **Which model:** `claude-opus-5-6`. Anthropic keeps the requests for 30 days with this model. An account with "zero data retention" can't use it and has to set another one in `Ai__Model`.
- **When it says no:** if the model declines a harmless request, a second model answers inside the same call (`fallbacks`). If the answer has the wrong form, the server asks once more.
- **Cost:** about $0.10 a pack or less. That is an estimate, look at the real number in the console after your first ten packs. Set a monthly limit there.
- **Not tested with a real key yet.** The tests use a small stand-in for the AI server. Try "AI writes" once before you show it to anybody.

## Browsers

Making the Reel needs a browser with a video encoder: Chrome, Edge or Safari in a new version. If the browser has none, the studio says so. Pictures work everywhere.

Instagram wants H.264. If a browser can only make another format (some Linux builds), the studio warns you before you send the pack.

The Reel has no sound. The shop adds a song in Instagram when it posts it, because Instagram has the rights for the music there.

## Security

- One password, checked on the server. After 8 tries in 5 minutes from the same address it stops answering for a while.
- Without a password the studio only opens on this computer, not through the Wi-Fi, a tunnel or another website.
- The private link has 128 random bits. Before payment the server only hands out the small pictures with a watermark (rule A6).
- Login cookies can't be read by scripts and aren't sent from other websites.
- `storage/` holds names, phone numbers and login keys. It is in `.gitignore` and `.dockerignore`. Never commit it.
