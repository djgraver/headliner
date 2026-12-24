# Headliner

Practise guitar as if you were on stage. Headliner is a first-person 3D game that runs in the browser: a singer, bass player and drummer play around you, the crowd reacts to the song, and the guitar part is left for you.

**Version: v2**

## What's in it

- Five venues: The Snug (40 people), The Boilermaker (180), Regent Hall (1,100), Harbour Arena (5,200) and Colossus Field, an outdoor festival (35,000).
- Three original songs with the guitar taken out, with chords on screen.
- Add your own songs, one or many. The guitar comes out on your own computer, nothing is uploaded, and the crowd bounces on the beat it finds.
- Save a processed song as a file and add it again later in seconds, with nothing to process.
- Set lists: tap songs to put them in order and play them back to back, with a 10-second break between songs where you throw the horns and the drummer gets up.
- Bandmates who move around the stage, side curtains, and crew and friends watching from the wings.
- A crowd that sings, claps, shouts and, at the festival, crowd surfs.
- A mixer for the band, the crowd and the room, with the original guitar as an optional guide.

## Run it

The game is plain JavaScript with nothing to install or build. It has to come from a web server, because browsers won't load it from a file:

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000 in Chrome, Edge or Brave.

### Adding your own songs

The network that removes the guitar is not in this repository, because Meta offers its weights for personal and research use only. Build it once:

```sh
tools/build/remover.sh
```

It downloads the weights from Meta, converts them and writes `split/six_0.bin` to `split/six_2.bin` (58 MB). Without them everything else works, but adding a song can't take the guitar out.

### Saved songs

Processed songs stay in the browser's own storage. Browsers that clear site data when you leave, as Brave often does, will forget them, so each song has a **Save** button. It makes an ordinary zip, `<title> (Headliner).zip`, with one Ogg Opus file for each part and a `song.json` holding the beats, sections and drum hits. Choose it under **Add songs** and it goes straight in.

## Where things are

| Path | What it does |
| --- | --- |
| `index.html` | The page, its menus and styles |
| `js/main.js` | Main loop, lights, menus, mixer |
| `js/venues.js`, `js/field.js` | The four rooms, and the festival |
| `js/stage.js`, `js/gear.js` | What stands on stage, and how the instruments, amps and drum kit are made |
| `js/backstage.js`, `js/detail.js`, `js/grit.js` | Curtains and the wings, the extra things in each venue, and the wear and dust on everything |
| `js/band.js`, `js/people.js`, `js/surf.js` | Bandmates, crowd, crowd surfers |
| `js/audio.js`, `js/songs.js`, `js/keep.js` | Sound, the set list, and saving and loading processed songs |
| `split/` | Takes a song apart and finds its beat, in a background worker |
| `songs/` | The three songs, one MP3 for each part |
| `packs/` | People, pictures and crowd sounds, bundled from `assets/` |
| `tools/build/` | Scripts that made the songs, voices, crowd sounds, characters and bundles |
| `tools/test/` | Checks that play the game in a headless browser |

## Build and test scripts

```sh
cd tools && npm install && npx playwright install chromium
node build/pack.mjs            # after changing anything in assets/
node test/song.mjs song        # plays a whole song and reports errors
node test/venue.mjs dome       # plays one venue: pub, bar, hall, arena or dome
node test/glance.mjs hall      # turns the head all the way round
node test/addsong.mjs          # takes the guitar out of a song through the page
node test/sets.mjs             # adds two songs, saves them, loads them back and plays them as a set
```

Each script says at the top what it does and needs. Pictures and downloads go in `work/`, which git ignores; set `HEADLINER_WORK` to use another folder.

The Python scripts in `tools/build/` record how the sounds and characters were made. To run them again you need the source material listed in [CREDITS.md](CREDITS.md) in `work/`.

## Credits

See [CREDITS.md](CREDITS.md).
