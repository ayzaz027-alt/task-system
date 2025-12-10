# Trello Clone - Production Deployment Guide

## System Architecture

This is a full-stack MERN-based Trello clone with:
- **Backend**: Node.js + Express + PostgreSQL + Socket.io
- **Frontend**: React + Vite + Tailwind CSS
- **Real-time**: Socket.io for live collaboration
- **Email**: Nodemailer for notifications
- **Authentication**: JWT tokens

## Features Implemented

### Backend ✅
- User authentication (register/login)
- Board CRUD operations
- List CRUD operations  
- Card CRUD with drag & drop positions
- Card members assignment
- Comments system
- Labels system
- Email notifications (welcome, assignments, comments, due dates)
- Real-time updates via Socket.io
- Activity logging
- In-app notifications

### Frontend (Basic Structure Created)
- You need to build React components for:
  - Login/Register pages
  - Dashboard (boards list)
  - Board view with lists and cards
  - Card modal with details
  - Drag & drop functionality

## AWS EC2 Deployment Steps

### 1. Launch EC2 Instance

```bash
# Recommended instance: t2.medium or t3.medium
# OS: Ubuntu 24.04 LTS
# Security Group: Open ports 80, 443, 5000, 3000, 5432
```

### 2. Connect to EC2 and Install Dependencies

```bash
# Connect to your instance
ssh -i your-key.pem ubuntu@your-ec2-ip

# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js 20.x
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# Install PostgreSQL
sudo apt install -y postgresql postgresql-contrib

# Install Nginx
sudo apt install -y nginx

# Install PM2 globally
sudo npm install -g pm2
```

### 3. Setup PostgreSQL Database

```bash
# Switch to postgres user
sudo -i -u postgres

# Create database and user
psql
CREATE DATABASE trello_clone;
CREATE USER trello_user WITH ENCRYPTED PASSWORD 'your_secure_password';
GRANT ALL PRIVILEGES ON DATABASE trello_clone TO trello_user;
\q
exit

# Load schema
cd /path/to/trello-clone
sudo -u postgres psql -d trello_clone -f database/schema.sql
```

### 4. Upload Project to EC2

```bash
# Option 1: Using Git
cd /home/ubuntu
git clone your-repo-url trello-clone
cd trello-clone

# Option 2: Using SCP from local machine
scp -i your-key.pem -r ./trello-clone ubuntu@your-ec2-ip:/home/ubuntu/
```

### 5. Configure Backend Environment

```bash
cd /home/ubuntu/trello-clone

# Copy and edit .env file
cp .env.example .env
nano .env

# Update these values:
# DB_HOST=localhost
# DB_NAME=trello_clone
# DB_USER=trello_user
# DB_PASSWORD=your_secure_password
# JWT_SECRET=generate_random_string_here
# CLIENT_URL=http://your-ec2-ip
# SMTP credentials for email

# Install dependencies
npm install --production
```

### 6. Build and Configure Frontend

```bash
cd /home/ubuntu/trello-clone/client

# Install dependencies
npm install

# Update API URL in code if needed
# Create .env file
echo "VITE_API_URL=http://your-ec2-ip:5000" > .env

# Build for production
npm run build
```

### 7. Setup PM2 for Backend

```bash
cd /home/ubuntu/trello-clone

# Start backend with PM2
pm2 start server.js --name trello-backend

# Save PM2 process list
pm2 save

# Setup PM2 to start on boot
pm2 startup systemd
# Copy and run the command it outputs
```

### 8. Configure Nginx

```bash
# Create Nginx config
sudo nano /etc/nginx/sites-available/trello-clone
```

Add this configuration:

```nginx
# Backend API
upstream backend {
    server localhost:5000;
}

server {
    listen 80;
    server_name your-ec2-ip;  # or your-domain.com

    # Frontend (React built files)
    location / {
        root /home/ubuntu/trello-clone/client/dist;
        try_files $uri $uri/ /index.html;
        add_header Cache-Control "no-cache";
    }

    # Backend API proxy
    location /api {
        proxy_pass http://backend;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }

    # Socket.io proxy
    location /socket.io {
        proxy_pass http://backend;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

Enable the site:

```bash
# Create symlink
sudo ln -s /etc/nginx/sites-available/trello-clone /etc/nginx/sites-enabled/

# Test configuration
sudo nginx -t

# Restart Nginx
sudo systemctl restart nginx
```

### 9. Setup SSL with Let's Encrypt (Optional but Recommended)

```bash
# Install Certbot
sudo apt install -y certbot python3-certbot-nginx

# Get SSL certificate (replace your-domain.com)
sudo certbot --nginx -d your-domain.com -d www.your-domain.com

# Auto-renewal is enabled by default
# Test renewal
sudo certbot renew --dry-run
```

### 10. Setup Firewall

```bash
# Enable UFW
sudo ufw enable

# Allow necessary ports
sudo ufw allow 22    # SSH
sudo ufw allow 80    # HTTP
sudo ufw allow 443   # HTTPS

# Check status
sudo ufw status
```

## Email Configuration

For Gmail SMTP (recommended for testing):

1. Enable 2-factor authentication on Gmail
2. Generate App Password: https://myaccount.google.com/apppasswords
3. Use the app password in `.env`:

```
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-16-char-app-password
```

For production, use services like:
- SendGrid
- Amazon SES
- Mailgun

## Environment Variables

```bash
# Backend .env
PORT=5000
NODE_ENV=production
DB_USER=trello_user
DB_HOST=localhost
DB_NAME=trello_clone
DB_PASSWORD=your_secure_password
DB_PORT=5432
JWT_SECRET=your_jwt_secret_min_32_chars
CLIENT_URL=http://your-ec2-ip
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
SMTP_FROM="Trello Clone <noreply@trelloclone.com>"
```

## Useful PM2 Commands

```bash
# View logs
pm2 logs trello-backend

# Monitor
pm2 monit

# Restart
pm2 restart trello-backend

# Stop
pm2 stop trello-backend

# View process list
pm2 list

# View detailed info
pm2 show trello-backend
```

## Database Backup

```bash
# Backup
sudo -u postgres pg_dump trello_clone > backup_$(date +%Y%m%d).sql

# Restore
sudo -u postgres psql trello_clone < backup_20241209.sql

# Automated daily backup (add to crontab)
0 2 * * * /usr/bin/pg_dump -U trello_user trello_clone > /home/ubuntu/backups/trello_$(date +\%Y\%m\%d).sql
```

## Monitoring and Logs

```bash
# View Nginx logs
sudo tail -f /var/log/nginx/access.log
sudo tail -f /var/log/nginx/error.log

# View PM2 logs
pm2 logs

# View PostgreSQL logs
sudo tail -f /var/log/postgresql/postgresql-*.log
```

## Troubleshooting

### Port already in use
```bash
# Find process using port 5000
sudo lsof -i :5000
# Kill the process
sudo kill -9 PID
```

### PostgreSQL connection issues
```bash
# Check PostgreSQL status
sudo systemctl status postgresql

# Restart PostgreSQL
sudo systemctl restart postgresql

# Check connections
sudo -u postgres psql -c "SELECT * FROM pg_stat_activity;"
```

### Nginx issues
```bash
# Test configuration
sudo nginx -t

# Restart Nginx
sudo systemctl restart nginx

# Check status
sudo systemctl status nginx
```

## Performance Optimization

### PostgreSQL Tuning

Edit `/etc/postgresql/*/main/postgresql.conf`:

```
shared_buffers = 256MB
effective_cache_size = 1GB
maintenance_work_mem = 64MB
checkpoint_completion_target = 0.9
wal_buffers = 16MB
default_statistics_target = 100
random_page_cost = 1.1
effective_io_concurrency = 200
work_mem = 4MB
min_wal_size = 1GB
max_wal_size = 4GB
```

### Node.js Optimization

```bash
# Use cluster mode with PM2
pm2 start server.js -i max --name trello-backend

# This will use all CPU cores
```

## Security Best Practices

1. **Change default passwords**
2. **Use strong JWT secret** (32+ characters)
3. **Enable HTTPS** with Let's Encrypt
4. **Regular security updates**:
   ```bash
   sudo apt update && sudo apt upgrade -y
   ```
5. **Limit SSH access** to specific IPs
6. **Use environment variables** for all secrets
7. **Enable PostgreSQL password authentication**
8. **Setup fail2ban** for brute force protection:
   ```bash
   sudo apt install fail2ban
   sudo systemctl enable fail2ban
   ```

## Scaling Considerations

### Load Balancer
- Use AWS ELB for multiple EC2 instances
- PM2 cluster mode for multi-core usage

### Database
- RDS PostgreSQL for managed database
- Read replicas for scaling reads
- Connection pooling (already implemented)

### File Storage
- AWS S3 for attachments
- CloudFront for CDN

### Caching
- Redis for session storage
- Redis for Socket.io adapter (multi-server)

## Cost Optimization

- Use t3.medium or t3a.medium ($30-40/month)
- Reserved instances for 1-year commitment (save 30-40%)
- Auto-scaling based on traffic
- CloudWatch alarms for monitoring

## Next Steps

1. Complete React frontend development
2. Implement drag & drop with react-beautiful-dnd
3. Add file upload functionality (S3)
4. Setup monitoring (CloudWatch, Datadog)
5. Add unit and integration tests
6. Setup CI/CD pipeline (GitHub Actions)
7. Domain configuration and SSL
8. Performance testing and optimization

## Support

For issues or questions:
- Check logs: `pm2 logs`
- PostgreSQL errors: `/var/log/postgresql/`
- Nginx errors: `/var/log/nginx/error.log`

## API Endpoints

### Authentication
- POST `/api/auth/register` - Register new user
- POST `/api/auth/login` - Login user
- GET `/api/auth/me` - Get current user

### Boards
- GET `/api/boards` - Get all boards
- GET `/api/boards/:id` - Get single board with lists
- POST `/api/boards` - Create board
- PUT `/api/boards/:id` - Update board
- DELETE `/api/boards/:id` - Delete board
- POST `/api/boards/:id/members` - Add member
- DELETE `/api/boards/:id/members/:userId` - Remove member

### Lists
- POST `/api/lists` - Create list
- PUT `/api/lists/:id` - Update list
- DELETE `/api/lists/:id` - Delete list
- POST `/api/lists/:id/archive` - Archive list

### Cards
- POST `/api/cards` - Create card
- GET `/api/cards/:id` - Get card details
- PUT `/api/cards/:id` - Update card
- DELETE `/api/cards/:id` - Delete card
- POST `/api/cards/:id/members` - Add member to card
- DELETE `/api/cards/:id/members/:userId` - Remove member
- POST `/api/cards/:id/comments` - Add comment
- DELETE `/api/cards/:cardId/comments/:commentId` - Delete comment
- POST `/api/cards/:id/labels` - Add label
- DELETE `/api/cards/:id/labels/:labelId` - Remove label

### Users
- GET `/api/users/search?q=query` - Search users
- GET `/api/users/notifications` - Get notifications
- PUT `/api/users/notifications/:id/read` - Mark notification as read
- PUT `/api/users/notifications/read-all` - Mark all as read

## Socket.io Events

### Client → Server
- `join-board` - Join board room
- `leave-board` - Leave board room

### Server → Client
- `board-updated` - Board details changed
- `board-deleted` - Board was deleted
- `list-created` - New list added
- `list-updated` - List modified
- `list-deleted` - List removed
- `list-archived` - List archived
- `card-created` - New card added
- `card-updated` - Card modified
- `card-deleted` - Card removed
- `card-member-added` - Member added to card
- `card-member-removed` - Member removed from card
- `comment-added` - New comment posted
- `comment-deleted` - Comment removed
- `card-label-added` - Label added to card
- `card-label-removed` - Label removed from card
- `member-added` - Member added to board
- `member-removed` - Member removed from board

This is a production-ready backend. The frontend needs React components which you can build based on your requirements!
