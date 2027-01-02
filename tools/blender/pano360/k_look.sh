#!/bin/zsh
# low 360 looks of the new plan: ./k_look.sh time room...   (DEV=CPU while something else uses the graphics card)
cd "${0:A:h}"
typeset -A C=(living 6.24,3.5,1.5 piano 3.05,6.55,1.5 kitchen 9.45,4.2,1.55 entry 11.3,4.75,1.55 terrace -1.45,9.35,1.55 hall 17.45,3.95,1.55 master 21.15,2.0,1.5 dress 20.85,4.05,1.5 mbath 17.45,1.0,1.5 bed2 14.95,2.35,1.5 msuite 19.5,7.08,1.5 sshower 16.6,5.38,1.5 gshower 14.0,5.1,1.5)
typeset -A X=(hall_sunset 1.15 hall_night 1.5 hall_day 1.45 terrace_sunset -.5 terrace_night 1.35 terrace_day -.9)
mkdir -p sty/p_klas
for r in ${@:2}; do rr=$r; [[ $r == (living|kitchen|terrace|piano) ]] && rr=''; e=${X[${r}_$1]}; env SCR=scr_klas STYLE=klas ROOM=$rr MODE=$1 CAM=$C[$r] ${e:+EXP=$e} PANO=${W:-1400} SPP=${S:-10} THR=.2 OUT=sty/p_klas/$r ./r.sh | grep -v "BUILT\|DONE"; mv sty/p_klas/$r/pano_$1.png sty/p_klas/${r}_$1.png; done
