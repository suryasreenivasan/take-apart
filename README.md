# Take Apart

Ten everyday machines in 3D that you can pull to pieces. Drag the slider to take one apart, turn it around, and click any part to watch it work and hear what it does.

[![Moving preview of the Take Apart trailer](docs/trailer-preview.webp)](https://suryasreenivasan.github.io/#trailer-take-apart)

[▶ Watch the trailer with sound](https://suryasreenivasan.github.io/#trailer-take-apart)

![A gearbox, a quadcopter and a hard disk coming apart](assets/take-apart.gif)

**The machines:** planetary gearbox, automatic watch, camera lens, mechanical keyboard switch, single-cylinder four-stroke engine, brushed DC motor, hard disk drive, mecanum wheel module, quadcopter and wireless headphones. That is 87 parts, and each one has its own animation, script and voice-over.

![The planet gears, isolated, with their script](assets/part.webp)

## Run it

No build step and nothing to install except Python 3:

```
python serve.py
```

Then open http://127.0.0.1:8840. Any static host works too. Opening `index.html` straight from the disk does not, because browsers block modules there.

## Controls

| | Mouse or touch | Keyboard |
|---|---|---|
| Take apart or put together | Slider or button | `Space` |
| Turn and zoom | Drag, scroll, pinch | Arrow keys, `+` `-` (with the 3D view focused) |
| Open a part | Click it, or its name | `Tab` then `Enter` |
| Pause or replay the voice | Play and replay buttons | `Space`, `R` |
| Mute | Speaker button | `S` |
| Motion on or off | Sun button | `M` |
| Back | Back | `Esc` |

Captions are always on, and each word lights up as it is spoken. Nothing plays before your first click. If your device asks for reduced motion, the parts hold still until you choose to play them. Quality drops by itself on slow graphics, or you can set it.

## How it works

- **Every shape is made in code.** There are no downloaded models or textures. `js/kit.js` builds involute gears, springs, bearings, screws and shells, and draws the brushed, cast and knurled surfaces on a canvas. The designs are original and simplified, not copies of real products.
- **One engine, one file per machine.** `js/engine.js` handles exploding, picking, isolating and the camera. A file in `js/objects/` only describes parts: a mesh, where it goes when apart, how to look at it, and how it moves. Each loads when you open it.
- **One source for the words.** `data/scripts.json` holds every script. The captions show it and `dev/make_audio.py` speaks it, so the two cannot drift apart.

The studio effects are in `js/effects.js`: one gentle colour grade, a floor that softly mirrors the object, and bloom
around things that really give off light (a lamp, a spark, burning gas, a hot coil). They are drawn into small
off-screen pictures, and on a slow machine they switch off before sharpness or shadows do.

## The automatic watch

The watch is one working simulation, not a set of separate loops. The rotor swings, two reversing wheels turn that into one direction, the spring winds, and the spring drives the gears down to the escapement and the hands. Every speed comes from the tooth counts in `js/objects/watch-sim.js`. **Slow motion** runs it at one twelfth speed so you can see the rubies catch the teeth, and **Follow the power** lights up the chain from the rotor to the hands. [docs/automatic-watch.md](docs/automatic-watch.md) has the sources, the sums, and what was simplified.

## The voice

The voice is Heart, from [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M), a free AI voice with an open licence (Apache 2.0). It was run on a laptop, using [kokoro-onnx](https://github.com/thewh1teagle/kokoro-onnx). It says when each sound is spoken, and those times drive the word-by-word highlighting. `dev/kokoro_voice.py` also corrects a few words that are spelled one way and said two, like the spring that *winds* and the *wind* outside.

To record again after changing a script, set up Kokoro as described at the top of `dev/kokoro_voice.py`, then run:

```
python dev/make_audio.py
```

Only the parts whose text changed are recorded again. To use a different voice, add a function to `ENGINES` in `dev/make_audio.py`.

## Tests

```
python dev/test.py
```

About 40 seconds in a headless Edge, at desktop and phone sizes. It checks that every part can be hit by a ray in the exploded view, isolates, and has a script, audio and timings that match its caption; that slider 0 puts every part exactly back; and that a real voice-over lights the right word, pauses, replays and stops. For the watch it also checks the speed of all three hands, every pair of gears, the escapement and the winding.

`dev/make_thumbs.py`, `dev/make_gif.py` and `dev/shot.py` make the pictures.

## Licence

MIT, see [LICENSE](LICENSE). [three.js](https://threejs.org) 0.187.0 is included under its own MIT licence in [vendor/three](vendor/three).
