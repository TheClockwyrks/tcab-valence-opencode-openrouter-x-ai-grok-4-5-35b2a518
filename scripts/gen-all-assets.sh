#!/usr/bin/env bash
# One-time asset production for Valence. Not invoked by npm run build.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
ASSETS="$ROOT/assets"
WORKDIR="/tmp/opencode/asset-gen"
rm -rf "$WORKDIR"
mkdir -p "$WORKDIR" \
  "$ASSETS"/{board,towers/{emitter,ionizer,cleaver,reactor,beam,catalyst,moderator},matter/{electrons,boss},icons,fx,audio,projectiles}

draw_sprite() {
  local name="$1" w="$2" h="$3" out="$4"
  shift 4
  local cfg="$WORKDIR/${name}.config.json"
  local act="$WORKDIR/${name}.actions.json"
  cat > "$cfg" <<EOF
{"width":$w,"height":$h,"background":"#00000000","actions":"$act","preview":"$out"}
EOF
  draw --config "$cfg" init
  while (($#)); do
    # shellcheck disable=SC2086
    draw --config "$cfg" $1
    shift
  done
  echo "drew $out"
}

draw_sheet() {
  local name="$1" w="$2" h="$3" frames="$4" outdir="$5"
  shift 5
  mkdir -p "$outdir"
  local cfg="$WORKDIR/${name}.sheet.json"
  local acts="$WORKDIR/${name}.actions"
  local prev="$WORKDIR/${name}.preview"
  mkdir -p "$acts" "$prev"
  local arr="["
  for ((i=0;i<frames;i++)); do
    [[ $i -gt 0 ]] && arr+=","
    arr+="$i"
  done
  arr+="]"
  cat > "$cfg" <<EOF
{"width":$w,"height":$h,"background":"#00000000","frames":$arr,"actions":"$acts/{frame}.json","preview":"$prev/{frame}.png"}
EOF
  draw-sheet --config "$cfg" init
  while (($#)); do
    local op="$1"
    shift
    local fr="${op%%|*}"
    local rest="${op#*|}"
    # shellcheck disable=SC2086
    draw-sheet --config "$cfg" --frame "$fr" $rest
  done
  for ((i=0;i<frames;i++)); do
    cp "$prev/$i.png" "$outdir/frame_$(printf '%02d' $i).png"
  done
  echo "sheet $outdir ($frames frames)"
}

########################################
# BOARD
########################################
draw_sprite path_seg 32 16 "$ASSETS/board/path_seg.png" \
  "fill-rect --x 0 --y 4 --width 32 --height 8 --color #22303e" \
  "fill-rect --x 0 --y 6 --width 32 --height 4 --color #3d6b8c" \
  "fill-rect --x 2 --y 7 --width 6 --height 2 --color #5a9cc4" \
  "fill-rect --x 12 --y 7 --width 6 --height 2 --color #5a9cc4" \
  "fill-rect --x 22 --y 7 --width 6 --height 2 --color #5a9cc4"

draw_sprite path_corner 32 32 "$ASSETS/board/path_corner.png" \
  "fill-rect --x 0 --y 12 --width 20 --height 8 --color #22303e" \
  "fill-rect --x 12 --y 12 --width 8 --height 20 --color #22303e" \
  "fill-rect --x 0 --y 14 --width 18 --height 4 --color #3d6b8c" \
  "fill-rect --x 14 --y 14 --width 4 --height 18 --color #3d6b8c"

draw_sprite inlet 40 40 "$ASSETS/board/inlet.png" \
  "fill-circle --cx 20 --cy 20 --r 16 --color #22303e" \
  "stroke-circle --cx 20 --cy 20 --r 16 --color #3d6b8c" \
  "fill-circle --cx 20 --cy 20 --r 8 --color #46d6e6" \
  "fill-circle --cx 20 --cy 20 --r 4 --color #e8eef5" \
  "stroke-circle --cx 20 --cy 20 --r 12 --color #46d6e688"

draw_sprite collector 40 40 "$ASSETS/board/collector.png" \
  "fill-rect --x 4 --y 4 --width 32 --height 32 --color #22303e" \
  "stroke-rect --x 4 --y 4 --width 32 --height 32 --color #ff5a52" \
  "fill-circle --cx 20 --cy 20 --r 10 --color #ff5a5266" \
  "fill-rect --x 12 --y 12 --width 16 --height 16 --color #10171f" \
  "stroke-rect --x 12 --y 12 --width 16 --height 16 --color #ff8646" \
  "line --x0 12 --y0 12 --x1 28 --y1 28 --color #ff5a52" \
  "line --x0 28 --y0 12 --x1 12 --y1 28 --color #ff5a52"

########################################
# MATTER
########################################
draw_sprite nucleus_i 24 24 "$ASSETS/matter/nucleus_i.png" \
  "fill-circle --cx 12 --cy 12 --r 9 --color #7fe0a0" \
  "fill-circle --cx 10 --cy 10 --r 3 --color #b8f0cc" \
  "stroke-circle --cx 12 --cy 12 --r 9 --color #eaf3ff"

draw_sprite nucleus_ii 24 24 "$ASSETS/matter/nucleus_ii.png" \
  "fill-circle --cx 12 --cy 12 --r 9 --color #6cb6ff" \
  "fill-circle --cx 10 --cy 10 --r 3 --color #b0d8ff" \
  "stroke-circle --cx 12 --cy 12 --r 9 --color #eaf3ff"

draw_sprite bond_stick 20 8 "$ASSETS/matter/bond_stick.png" \
  "fill-rect --x 0 --y 2 --width 20 --height 4 --color #93a6ba" \
  "fill-rect --x 2 --y 3 --width 16 --height 2 --color #c4d0dc"

draw_sprite inert 28 28 "$ASSETS/matter/inert.png" \
  "fill-circle --cx 14 --cy 14 --r 12 --color #5d6b7aaa" \
  "fill-circle --cx 14 --cy 14 --r 10 --color #c4cbd6" \
  "fill-circle --cx 11 --cy 11 --r 3 --color #e8eef5" \
  "stroke-circle --cx 14 --cy 14 --r 12 --color #93a2b2" \
  "stroke-circle --cx 14 --cy 14 --r 8 --color #5d6b7a"

draw_sprite heavy 28 28 "$ASSETS/matter/heavy.png" \
  "fill-circle --cx 14 --cy 14 --r 12 --color #c7e14a" \
  "fill-circle --cx 14 --cy 14 --r 8 --color #9ab82e" \
  "fill-circle --cx 11 --cy 11 --r 3 --color #eef7a0" \
  "stroke-circle --cx 14 --cy 14 --r 12 --color #eaf3ff" \
  "set-pixel --x 18 --y 8 --color #ffffff" \
  "set-pixel --x 8 --y 18 --color #ffffff" \
  "set-pixel --x 20 --y 16 --color #ffffff"

draw_sprite boss_core 48 48 "$ASSETS/matter/boss_core.png" \
  "fill-circle --cx 24 --cy 24 --r 20 --color #a45cff" \
  "fill-circle --cx 24 --cy 24 --r 14 --color #6b2eb8" \
  "fill-circle --cx 20 --cy 18 --r 5 --color #d4a0ff" \
  "stroke-circle --cx 24 --cy 24 --r 20 --color #eaf3ff" \
  "stroke-circle --cx 24 --cy 24 --r 16 --color #c7e14a" \
  "fill-circle --cx 28 --cy 28 --r 3 --color #ff5470"

########################################
# PROJECTILES (point east/+x)
########################################
draw_sprite proj_energy 16 8 "$ASSETS/projectiles/energy.png" \
  "fill-rect --x 2 --y 2 --width 12 --height 4 --color #4aa6ff" \
  "fill-circle --cx 13 --cy 4 --r 3 --color #8fb9ff" \
  "fill-circle --cx 4 --cy 4 --r 2 --color #4aa6ffaa"

draw_sprite proj_kinetic 16 10 "$ASSETS/projectiles/kinetic.png" \
  "fill-rect --x 1 --y 3 --width 10 --height 4 --color #ff8646" \
  "fill-rect --x 10 --y 1 --width 5 --height 8 --color #ffaa70" \
  "line --x0 14 --y0 1 --x1 14 --y1 9 --color #ffcf4a"

draw_sprite proj_nuclear 14 14 "$ASSETS/projectiles/nuclear.png" \
  "fill-circle --cx 7 --cy 7 --r 5 --color #ff5470" \
  "fill-circle --cx 7 --cy 7 --r 2 --color #ffcf4a" \
  "stroke-circle --cx 7 --cy 7 --r 6 --color #ff8646"

########################################
# TOWER HELPERS — base + head (heads face +x / east)
########################################
# Emitter base/head
draw_sprite tower_base_small 28 28 "$ASSETS/towers/emitter/base.png" \
  "fill-circle --cx 14 --cy 14 --r 10 --color #2b3d4e" \
  "stroke-circle --cx 14 --cy 14 --r 10 --color #3d6b8c" \
  "fill-rect --x 10 --y 10 --width 8 --height 8 --color #22303e"

draw_sprite emitter_head 32 24 "$ASSETS/towers/emitter/head_t1.png" \
  "fill-circle --cx 10 --cy 12 --r 8 --color #8fb9ff" \
  "fill-rect --x 14 --y 9 --width 14 --height 6 --color #4aa6ff" \
  "fill-rect --x 26 --y 10 --width 4 --height 4 --color #eaf3ff" \
  "fill-circle --cx 8 --cy 10 --r 2 --color #eaf3ff"

draw_sprite emitter_head_t2 32 24 "$ASSETS/towers/emitter/head_t2.png" \
  "fill-circle --cx 10 --cy 12 --r 9 --color #8fb9ff" \
  "stroke-circle --cx 10 --cy 12 --r 9 --color #4aa6ff" \
  "fill-rect --x 14 --y 8 --width 15 --height 8 --color #4aa6ff" \
  "fill-rect --x 26 --y 9 --width 5 --height 6 --color #eaf3ff"

draw_sprite emitter_head_t3a 32 24 "$ASSETS/towers/emitter/head_t3a.png" \
  "fill-circle --cx 10 --cy 12 --r 9 --color #8fb9ff" \
  "fill-rect --x 14 --y 7 --width 15 --height 10 --color #4aa6ff" \
  "fill-circle --cx 28 --cy 12 --r 4 --color #ffcf4a" \
  "stroke-circle --cx 10 --cy 12 --r 10 --color #ffcf4a"

draw_sprite emitter_head_t3b 32 24 "$ASSETS/towers/emitter/head_t3b.png" \
  "fill-circle --cx 10 --cy 12 --r 9 --color #8fb9ff" \
  "fill-rect --x 14 --y 5 --width 14 --height 4 --color #4aa6ff" \
  "fill-rect --x 14 --y 10 --width 14 --height 4 --color #4aa6ff" \
  "fill-rect --x 14 --y 15 --width 14 --height 4 --color #4aa6ff"

# Ionizer
cp "$ASSETS/towers/emitter/base.png" "$ASSETS/towers/ionizer/base.png"
draw_sprite ionizer_head 32 24 "$ASSETS/towers/ionizer/head_t1.png" \
  "fill-circle --cx 10 --cy 12 --r 7 --color #4aa6ff" \
  "fill-rect --x 12 --y 10 --width 16 --height 4 --color #6cb6ff" \
  "fill-circle --cx 28 --cy 12 --r 3 --color #eaf3ff" \
  "line --x0 16 --y0 6 --x1 24 --y1 12 --color #8fb9ff" \
  "line --x0 16 --y0 18 --x1 24 --y1 12 --color #8fb9ff"

draw_sprite ionizer_head_t2 32 24 "$ASSETS/towers/ionizer/head_t2.png" \
  "fill-circle --cx 10 --cy 12 --r 8 --color #4aa6ff" \
  "fill-rect --x 12 --y 9 --width 17 --height 6 --color #6cb6ff" \
  "fill-circle --cx 28 --cy 12 --r 4 --color #eaf3ff" \
  "stroke-circle --cx 10 --cy 12 --r 8 --color #eaf3ff"

draw_sprite ionizer_head_t3a 32 24 "$ASSETS/towers/ionizer/head_t3a.png" \
  "fill-circle --cx 10 --cy 12 --r 8 --color #4aa6ff" \
  "fill-rect --x 12 --y 8 --width 16 --height 8 --color #6cb6ff" \
  "fill-circle --cx 26 --cy 12 --r 5 --color #e267c8" \
  "stroke-circle --cx 10 --cy 12 --r 9 --color #e267c8"

draw_sprite ionizer_head_t3b 32 24 "$ASSETS/towers/ionizer/head_t3b.png" \
  "fill-circle --cx 10 --cy 12 --r 8 --color #4aa6ff" \
  "fill-rect --x 12 --y 9 --width 14 --height 6 --color #6cb6ff" \
  "fill-circle --cx 28 --cy 8 --r 3 --color #ffcf4a" \
  "fill-circle --cx 28 --cy 16 --r 3 --color #ffcf4a"

# Cleaver
draw_sprite cleaver_base 28 28 "$ASSETS/towers/cleaver/base.png" \
  "fill-circle --cx 14 --cy 14 --r 11 --color #3a2a1e" \
  "stroke-circle --cx 14 --cy 14 --r 11 --color #ff8646" \
  "fill-rect --x 9 --y 9 --width 10 --height 10 --color #22303e"

draw_sprite cleaver_head 36 24 "$ASSETS/towers/cleaver/head_t1.png" \
  "fill-circle --cx 10 --cy 12 --r 8 --color #ff8646" \
  "fill-rect --x 14 --y 6 --width 18 --height 4 --color #ffaa70" \
  "fill-rect --x 14 --y 14 --width 18 --height 4 --color #ffaa70" \
  "line --x0 30 --y0 6 --x1 34 --y1 12 --color #ffcf4a" \
  "line --x0 30 --y0 18 --x1 34 --y1 12 --color #ffcf4a"

draw_sprite cleaver_head_t2 36 24 "$ASSETS/towers/cleaver/head_t2.png" \
  "fill-circle --cx 10 --cy 12 --r 9 --color #ff8646" \
  "fill-rect --x 14 --y 5 --width 19 --height 5 --color #ffaa70" \
  "fill-rect --x 14 --y 14 --width 19 --height 5 --color #ffaa70" \
  "stroke-circle --cx 10 --cy 12 --r 9 --color #ffcf4a"

draw_sprite cleaver_head_t3a 36 24 "$ASSETS/towers/cleaver/head_t3a.png" \
  "fill-circle --cx 10 --cy 12 --r 9 --color #ff8646" \
  "fill-rect --x 12 --y 4 --width 22 --height 3 --color #ffaa70" \
  "fill-rect --x 12 --y 10 --width 22 --height 4 --color #ffcf4a" \
  "fill-rect --x 12 --y 17 --width 22 --height 3 --color #ffaa70"

draw_sprite cleaver_head_t3b 36 24 "$ASSETS/towers/cleaver/head_t3b.png" \
  "fill-circle --cx 10 --cy 12 --r 9 --color #ff8646" \
  "fill-rect --x 14 --y 7 --width 16 --height 10 --color #ffaa70" \
  "fill-circle --cx 30 --cy 12 --r 6 --color #c7e14a" \
  "stroke-circle --cx 30 --cy 12 --r 6 --color #ffcf4a"

# Reactor
draw_sprite reactor_base 32 32 "$ASSETS/towers/reactor/base.png" \
  "fill-circle --cx 16 --cy 16 --r 13 --color #3a1a22" \
  "stroke-circle --cx 16 --cy 16 --r 13 --color #ff5470" \
  "fill-circle --cx 16 --cy 16 --r 6 --color #22303e"

draw_sprite reactor_head 32 32 "$ASSETS/towers/reactor/head_t1.png" \
  "fill-circle --cx 16 --cy 16 --r 10 --color #ff5470" \
  "fill-circle --cx 16 --cy 16 --r 5 --color #ffcf4a" \
  "stroke-circle --cx 16 --cy 16 --r 10 --color #ff8646" \
  "fill-rect --x 24 --y 14 --width 8 --height 4 --color #ff5470"

draw_sprite reactor_head_t2 32 32 "$ASSETS/towers/reactor/head_t2.png" \
  "fill-circle --cx 16 --cy 16 --r 11 --color #ff5470" \
  "fill-circle --cx 16 --cy 16 --r 6 --color #ffcf4a" \
  "stroke-circle --cx 16 --cy 16 --r 11 --color #eaf3ff" \
  "fill-rect --x 24 --y 13 --width 8 --height 6 --color #ff5470"

draw_sprite reactor_head_t3a 32 32 "$ASSETS/towers/reactor/head_t3a.png" \
  "fill-circle --cx 16 --cy 16 --r 12 --color #ff5470" \
  "fill-circle --cx 16 --cy 16 --r 6 --color #ffcf4a" \
  "stroke-circle --cx 16 --cy 16 --r 14 --color #ff8646" \
  "fill-rect --x 22 --y 12 --width 10 --height 8 --color #ff5470"

draw_sprite reactor_head_t3b 32 32 "$ASSETS/towers/reactor/head_t3b.png" \
  "fill-circle --cx 16 --cy 16 --r 11 --color #ff5470" \
  "fill-circle --cx 16 --cy 16 --r 5 --color #c7e14a" \
  "stroke-circle --cx 16 --cy 16 --r 11 --color #c7e14a" \
  "fill-rect --x 24 --y 13 --width 8 --height 6 --color #c7e14a"

# Beam
draw_sprite beam_base 30 30 "$ASSETS/towers/beam/base.png" \
  "fill-circle --cx 15 --cy 15 --r 12 --color #2a3a18" \
  "stroke-circle --cx 15 --cy 15 --r 12 --color #c9f24a" \
  "fill-rect --x 10 --y 10 --width 10 --height 10 --color #22303e"

draw_sprite beam_head 40 20 "$ASSETS/towers/beam/head_t1.png" \
  "fill-circle --cx 10 --cy 10 --r 8 --color #c9f24a" \
  "fill-rect --x 14 --y 6 --width 22 --height 8 --color #a8d030" \
  "fill-rect --x 32 --y 7 --width 8 --height 6 --color #eaf3ff" \
  "fill-circle --cx 8 --cy 8 --r 2 --color #eaf3ff"

draw_sprite beam_head_t2 40 20 "$ASSETS/towers/beam/head_t2.png" \
  "fill-circle --cx 10 --cy 10 --r 9 --color #c9f24a" \
  "fill-rect --x 14 --y 5 --width 23 --height 10 --color #a8d030" \
  "stroke-circle --cx 10 --cy 10 --r 9 --color #eaf3ff"

draw_sprite beam_head_t3a 40 20 "$ASSETS/towers/beam/head_t3a.png" \
  "fill-circle --cx 10 --cy 10 --r 9 --color #c9f24a" \
  "fill-rect --x 12 --y 4 --width 26 --height 12 --color #a8d030" \
  "fill-rect --x 34 --y 6 --width 6 --height 8 --color #ffffff"

draw_sprite beam_head_t3b 40 20 "$ASSETS/towers/beam/head_t3b.png" \
  "fill-circle --cx 10 --cy 10 --r 9 --color #c9f24a" \
  "fill-rect --x 14 --y 5 --width 20 --height 10 --color #a8d030" \
  "fill-circle --cx 34 --cy 10 --r 5 --color #ff5470" \
  "stroke-circle --cx 10 --cy 10 --r 10 --color #ff5470"

# Support auras (no rotation)
draw_sprite catalyst_t1 40 40 "$ASSETS/towers/catalyst/t1.png" \
  "fill-circle --cx 20 --cy 20 --r 16 --color #e267c844" \
  "fill-circle --cx 20 --cy 20 --r 10 --color #e267c8" \
  "stroke-circle --cx 20 --cy 20 --r 16 --color #e267c8" \
  "fill-circle --cx 20 --cy 20 --r 4 --color #eaf3ff" \
  "stroke-circle --cx 20 --cy 20 --r 12 --color #ffcf4a"

draw_sprite catalyst_t2 40 40 "$ASSETS/towers/catalyst/t2.png" \
  "fill-circle --cx 20 --cy 20 --r 17 --color #e267c866" \
  "fill-circle --cx 20 --cy 20 --r 11 --color #e267c8" \
  "stroke-circle --cx 20 --cy 20 --r 17 --color #eaf3ff" \
  "fill-circle --cx 20 --cy 20 --r 5 --color #eaf3ff"

draw_sprite catalyst_t3a 40 40 "$ASSETS/towers/catalyst/t3a.png" \
  "fill-circle --cx 20 --cy 20 --r 18 --color #e267c888" \
  "fill-circle --cx 20 --cy 20 --r 11 --color #e267c8" \
  "stroke-circle --cx 20 --cy 20 --r 18 --color #ffcf4a" \
  "stroke-circle --cx 20 --cy 20 --r 14 --color #eaf3ff"

draw_sprite catalyst_t3b 40 40 "$ASSETS/towers/catalyst/t3b.png" \
  "fill-circle --cx 20 --cy 20 --r 16 --color #e267c8aa" \
  "fill-circle --cx 20 --cy 20 --r 12 --color #e267c8" \
  "fill-circle --cx 20 --cy 20 --r 6 --color #ffcf4a" \
  "stroke-circle --cx 20 --cy 20 --r 16 --color #ffcf4a"

draw_sprite moderator_t1 40 40 "$ASSETS/towers/moderator/t1.png" \
  "fill-circle --cx 20 --cy 20 --r 16 --color #46d6c244" \
  "fill-circle --cx 20 --cy 20 --r 10 --color #46d6c2" \
  "stroke-circle --cx 20 --cy 20 --r 16 --color #46d6c2" \
  "fill-rect --x 12 --y 18 --width 16 --height 4 --color #eaf3ff"

draw_sprite moderator_t2 40 40 "$ASSETS/towers/moderator/t2.png" \
  "fill-circle --cx 20 --cy 20 --r 17 --color #46d6c266" \
  "fill-circle --cx 20 --cy 20 --r 11 --color #46d6c2" \
  "stroke-circle --cx 20 --cy 20 --r 17 --color #eaf3ff" \
  "fill-rect --x 11 --y 17 --width 18 --height 6 --color #eaf3ff"

draw_sprite moderator_t3a 40 40 "$ASSETS/towers/moderator/t3a.png" \
  "fill-circle --cx 20 --cy 20 --r 18 --color #46d6c288" \
  "fill-circle --cx 20 --cy 20 --r 11 --color #46d6c2" \
  "stroke-circle --cx 20 --cy 20 --r 18 --color #6cb6ff" \
  "fill-rect --x 10 --y 16 --width 20 --height 8 --color #6cb6ff"

draw_sprite moderator_t3b 40 40 "$ASSETS/towers/moderator/t3b.png" \
  "fill-circle --cx 20 --cy 20 --r 16 --color #46d6c2aa" \
  "fill-circle --cx 20 --cy 20 --r 11 --color #46d6c2" \
  "fill-circle --cx 20 --cy 20 --r 5 --color #ff8646" \
  "stroke-circle --cx 20 --cy 20 --r 16 --color #ff8646"

########################################
# HUD ICONS
########################################
draw_sprite icon_energy 16 16 "$ASSETS/icons/energy.png" \
  "fill-circle --cx 8 --cy 8 --r 6 --color #ffcf4a" \
  "fill-rect --x 6 --y 4 --width 4 --height 8 --color #10171f" \
  "fill-rect --x 4 --y 6 --width 8 --height 4 --color #10171f"

draw_sprite icon_integrity 16 16 "$ASSETS/icons/integrity.png" \
  "fill-circle --cx 8 --cy 8 --r 6 --color #46d6e6" \
  "stroke-circle --cx 8 --cy 8 --r 6 --color #eaf3ff" \
  "fill-circle --cx 8 --cy 8 --r 2 --color #eaf3ff"

for tw in emitter ionizer cleaver reactor beam catalyst moderator; do
  case $tw in
    emitter) c='#8fb9ff';;
    ionizer) c='#4aa6ff';;
    cleaver) c='#ff8646';;
    reactor) c='#ff5470';;
    beam) c='#c9f24a';;
    catalyst) c='#e267c8';;
    moderator) c='#46d6c2';;
  esac
  draw_sprite "icon_$tw" 16 16 "$ASSETS/icons/$tw.png" \
    "fill-circle --cx 8 --cy 8 --r 6 --color $c" \
    "stroke-circle --cx 8 --cy 8 --r 6 --color #eaf3ff"
done

########################################
# ANIMATIONS — electrons (4-frame pulse)
########################################
draw_sheet electron 10 10 4 "$ASSETS/matter/electrons" \
  "0|fill-circle --cx 5 --cy 5 --r 3 --color #eaf3ff" \
  "0|fill-circle --cx 5 --cy 5 --r 1 --color #ffffff" \
  "1|fill-circle --cx 5 --cy 5 --r 4 --color #eaf3ff" \
  "1|fill-circle --cx 5 --cy 5 --r 2 --color #ffffff" \
  "2|fill-circle --cx 5 --cy 5 --r 3 --color #c9e4ff" \
  "2|fill-circle --cx 5 --cy 5 --r 1 --color #ffffff" \
  "3|fill-circle --cx 5 --cy 5 --r 2 --color #eaf3ff" \
  "3|fill-circle --cx 5 --cy 5 --r 1 --color #8fb9ff"

# tower fire pulses (4 frames) — simple muzzle glow
draw_sheet fire_energy 16 16 4 "$ASSETS/towers/emitter/fire" \
  "0|fill-circle --cx 8 --cy 8 --r 3 --color #4aa6ff" \
  "1|fill-circle --cx 8 --cy 8 --r 5 --color #8fb9ff" \
  "1|fill-circle --cx 8 --cy 8 --r 2 --color #eaf3ff" \
  "2|fill-circle --cx 8 --cy 8 --r 6 --color #4aa6ffaa" \
  "3|fill-circle --cx 8 --cy 8 --r 2 --color #4aa6ff"

draw_sheet fire_kinetic 16 16 4 "$ASSETS/towers/cleaver/fire" \
  "0|fill-circle --cx 8 --cy 8 --r 3 --color #ff8646" \
  "1|fill-circle --cx 8 --cy 8 --r 5 --color #ffaa70" \
  "2|fill-circle --cx 8 --cy 8 --r 6 --color #ffcf4a" \
  "3|fill-circle --cx 8 --cy 8 --r 2 --color #ff8646"

draw_sheet fire_nuclear 16 16 4 "$ASSETS/towers/reactor/fire" \
  "0|fill-circle --cx 8 --cy 8 --r 3 --color #ff5470" \
  "1|fill-circle --cx 8 --cy 8 --r 5 --color #ff8646" \
  "1|fill-circle --cx 8 --cy 8 --r 2 --color #ffcf4a" \
  "2|fill-circle --cx 8 --cy 8 --r 7 --color #ff5470aa" \
  "3|fill-circle --cx 8 --cy 8 --r 2 --color #ff5470"

# boss wobble
draw_sheet boss 48 48 4 "$ASSETS/matter/boss" \
  "0|fill-circle --cx 24 --cy 24 --r 18 --color #a45cff" \
  "0|fill-circle --cx 24 --cy 24 --r 12 --color #6b2eb8" \
  "0|stroke-circle --cx 24 --cy 24 --r 18 --color #eaf3ff" \
  "1|fill-circle --cx 24 --cy 24 --r 20 --color #a45cff" \
  "1|fill-circle --cx 24 --cy 24 --r 13 --color #6b2eb8" \
  "1|stroke-circle --cx 24 --cy 24 --r 20 --color #c7e14a" \
  "1|fill-circle --cx 28 --cy 28 --r 3 --color #ff5470" \
  "2|fill-circle --cx 24 --cy 24 --r 19 --color #b46cff" \
  "2|fill-circle --cx 24 --cy 24 --r 11 --color #6b2eb8" \
  "2|stroke-circle --cx 24 --cy 24 --r 19 --color #eaf3ff" \
  "2|fill-circle --cx 18 --cy 20 --r 3 --color #ffcf4a" \
  "3|fill-circle --cx 24 --cy 24 --r 17 --color #a45cff" \
  "3|fill-circle --cx 24 --cy 24 --r 12 --color #6b2eb8" \
  "3|stroke-circle --cx 24 --cy 24 --r 17 --color #ff5470"

echo "Sprites done."

########################################
# PARTICLE SYSTEMS
########################################
make_particle() {
  local name="$1"
  local outdir="$ASSETS/fx/$name"
  mkdir -p "$outdir" "$WORKDIR/fx/$name"
  local cfg="$WORKDIR/fx/${name}.config.json"
  cat > "$cfg" <<EOF
{
  "width": 64,
  "height": 64,
  "duration_ms": 600,
  "fps": 30,
  "actions": "$WORKDIR/fx/${name}.actions.json",
  "preview": "$WORKDIR/fx/${name}.gif",
  "system": "$outdir/system.json"
}
EOF
  particle-2d --config "$cfg" init
  shift
  while (($#)); do
    # shellcheck disable=SC2086
    particle-2d --config "$cfg" $1
    shift
  done
  particle-2d --config "$cfg" render
  echo "particle $name"
}

make_particle strip_spark \
  "add-emitter --name main --shape disc --x 32 --y 32 --radius 2 --burst 18 --lifetime 280 --lifetime-spread 60 --speed 55 --speed-spread 25 --dir-x 0 --dir-y 1 --cone-angle 360" \
  "set-forces --emitter main --radial 40 --drag 2.5" \
  "set-particle --emitter main --size-curve ease-out --size-from 1.4 --size-to 0.1 --opacity-curve ease-out --opacity-from 1 --opacity-to 0 --color-gradient #eaf3ff@0,#4aa6ff@0.4,#8fb9ff@1"

make_particle bond_snap \
  "add-emitter --name main --shape disc --x 32 --y 32 --radius 3 --burst 22 --lifetime 350 --lifetime-spread 80 --speed 70 --speed-spread 30 --dir-x 0 --dir-y 1 --cone-angle 360" \
  "set-forces --emitter main --radial 50 --drag 2 --gravity -20" \
  "set-particle --emitter main --size-curve linear --size-from 1.6 --size-to 0.2 --opacity-curve ease-out --opacity-from 1 --opacity-to 0 --color-gradient #93a6ba@0,#c4cbd6@0.3,#eaf3ff@1"

make_particle split_flash \
  "add-emitter --name main --shape disc --x 32 --y 32 --radius 4 --burst 28 --lifetime 400 --lifetime-spread 100 --speed 80 --speed-spread 35 --dir-x 0 --dir-y 1 --cone-angle 360" \
  "set-forces --emitter main --radial 70 --drag 1.8 --turbulence 0.4,0.05" \
  "set-particle --emitter main --size-curve ease-out --size-from 2 --size-to 0.15 --opacity-curve ease-out --opacity-from 1 --opacity-to 0 --color-gradient #c7e14a@0,#ffcf4a@0.3,#ff5470@0.7,#a45cff@1"

make_particle neutralize \
  "add-emitter --name main --shape disc --x 32 --y 32 --radius 2 --burst 24 --lifetime 500 --lifetime-spread 80 --speed 40 --speed-spread 20 --dir-x 0 --dir-y 1 --cone-angle 360" \
  "set-forces --emitter main --radial 25 --drag 1.5" \
  "set-particle --emitter main --size-curve ease-out --size-from 1.8 --size-to 0.3 --opacity-curve ease-out --opacity-from 1 --opacity-to 0 --color-gradient #ffcf4a@0,#46d6e6@0.5,#eaf3ff@1"

make_particle reveal_pulse \
  "add-emitter --name main --shape disc --x 32 --y 32 --radius 6 --burst 14 --lifetime 350 --lifetime-spread 40 --speed 30 --speed-spread 10 --dir-x 0 --dir-y 1 --cone-angle 360" \
  "set-forces --emitter main --radial 20 --drag 2" \
  "set-particle --emitter main --size-curve ease-out --size-from 1.2 --size-to 0.4 --opacity-curve ease-out --opacity-from 0.9 --opacity-to 0 --color-gradient #e267c8@0,#ffcf4a@0.5,#eaf3ff@1"

make_particle muzzle \
  "add-emitter --name main --shape disc --x 32 --y 32 --radius 1 --burst 10 --lifetime 180 --lifetime-spread 40 --speed 35 --speed-spread 15 --dir-x 1 --dir-y 0 --cone-angle 50" \
  "set-forces --emitter main --drag 3" \
  "set-particle --emitter main --size-curve ease-out --size-from 1.0 --size-to 0.1 --opacity-curve linear --opacity-from 1 --opacity-to 0 --color-gradient #eaf3ff@0,#4aa6ff@1"

echo "Particles done."

########################################
# AUDIO — sfx-synth
########################################
make_sfx() {
  local name="$1"
  local out="$ASSETS/audio/${name}.wav"
  local cfg="$WORKDIR/sfx_${name}.config.json"
  cat > "$cfg" <<EOF
{
  "sample_rate": 44100,
  "channels": 1,
  "max_duration_ms": 2000,
  "seed": 42,
  "actions": "$WORKDIR/sfx_${name}.actions.json",
  "preview": "$WORKDIR/sfx_${name}.png",
  "wav": "$out"
}
EOF
  sfx-synth --config "$cfg" init
  shift
  while (($#)); do
    # shellcheck disable=SC2086
    sfx-synth --config "$cfg" $1
    shift
  done
  sfx-synth --config "$cfg" render
  echo "sfx $name"
}

make_sfx shot \
  "add-voice --name a --wave square --freq 880 --dur 80 --gain -8" \
  "set-envelope --voice a --attack 5 --decay 40 --sustain 0.1 --release 30" \
  "set-pitch --voice a --slide-to 440 --over 70" \
  "add-voice --name b --wave noise --dur 40 --gain -18 --start 0" \
  "set-envelope --voice b --attack 1 --decay 30 --sustain 0 --release 10"

make_sfx bond_snap \
  "add-voice --name a --wave saw --freq 320 --dur 120 --gain -10" \
  "set-envelope --voice a --attack 2 --decay 60 --sustain 0.05 --release 40" \
  "set-pitch --voice a --slide-to 120 --over 100" \
  "add-voice --name b --wave noise --dur 60 --gain -14" \
  "set-envelope --voice b --attack 1 --decay 50 --sustain 0 --release 10" \
  "add-filter --voice a --kind lowpass --cutoff 2000"

make_sfx nuclear \
  "add-voice --name a --wave saw --freq 90 --dur 280 --gain -6" \
  "set-envelope --voice a --attack 10 --decay 100 --sustain 0.2 --release 120" \
  "set-pitch --voice a --slide-to 40 --over 250" \
  "add-voice --name b --wave noise --dur 200 --gain -12" \
  "set-envelope --voice b --attack 5 --decay 120 --sustain 0.1 --release 80" \
  "add-distortion --voice a --drive 0.4" \
  "add-reverb --bus master --mix 0.25 --size 0.4"

make_sfx neutralize \
  "add-voice --name a --wave sine --freq 523 --dur 180 --gain -8" \
  "set-envelope --voice a --attack 5 --decay 40 --sustain 0.4 --release 80" \
  "add-voice --name b --wave sine --freq 784 --dur 200 --gain -10 --start 40" \
  "set-envelope --voice b --attack 5 --decay 50 --sustain 0.3 --release 100" \
  "add-voice --name c --wave sine --freq 1046 --dur 220 --gain -12 --start 80" \
  "set-envelope --voice c --attack 5 --decay 60 --sustain 0.2 --release 100"

make_sfx build \
  "add-voice --name a --wave triangle --freq 220 --dur 100 --gain -10" \
  "set-envelope --voice a --attack 5 --decay 40 --sustain 0.3 --release 40" \
  "add-voice --name b --wave triangle --freq 330 --dur 120 --gain -12 --start 30" \
  "set-envelope --voice b --attack 5 --decay 50 --sustain 0.2 --release 50"

make_sfx leak \
  "add-voice --name a --wave saw --freq 180 --dur 400 --gain -6" \
  "set-envelope --voice a --attack 20 --decay 80 --sustain 0.5 --release 150" \
  "set-pitch --voice a --slide-to 90 --over 350" \
  "add-voice --name b --wave noise --dur 350 --gain -14" \
  "set-envelope --voice b --attack 10 --decay 100 --sustain 0.3 --release 100" \
  "add-vibrato --voice a --rate 12 --depth 40"

# fix leak noise wave
# recreate leak properly if previous failed
true

make_sfx reveal \
  "add-voice --name a --wave sine --freq 660 --dur 100 --gain -10" \
  "set-envelope --voice a --attack 2 --decay 40 --sustain 0.2 --release 40" \
  "set-pitch --voice a --slide-to 990 --over 80" \
  "add-voice --name b --wave triangle --freq 990 --dur 80 --gain -14 --start 40" \
  "set-envelope --voice b --attack 2 --decay 50 --sustain 0 --release 20"

# Fix leak if broken - rewrite without invalid wave
if [[ ! -f "$ASSETS/audio/leak.wav" ]]; then
  cfg="$WORKDIR/sfx_leak2.config.json"
  cat > "$cfg" <<EOF
{
  "sample_rate": 44100,
  "channels": 1,
  "max_duration_ms": 2000,
  "seed": 7,
  "actions": "$WORKDIR/sfx_leak2.actions.json",
  "preview": "$WORKDIR/sfx_leak2.png",
  "wav": "$ASSETS/audio/leak.wav"
}
EOF
  sfx-synth --config "$cfg" init
  sfx-synth --config "$cfg" add-voice --name a --wave saw --freq 180 --dur 400 --gain -6
  sfx-synth --config "$cfg" set-envelope --voice a --attack 20 --decay 80 --sustain 0.5 --release 150
  sfx-synth --config "$cfg" set-pitch --voice a --slide-to 90 --over 350
  sfx-synth --config "$cfg" add-voice --name b --wave noise --dur 350 --gain -14
  sfx-synth --config "$cfg" set-envelope --voice b --attack 10 --decay 100 --sustain 0.3 --release 100
  sfx-synth --config "$cfg" add-vibrato --voice a --rate 12 --depth 40
  sfx-synth --config "$cfg" render
fi

# Richer neutralize/nuclear with sfx-sample if pack available
cfg_sample_base="$WORKDIR/sample_base.config.json"
cat > "$cfg_sample_base" <<EOF
{
  "sample_rate": 44100,
  "channels": 1,
  "max_duration_ms": 2500,
  "seed": 11,
  "actions": "$WORKDIR/sample_list.actions.json",
  "preview": "$WORKDIR/sample_list.png",
  "wav": "$WORKDIR/sample_list.wav",
  "pack": "default"
}
EOF
# find pack name
if sfx-sample --config "$cfg_sample_base" init 2>/dev/null; then
  sfx-sample --config "$cfg_sample_base" list-samples 2>&1 | head -40 || true
fi

########################################
# MUSIC
########################################
mcfg="$WORKDIR/music.config.json"
cat > "$mcfg" <<EOF
{
  "sample_rate": 44100,
  "channels": 2,
  "max_duration_ms": 32000,
  "seed": 99,
  "actions": "$WORKDIR/music.actions.json",
  "preview": "$WORKDIR/music.png",
  "wav": "$ASSETS/audio/music.wav",
  "midi": "$ASSETS/audio/music.mid",
  "bank": "default"
}
EOF
music --config "$mcfg" init
music --config "$mcfg" set-tempo --bpm 92
music --config "$mcfg" set-time-signature --num 4 --den 4
music --config "$mcfg" define-track --name bass --instrument saw
music --config "$mcfg" define-track --name pad --instrument triangle
music --config "$mcfg" define-track --name pulse --instrument square
music --config "$mcfg" set-track-fx --track bass --gain -10 --reverb 0.15
music --config "$mcfg" set-track-fx --track pad --gain -14 --reverb 0.35
music --config "$mcfg" set-track-fx --track pulse --gain -16 --reverb 0.1 --pan 0.2

# 8-bar loop feel: 32 beats
for bar in 0 1 2 3 4 5 6 7; do
  base=$((bar * 4))
  music --config "$mcfg" add-note --track bass --pitch C2 --t $base --dur 1.5 --velocity 90
  music --config "$mcfg" add-note --track bass --pitch G2 --t $((base + 2)) --dur 1.5 --velocity 80
  music --config "$mcfg" add-note --track pad --pitch C3 --t $base --dur 3.8 --velocity 60
  music --config "$mcfg" add-note --track pad --pitch Eb3 --t $base --dur 3.8 --velocity 50
  music --config "$mcfg" add-note --track pad --pitch G3 --t $base --dur 3.8 --velocity 50
  music --config "$mcfg" add-note --track pulse --pitch C4 --t $((base + 1)) --dur 0.25 --velocity 70
  music --config "$mcfg" add-note --track pulse --pitch G4 --t $((base + 3)) --dur 0.25 --velocity 65
done
# darker second half variation on last 4 bars already in loop
music --config "$mcfg" add-note --track bass --pitch Ab1 --t 16 --dur 2 --velocity 95
music --config "$mcfg" add-note --track bass --pitch Bb1 --t 24 --dur 2 --velocity 95
music --config "$mcfg" render

echo "=== Asset gen complete ==="
find "$ASSETS" -type f | sort | wc -l
find "$ASSETS" -type f | sort
