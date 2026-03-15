# Quiz Application

A comprehensive quiz application built with Node.js, Express, MongoDB, and vanilla JavaScript. The application supports two user roles: Faculty (Teachers) and Students, with a complete quiz creation and participation system.

## 🚀 Features

### Faculty Features
- **User Authentication**: Secure registration and login with JWT tokens
- **Quiz Creation**: Create quizzes with multiple choice questions
- **Auto-Generated Codes**: 6-digit unique quiz codes automatically generated
- **Quiz Management**: Start/stop quizzes and view all created quizzes
- **Real-time Control**: Set quiz duration and start times

### Student Features
- **User Authentication**: Secure registration and login
- **Quiz Participation**: Join quizzes using 6-digit codes
- **Real-time Validation**: Check quiz validity and expiration
- **Interactive Interface**: Navigate through questions with progress tracking
- **Timer Support**: Real-time countdown with automatic submission

### Technical Features
- **Modular Architecture**: Clean separation of concerns with controllers, routes, and models
- **JWT Authentication**: Secure token-based authentication
- **MongoDB Integration**: Robust data persistence with Mongoose ODM
- **Responsive Design**: Modern, mobile-friendly UI with CSS Grid and Flexbox
- **Real-time Updates**: Live quiz status and time tracking

## 🛠️ Tech Stack

- **Backend**: Node.js + Express.js
- **Database**: MongoDB with Mongoose ODM
- **Authentication**: JWT (JSON Web Tokens)
- **Frontend**: Vanilla HTML, CSS, JavaScript
- **Styling**: Modern CSS with gradients, animations, and responsive design
- **Security**: bcrypt for password hashing, CORS enabled

## 📁 Project Structure

```
myproj/
├── backend/
│   ├── controllers/
│   │   ├── studentController.js
│   │   ├── teacherController.js
│   │   └── quizController.js
│   ├── middleware/
│   │   └── auth.js
│   ├── models/
│   │   ├── Student.js
│   │   ├── Teacher.js
│   │   └── Quiz.js
│   ├── routes/
│   │   ├── studentRoutes.js
│   │   ├── teacherRoutes.js
│   │   └── quizRoutes.js
│   ├── utils/
│   │   └── quizUtils.js
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── login.html
│   ├── login.css
│   ├── login.js
│   ├── teacher-dashboard.html
│   ├── teacher-dashboard.css
│   ├── teacher-dashboard.js
│   ├── student-dashboard.html
│   ├── student-dashboard.css
│   ├── student-dashboard.js
│   ├── quiz.html
│   ├── quiz.css
│   └── quiz.js
└── README.md
```

## 🚀 Installation & Setup

### Prerequisites
- Node.js (v14 or higher)
- MongoDB (running locally or cloud instance)
- npm or yarn package manager

### Backend Setup
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Configure MongoDB connection in `server.js`:
   ```javascript
   mongoose.connect('mongodb://localhost:27017/quizapp', {
       useNewUrlParser: true,
       useUnifiedTopology: true
   });
   ```

4. Start the server:
   ```bash
   npm run dev
   ```
   The server will start on `http://localhost:3000`

### Frontend Setup
1. The frontend files are served directly by the Express server
2. Access the application at `http://localhost:3000`
3. Navigate to `/login.html` to start using the application

## 📖 API Endpoints

### Authentication
- `POST /api/teachers/register` - Teacher registration
- `POST /api/teachers/login` - Teacher login
- `POST /api/students/register` - Student registration
- `POST /api/students/login` - Student login

### Quiz Management
- `POST /api/quiz/create` - Create new quiz (Teacher only)
- `POST /api/quiz/start/:id` - Start quiz (Teacher only)
- `GET /api/quiz/teacher` - Get teacher's quizzes (Teacher only)
- `POST /api/quiz/join` - Join quiz with code (Student only)

## 🎯 Usage Guide

### For Teachers
1. **Register/Login**: Create an account or sign in
2. **Create Quiz**: Fill in quiz details, add questions and options
3. **Get Quiz Code**: Receive a unique 6-digit code after creation
4. **Start Quiz**: Activate the quiz when ready for students
5. **Monitor**: View all created quizzes and their status

### For Students
1. **Register/Login**: Create an account or sign in
2. **Join Quiz**: Enter the 6-digit code provided by teacher
3. **Take Quiz**: Answer questions with navigation controls
4. **Submit**: Complete quiz before time expires
5. **View Results**: See completion summary

## 🔒 Security Features

- **Password Hashing**: bcrypt with salt rounds
- **JWT Tokens**: Secure authentication with expiration
- **Input Validation**: Server-side validation for all inputs
- **CORS Protection**: Cross-origin request security
- **Role-based Access**: Separate endpoints for teachers and students

## 🎨 UI/UX Features

- **Modern Design**: Clean, professional interface with gradients
- **Responsive Layout**: Mobile-first design approach
- **Interactive Elements**: Hover effects, animations, and transitions
- **Progress Tracking**: Visual progress bars and question counters
- **Modal Dialogs**: User-friendly notifications and confirmations
- **Form Validation**: Real-time input validation and error handling

## 🚧 Development

### Running in Development Mode
```bash
npm run dev
```

### Production Build
```bash
npm start
```

### Environment Variables
Create a `.env` file in the backend directory:
```env
JWT_SECRET=your-secret-key-here
MONGODB_URI=mongodb://localhost:27017/quizapp
PORT=3000
```

## 🧪 Testing

The application includes comprehensive error handling and validation:
- Form validation on both client and server side
- Database connection error handling
- Authentication middleware testing
- Quiz validity checking

## 🔧 Customization

### Adding New Question Types
1. Modify the `questionSchema` in `models/Quiz.js`
2. Update the frontend form handling in `teacher-dashboard.js`
3. Adjust the quiz display logic in `quiz.js`

### Styling Changes
- Modify CSS files in the `frontend/` directory
- Use CSS custom properties for consistent theming
- Responsive breakpoints are defined for mobile optimization

## 📱 Browser Support

- Chrome (recommended)
- Firefox
- Safari
- Edge
- Mobile browsers (iOS Safari, Chrome Mobile)

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

This project is licensed under the ISC License.

## 🆘 Support

For issues and questions:
1. Check the console for error messages
2. Verify MongoDB connection
3. Ensure all dependencies are installed
4. Check browser compatibility

## 🎉 Future Enhancements

- Real-time quiz monitoring for teachers
- Student performance analytics
- Quiz templates and question banks
- Multi-language support
- Advanced question types (essay, file upload)
- Quiz scheduling and recurring quizzes
- Email notifications and reminders
- Admin panel for system management

---

**Built with ❤️ using modern web technologies**

# Quiz Creation Features Update

## New Features Added

### 1. Excel Format Instructions
- Added comprehensive Excel file format instructions to the Auto Quiz creation page
- Clear table showing the required column structure: Question, A, B, C, D, Correct
- Detailed format rules explaining each column requirement
- Visual example with sample data

### 2. Excel Template Download
- Added "Download Excel Template" button
- Generates a properly formatted Excel file with sample questions
- Includes the correct header row and example data
- Helps users understand the expected format

### 3. PDF Answer Key Download
- Added "Download Answer Key" button in the quiz success modal
- Generates a professional PDF with all quiz details
- Includes:
  - Quiz title and creation details
  - All questions with their options
  - Correct answers highlighted in green
  - Marks for each question
  - Professional formatting with proper spacing

### 4. Excel-Only Auto Quiz Creation
- Modified auto quiz creation to only accept Excel files (.xlsx, .xls)
- Removed PDF support for auto quiz creation
- Enhanced validation for Excel file format
- Better error messages for invalid files

## Technical Implementation

### Frontend Changes
- `create-quiz.html`: Added Excel instructions section and download buttons
- `create-quiz.css`: Added styles for Excel instructions and format table
- `create-quiz.js`: Added template download and PDF download functionality

### Backend Changes
- `pdfGenerator.js`: New utility for generating PDF answer keys
- `quizController.js`: Added downloadQuizAnswers endpoint
- `quizRoutes.js`: Added route for PDF download
- Updated auto upload to only handle Excel files

### Dependencies
- Added `pdfkit` for PDF generation
- Added `xlsx` CDN for frontend Excel template generation

## Usage Instructions

### For Teachers:
1. Go to Create Quiz page
2. Select "Auto Quiz" method
3. View the Excel format instructions
4. Download the template for reference
5. Upload your Excel file following the format
6. After quiz creation, download the answer key PDF

### Excel Format Requirements:
- Column A: Question text
- Column B: Option A
- Column C: Option B  
- Column D: Option C
- Column E: Option D
- Column F: Correct answer (A, B, C, or D)
- First row must be headers exactly as shown
- At least 2 options required per question
