#!/bin/bash

# Configuration
SLEEP_INTERVAL=30
BRANCH="main"
REMOTE="origin"

# Get the directory of the script and find the repository root
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" >/dev/null 2>&1 && pwd )"
REPO_ROOT="$(dirname "$SCRIPT_DIR")"

cd "$REPO_ROOT" || { echo "Failed to change directory to $REPO_ROOT"; exit 1; }

echo "=== Git Auto-Sync Daemon Started ==="
echo "Watching repository: $REPO_ROOT"
echo "Target branch: $BRANCH"
echo "Interval: ${SLEEP_INTERVAL}s"

while true; do
  # Check if there are changes in git
  CHANGES=$(git status --porcelain)
  
  if [ -n "$CHANGES" ]; then
    echo "--- Change detected at $(date '+%Y-%m-%d %H:%M:%S') ---"
    echo "Staging files..."
    git add .
    
    COMMIT_MSG="auto-sync: $(date '+%Y-%m-%d %H:%M:%S')"
    echo "Committing: $COMMIT_MSG"
    git commit -m "$COMMIT_MSG"
    
    echo "Pulling latest changes from remote (rebase)..."
    if git pull --rebase "$REMOTE" "$BRANCH"; then
      echo "Pushing changes to remote..."
      if git push "$REMOTE" "$BRANCH"; then
        echo "Auto-sync successful."
      else
        echo "Error: Failed to push to remote."
      fi
    else
      echo "Error: Failed to pull/rebase from remote."
    fi
  fi
  
  sleep "$SLEEP_INTERVAL"
done
