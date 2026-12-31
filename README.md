![Phaaze Games, port by mym](assets/logo.png)

# Zuma web port

**Zuma** (Xbox Live Arcade, 2005) in one HTML file. Not a remake: the original game code runs in your browser.

Ported by mym, Phaaze Games. [Discord](https://discord.gg/gnndNWXZtC)

## Play

The game itself is not in this repo. You need your own copy of Zuma for Xbox Live Arcade.

1. Make `Zuma.html` from your copy. See [Build it yourself](#build-it-yourself).
2. Open it in your browser. Tested in Edge on Windows.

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

## What is in it

- All 76 Adventure levels, plus Gauntlet
- Online leaderboards, if you set them up
- Achievements, saves and key remapping

Saves stay in your browser. Use **Extras > Save to file** for a backup.

## Who owns what

Zuma belongs to PopCap Games / EA. This is a fan project. It is not made, approved or backed by PopCap, EA, Oberon Media or Microsoft.
This repo has only the port code: no game code, art, sound or keys. Please do not share the finished `Zuma.html`, because it holds the whole game.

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
