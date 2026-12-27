#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")"
OUT="${OUT:-$PWD/build}"
mkdir -p "$OUT/tests"
java -m jdk.compiler/com.sun.tools.javac.Main -encoding UTF-8 -d "$OUT/tests" src/in/lohit/glide/Command.java tests/Checks.java
java -cp "$OUT/tests" in.lohit.glide.Checks
if [[ -f "$OUT/host/glide" && -n "${WEIGHTS:-}" ]]; then
  check_model() {
    result="$(java -cp "$OUT/tests" in.lohit.glide.Checks "$1" "$2" "$3" | "$OUT/host/glide" "$WEIGHTS" "$4")" || exit 1
    echo "$2 -> $result"
    [[ "$result" = *"$5"* ]] || exit 1
  }
  check_model guide 'Check battery usage' '1. Network  2. Display  3. Battery  4. Apps' 4 3
  check_model ask 'What time is the train?' 'Train to Samalkot. Departure 09:45. Coach S3.' 0 '09:45'
fi
