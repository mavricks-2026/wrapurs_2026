#!/usr/bin/env bash
set -euo pipefail

# WrapUrs — Oracle Cloud Always Free (Ubuntu 22.04 / 24.04) one-time server setup
# Usage:
#   git clone https://github.com/mavricks-2026/wrapurs_2026.git /var/www/wrapurs
#   cd /var/www/wrapurs
#   sudo bash deploy/oracle-setup.sh

APP_DIR="/var/www/wrapurs"
UPLOAD_DIR="/var/www/wrapurs-uploads"

echo "==> 1. Updating packages and installing Nginx, PostgreSQL, Git, Certbot..."
sudo apt-get update -y
sudo apt-get install -y curl git nginx postgresql postgresql-contrib certbot python3-certbot-nginx

echo "==> 2. Installing Node.js 22 LTS & PM2..."
if ! command -v node >/dev/null 2>&1 || [[ "$(node -v)" != v22* ]]; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
  sudo apt-get install -y nodejs
fi
sudo npm install -g pm2

echo "==> 3. Opening HTTP (80) & HTTPS (443) in Ubuntu firewall (Oracle iptables)..."
sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 80 -j ACCEPT || true
sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 443 -j ACCEPT || true
if command -v netfilter-persistent >/dev/null 2>&1; then
  sudo netfilter-persistent save || true
fi

echo "==> 4. Preparing upload directory on SSD: $UPLOAD_DIR"
sudo mkdir -p "$UPLOAD_DIR"
sudo chown -R "$USER:$USER" "$UPLOAD_DIR"

echo "==> 5. Creating local PostgreSQL database 'wrapurs' (if not exists)..."
DB_PASS="$(openssl rand -hex 16)"
sudo -u postgres psql -tc "SELECT 1 FROM pg_roles WHERE rolname='wrapurs'" | grep -q 1 || \
  sudo -u postgres psql -c "CREATE USER wrapurs WITH PASSWORD '$DB_PASS';"
sudo -u postgres psql -tc "SELECT 1 FROM pg_database WHERE datname='wrapurs'" | grep -q 1 || \
  sudo -u postgres psql -c "CREATE DATABASE wrapurs OWNER wrapurs;"

if [ ! -f "$APP_DIR/.env" ]; then
  echo "==> Creating $APP_DIR/.env with local PostgreSQL + SSD upload storage..."
  cat > "$APP_DIR/.env" <<EOF
DATABASE_URL="postgresql://wrapurs:${DB_PASS}@localhost:5432/wrapurs"
DIRECT_URL="postgresql://wrapurs:${DB_PASS}@localhost:5432/wrapurs"
AUTH_SECRET="$(openssl rand -base64 32)"
STORE_UPLOADS_IN_DB="false"
UPLOAD_DIR="$UPLOAD_DIR"
EOF
  echo "Created $APP_DIR/.env (keep existing database URLs if applicable)."
fi

echo "==> 6. Installing dependencies, pushing Prisma schema & building Next.js..."
cd "$APP_DIR"
npm ci
npx prisma generate
npx prisma db push
npm run build

echo "Before opening the site to users, provision an admin with npm run admin:provision and a new AUTH_SECRET."
echo "==> 7. Configuring Nginx reverse proxy..."
sudo cp "$APP_DIR/deploy/nginx-wrapurs.conf" /etc/nginx/sites-available/wrapurs
sudo ln -sf /etc/nginx/sites-available/wrapurs /etc/nginx/sites-enabled/wrapurs
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl restart nginx

echo "==> 8. Starting WrapUrs with PM2..."
pm2 start "$APP_DIR/ecosystem.config.cjs"
pm2 save
pm2 startup systemd -u "$USER" --hp "$HOME" || true

echo ""
echo "Setup complete! Visit http://$(curl -s ifconfig.me) in your browser."
echo "To enable free HTTPS once your domain points to this IP, run:"
echo "  sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com"
