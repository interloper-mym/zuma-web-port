<p align="center"><img src="assets/logo.png" alt="Phaaze Games, port by mym" width="520"></p>

<h1 align="center">Zuma web port</h1>

<p align="center">
The real <b>Zuma</b> from Xbox Live Arcade (2005), running in your browser from one HTML file.<br>
Ported by mym, Phaaze Games. <a href="https://discord.gg/gnndNWXZtC">Join the Discord</a>
</p>

<p align="center">
<a href="#play">Play</a> | <a href="#controls">Controls</a> | <a href="#build-it-yourself">Build it yourself</a> | <a href="#questions">Questions</a>
</p>

![Main menu](assets/menu.jpg)

| Level 7-6 | Level 13-1, Space |
|---|---|
| ![Level 7-6](assets/level.jpg) | ![Space, the last level](assets/space.jpg) |

This is not a remake. The original Xbox 360 game code is turned into WebAssembly, and a small stand-in for the console runs it.

## What is in it

- All 76 Adventure levels, plus Gauntlet
- Online leaderboards, on the game's own Leaderboards screen
- All 12 achievements
- Mouse, keyboard, gamepad and touch controls, and you can change the keys
- An Extras menu with picture settings, a sound player and save files
- A couple of secrets

## Play

1. Download `Zuma.html`, or make it from your own copy. See [Build it yourself](#build-it-yourself).
2. Open it in your browser. No install, no server.

Tested in Edge on Windows. Other browsers should work, but have not been tested yet.

## Controls

| Action | Keys |
|---|---|
| Aim | Mouse, or A / D, or left / right arrows |
| Shoot | Left click, Space or Enter |
| Swap ball | Right click, B or Backspace |
| Pause | Esc or P |
| Full screen | F |
| Extras menu | F1 |
| Change keys | F2 |
| Debug tools | Type `mym` (that round stays off the leaderboards) |

## Build it yourself

You need:

- Windows, Node.js 22 or newer, and Python 3
- Your own Zuma Xbox Live Arcade package file
- **Emscripten** (`clang++` and `wasm-ld`). The default is the copy inside Unity 2022.3.31f1 with WebGL support. If yours is somewhere else, set `EMSCRIPTEN_DIR` to the folder that has `llvm` and `emscripten` in it.
- **FFmpeg 6 DLLs** (`avcodec-60.dll` and `avutil-58.dll`). The default is the copy inside Blender 4.0. If yours are somewhere else, set `FFMPEG_DIR` to their folder.
- **The Xbox 360 retail key**, 32 hex digits. It is not included.

Open PowerShell in this folder and run:

```powershell
$env:XEX2_KEY = "your key"
node make.js "C:\path\to\zuma"
```

This makes `Zuma.html` in the same folder. It takes a minute or two.

For the hidden song menu (type `money`), put your own `song.mp3` next to `make.js` before you build.

### Online leaderboards (optional)

1. Make a Supabase project and run `supabase.sql` in its SQL Editor.
2. Run this with your project URL and **publishable** key. Never use the secret key.

```powershell
node tools/setlive.js Zuma.html "YOUR_PROJECT_URL" "YOUR_PUBLISHABLE_KEY"
```

Scores come from the player's browser, so a skilled cheater can fake them.

## Folders

| Folder | What it does |
|---|---|
| `tools` | Unpack, recompile, build and pack |
| `rt` | Xbox stand-ins, menus and the page itself |
| `test` | Automatic checks in headless Edge |

## Questions

**Where are my saves?** In your browser. If you clear your browser data, they are gone. Use **Extras > Save to file** for a backup.

**How do I set my name on the leaderboards?** Press F2 and type it in the name box.

**Do I need the internet?** Only for the leaderboards. Scores you make offline are sent later.

**Something broke?** Open an issue here or tell us on [Discord](https://discord.gg/gnndNWXZtC). Say which browser you use and what you did.

## Credits

- Port: mym, Phaaze Games
- Original game: PopCap Games and Oberon Media

Zuma belongs to PopCap Games / EA. This is a fan project. It is not made, approved or backed by PopCap, EA, Oberon Media or Microsoft.
