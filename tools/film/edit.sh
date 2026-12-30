#!/bin/bash
# Cut the four Noir clips into one walkthrough: crossfades, fade from/to black, 1920x1080 H.264.
set -e
cd "$(dirname "$0")"
X=0.6   # crossfade seconds
D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 living.mp4)
o1=$(python3 -c "print($D-$X)"); o2=$(python3 -c "print(2*($D-$X))"); o3=$(python3 -c "print(3*($D-$X))")
T=$(python3 -c "print(4*$D-3*$X)"); FO=$(python3 -c "print($T-1.2)")
mkdir -p ../../assets/film
ffmpeg -v error -y -i living.mp4 -i kitchen.mp4 -i bed.mp4 -i terrace.mp4 -filter_complex "
[0:v]crop=1920:1080,setsar=1,fps=24,format=yuv420p[a];
[1:v]crop=1920:1080,setsar=1,fps=24,format=yuv420p[b];
[2:v]crop=1920:1080,setsar=1,fps=24,format=yuv420p[c];
[3:v]crop=1920:1080,setsar=1,fps=24,format=yuv420p[d];
[a][b]xfade=transition=fade:duration=$X:offset=$o1[ab];
[ab][c]xfade=transition=fade:duration=$X:offset=$o2[abc];
[abc][d]xfade=transition=fade:duration=$X:offset=$o3[all];
[all]fade=t=in:st=0:d=1.0,fade=t=out:st=$FO:d=1.2,eq=contrast=1.04:saturation=1.05[v]" \
  -map "[v]" -an -c:v libx264 -preset slow -crf 21 -pix_fmt yuv420p -movflags +faststart ../../assets/film/ph3_noir.mp4
ffmpeg -v error -y -ss 2 -i living.mp4 -frames:v 1 -vf "crop=1920:1080,scale=1280:-2" -q:v 3 ../../assets/film/poster.jpg
echo "offsets: 0 $o1 $o2 $o3  total $T"
ls -la ../../assets/film
