# TennisPro AI

Browserbasierte Tennis-Videoanalyse. Videos werden lokal im Browser verarbeitet; es gibt keinen Upload-Endpunkt für Trainingsvideos.

## Aktueller Funktionsumfang
- Videoauswahl für MP4, MOV und WebM (bis 500 MB).
- MediaPipe Pose Landmarker im VIDEO-Modus; Modell und WASM werden bei Bedarf über CDN geladen.
- Stichprobenanalyse über das Video (maximal 240 Frames).
- Export der tatsächlich gemessenen Frame-Zeitpunkte, Pose-Sichtbarkeit und sechs 2D-Gelenkwinkel als CSV.
- Skelett-Overlay sowie 2D-Winkelmessungen für Ellenbogen, Knie und Hüfte.
- Lokaler Session-Verlauf im Browser (localStorage).

## Grenzen
Die Gelenkwinkel sind geometrische Messungen in der Bildebene. Kameraperspektive, Verdeckung, Sichtbarkeit und Bewegungsschärfe können sie beeinflussen. Sie sind keine validierte Tennis-Technikbewertung. Schlagtypen (Aufschlag/Vorhand/Rückhand), Ball- und Schlägertracking sind noch nicht implementiert. Der CSV-Export ist ein Rohdatenexport und enthält keine automatische Technikbewertung.

## Entwicklung
- Node.js 22+
- `npm install`
- `npm run dev`
- `npm test`
- `npm run build`

Die Geometrie- und Overlay-Helfer liegen in `src/analysis/pose-geometry.js`. Die Tests laufen mit Node's eingebautem Test-Runner.

## Datenschutz
Videodateien werden nicht an einen Server hochgeladen. Die Pose-Erkennung läuft im Browser. Das MediaPipe-Webpaket und das Modell werden von jsDelivr bzw. Google Storage geladen; deren Infrastruktur kann dabei technische Abrufe sehen. Siehe die [MediaPipe-Webdokumentation](https://developers.google.com/edge/mediapipe/solutions/vision/pose_landmarker).
