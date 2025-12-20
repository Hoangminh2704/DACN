#!/bin/bash

# =============================================================================
# Script: Remove all .md files from Git (except README.md)
# =============================================================================

echo "🗑️  Removing all .md files from Git tracking (except README.md)..."
echo ""

# Change to project root
cd "$(dirname "$0")"

# Get all tracked .md files except README.md
MD_FILES=$(git ls-files "*.md" | grep -v "README.md")

if [ -z "$MD_FILES" ]; then
    echo "✅ No .md files to remove (except README.md)"
    exit 0
fi

echo "📋 Files to be removed from Git:"
echo "$MD_FILES" | sed 's/^/  - /'
echo ""

# Count files
FILE_COUNT=$(echo "$MD_FILES" | wc -l | tr -d ' ')
echo "📊 Total: $FILE_COUNT files"
echo ""

# Confirm
read -p "❓ Do you want to remove these files from Git? (y/N): " -n 1 -r
echo ""

if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "❌ Operation cancelled"
    exit 0
fi

echo ""
echo "🔄 Removing files from Git index..."

# Remove files from Git but keep them locally
echo "$MD_FILES" | while read -r file; do
    git rm --cached "$file" 2>/dev/null && echo "  ✅ Removed: $file"
done

echo ""
echo "✅ Done! Files removed from Git tracking but kept locally."
echo ""
echo "📝 Next steps:"
echo "  1. Commit the changes:"
echo "     git commit -m 'chore: ignore all .md files except README.md'"
echo ""
echo "  2. Push to remote:"
echo "     git push"
echo ""
echo "ℹ️  Note: Files are still in your local directory, just not tracked by Git anymore."
