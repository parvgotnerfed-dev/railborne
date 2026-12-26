# Railborne

[Drive the Western Coast line](https://parvgotnerfed-dev.github.io/railborne/)

A fictional 18.3 km coastal railway with eight playable trains, a six-stop service, and two parallel player tracks. Click All stops to change to a nonstop service with a longer high-speed section. Each player can pick their own stopping pattern. Choose weather by clicking the sky preset on the depot screen. The scenery, train specifications and schedules are designed for play. Sounds combine generated effects with live synthesis.

## Driving

W / S adjust power and braking. X coasts. Space applies full brakes. Stop within 25 metres, press D, wait for boarding or handling to finish, then press D again. A toggles automatic driving. H sounds the horn. C changes camera. Drag to look, scroll to zoom, double-click to reset. P opens the service menu. In multiplayer the simulation continues while this menu is open.

## Two drivers

Select a train and choose Multiplayer. Create a room and share the link or code. Your friend selects a train and joins. Once both are connected, the host starts the service. PeerJS provides a direct data connection and public EMQX and HiveMQ MQTT brokers can relay game state if needed. The code identifies a public game channel. Do not use it for secrets. Public services and restrictive networks can affect connectivity. Same-browser tabs also support BroadcastChannel.

## Local play

Serve this directory with a static HTTP server such as `python3 -m http.server 8080` and visit localhost on that port. WebGL 2 is recommended. A lower-detail CPU renderer starts automatically if it is unavailable. No build or account required.

Third-party libraries and license notices are in NOTICE.txt. The generated sound effects are included as MP3s.
