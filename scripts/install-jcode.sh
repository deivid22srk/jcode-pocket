#!/usr/bin/env sh
# PocketCode fork do jcode — instalador rápido (Linux x86_64/arm64 + Termux).
#
# Uso:
#   curl -fsSL https://raw.githubusercontent.com/deivid22srk/jcode-pocket/main/scripts/install-jcode.sh | sh
#   JCODE_PASSWORD='uma-senha-forte' jcode serve --port 7643
#
# Termux: baixa a build glibc via proot (instruções impressas) ou compila do
# fonte se houver cargo. Railway: use o Dockerfile.pocketcode (ver README).
set -eu

REPO="${JCODE_POCKET_REPO:-deivid22srk/jcode-pocket}"
BIN_DIR="${JCODE_INSTALL_DIR:-$HOME/.local/bin}"
ARCH_RAW="$(uname -m)"
case "$ARCH_RAW" in
  x86_64|amd64) ARCH=x86_64 ;;
  aarch64|arm64) ARCH=aarch64 ;;
  *) echo "Arquitetura não suportada: $ARCH_RAW (use um host x86_64/arm64 Linux)" >&2; exit 1 ;;
esac

is_termux() {
  # NOTE: do NOT test for /data/data/com.termux existence — inside
  # proot-distro that path is still visible (bind-mounted), which would
  # falsely flag a working Ubuntu session as Termux. Native Termux always
  # sets TERMUX_VERSION and PREFIX, and reports uname -o = Android.
  [ -n "${TERMUX_VERSION:-}" ] && return 0
  [ "${PREFIX:-}" = "/data/data/com.termux/files/usr" ] && return 0
  [ "$(uname -o 2>/dev/null || true)" = "Android" ] && return 0
  return 1
}

print_termux_help() {
  cat <<'EOF'
Parece Termux. O binário Linux (glibc) não roda direto no Termux; duas
saídas reais:

1) Via proot (recomendado, rápido):
     pkg install -y proot-distro
     proot-distro install ubuntu
     proot-distro login ubuntu -- bash -c "curl -fsSL https://raw.githubusercontent.com/deivid22srk/jcode-pocket/main/scripts/install-jcode.sh | sh"
   Depois, na sessão proot:  JCODE_PASSWORD='sua-senha' jcode serve --port 7643

2) Compilando no próprio Termux (lento, 15-40 min):
     pkg install -y git rust
     curl -fsSL https://raw.githubusercontent.com/deivid22srk/jcode-pocket/main/scripts/install-jcode.sh | sh -s -- --source
EOF
}

build_from_source() {
  command -v cargo >/dev/null 2>&1 || { echo "cargo não encontrado. Instale Rust: https://rustup.rs" >&2; exit 1; }
  TMP="$(mktemp -d)"
  echo "Clonando (sparse: só a pasta jcode/)..."
  git clone --depth 1 --filter=blob:none --sparse "https://github.com/$REPO.git" "$TMP/repo"
  git -C "$TMP/repo" sparse-checkout set jcode
  echo "Compilando (pode levar vários minutos)..."
  (cd "$TMP/repo/jcode" && cargo build --release --bin jcode)
  mkdir -p "$BIN_DIR"
  cp "$TMP/repo/jcode/target/release/jcode" "$BIN_DIR/jcode"
  chmod +x "$BIN_DIR/jcode"
  rm -rf "$TMP"
}

if [ "${1:-}" = "--source" ]; then
  build_from_source
else
  if is_termux; then
    print_termux_help
    exit 2
  fi
  ASSET="jcode-linux-$ARCH.tar.gz"
  URL="https://github.com/$REPO/releases/latest/download/$ASSET"
  TMP="$(mktemp -d)"
  echo "Baixando $ASSET..."
  if curl -fsSL "$URL" -o "$TMP/jcode.tar.gz"; then
    tar -xzf "$TMP/jcode.tar.gz" -C "$TMP"
    mkdir -p "$BIN_DIR"
    cp "$TMP/jcode" "$BIN_DIR/jcode"
    chmod +x "$BIN_DIR/jcode"
    rm -rf "$TMP"
  else
    echo "Release pré-compilado ainda não disponível para $ARCH — compilando do fonte..."
    rm -rf "$TMP"
    build_from_source
  fi
fi

# shellcheck disable=SC2039
case ":$PATH:" in
  *":$BIN_DIR:"*) ;;
  *) echo "" ; echo "Adicione ao PATH:  export PATH=\"$BIN_DIR:\$PATH\"" ;;
esac

cat <<EOF

Pronto. Para rodar (com senha de pareamento — recomendo uma longa):

  export JCODE_PASSWORD='uma-senha-forte'
  jcode serve --port 7643

No PocketCode: Parear -> host = IP/hostname desta máquina (ou o domínio
do Railway/Tailscale) -> porta 7643 (443 no Railway) -> código =
o valor da JCODE_PASSWORD.
EOF
