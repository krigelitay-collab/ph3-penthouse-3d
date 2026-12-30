#!/bin/bash
# Japandi client film, portrait 1080x1920: 3D opening (tower + plan) -> 11 room clips -> end card, with music.
set -e
cd "$(dirname "$0")"
REC=${REC:-./recf}
X=0.5                      # crossfade seconds
W=1080; H=1920
mkdir -p seg ../../assets/film
GRADE="eq=contrast=1.03:saturation=1.04,colorbalance=rs=0.02:bs=-0.02:rh=0.015:bh=-0.015"

# title overlay that fades in at $2 and out at $3 (seconds)
ov() { echo "[1:v]format=rgba,fade=t=in:st=$2:d=0.5:alpha=1,fade=t=out:st=$3:d=0.45:alpha=1[t];[$1][t]overlay=0:0:shortest=1"; }

# 1) 3D opening: frames -> upscale, warm grade, intro + plan cards
N=$(ls $REC/*.png | wc -l); D3=$(python3 -c "print(round($N/24,3))")
ffmpeg -v error -y -framerate 24 -i $REC/%04d.png -loop 1 -framerate 24 -i titles/intro.png -loop 1 -framerate 24 -i titles/plan.png -filter_complex "
[0:v]scale=$W:$H:flags=lanczos,setsar=1,format=yuv420p,eq=contrast=1.05:saturation=1.08:gamma=0.97,colorbalance=rs=0.03:bs=-0.03:rm=0.02:bm=-0.02[b];
[1:v]format=rgba,fade=t=in:st=0.5:d=0.6:alpha=1,fade=t=out:st=2.4:d=0.5:alpha=1[i];
[2:v]format=rgba,fade=t=in:st=5.4:d=0.6:alpha=1[p];
[b][i]overlay=0:0:shortest=1[bi];[bi][p]overlay=0:0:shortest=1,format=yuv420p[v]" \
  -map "[v]" -t $D3 -r 24 -c:v libx264 -preset fast -crf 14 seg/00_3d.mp4

# 2) room clips: name:clip:length:start-offset-in-clip
ROOMS="entry:entry:3.4:0.3 living:living:4.2:0.2 dining:dining:3.4:0.4 kitchen:kitchen:3.6:0.3 master:master:3.6:0.3 ensuite:ensuite:3.0:0.4 kids:kids:3.2:0.2 office:office:3.2:0.3 bath:bath:3.0:0.4 loggia:loggia:3.6:0.3 terrace:terrace:5.4:0.2"
i=1
for r in $ROOMS; do
  IFS=: read name clip len ss <<<"$r"
  out=$(python3 -c "print(round($len-0.55,2))")
  ffmpeg -v error -y -ss $ss -t $len -i clips/$clip.mp4 -loop 1 -framerate 24 -t $len -i titles/$name.png -filter_complex "
[0:v]scale=$W:$H:force_original_aspect_ratio=increase:flags=lanczos,crop=$W:$H,setsar=1,fps=24,format=yuv420p,$GRADE[b];
$(ov b 0.35 $out),format=yuv420p[v]" -map "[v]" -t $len -r 24 -c:v libx264 -preset fast -crf 14 seg/$(printf %02d $i)_$name.mp4
  i=$((i+1))
done

# 3) end card (slow push-in)
ffmpeg -v error -y -loop 1 -framerate 24 -t 4 -i titles/end.png -filter_complex "
[0:v]scale=2160:3840,zoompan=z='1+0.012*on/96':x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':d=96:s=${W}x${H}:fps=24,setsar=1,format=yuv420p[v]" \
  -map "[v]" -t 4 -c:v libx264 -preset fast -crf 14 seg/99_end.mp4

# 4) chain crossfades
SEGS=(seg/*.mp4); n=${#SEGS[@]}
ins=""; for s in "${SEGS[@]}"; do ins="$ins -i $s"; done
fc=""; prev="0:v"; acc=0
for ((k=1;k<n;k++)); do
  d=$(ffprobe -v error -show_entries format=duration -of csv=p=0 ${SEGS[$((k-1))]})
  acc=$(python3 -c "print(round($acc+$d-$X,3))")
  fc="$fc[$prev][$k:v]xfade=transition=fade:duration=$X:offset=$acc[x$k];"; prev="x$k"
done
dl=$(ffprobe -v error -show_entries format=duration -of csv=p=0 ${SEGS[$((n-1))]})
T=$(python3 -c "print(round($acc+$dl,3))"); FO=$(python3 -c "print(round($T-1.0,3))"); AO=$(python3 -c "print(round($T-2.5,3))")
ffmpeg -v error -y $ins -i music.mp3 -filter_complex "${fc}[$prev]fade=t=in:st=0:d=0.8,fade=t=out:st=$FO:d=1.0[v];
[$n:a]atrim=0:$T,afade=t=in:st=0:d=1.2,afade=t=out:st=$AO:d=2.5,volume=0.9[a]" \
  -map "[v]" -map "[a]" -c:v libx264 -preset slow -crf 23 -maxrate 4.5M -bufsize 9M -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart ../../assets/film/ph3_japandi.mp4
ffmpeg -v error -y -ss 12.6 -i ../../assets/film/ph3_japandi.mp4 -frames:v 1 -vf scale=720:-2 -q:v 3 ../../assets/film/poster_japandi.jpg
echo "segments $n  total $T s"; ls -la ../../assets/film
