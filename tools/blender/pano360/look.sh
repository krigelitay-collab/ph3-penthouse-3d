#!/bin/zsh
# quick low 360 of a room: ./look.sh room time cam out
cd "${0:A:h}"; mkdir -p $4; PANO=${W:-1800} SPP=${S:-24} THR=.12 ROOM=$1 MODE=$2 CAM=$3 OUT=$4/$1 ./r.sh | grep -v BUILT; mv $4/$1/pano_$2.png $4/$1_$2.png
