# Zuma web port

Port tools that turn your own copy of **Zuma** (Xbox Live Arcade, 2005) into one HTML file that runs in a browser.
It is not a remake: the original PowerPC game code is recompiled to WebAssembly, and small JavaScript stand-ins do the job of the Xbox 360 system, graphics and sound.

Ported by mym, Phaaze Games. [Discord](https://discord.gg/gnndNWXZtC)

## No game files here

This repo has only the port code. It has no game code, art, sound or keys, and it cannot make the game without your own Zuma package. Do not upload the finished `Zuma.html`: it holds the whole game.
Zuma belongs to PopCap Games. This project is not linked to or approved by PopCap, EA, Oberon Media or Microsoft.

## What you need

- Windows, Node.js 22 or newer, Python 3
- Your own Zuma XBLA package file
- Emscripten's `clang++` and `wasm-ld`. Set `EMSCRIPTEN_DIR` to the folder that has `llvm` and `emscripten` in it. The default is the copy inside Unity 2022.3.31f1 with WebGL support.
- FFmpeg 6 DLLs (`avcodec-60.dll`, `avutil-58.dll`). Set `FFMPEG_DIR` to their folder. The default is the copy inside Blender 4.0.
- `XEX2_KEY`: the 32 digit hex key for retail Xbox 360 programs. It is not included.

## Build

```powershell
$env:XEX2_KEY = "your key"
node make.js "C:\path\to\zuma"
```

This writes `Zuma.html`. To have a song in the hidden song menu, put your own `song.mp3` next to `make.js` first.

## Online leaderboards (optional)

1. Make a Supabase project and run `supabase.sql` in its SQL Editor.
2. Run `node tools/setlive.js Zuma.html <project URL> <publishable key>`. Never use the secret key.

Scores come from the player's browser, so a skilled cheater can fake them.

## Extras

- F1 or the Extras sign: achievements, keys, picture, sounds, save files
- F2: change keys
- Type `mym`: debug tools. Rounds that use them stay off the leaderboards.

## Folders

| Folder | What it does |
|---|---|
| `tools` | Unpack, recompile, build and pack |
| `rt` | Xbox stand-ins, menus and the page itself |
| `test` | Automatic checks in headless Edge, for example `node test/lab.js . 9700 test/keytest.js` with the full folder path in place of `.` |
