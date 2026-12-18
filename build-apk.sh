#!/usr/bin/env bash
set -euo pipefail

BASE_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
SDK_DIR="${ANDROID_HOME:-$HOME/.local/opt/android-sdk}"
BUILD_TOOLS="$(ls -d "$SDK_DIR/build-tools"/* | sort -V | tail -n 1)"
PLATFORM="$(ls -d "$SDK_DIR/platforms"/android-* | sort -V | tail -n 1)"
ANDROID_JAR="$PLATFORM/android.jar"

KEY_DIR="$HOME/.config/mente-agil"
KEYSTORE="$KEY_DIR/keystore.jks"
KEY_ALIAS="menteagil"
KEY_PASS_FILE="$KEY_DIR/keystore.pass"

mkdir -p "$KEY_DIR" "$BASE_DIR/build" "$BASE_DIR/dist"
chmod 700 "$KEY_DIR"

if [ ! -f "$KEY_PASS_FILE" ]; then
    python3 -c 'import secrets; print(secrets.token_urlsafe(24))' > "$KEY_PASS_FILE"
    chmod 600 "$KEY_PASS_FILE"
fi
KEY_PASS="$(tr -d '\r\n' < "$KEY_PASS_FILE")"

if [ ! -f "$KEYSTORE" ]; then
    keytool -genkeypair -v \
        -keystore "$KEYSTORE" \
        -alias "$KEY_ALIAS" \
        -keyalg RSA -keysize 2048 -validity 10000 \
        -storepass "$KEY_PASS" -keypass "$KEY_PASS" \
        -dname "CN=Mente Agil, OU=Guero, O=Guero, L=AR, S=AR, C=AR"
    chmod 600 "$KEYSTORE"
fi

BUILD="$BASE_DIR/build"
rm -rf "$BUILD/gen" "$BUILD/obj" "$BUILD/dex" "$BUILD/res-flat" "$BUILD/assets_root"
mkdir -p "$BUILD/gen" "$BUILD/obj" "$BUILD/dex" "$BUILD/res-flat" "$BUILD/assets_root/www"

cp -a "$BASE_DIR/www/." "$BUILD/assets_root/www/"

"$BUILD_TOOLS/aapt2" compile --dir "$BASE_DIR/android/res" -o "$BUILD/res-flat"

"$BUILD_TOOLS/aapt2" link \
    -o "$BUILD/unaligned.apk" \
    -I "$ANDROID_JAR" \
    --manifest "$BASE_DIR/android/AndroidManifest.xml" \
    --java "$BUILD/gen" \
    -A "$BUILD/assets_root" \
    "$BUILD/res-flat"/*.flat

JAVA_SRCS=()
while IFS= read -r -d '' f; do
    JAVA_SRCS+=("$f")
done < <(find "$BASE_DIR/android/src" "$BUILD/gen" -name '*.java' -print0)

javac --release 11 -classpath "$ANDROID_JAR" -d "$BUILD/obj" "${JAVA_SRCS[@]}"

"$BUILD_TOOLS/d8" --lib "$ANDROID_JAR" --min-api 26 --output "$BUILD/dex" \
    $(find "$BUILD/obj" -name '*.class')

# Empaquetar classes.dex dentro del APK
python3 - "$BUILD/unaligned.apk" "$BUILD/dex/classes.dex" <<'PYEOF'
import sys, zipfile
apk, dex = sys.argv[1], sys.argv[2]
with zipfile.ZipFile(apk, "a", compression=zipfile.ZIP_DEFLATED) as zf:
    zf.write(dex, "classes.dex")
PYEOF

rm -f "$BUILD/aligned.apk"
"$BUILD_TOOLS/zipalign" -f 4 "$BUILD/unaligned.apk" "$BUILD/aligned.apk"

OUT_APK="$BASE_DIR/dist/SalaEsmeralda.apk"
"$BUILD_TOOLS/apksigner" sign \
    --ks "$KEYSTORE" \
    --ks-key-alias "$KEY_ALIAS" \
    --ks-pass "pass:$KEY_PASS" \
    --key-pass "pass:$KEY_PASS" \
    --out "$OUT_APK" \
    "$BUILD/aligned.apk"

"$BUILD_TOOLS/apksigner" verify --verbose "$OUT_APK" >/dev/null
cp -f "$OUT_APK" "$BASE_DIR/dist/MenteAgil.apk"
cp -f "$OUT_APK" "$HOME/Descargas/SalaEsmeralda.apk"
cp -f "$OUT_APK" "$HOME/Descargas/MenteAgil.apk"
echo "APK firmado listo:"
ls -lh "$OUT_APK" "$HOME/Descargas/SalaEsmeralda.apk"
