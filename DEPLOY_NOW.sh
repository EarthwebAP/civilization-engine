#!/bin/bash

# LAIN.TECHNOLOGY DEPLOYMENT SCRIPT
# Run this to deploy the site to your live server

echo "=================================="
echo "LAIN.TECHNOLOGY DEPLOYMENT"
echo "=================================="
echo ""

# Get server credentials
read -p "Enter FTP/SSH host (default: lain.technology): " HOST
HOST=${HOST:-lain.technology}

read -p "Enter username: " USERNAME

read -sp "Enter password: " PASSWORD
echo ""

read -p "Enter remote path (default: public_html): " REMOTE_PATH
REMOTE_PATH=${REMOTE_PATH:-public_html}

echo ""
echo "Deployment Settings:"
echo "  Host: $HOST"
echo "  User: $USERNAME"
echo "  Path: $REMOTE_PATH"
echo ""

read -p "Continue with deployment? (yes/no): " CONFIRM

if [ "$CONFIRM" != "yes" ]; then
    echo "Deployment cancelled."
    exit 0
fi

echo ""
echo "Starting deployment..."
echo ""

# Create temporary script for SFTP
cat > /tmp/sftp_commands.txt << EOF
cd $REMOTE_PATH
put -r /home/daveswo/lain-deploy/*
bye
EOF

# Attempt SFTP upload
echo "Uploading files via SFTP..."
sftp -b /tmp/sftp_commands.txt $USERNAME@$HOST

if [ $? -eq 0 ]; then
    echo ""
    echo "=================================="
    echo "DEPLOYMENT SUCCESSFUL! ✓"
    echo "=================================="
    echo ""
    echo "Your site is now live at:"
    echo "  http://lain.technology"
    echo ""
    echo "Next steps:"
    echo "  1. Visit the site and test"
    echo "  2. Check Identity Ceremony works"
    echo "  3. Test navigation on all pages"
    echo "  4. Test mobile menu"
    echo ""
else
    echo ""
    echo "=================================="
    echo "DEPLOYMENT FAILED"
    echo "=================================="
    echo ""
    echo "Alternative options:"
    echo "  1. Upload manually via cPanel File Manager"
    echo "  2. Use FTP client (FileZilla, etc.)"
    echo "  3. Upload the tar.gz file and extract on server"
    echo ""
    echo "Package ready at:"
    echo "  /home/daveswo/lain-deploy-LIVE.tar.gz"
    echo ""
    echo "See full instructions:"
    echo "  /home/daveswo/DEPLOY_TO_LIVE.md"
    echo ""
fi

# Cleanup
rm -f /tmp/sftp_commands.txt
