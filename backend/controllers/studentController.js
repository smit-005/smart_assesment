const Student = require('../models/Student');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'quiz-app-secret-key-2024';

// Student registration
const registerStudent = async (req, res) => {
    try {
        const { username, email, password, fullName, dateOfBirth, domain, contactNumber, gender } = req.body;

        // Check if student already exists
        const existingStudent = await Student.findOne({ 
            $or: [{ email }, { username }] 
        });
        
        if (existingStudent) {
            return res.status(400).json({ 
                message: "Username or email already exists" 
            });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Create new student
        const newStudent = new Student({
            username,
            email,
            password: hashedPassword,
            fullName,
            dateOfBirth,
            domain,
            contactNumber,
            gender
        });

        await newStudent.save();

        res.status(201).json({ 
            message: "Student registered successfully" 
        });

    } catch (error) {
        console.error("Student registration error:", error);
        res.status(500).json({ message: "Server error" });
    }
};

// Student login
const loginStudent = async (req, res) => {
    try {
        const { username, password } = req.body;

        // Find student
        const student = await Student.findOne({ username });
        if (!student) {
            return res.status(404).json({ message: "Username not found" });
        }

        // Check password
        const isMatch = await bcrypt.compare(password, student.password);
        if (!isMatch) {
            return res.status(401).json({ message: "Incorrect password" });
        }

        // Generate JWT token
        const token = jwt.sign(
            { 
                id: student._id, 
                username: student.username,
                email: student.email,
                fullName: student.fullName,
                dateOfBirth: student.dateOfBirth,
                domain: student.domain,
                contactNumber: student.contactNumber,
                gender: student.gender,
                role: 'student' 
            },
            JWT_SECRET,
            { expiresIn: '24h' }
        );

        res.status(200).json({
            message: "Login successful",
            token,
            studentId: student._id,
            username: student.username
        });

    } catch (error) {
        console.error("Student login error:", error);
        res.status(500).json({ message: "Server error" });
    }
};

// Get student profile
const getStudentProfile = async (req, res) => {
    try {
        const student = await Student.findById(req.user.id).select('-password');
        if (!student) {
            return res.status(404).json({ message: "Student not found" });
        }
        res.json(student);
    } catch (error) {
        console.error("Get profile error:", error);
        res.status(500).json({ message: "Server error" });
    }
};

// Update student profile
const updateStudentProfile = async (req, res) => {
    try {
        const { username, email, fullName, dateOfBirth, domain, contactNumber, gender } = req.body;
        
        // Check if username or email already exists for other students
        const existingStudent = await Student.findOne({
            $or: [{ email }, { username }],
            _id: { $ne: req.user.id }
        });
        
        if (existingStudent) {
            return res.status(400).json({ 
                message: "Username or email already exists" 
            });
        }

        const updatedStudent = await Student.findByIdAndUpdate(
            req.user.id,
            {
                username,
                email,
                fullName,
                dateOfBirth,
                domain,
                contactNumber,
                gender
            },
            { new: true, runValidators: true }
        ).select('-password');

        res.json(updatedStudent);
    } catch (error) {
        console.error("Update profile error:", error);
        res.status(500).json({ message: "Server error" });
    }
};

// Change student password
const changeStudentPassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;
        
        const student = await Student.findById(req.user.id);
        if (!student) {
            return res.status(404).json({ message: "Student not found" });
        }

        // Verify current password
        const isMatch = await bcrypt.compare(currentPassword, student.password);
        if (!isMatch) {
            return res.status(400).json({ message: "Current password is incorrect" });
        }

        // Hash new password
        const hashedPassword = await bcrypt.hash(newPassword, 10);
        
        // Update password
        student.password = hashedPassword;
        await student.save();

        res.json({ message: "Password changed successfully" });
    } catch (error) {
        console.error("Change password error:", error);
        res.status(500).json({ message: "Server error" });
    }
};

module.exports = {
    registerStudent,
    loginStudent,
    getStudentProfile,
    updateStudentProfile,
    changeStudentPassword
};
