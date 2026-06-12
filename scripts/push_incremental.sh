#!/bin/bash

REPO_PATH="/home/vistripa/Documents/product-development/final-product"
REMOTE="indrajala"
BRANCH="main"
STEP=100

echo "Loading commits..."
COMMITS=($(git -C "$REPO_PATH" rev-list --reverse HEAD))
TOTAL=${#COMMITS[@]}
echo "Total commits found: $TOTAL"

if [ $TOTAL -eq 0 ]; then
  echo "No commits found to push."
  exit 1
fi

# Push in chunks
for ((i=STEP-1; i<TOTAL; i+=STEP)); do
  HASH=${COMMITS[$i]}
  NUM=$((i+1))
  echo "============================================="
  echo "Pushing batch up to commit #$NUM ($HASH)..."
  echo "============================================="
  
  if [ $i -lt $STEP ]; then
    # First batch needs --force because we are rewriting the remote main history
    git -C "$REPO_PATH" push "$REMOTE" "$HASH:refs/heads/$BRANCH" --force
  else
    git -C "$REPO_PATH" push "$REMOTE" "$HASH:refs/heads/$BRANCH"
  fi
  
  if [ $? -ne 0 ]; then
    echo "Failed at commit #$NUM ($HASH)"
    exit 1
  fi
done

# Push the final remaining commits
echo "============================================="
echo "Pushing final remaining commits to HEAD..."
echo "============================================="
git -C "$REPO_PATH" push "$REMOTE" "HEAD:refs/heads/$BRANCH"

echo "Incremental push completed successfully!"
