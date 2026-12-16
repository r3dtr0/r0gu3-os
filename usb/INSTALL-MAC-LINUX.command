#!/bin/sh
DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
python3 "$DIR/Install-R0GU3-USB.py"
printf '\nPress Enter to close this window.'
read _
