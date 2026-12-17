#!/bin/sh
set -eu
mkdir -p .astro/flight public/video
encode_flight(){
  suffix=$1
  for pass in 1 2; do
    target=/dev/null
    if [ "$pass" = 2 ]; then target=public/video/orbit$suffix.mp4; fi
    ffmpeg -y -loglevel error -i "deliverables/property-flight$suffix.mp4" -an -vf "scale=$2:flags=lanczos,format=yuv420p" -c:v libx264 -preset slow -b:v "$3" -pass "$pass" -passlogfile ".astro/flight/encode$suffix" -movflags +faststart -f mp4 "$target"
  done
}
encode_flight '' 1920:1080 4900k
encode_flight '-portrait' 810:1440 2750k
