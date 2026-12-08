#!/bin/sh
# Auth header for the Stripe MCP server (see .mcp.json), read by Claude Code.
#
# Sends a Stripe agent API key from a private file outside the repo, so the
# key is never committed. Without the file it sends no header and Claude Code
# falls back to signing in with Stripe (OAuth).
#
# To set it up, copy your agent key, then in a terminal:
#   mkdir -p ~/.config/stripe && pbpaste > ~/.config/stripe/agent-key && chmod 600 ~/.config/stripe/agent-key

key_file="${STRIPE_AGENT_KEY_FILE:-$HOME/.config/stripe/agent-key}"

if [ -s "$key_file" ]; then
  key=$(tr -d '[:space:]' < "$key_file")
  printf '{"Authorization": "Bearer %s"}\n' "$key"
else
  echo '{}'
fi
