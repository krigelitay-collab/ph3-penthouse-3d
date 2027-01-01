#!/bin/zsh
# usage: VAR=.. ./r.sh   (renders with the environment variables of scene.py)
cd "${0:A:h}"; /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --disable-autoexec --python-exit-code 1 --python ${SCR:-scr}/render.py 2>&1 | grep -E "Error|error|Traceback|line [0-9]+|BUILT|VIEW|DONE" | tail -25
