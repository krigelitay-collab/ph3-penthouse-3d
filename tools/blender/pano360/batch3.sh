#!/bin/zsh
# full 360 renders of the private wing and the entrance, one at a time; every picture is encoded as it lands; touch "stop" to end after the current one
cd "${0:A:h}"; export PANO=${PANO:-6144} SPP=${SPP:-28} THR=${THR:-.05}
typeset -A C=(entry 10.9,4.9,1.55 hall 17.45,3.95,1.55 master 21.15,2.0,1.5 shower 17.5,.62,1.5 bed1 11.55,2.45,1.45 bed2 14.95,2.35,1.5 bed3 19.9,3.95,1.5 mamad 19.3,7.3,1.5 bath 16.1,6.75,1.5 powder 13.95,5.15,1.5)
typeset -A X=(hall_sunset .9 hall_night 1.3 hall_day .75)
run(){ [[ -e stop ]] && return; f=full/$1/pano_$2.png; if [[ ! -s $f ]]; then echo "$(date +%H:%M:%S) start $1 $2"; env ROOM=$1 MODE=$2 CAM=$C[$1] OUT=full/$1 ${X[${1}_$2]:+EXP=${X[${1}_$2]}} nice -n 10 ./r.sh | grep -v BUILT; fi
  [[ -s $f ]] && nice -n 10 node encode.js $f ../../../assets/360/$1_$2 & }
for r in master entry bed2 bed3; do run $r sunset; done; run bath night; run powder night
for r in hall shower bed1 mamad; do run $r sunset; done
for t in night day; do for r in master entry hall bed2 bed1 bed3 mamad shower; do run $r $t; done; done
wait; echo ALLDONE $(date +%T)
