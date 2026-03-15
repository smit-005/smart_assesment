const mongoose = require('mongoose');

const teacherSchema = new mongoose.Schema({
    username: String,
    firstName: String,
    lastName: String,
    email: String,
    phone: String,
    school: String,
    experience: String,
    password: String,
});

module.exports = mongoose.model('Teacher', teacherSchema);
