#!/bin/bash

REPO_PATH="/home/vistripa/Documents/product-development/final-product"
REMOTE="indrajala"
BRANCH="main"

echo "Loading commits..."
COMMITS=($(git -C "$REPO_PATH" rev-list --reverse HEAD))
TOTAL=${#COMMITS[@]}
echo "Total commits found: $TOTAL"

if [ $TOTAL -eq 0 ]; then
  echo "No commits found to push."
  exit 1
fi

# We will push the first 5 commits one by one because they contain the bulk file imports
echo "Pushing the first 5 bulk commits one-by-one..."

# Commit #1
HASH_1=${COMMITS[0]}
echo "Pushing commit #1 ($HASH_1)..."
git -C "$REPO_PATH" push "$REMOTE" "$HASH_1:refs/heads/$BRANCH" --force
if [ $? -ne 0 ]; then echo "Failed at commit #1"; exit 1; fi

# Commits #2 to #5
for ((i=1; i<5; i++)); do
  HASH=${COMMITS[$i]}
  NUM=$((i+1))
  echo "Pushing commit #$NUM ($HASH)..."
  git -C "$REPO_PATH" push "$REMOTE" "$HASH:refs/heads/$BRANCH"
  if [ $? -ne 0 ]; then echo "Failed at commit #$NUM"; exit 1; fi
done

# Push the rest in steps of 100 commits
STEP=100
for ((i=100; i<TOTAL; i+=STEP)); do
  HASH=${COMMITS[$i]}
  NUM=$((i+1))
  echo "Pushing batch up to commit #$NUM ($HASH)..."
  git -C "$REPO_PATH" push "$REMOTE" "$HASH:refs/heads/$BRANCH"
  if [ $? -ne 0 ]; then echo "Failed at batch #$NUM"; exit 1; fi
done

# Push final HEAD
echo "Pushing final commits up to HEAD..."
git -C "$REPO_PATH" push "$REMOTE" "HEAD:refs/heads/$BRANCH"
if [ $? -ne 0 ]; then echo "Failed at final HEAD push"; exit 1; fi

echo "Fine-grained incremental push completed successfully!"
