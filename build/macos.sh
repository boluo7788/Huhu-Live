#!/bin/bash
# Run from any directory. Only the public, pinned Huhu release is bundled.
set -euo pipefail
cd "$(dirname "$0")/.."
if [[ $(uname -s) != Darwin ]]; then
  echo '请在 Mac 上运行。 Run this script on a Mac.' >&2
  exit 1
fi
for tool in xcrun node python3.12 cargo rustup codesign hdiutil; do
  if ! command -v "$tool" >/dev/null; then
    echo "缺少工具 / Missing tool: $tool" >&2
    exit 1
  fi
done
xcrun --find lipo >/dev/null
export MACOSX_DEPLOYMENT_TARGET=13.0
RUNNER_TEMP="$(mktemp -d)"
export RUNNER_TEMP
echo "临时目录 / Build directory: $RUNNER_TEMP"
archive=Huhu-Live-0.1.1-Windows-x64.zip
if [[ -f "release/$archive" ]]; then
  cp "release/$archive" "$RUNNER_TEMP/$archive"
else
  curl --fail --location --retry 3 --proto '=https' --proto-redir '=https' \
    "https://github.com/boluo7788/Huhu-Live/releases/download/v0.1.1/$archive" -o "$RUNNER_TEMP/$archive"
fi
rustup target add aarch64-apple-darwin x86_64-apple-darwin
python3.12 -m venv "$RUNNER_TEMP/build"
source "$RUNNER_TEMP/build/bin/activate"
python -m pip install Pillow
python build/macos.py prepare
node tools/test_playback.cjs
node tools/test_planner.cjs
# Serialize targets because Tauri generates a shared capabilities file.
for target in aarch64-apple-darwin x86_64-apple-darwin; do
  cargo build --manifest-path native/Cargo.toml --locked --release --target "$target"
done
export HUHU_TEST_PET="$RUNNER_TEMP/mac-staging/Resources/pets/huhu"
cargo test --manifest-path native/Cargo.toml --locked --release --target "$(rustc -vV | awk '/host:/ {print $2}')"
python build/macos.py package
echo "完成 / Ready: $PWD/release"
