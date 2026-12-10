#!/bin/sh
# İndirilen ElevenLabs mp3'lerini küçültür ve oyuna ekler.
# Girdi: vo-raw/<id>.mp3 (id = kemeralti/vo/lines.json'daki id). Çıktı: kemeralti/vo/<id>.mp3 (mono 48 kbps) + have.json
set -e
mkdir -p kemeralti/vo
for f in vo-raw/*.mp3; do id=$(basename "$f" .mp3); ffmpeg -loglevel error -y -i "$f" -af "silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse,loudnorm=I=-16:TP=-1.5" -ac 1 -ar 44100 -b:a 48k "kemeralti/vo/$id.mp3"; done
ls kemeralti/vo/*.mp3 | xargs -n1 basename | sed 's/\.mp3$//' | node -e "const l=require('fs').readFileSync(0,'utf8').trim().split('\n');require('fs').writeFileSync('kemeralti/vo/have.json',JSON.stringify(l));console.log(l.length,'ses')"
du -sh kemeralti/vo
