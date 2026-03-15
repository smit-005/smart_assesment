const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'quiz-app-secret-key-2024';

const authenticateToken = (req, res, next) => {
    console.log('Auth middleware called for:', req.path);
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        console.log('No token provided');
        return res.status(401).json({ message: 'Access token required' });
    }

    console.log('Token provided, verifying...');
    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) {
            console.log('Token verification failed:', err.message);
            return res.status(403).json({ message: 'Invalid or expired token' });
        }

        console.log('Token verified successfully for user:', user.username);
        // console.log('Decoded token:', user);
        req.user = user;
        next();
    });
};

const authenticateTeacher = (req, res, next) => {
    authenticateToken(req, res, (err) => {
        if (err) return next(err);
        if (req.user.role !== 'teacher') {
            return res.status(403).json({ message: 'Teacher access required' });
        }
        next();
    });
};

const authenticateStudent = (req, res, next) => {
    authenticateToken(req, res, (err) => {
        if (err) return next(err);
        if (req.user.role !== 'student') {
            return res.status(403).json({ message: 'Student access required' });
        }
        next();
    });
};

module.exports = {
    authenticateToken,
    authenticateTeacher,
    authenticateStudent
};
