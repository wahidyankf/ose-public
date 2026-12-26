# Brewfile — Homebrew dependencies for open-sharia-enterprise
# Run: brew bundle
# Note: This covers Homebrew-installable tools only.
# Tools managed by other installers (mise, SDKMAN, asdf, pyenv)
# follow their repository-specific setup instructions.

brew "go"
brew "jq"
brew "pyenv"
brew "asdf"
brew "clojure/tools/clojure"

# Formatter pins: repo-config.yml sets each version, and each line records it as formatter-pin.
# scripts/check-formatter-versions.mjs fails when a recorded version differs or is missing.
brew "rustup" # formatter-pin: rustfmt 1.10.0 (rustfmt is a rustup component)
brew "clang-format" # formatter-pin: clang-format 21.1.8
cask "flutter"
