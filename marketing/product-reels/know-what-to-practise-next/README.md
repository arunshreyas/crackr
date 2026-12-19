# Know What to Practise Next

A 37-second Crackrr product reel at 1080 × 1920 and 30 fps. Edit the six scene compositions in `compositions/`. The root `index.html` places the scenes and audio. All render assets are local.

## Preview and render

Run from this project directory. Requires Node 22.19 or later, Chromium, FFmpeg and HyperFrames 0.10.18.

```sh
npx hyperframes@0.10.18 preview --background --no-open
npx hyperframes@0.10.18 check --json --safe-zone reels
npx hyperframes@0.10.18 render --fps 30 --quality delivery -o out/know-what-to-practise-next.mp4
ffmpeg -ss 2.9 -i out/know-what-to-practise-next.mp4 -frames:v 1 thumbnail.png
```

## Edit the narration

The current export uses a local macOS Aman Indian English scratch voice. The exact script is in [TRANSCRIPT.md](TRANSCRIPT.md). For the release mix, generate the same script in the established ElevenLabs workflow. Export clean audio to `assets/audio/narration.mp3`, retime the scene starts and audio clip in `index.html` to the new voice's phrase boundaries, and re-render. Nominal starts in the scratch cut are 0:00, 0:04.83, 0:10.07, 0:19.67, 0:25.80 and 0:32.30.

## Capture and audio provenance

- Product images are cropped from the prior showcase's genuine 390 × 844 Chromium mobile captures at 3× DPR. The capture script applied a mobile stacking adjustment in Chromium. It used a controlled synthetic practice history. See [capture workflow](../../showcase-reel/README.md) and [capture review](../../showcase-reel/REVIEW.md).
- The focused-practice montage uses a separate recorded demo answer sequence, an existing visual explanation from a different question, and the Smart Notes workspace. It shows the real note button and library. A continuous weak-concept-to-PYQ drill and a successful note save are pending capture. The practice question is a demo fixture with unverified exam provenance.
- Music is *DeepHouse no vocals* by Duisterwho under CC0. Short effects are reused from the showcase's licensed HyperFrames sound pack. See [audio credits](../../showcase-reel/AUDIO.md).
