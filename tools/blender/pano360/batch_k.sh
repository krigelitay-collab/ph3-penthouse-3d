#!/bin/zsh
# full 360 renders of the new plan in modern classic, every station (resumes; touch "stop" to end after the current picture)
cd "${0:A:h}"; export STYLE=klas SCR=scr_klas PANO=${PANO:-6144} SPP=${SPP:-28} THR=${THR:-.05}
typeset -A C=(living 6.24,3.5,1.5 piano 3.05,6.55,1.5 kitchen 9.45,4.2,1.55 entry 11.3,4.75,1.55 terrace -1.45,9.35,1.55 hall 17.45,3.95,1.55 master 21.15,2.0,1.5 dress 20.85,4.05,1.5 mbath 17.45,1.0,1.5 bed2 14.95,2.35,1.5 msuite 19.5,7.08,1.5 sshower 16.6,5.38,1.5 gshower 14.0,5.1,1.5)
typeset -A X=(hall_sunset 1.15 hall_night 1.5 hall_day 1.45 terrace_sunset -.5 terrace_night 1.35 terrace_day -.9 sshower_night 1.5 gshower_night 1.5)
run(){ [[ -e stop ]] && return; f=full/new/$1/pano_$2.png
  while pmset -g batt | grep -q "Battery Power" && (( $(pmset -g batt | grep -o '[0-9]*%' | tr -d %) < 25 )); do echo "$(date +%H:%M) waiting for power"; sleep 120; done
  if [[ ! -s $f ]]; then rr=$1; [[ $1 == (living|kitchen|terrace|piano) ]] && rr=''; echo "$(date +%H:%M:%S) new $1 $2"; env ROOM=$rr MODE=$2 CAM=$C[$1] OUT=full/new/$1 ${X[${1}_$2]:+EXP=${X[${1}_$2]}} nice -n 10 ./r.sh | grep -v BUILT; fi
  [[ -s $f ]] && (cd .. && nice -n 10 node enc.js ph/$f newpics/new/$1_$2 | grep -v MB) & }
A=(living kitchen master mbath dress msuite entry terrace bed2 piano hall)
for r in $A; do run $r sunset; done; run sshower night; run gshower night
for t in day night; do for r in $A; do run $r $t; done; done
wait; echo "ALLDONE new $(date +%T) $(ls ../newpics/new | wc -l)"
