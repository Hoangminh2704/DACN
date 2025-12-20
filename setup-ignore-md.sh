#!/bin/bash

# =============================================================================
# Quick Setup: Ignore all .md files except README.md
# =============================================================================

echo "🚀 Quick Setup: Ignore .md files in Git"
echo "========================================="
echo ""

cd "$(dirname "$0")"

# Step 1: Check .gitignore
echo "📋 Step 1: Checking .gitignore files..."
if grep -q "^\*\.md" .gitignore 2>/dev/null && grep -q "^!README\.md" .gitignore 2>/dev/null; then
    echo "  ✅ Root .gitignore already configured"
else
    echo "  ⚠️  Root .gitignore needs update"
fi

if grep -q "^\*\.md" backend/.gitignore 2>/dev/null; then
    echo "  ✅ Backend .gitignore already configured"
else
    echo "  ⚠️  Backend .gitignore needs update"
fi

if grep -q "^\*\.md" DACN/.gitignore 2>/dev/null; then
    echo "  ✅ Frontend .gitignore already configured"
else
    echo "  ⚠️  Frontend .gitignore needs update"
fi

echo ""

# Step 2: Check tracked .md files
MD_COUNT=$(git ls-files "*.md" | grep -v "README.md" | wc -l | tr -d ' ')
echo "📊 Step 2: Checking tracked .md files..."
echo "  Found: $MD_COUNT .md files (excluding README.md)"
echo ""

if [ "$MD_COUNT" -eq 0 ]; then
    echo "✅ All done! No .md files to remove."
    exit 0
fi

# Step 3: Offer to remove
echo "🗑️  Step 3: Remove .md files from Git tracking?"
echo ""
echo "Files will be:"
echo "  ✅ KEPT in your local directory"
echo "  ❌ REMOVED from Git tracking"
echo "  ❌ DELETED from GitHub/GitLab after push"
echo ""

read -p "Continue? (y/N): " -n 1 -r
echo ""

if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo ""
    echo "❌ Setup cancelled"
    echo ""
    echo "ℹ️  To do this later, run:"
    echo "   ./remove-md-files.sh"
    exit 0
fi

echo ""
echo "🔄 Removing .md files from Git..."
git ls-files "*.md" | grep -v "README.md" | xargs git rm --cached 2>/dev/null
echo ""
echo "✅ Done!"
echo ""
echo "📝 Next steps:"
echo ""
echo "1. Check status:"
echo "   git status"
echo ""
echo "2. Commit changes:"
echo "   git add .gitignore backend/.gitignore DACN/.gitignore"
echo "   git commit -m 'chore: ignore all .md files except README.md'"
echo ""
echo "3. Push to remote:"
echo "   git push"
echo ""
