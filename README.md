# Ghost Hunt

A browser multiplayer 3D ghost-hunting game for desktop and mobile.

## Run locally

1. Install Node.js 18 or newer.
2. Run `npm install`.
3. Run `npm start`.
4. Open `http://localhost:3000`.
5. Use the same room code in multiple browser tabs or devices.

## Multiplayer deployment

Deploy this repository to a Node.js host that supports WebSockets, such as Render, Railway, or Fly.io.

- Build command: `npm install`
- Start command: `npm start`
- Health check: `/`

GitHub Pages is not suitable because it cannot run the Socket.IO server.
