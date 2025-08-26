# Excel Analytics Platform

A comprehensive web application for Excel file analysis and data visualization with AI-powered insights.

## 🚀 Features

- **File Upload & Processing**: Upload Excel (.xlsx, .xls) and CSV files
- **Real-time Analytics**: Generate statistical analysis and insights
- **Interactive Charts**: Dynamic visualizations with Chart.js
- **AI Insights**: Machine learning powered data insights
- **User Authentication**: Secure login and user management
- **Export Functionality**: Export charts and analysis results
- **Responsive Design**: Works on desktop and mobile devices
- **Dark/Light Mode**: Automatic theme switching

## 🛠 Tech Stack

### Backend
- Node.js with Express.js
- MongoDB with Mongoose
- JWT Authentication
- Multer for file uploads
- XLSX for Excel processing
- bcryptjs for password hashing

### Frontend
- HTML5, CSS3, JavaScript (ES6+)
- Chart.js for data visualization
- Responsive CSS Grid & Flexbox
- CSS Custom Properties for theming

## 📦 Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd excel-analytics-platform
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment Setup**
   - Copy `.env` file and update with your configuration
   - Update MongoDB connection string
   - Set JWT secret key

4. **Start the application**
   ```bash
   # Development mode
   npm run dev

   # Production mode
   npm start
   ```

5. **Access the application**
   - Frontend: http://localhost:5000
   - API: http://localhost:5000/api
   - Health Check: http://localhost:5000/api/health

## 🔧 Configuration

Update the `.env` file with your settings:

```env
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret_key
PORT=5000
NODE_ENV=development
```

## 📁 Project Structure

```
excel-analytics-platform/
├── Models/              # Database models
├── Routes/              # API routes
├── Middleware/          # Custom middleware
├── public/              # Frontend files
├── uploads/             # File uploads directory
├── utils/               # Utility scripts
├── server.js            # Main server file
├── package.json         # Dependencies
└── README.md           # This file
```

## 🔌 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login
- `GET /api/auth/profile` - Get user profile
- `PUT /api/auth/profile` - Update profile

### File Management
- `POST /api/uploads` - Upload Excel/CSV files
- `GET /api/uploads/history` - Get upload history
- `GET /api/uploads/:id` - Get upload details
- `DELETE /api/uploads/:id` - Delete upload

### Analytics
- `POST /api/analyses` - Generate analysis
- `GET /api/analyses/history` - Get analysis history
- `GET /api/analyses/:id` - Get analysis details

### Admin (Admin only)
- `GET /api/admin/stats` - Dashboard statistics
- `GET /api/admin/users` - User management

### Contact & Support
- `POST /api/contact` - Submit contact form
- `GET /api/contact` - Get contacts (admin)

## 💻 Usage

1. **Upload Files**: Click the upload area or drag & drop Excel/CSV files
2. **View Analysis**: Automatic analysis generation with charts and statistics
3. **Explore Data**: Interactive charts with hover effects and tooltips
4. **Export Results**: Download charts and analysis in various formats
5. **AI Insights**: Get intelligent recommendations based on your data

## 🔒 Security Features

- JWT token-based authentication
- Password hashing with bcrypt
- File type validation
- File size limits
- CORS protection
- Input validation and sanitization

## 🚀 Deployment

### Development
```bash
npm run dev
```

### Production
```bash
npm start
```

### Docker (Optional)
```bash
docker build -t excel-analytics .
docker run -p 5000:5000 excel-analytics
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## 📄 License

This project is licensed under the MIT License.

## 👨‍💻 Developer

**Shivam Verma**  
MCA Final Year Project  
Email: shivam.verma@email.com

## 🐛 Issues & Support

For issues and support, please create an issue in the repository or contact the developer.

## 🔄 Version History

- **v1.0.0** - Initial release with core functionality
  - File upload and processing
  - Basic analytics and charts
  - User authentication
  - Responsive design

---

**Built with ❤️ for data analytics enthusiasts**
