# FinFlow - Professional Expense Management System

🚀 **Full-stack MERN application** with hierarchical approval workflows, OCR receipt scanning, real-time currency conversion, and beautiful dark/light mode UI.

---

## ✨ Features

### 🎨 **Modern UI/UX**
- Professional dark & light themes with smooth transitions
- Purple gradient accent colors
- Fully responsive design
- Beautiful animations and micro-interactions
- Glassmorphism effects

### 🔐 **Authentication & Authorization**
- JWT-based authentication
- Role-based access control (Admin, Manager, Employee, Finance, Director)
- Persistent auth state with Zustand

### 📊 **Expense Management**
- **Employee**: Submit expenses, view submission history with full approval chains
- **Manager/Finance/Director**: Approve or reject pending expenses with comments
- **Admin**: User management, approval rules configuration, analytics dashboard

### 🤖 **OCR Receipt Scanning**
- Auto-extract amount, date, vendor from receipt images
- Powered by Tesseract.js
- One-click expense creation from scanned data

### 💱 **Real-time Currency Conversion**
- Auto-convert expenses to company base currency
- Uses exchangerate-api with caching
- Supports all major currencies

### 🔄 **Hierarchical Approval Workflow**
- Sequential step-by-step approval process
- Multiple approval rules: **Percentage**, **Specific Approver**, **Hybrid**, **Unanimous**
- Manager-first approval option
- Full audit trail

### 📈 **Analytics & Reporting**
- Real-time expense statistics
- Visual charts (status distribution, category breakdown)
- CSV export for reporting

---

## 🛠 Tech Stack

### Backend
- **Node.js** + **Express** - REST API
- **MongoDB** + **Mongoose** - Database
- **JWT** - Authentication
- **Bcrypt** - Password hashing
- **Tesseract.js** - OCR
- **Axios** - External API calls

### Frontend
- **React 18** - UI library
- **Vite** - Build tool
- **Tailwind CSS v3** - Styling
- **React Router** - Navigation
- **Zustand** - State management
- **Recharts** - Data visualization
- **Lucide React** - Icons
- **React Hot Toast** - Notifications

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- MongoDB Atlas account (or local MongoDB)

### 1. Clone & Install

```bash
cd finflow

# Backend
cd backend
npm install

# Frontend (new terminal)
cd ../frontend
npm install
```

### 2. Environment Setup

**Backend** (`backend/.env`):
```env
PORT=4000
MONGO_URI=mongodb+srv://mhetmodi_db_user:eKkpl8EVTarWjbko@cluster0.smot8y4.mongodb.net/finflow
JWT_SECRET=your_secret_key_here
CLIENT_ORIGIN=http://localhost:5173
OCR_ENABLED=true
```

**Frontend** (`frontend/.env`):
```env
VITE_API_URL=http://localhost:4000/api
```

### 3. Seed Database (Optional)

```bash
cd backend
npm run seed
```

Creates sample company, users, and approval rules.

### 4. Run Development Servers

**Terminal 1 - Backend**:
```bash
cd backend
npm run dev
```
API runs on http://localhost:4000

**Terminal 2 - Frontend**:
```bash
cd frontend
npm run dev
```
App runs on http://localhost:5173

---

## 📱 Usage

### 1. Company Signup
- Navigate to http://localhost:5173/signup
- Create a company account (admin user)
- Auto-derives default currency from selected country

### 2. Add Users (Admin)
- Go to **Users** page
- Create employees, managers, finance, directors
- Set manager hierarchy and approver flags

### 3. Configure Approval Rules (Admin)
- Go to **Rules** page
- Define sequential approval steps
- Set rule types per step (percentage, specific approver, etc.)

### 4. Submit Expense (Employee)
- Go to **Submit Expense**
- Scan receipt with OCR or enter manually
- Submit for approval

### 5. Approve/Reject (Manager/Finance/Director)
- Go to **Pending Approvals**
- Review expense details
- Add comments and approve/reject

### 6. Track & Analyze (Admin/Manager)
- View real-time dashboard
- Export CSV reports
- Monitor approval chains

---

## 📁 Project Structure

```
finflow/
├── backend/
│   ├── src/
│   │   ├── controllers/     # Request handlers
│   │   ├── models/          # Mongoose schemas
│   │   ├── routes/          # API routes
│   │   ├── services/        # Business logic (approval engine, FX, OCR)
│   │   ├── middlewares/     # Auth, role checks
│   │   ├── utils/           # Logger, helpers
│   │   ├── config.js        # Environment config
│   │   ├── db.js            # MongoDB connection
│   │   ├── index.js         # Express app
│   │   └── seed.js          # Database seeder
│   ├── tests/               # Unit tests
│   └── uploads/             # Receipt images
│
└── frontend/
    ├── src/
    │   ├── components/      # Reusable UI components
    │   ├── pages/           # Page components (Auth, Employee, Manager, Admin)
    │   ├── services/        # API integration
    │   ├── stores/          # Zustand state management
    │   ├── App.jsx          # Main app + routing
    │   └── index.css        # Global styles + Tailwind
    └── tailwind.config.js   # Theme customization
```

---

## 🔑 API Endpoints

### Authentication
- `POST /api/auth/company-signup` - Create company + admin
- `POST /api/auth/login` - User login

### Users
- `GET /api/users/me` - Get current user
- `POST /api/users` - Create user (admin)
- `GET /api/users` - List users (admin)

### Company
- `GET /api/company/countries-currencies` - Get countries & currencies
- `POST /api/company/rules` - Create approval rule (admin)
- `GET /api/company/rules` - List approval rules (admin)

### Expenses
- `POST /api/expenses` - Submit expense
- `GET /api/expenses/mine` - Employee's expenses
- `GET /api/expenses/pending` - Pending approvals for current user
- `POST /api/expenses/:id/act` - Approve/reject expense
- `PUT /api/expenses/:id/override` - Admin override
- `POST /api/expenses/ocr` - Upload receipt for OCR
- `POST /api/expenses/ocr/create` - Create expense from OCR data
- `GET /api/expenses/stats` - Company statistics (admin/manager/finance)
- `GET /api/expenses/export/csv` - Export CSV (admin/manager/finance)

---

## 🎨 Theme Customization

Edit `frontend/tailwind.config.js` to customize:
- Colors (primary, dark mode)
- Fonts
- Animations
- Shadows and effects

---

## 🧪 Testing

```bash
cd backend
npm test
```

Runs Jest tests for approval engine logic.

---

## 🚢 Production Deployment

### Backend
1. Set `NODE_ENV=production`
2. Use strong `JWT_SECRET`
3. Enable MongoDB Atlas IP whitelist
4. Deploy to Heroku/Railway/DigitalOcean

### Frontend
```bash
cd frontend
npm run build
```
Deploy `dist/` folder to Vercel/Netlify/Cloudflare Pages

---

## 📝 License

Proprietary

---

## 🙏 Acknowledgments

- Tailwind CSS for the amazing utility-first framework
- Recharts for beautiful data visualizations
- Tesseract.js for OCR capabilities
- ExchangeRate API & RestCountries API for external data

---

## 📧 Support

For issues or questions, please contact the development team.

---

**Built with ❤️ using MERN Stack**
