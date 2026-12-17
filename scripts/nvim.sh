#!/bin/sh

filename=$1
line=$2
column=$3

if [ -n "$NVIM" ]; then
  exit 1
else
  exec nvim "$filename"
fi
