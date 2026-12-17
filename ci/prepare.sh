#!/usr/bin/env bash
# Membaca durasi short/narasi.mp3 lalu menulis short/timing.json, supaya adegan & caption pas dengan suara.
set -e
cd "$(dirname "$0")/.."
if [ -f short/narasi.mp3 ]; then
  D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 short/narasi.mp3)
  echo "{\"audio\": $D}" > short/timing.json
  echo "Durasi narasi: $D detik"
else
  rm -f short/timing.json
  echo "short/narasi.mp3 belum ada: pakai perkiraan durasi"
fi
