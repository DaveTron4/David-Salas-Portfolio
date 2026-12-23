# David Salas Carrascal's portfolio

My portfolio is a 3D room you can look around in. My projects are CDs, my jobs are lockers, and the rest is a corkboard and a desk.

**Visit it at [davidsalascarrascal.dev](https://davidsalascarrascal.dev/)**

![My name in red neon on a concrete wall, above framed posters](portfolio-client/public/link-preview.jpg)

## What's in the room

- **Work:** a CD tower with my projects on top and music below. Press a button to push a CD out, open its case, and put it in the player. Project CDs open the live site or the code. Music CDs play a 30-second preview, and the oscilloscope draws the sound.
- **Experience:** a locker for each job, with a timeline and my skills beside it.
- **About:** a corkboard with photos and facts about me.
- **Contact:** my desk, with links to my email, LinkedIn, GitHub and resume.

Everything also works from the panel beside the scene, by keyboard and with a screen reader. The room fits phones, respects the reduced motion setting, and has a button to turn off sound effects. If a browser can't show 3D, the page still works without the room.

## Built with

- **React 19** and **TypeScript**, bundled by **Vite**
- **Three.js** with **React Three Fiber**. Most objects are modeled in code.
- **Tailwind CSS** for its base styles, with plain CSS on top
- **Web Audio** for the sound effects
- **Apple's iTunes Search API** for the music previews, through a small serverless function
- **Vercel** for hosting

## Run it locally

You need Node.js 20.19 or newer.

```bash
cd portfolio-client
npm install
npm run dev
```

Then open http://localhost:5173.

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the site and reloads it as you edit |
| `npm run build` | Checks the types and builds the site into `dist` |
| `npm run preview` | Serves the built site |
| `npm run lint` | Checks the code style |

## Where things are

| Path in `portfolio-client` | What's there |
| --- | --- |
| `src/data` | Projects, jobs and skills. Edit these to change the text. |
| `src/tower/cds.ts` | The CDs, in order, with their songs |
| `src/tower/HomePage.tsx` | The page and everything you can do on it |
| `src/tower/Scene.tsx` | The 3D room |
| `src/tower` | One file per object, panel or helper |
| `public/tower` | Textures, models, photos and sounds |
| `api/preview.js` | Looks up songs for the music player |

## Publishing

Vercel publishes `main` to the live site, and gives every other branch its own preview link.

The previous version of this site is in the [`classic`](https://github.com/DaveTron4/David-Salas-Portfolio/tree/classic) branch.

## Credits

Pictures, models and sounds by other people are listed in [CREDITS.md](portfolio-client/public/tower/CREDITS.md). Album covers, book covers, logos and characters belong to their owners.

## Contact

David Salas Carrascal, software engineer in Atlanta

- Email: davidtnt970@gmail.com
- LinkedIn: [david-salas-carrascal](https://www.linkedin.com/in/david-salas-carrascal/)
