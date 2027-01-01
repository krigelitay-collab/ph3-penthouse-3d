#!/bin/zsh
# full 360 renders, one at a time; skips what already exists
cd "${0:A:h}"; export PANO=8192 SPP=64 THR=.035
run(){ [[ -s full/$1/pano_$2.png ]] && return; echo "$(date +%H:%M:%S) start $1 $2"; env MODE=$2 CAM=$3 OUT=full/$1 ${4:+EXP=$4} nice -n 10 ./r.sh; echo "$(date +%H:%M:%S) end $1 $2"; }
L=3.35,4.75,1.5; K=8.1,4.05,1.55; T=-1.45,9.35,1.55
run living sunset $L; run living night $L; run kitchen sunset $K; run kitchen night $K; run terrace sunset $T -.35; run terrace night $T 1.6; run living day $L; run kitchen day $K; run terrace day $T -.9
echo ALLDONE
