# LoL Stats

LoL Stats is a desktop application for looking up League of Legends player profiles by Riot ID. It uses Electron for the desktop shell and Riot Games API requests, with a React and TypeScript interface built using Vite.

## Features

- Search a player using a Riot ID in the `GameName#TAG` format.
- View Solo/Duo and Flex rank, LP, win rate, and recent performance.
- Browse match history, including champion, KDA, items, runes, summoner spells, and team details.
- Review favorite champions, mastery levels, and win rates.
- Find duo partners who played on the same team in more than 15 loaded matches.
- Load additional matches from the profile page.
- Select a supported region: EUW, EUNE, NA, KR, or TR.

Match history loads 10 games initially. Use **Load 5 more matches** to extend the history. Duo partner counts are based only on the matches currently loaded; load more games to discover additional partners. Remakes are excluded from match statistics and duo counts.

## Requirements

- Windows 10 or later for the packaged installer.
- Node.js 20.19+ or 22.12+ and npm for development and building.
- An active Riot Games API key with access to the account, summoner, league, champion mastery, and match APIs.
- An internet connection to contact Riot Games API and Riot Data Dragon.

You do not need to have the League of Legends game client running. A development API key from the [Riot Developer Portal](https://developer.riotgames.com/) may expire and need to be renewed.

## Configure the Riot API key

The key is read by the Electron main process and is not sent to the React page. Create or update `electron/config.cjs` with your own key:

```js
module.exports = {
  RIOT_API_KEY: 'YOUR_RIOT_API_KEY',
};
```

Keep this file private. Do not commit or share your API key. The repository ignores `electron/config.cjs`. The key stays out of the React page, but the current Electron packaging includes the `electron/` directory, so a key configured here can be extracted from a distributed installer. Do not distribute a public build containing a personal or development key; public distribution should use a server-side API proxy or another production-safe design.

## Install and run

From the project directory:

```bash
npm install
npm run electron:dev
```

On Windows PowerShell, you can invoke npm explicitly with:

```powershell
npm.cmd install
npm.cmd run electron:dev
```

The `electron:dev` command starts Vite on `127.0.0.1:5173` and opens the Electron application. Running `npm run dev` alone starts only the web interface; Riot API requests use Electron's IPC bridge and require the desktop application.

## Build and lint

```bash
npm run build
npm run lint
npm run electron:build
```

- `build` type-checks the TypeScript project and creates the production web assets in `dist/`.
- `lint` runs Oxlint.
- `electron:build` builds the web assets and packages the Windows installer with electron-builder. Output is written to `release/`.

## How it works

1. The React interface sends profile and match requests through the preload bridge.
2. The preload bridge exposes a limited set of IPC methods; Node integration is disabled in the page.
3. Electron's main process calls Riot Games API endpoints with the API key and returns the results.
4. The frontend maps champion, item, summoner spell, and rune data to display details. Riot Data Dragon supplies the game assets and reference data.
5. Match and profile information is presented in the profile page and match detail views.

## Project structure

```text
electron/
  main.cjs       Electron window and IPC handlers
  preload.cjs    Restricted bridge between the UI and Electron
  riot.cjs       Riot API requests and match data mapping
src/
  components/    Profile cards, match rows, and shared UI
  pages/         Search and player profile screens
  services/      Frontend API and Riot data mapping
  types/         Shared TypeScript data types
  format.ts      Match statistics and display formatting
public/          Static public assets
build/           Windows application icon
```

## Troubleshooting

- **API key rejected:** Check that the key is current and that the required APIs are enabled for it in the Riot Developer Portal.
- **Player not found:** Verify the Riot ID spelling and `#TAG`, and select the correct region.
- **Rate limited:** Wait before making more requests; Riot API limits apply.
- **Duo list is empty:** Duo partners appear only after more than 15 games together are present in the loaded match history. Load more matches if available.

## Data and trademarks

This application is an independent project and is not endorsed by Riot Games. League of Legends and Riot Games are trademarks or registered trademarks of Riot Games, Inc. Game data and assets are provided by Riot Games services.
