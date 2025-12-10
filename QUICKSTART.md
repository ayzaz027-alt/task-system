# 🚀 Quick Start Guide

Get your Trello Clone running in 5 minutes!

## Prerequisites Installed?

Check if you have:
```bash
node --version  # Should be 16+
psql --version  # PostgreSQL installed
```

## Step 1: Database Setup (2 minutes)

```bash
# Start PostgreSQL (if not running)
sudo systemctl start postgresql  # Linux
# or
brew services start postgresql   # macOS

# Create database
sudo -u postgres psql
```

In PostgreSQL shell:
```sql
CREATE DATABASE trello_clone;
CREATE USER trello_user WITH PASSWORD 'mypassword123';
GRANT ALL PRIVILEGES ON DATABASE trello_clone TO trello_user;
\q
```

Load schema:
```bash
sudo -u postgres psql -d trello_clone -f database/schema.sql
```

## Step 2: Backend Setup (1 minute)

```bash
# Install dependencies
npm install

# Create .env file
cp .env.example .env
```

Edit `.env`:
```env
PORT=5000
DB_USER=trello_user
DB_HOST=localhost
DB_NAME=trello_clone
DB_PASSWORD=mypassword123
JWT_SECRET=my_super_secret_jwt_key_please_change_this_12345
CLIENT_URL=http://localhost:3000

# Optional: Email (use your Gmail)
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
```

**Gmail App Password**: https://myaccount.google.com/apppasswords

Start backend:
```bash
npm start
```

Backend running at: http://localhost:5000

## Step 3: Frontend Setup (1 minute)

Open new terminal:
```bash
cd client

# Install dependencies
npm install

# Create .env
echo "VITE_API_URL=http://localhost:5000" > .env

# Start dev server
npm run dev
```

Frontend running at: http://localhost:3000

## Step 4: Test It! (1 minute)

1. Open http://localhost:3000
2. Click "Sign up"
3. Create account:
   - Username: testuser
   - Email: test@example.com
   - Password: password123
4. Create your first board!

## Troubleshooting

### Database Connection Error
```bash
# Check if PostgreSQL is running
sudo systemctl status postgresql

# Check user permissions
sudo -u postgres psql -d trello_clone -c "SELECT current_user;"
```

### Port 5000 Already in Use
```bash
# Find and kill process
sudo lsof -i :5000
sudo kill -9 <PID>

# Or change PORT in .env
PORT=5001
```

### Frontend Can't Connect to Backend
- Check `.env` in client folder
- Make sure backend is running
- Check console for CORS errors

### Email Not Working
- Email is optional for testing
- Check Gmail app password setup
- Verify SMTP credentials in `.env`

## What's Working Now?

✅ User registration & login
✅ JWT authentication
✅ Board creation & management
✅ List creation
✅ Card creation
✅ Real-time updates (Socket.io)
✅ Email notifications
✅ Comments
✅ Members
✅ Due dates

## What Needs Completion?

The backend is 100% complete. For frontend, you need to add:

1. **Drag & Drop** - Install react-beautiful-dnd and implement
2. **Card Modal** - Detailed card view with comments
3. **Labels UI** - Color picker and label management
4. **Member Assignment UI** - User search and assignment
5. **File Uploads** - Attachment functionality

## Next Steps

### For Local Development:
1. Complete the remaining React components
2. Test all features
3. Add unit tests

### For Production (AWS EC2):
```bash
# 1. Upload to EC2
scp -i your-key.pem -r ./trello-clone ubuntu@your-ec2-ip:/home/ubuntu/

# 2. SSH into EC2
ssh -i your-key.pem ubuntu@your-ec2-ip

# 3. Run deployment script
cd trello-clone
chmod +x deploy.sh
./deploy.sh
```

See [DEPLOYMENT.md](DEPLOYMENT.md) for detailed deployment instructions.

## API Testing

Test with curl:

```bash
# Register
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "email": "test@example.com",
    "password": "password123",
    "full_name": "Test User"
  }'

# Login
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123"
  }'

# Create Board (replace TOKEN)
curl -X POST http://localhost:5000/api/boards \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "title": "My Project",
    "description": "Project management board"
  }'
```

## Development Tips

### Backend Hot Reload
```bash
npm install -g nodemon
npm run dev  # Uses nodemon
```

### View Logs
```bash
# Backend logs
tail -f server.log

# Frontend (in browser console)
# Network tab shows API calls
```

### Database Queries
```bash
# Connect to database
psql -U trello_user -d trello_clone

# View tables
\dt

# View users
SELECT * FROM users;

# View boards
SELECT * FROM boards;
```

## Architecture Overview

```
┌─────────────┐     HTTP/WebSocket     ┌─────────────┐
│   React     │ ◄──────────────────────► │   Express   │
│  Frontend   │                          │   Backend   │
└─────────────┘                          └──────┬──────┘
                                                │
                                                │ SQL
                                                ▼
                                         ┌─────────────┐
                                         │ PostgreSQL  │
                                         │  Database   │
                                         └─────────────┘
```

## Performance Tips

- Use PM2 for production: `pm2 start server.js -i max`
- Enable PostgreSQL connection pooling (already configured)
- Use Nginx for static files (deployment script handles this)
- Enable gzip compression in Nginx

## Security Checklist

✅ Passwords hashed with bcrypt
✅ JWT for authentication  
✅ SQL injection prevention (parameterized queries)
✅ CORS configured
✅ Helmet.js security headers
✅ Input validation with express-validator
⚠️ Change JWT_SECRET in production
⚠️ Use HTTPS in production (Let's Encrypt)
⚠️ Setup firewall rules

## Getting Help

1. Check logs: `npm start` shows errors
2. Check database: `psql -U trello_user trello_clone`
3. Check API: Use Postman or curl
4. Check frontend console: Browser DevTools

## Resources

- [Express Documentation](https://expressjs.com/)
- [React Documentation](https://react.dev/)
- [PostgreSQL Docs](https://www.postgresql.org/docs/)
- [Socket.io Guide](https://socket.io/docs/)
- [Tailwind CSS](https://tailwindcss.com/docs)

---

Happy coding! 🎉
