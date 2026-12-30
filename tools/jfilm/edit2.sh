#!/bin/bash
# Luxury Japandi client film, portrait 1080x1920: AI interior shots only (no 3D), titles, end card, music.
set -e
cd "$(dirname "$0")"
X=0.5                      # crossfade seconds
W=1080; H=1920
rm -rf seg2; mkdir -p seg2 ../../assets/film
GRADE="eq=contrast=1.04:saturation=1.05,colorbalance=rs=0.02:bs=-0.02:rh=0.015:bh=-0.015,vignette=angle=0.32"

# shot list: title:clip:length:start-offset   (title "-" = no title)
SHOTS="intro:clips2/hero:5.0:0.2
entry:clips/entry:3.2:0.3
living:clips/living:4.0:0.2
-:clips2/kdetail:3.0:0.3
dining:clips/dining:3.2:0.4
kitchen:clips/kitchen:3.4:0.3
master:clips/master:3.4:0.3
dressing:clips2/dressing:3.2:0.3
ensuite:clips/ensuite:2.9:0.4
kids:clips/kids:3.0:0.2
office:clips/office:3.0:0.3
bath:clips/bath:2.9:0.4
-:clips2/bathnight:2.8:0.3
loggia:clips/loggia:3.4:0.3
terrace:clips/terrace:4.4:0.2
night:clips2/night:4.6:0.2"

i=1
for r in $SHOTS; do
  IFS=: read title clip len ss <<<"$r"
  o=seg2/$(printf %02d $i).mp4
  base="[0:v]scale=$W:$H:force_original_aspect_ratio=increase:flags=lanczos,crop=$W:$H,setsar=1,fps=24,unsharp=5:5:0.45,format=yuv420p,$GRADE"
  if [ "$title" = "-" ]; then
    ffmpeg -v error -y -ss $ss -t $len -i $clip.mp4 -filter_complex "$base,format=yuv420p[v]" -map "[v]" -t $len -r 24 -c:v libx264 -preset fast -crf 14 $o
  else
    if [ "$title" = "intro" ]; then fi=0.6; fo=3.9; else fi=0.35; fo=$(python3 -c "print(round($len-0.55,2))"); fi
    ffmpeg -v error -y -ss $ss -t $len -i $clip.mp4 -loop 1 -framerate 24 -t $len -i titles/$title.png -filter_complex "
$base[b];[1:v]format=rgba,fade=t=in:st=$fi:d=0.6:alpha=1,fade=t=out:st=$fo:d=0.5:alpha=1[t];[b][t]overlay=0:0:shortest=1,format=yuv420p[v]" \
      -map "[v]" -t $len -r 24 -c:v libx264 -preset fast -crf 14 $o
  fi
  i=$((i+1))
done

# end card (slow push-in)
ffmpeg -v error -y -loop 1 -framerate 24 -t 4 -i titles/end.png -filter_complex "
[0:v]scale=2160:3840,zoompan=z='1+0.012*on/96':x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':d=96:s=${W}x${H}:fps=24,setsar=1,format=yuv420p[v]" \
  -map "[v]" -t 4 -c:v libx264 -preset fast -crf 14 seg2/99_end.mp4

# music: 48 s track lengthened by repeating 4 bars (12.67 s -> 26.0 s) with a 1.5 s crossfade
ffmpeg -v error -y -i music.mp3 -filter_complex "[0:a]atrim=0:26.0,asetpts=PTS-STARTPTS[a1];[0:a]atrim=12.67,asetpts=PTS-STARTPTS[a2];[a1][a2]acrossfade=d=1.5:c1=tri:c2=tri[a]" -map "[a]" -c:a pcm_s16le seg2/music_long.wav

# chain crossfades
SEGS=(seg2/*.mp4); n=${#SEGS[@]}
ins=""; for s in "${SEGS[@]}"; do ins="$ins -i $s"; done
fc=""; prev="0:v"; acc=0
for ((k=1;k<n;k++)); do
  d=$(ffprobe -v error -show_entries format=duration -of csv=p=0 ${SEGS[$((k-1))]})
  acc=$(python3 -c "print(round($acc+$d-$X,3))")
  fc="$fc[$prev][$k:v]xfade=transition=fade:duration=$X:offset=$acc[x$k];"; prev="x$k"
done
dl=$(ffprobe -v error -show_entries format=duration -of csv=p=0 ${SEGS[$((n-1))]})
T=$(python3 -c "print(round($acc+$dl,3))"); FO=$(python3 -c "print(round($T-1.0,3))"); AO=$(python3 -c "print(round($T-3.0,3))")
ffmpeg -v error -y $ins -i seg2/music_long.wav -filter_complex "${fc}[$prev]fade=t=in:st=0:d=1.0,fade=t=out:st=$FO:d=1.0[v];
[$n:a]atrim=0:$T,afade=t=in:st=0:d=1.5,afade=t=out:st=$AO:d=3.0,volume=0.9[a]" \
  -map "[v]" -map "[a]" -c:v libx264 -preset slow -crf 23 -maxrate 4.5M -bufsize 9M -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart ../../assets/film/ph3_lux.mp4
ffmpeg -v error -y -ss 2.2 -i ../../assets/film/ph3_lux.mp4 -frames:v 1 -vf scale=720:-2 -q:v 3 ../../assets/film/poster_lux.jpg
echo "segments $n  total $T s"; ls -la ../../assets/film
