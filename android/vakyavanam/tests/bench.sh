#!/usr/bin/env bash
set -euo pipefail
mkdir -p out/voices
export ORT_DISABLE_TELEMETRY=1
javac -encoding UTF-8 -classpath "$DESKTOP_JAR" -d out/voices src/in/lohit/illustratedword/TeluguSynth.java tests/VoiceBench.java
python3 media/local_only.py java -XX:-UsePerfData -Djava.io.tmpdir=/tmp -Xmx192m -cp "$DESKTOP_JAR:out/voices" in.lohit.illustratedword.VoiceBench "ఆదియందు దేవుడు భూమ్యాకాశములను సృజించెను." "యెహోవా నా కాపరి. నాకు లేమి కలుగదు." "దేవుడు వెలుగు కమ్మని పలుకగా వెలుగు కలిగెను." "మీరు ఒకరినొకరు ప్రేమించండి."
