# Heist: Hack the City

### ▶ [Play it in your browser](https://malharshah04.github.io/heist-hack-the-city/)

Nothing to install. Best on a computer, in Chrome or Edge.

A heist game for two. The **Thief** sneaks through a building in first-person 3D. The **Hacker** sits at a laptop, breaks into the building's network and opens the way. Each one can see things the other cannot, so you have to talk. Playing alone? An AI partner takes the other role.

Everything in this city is made up. The commands look real, but they only work on pretend computers inside the game.

| The Thief | The Hacker |
| --- | --- |
| ![A museum gallery seen by the Thief](docs/images/thief.jpg) | ![The Hacker's laptop with a guide, a terminal and a map](docs/images/hacker.jpg) |
| ![The safehouse](docs/images/safehouse.jpg) | ![The main menu](docs/images/menu.jpg) |

## What you can do

**As the Thief**
- Walk, run, crouch and hide in lockers to stay unseen.
- Find clues, each with its own picture, and send photos of them to the Hacker.
- Use a torch, a UV light, coins, lockpicks, dog treats and disguises.
- Steal the main prize, and extra loot on the way.

**As the Hacker**
- Type commands such as `ipconfig`, `nmap`, `ssh` and `crack`. Most goals have more than one way in.
- Read short lessons with a reading time, an example command, and dos and don'ts.
- Loop cameras, switch off lights and lasers, ring phones and open doors for the Thief.
- Write a phishing email to a made-up person, break simple ciphers and fight off a rival hacker.

**In the whole game**
- Five jobs that unlock in order, plus a short practice for each role.
- Solo with an AI partner, or two players with a room code.
- Three hints for each player in every job, and stars for playing well.
- Long timers of 30 to 50 minutes, which you can double or switch off.
- A story with films, phone calls and two endings.
- A safehouse with a shop, a notebook, quizzes, badges and a daily challenge.
- A defender round after each job, where you fix the holes you just used.
- English and Hindi subtitles, keys you can change, larger text, colour-blind safe colours and a calm mode.

## How it works

One browser runs the rules for both players. The other sends its actions and gets the result back.

```mermaid
flowchart LR
  T["Thief: 3D view"] -- "walk, use, steal" --> W["World: rules, guards, doors, timer"]
  H["Hacker: terminal, map, cameras"] -- "commands" --> W
  B["AI partner (solo)"] -- "plays the empty role" --> W
  W -- "what changed" --> T
  W -- "what changed" --> H
  W --> S[("Browser storage: settings and progress")]
```

With a friend, a room code introduces the two browsers. After that they talk straight to each other.

```mermaid
sequenceDiagram
  participant A as Player 1 (host)
  participant P as PeerJS service
  participant B as Player 2
  A->>P: Open a room
  P-->>A: Five-letter code
  A->>B: Tell them the code
  B->>P: Join with the code
  P-->>B: Introduce the two browsers
  B->>A: Actions
  A-->>B: The state of the building
```

One job, from start to finish:

```mermaid
flowchart LR
  A["Scan the network"] --> B["Find clues"] --> C["Get into the devices"] --> D["Open the way"] --> E["Steal the prize"] --> F["Getaway"] --> G["Stars and defender round"]
```

### Where things are

| Folder | What is inside |
| --- | --- |
| `src/core` | Rules, guards, path finding, sound, saving and room codes |
| `src/data` | The jobs, lessons, quizzes and story |
| `src/thief` | Walking and the Thief's screen |
| `src/hacker` | The terminal, map, cameras and websites |
| `src/ai` | The AI partner for both roles |
| `src/view` | 3D rooms, people, films, the safehouse and the getaway |
| `src/ui` | Menus, settings and practice steps |
| `tests` | Checks for the rules, the levels and the AI partner |

## Libraries

They are listed in [`package.json`](package.json) and one command installs them all.

| Library | Used for |
| --- | --- |
| [three](https://threejs.org) | 3D graphics |
| [peerjs](https://peerjs.com) | Connecting two players |
| @fontsource/barlow, bungee and jetbrains-mono | Fonts |
| [vite](https://vite.dev) and vite-plugin-singlefile | Running the game while you work on it, and packing it into one file |
| peer and playwright-core | Extra tools for testing two players in a browser |

The sounds and pictures are made by the code, so there are no media files to download.

## Run it on your computer

### Before you run it

- [ ] Install [Node.js](https://nodejs.org) version 22.12 or newer. It includes `npm`.
- [ ] Install [Git](https://git-scm.com), or use **Code > Download ZIP** on this page and unzip it.
- [ ] Use a recent Chrome or Edge.
- [ ] Be online for the first install, and for playing with a friend.

### Steps

1. Get the code:
   ```bash
   git clone https://github.com/malharshah04/heist-hack-the-city.git
   ```
2. Go into the folder:
   ```bash
   cd heist-hack-the-city
   ```
3. Install the libraries:
   ```bash
   npm install
   ```
4. Start the game:
   ```bash
   npm run dev
   ```
5. Open the address it prints, usually `http://localhost:5173`.

### Other commands

| Command | What it does |
| --- | --- |
| `npm test` | Runs the checks. The AI partners play every job, so it takes a little while. |
| `npm run build` | Packs the whole game into `dist/index.html`. You can open that file by itself. |

## Controls

You can change every key in **Settings > Controls**.

| Thief | Key | Hacker | Key |
| --- | --- | --- | --- |
| Walk | W A S D | Terminal, cameras, clues, web | Alt + 1 to 4 |
| Run / crouch | Shift / C | Lights off | Alt + L |
| Use, read or steal | E | Ring a phone | Alt + P |
| Torch / UV light | F / U | Ping next to the Thief | Alt + M |
| Inventory | Tab | Guide | Alt + G |
| Send a clue | G | Hint | Alt + H |
| Chat / ping | T / Q | Chat | Alt + C |

## Database

There is no database, so there is nothing to set up. Settings, stars and progress are saved in your own browser, under the name `heist-hack-the-city`. The code for this is in `src/core/save.js`. Clearing the browser's site data clears your progress.

## Keys and passwords

None are needed. There is no `.env` file to fill in. Room codes use the free public PeerJS service, which needs no account. The passwords you find in the game are part of the puzzles.

## Put your own copy online

1. Run `npm run build`.
2. Put `dist/index.html` on a branch called `gh-pages`.
3. On GitHub, open **Settings > Pages**, choose **Deploy from a branch**, then `gh-pages` and `/ (root)`, and press **Save**.

---

Made with love ❤️ by Malhar Shah
