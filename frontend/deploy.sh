#!/bin/bash
# Increment build number and deploy

VERSION_FILE="src/version.ts"

# Extract current build number (more robust extraction)
CURRENT_BUILD=$(grep "BUILD_NUMBER = " "$VERSION_FILE" | sed 's/[^0-9]*//g')
NEW_BUILD=$((CURRENT_BUILD + 1))

# Get today's date
TODAY=$(date +%Y-%m-%d)

# Update version file
cat > "$VERSION_FILE" << EOF
// Build version - auto-updated on each deployment
export const BUILD_NUMBER = ${NEW_BUILD};
export const BUILD_DATE = '${TODAY}';
export const VERSION = \`1.0.\${BUILD_NUMBER}\`;
EOF

echo "🦆 Updated build number: ${CURRENT_BUILD} -> ${NEW_BUILD}"

# Build
npm run build
BUILD_STATUS=$?

if [ $BUILD_STATUS -ne 0 ]; then
    echo "❌ Build failed!"
    exit 1
fi

# Deploy
npx wrangler pages deploy dist --project-name duckduckjeep

echo "🦆 Deployed build ${NEW_BUILD}"
