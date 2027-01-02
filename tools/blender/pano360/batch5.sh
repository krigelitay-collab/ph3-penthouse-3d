#!/bin/zsh
# full 360 renders of one extra style, every station: ./batch5.sh jap   (resumes where it stopped; touch "stop" to end after the current picture)
cd "${0:A:h}"; Y=$1; export STYLE=$Y PANO=${PANO:-6144} SPP=${SPP:-28} THR=${THR:-.05}
typeset -A C=(living 3.35,4.75,1.5 kitchen 8.1,4.05,1.55 terrace -1.45,9.35,1.55 entry 10.9,4.9,1.55 hall 17.45,3.95,1.55 master 21.15,2.0,1.5 shower 17.5,.62,1.5 bed1 11.55,2.45,1.45 bed2 14.95,2.35,1.5 bed3 19.9,3.95,1.5 mamad 19.3,7.3,1.5 bath 16.1,6.75,1.5 powder 13.95,5.15,1.5)
typeset -A X=(hall_sunset .9 hall_night 1.3 hall_day .75 terrace_sunset -.35 terrace_night 1.6 terrace_day -.9); X[entry_day]=.95; [[ $Y == noir ]] && { X[entry_day]=1.1; X[kitchen_day]=1.0; X[living_day]=.95 }
run(){ [[ -e stop ]] && return; f=full/$Y/$1/pano_$2.png
  while pmset -g batt | grep -q "Battery Power" && (( $(pmset -g batt | grep -o '[0-9]*%' | tr -d %) < 25 )); do echo "$(date +%H:%M) waiting for power"; sleep 120; done
  if [[ ! -s $f ]]; then rr=$1; [[ $1 == (living|kitchen|terrace) ]] && rr=''; echo "$(date +%H:%M:%S) $Y $1 $2"; env ROOM=$rr MODE=$2 CAM=$C[$1] OUT=full/$Y/$1 ${X[${1}_$2]:+EXP=${X[${1}_$2]}} nice -n 10 ./r.sh | grep -v BUILT; fi
  [[ -s $f ]] && nice -n 10 node encode.js $f ../../../assets/360/$Y/$1_$2 & }
for r in living kitchen terrace master entry hall shower bed1 bed2 bed3 mamad; do run $r sunset; done; run bath night; run powder night
for t in day night; do for r in living kitchen terrace master entry hall shower bed1 bed2 bed3 mamad; do run $r $t; done; done
wait; echo "ALLDONE $Y"
