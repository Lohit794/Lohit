#!/bin/bash
set -eu
mkdir -p .deps
get() {
 name=".deps/${1##*/}"
 if [ ! -e "$name" ]; then
  curl -fsSL --retry 2 "https://repo.maven.apache.org/maven2/$1" -o "$name.tmp"
  mv "$name.tmp" "$name"
 fi
}
get com/squareup/okhttp3/okhttp/4.12.0/okhttp-4.12.0.jar &
get com/squareup/okio/okio-jvm/3.6.0/okio-jvm-3.6.0.jar &
get org/jetbrains/kotlin/kotlin-stdlib/1.9.25/kotlin-stdlib-1.9.25.jar &
get org/jetbrains/annotations/13.0/annotations-13.0.jar &
get org/jsoup/jsoup/1.18.3/jsoup-1.18.3.jar &
wait
