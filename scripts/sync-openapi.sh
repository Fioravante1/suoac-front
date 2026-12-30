#!/usr/bin/env bash
# Atualiza a copia do contrato da API e gera os tipos de novo.
#
#   yarn api:sync                                     # contrato da develop do suoac-back
#   yarn api:sync ../suoac-back/docs/openapi.json     # contrato ainda nao publicado, da copia local
#
# Com `--drift`, so compara com a develop e avisa, sem gravar e sem falhar: a API pode ter mudado por um PR que
# nada tem a ver com o deste repositorio.
set -euo pipefail

readonly SOURCE_URL="https://raw.githubusercontent.com/Fioravante1/suoac-back/develop/docs/openapi.json"

cd "$(dirname "$0")/.."

readonly CONTRACT="src/shared/api/contract/openapi.json"

download() {
  curl --fail --silent --show-error --location --max-time 20 --retry 2 "$SOURCE_URL" --output "$1"
}

incoming="$(mktemp)"
trap 'rm -f "$incoming"' EXIT

if [[ "${1:-}" == "--drift" ]]; then
  if ! download "$incoming"; then
    echo "::notice title=Contrato da API::Nao foi possivel ler o contrato da develop do suoac-back; comparacao pulada."
    exit 0
  fi

  if cmp --silent "$incoming" "$CONTRACT"; then
    echo "A copia do contrato esta igual a da develop do suoac-back."
    exit 0
  fi

  echo "::warning file=$CONTRACT,title=Contrato da API::A copia difere da develop do suoac-back. Rode \`yarn api:sync\` quando for usar o que mudou."
  exit 0
fi

if [[ -n "${1:-}" ]]; then
  cp "$1" "$incoming"
else
  download "$incoming"
fi

# Pagina de erro ou arquivo pela metade nao pode substituir o contrato.
node -e 'const d = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8")); if (!d.openapi || !d.paths) throw new Error("O arquivo nao e um contrato OpenAPI.");' "$incoming"

cat "$incoming" >"$CONTRACT"
yarn --silent api:types
