const mongoose = require('mongoose');
const Teacher = require('./models/Teacher');
const jwt = require('jsonwebtoken');
const http = require('http');

const JWT_SECRET = process.env.JWT_SECRET || 'quiz-app-secret-key-2024';

async function testStatistics() {
    try {
        // 1. Connect to MongoDB
        await mongoose.connect('mongodb://localhost:27017/quizapp', {
            useNewUrlParser: true,
            useUnifiedTopology: true
        });
        console.log('✅ Connected to MongoDB');

        // 2. Find any teacher
        const teacher = await Teacher.findOne();
        if (!teacher) {
            console.log('❌ No teachers found in database');
            return;
        }
        console.log('👤 Found teacher:', teacher.username);

        // 3. Create a test token
        const token = jwt.sign(
            { 
                id: teacher._id.toString(), 
                username: teacher.username,
                role: 'teacher' 
            },
            JWT_SECRET,
            { expiresIn: '1h' }
        );
        console.log('🔑 Test token created');

        // 4. Send request to statistics endpoint
        const options = {
            hostname: 'localhost',
            port: 3000,
            path: '/api/teachers/statistics', // ✅ adjust if needed
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        };

        const result = await new Promise((resolve, reject) => {
            const req = http.request(options, (res) => {
                let data = '';
                res.on('data', chunk => data += chunk);
                res.on('end', () => {
                    try {
                        const jsonData = JSON.parse(data);
                        if (res.statusCode === 200) {
                            console.log('✅ Statistics endpoint working!');
                            console.log('Overview:', jsonData.overview);
                            console.log('Top students count:', jsonData.topStudents?.length);
                            console.log('Quiz stats count:', jsonData.quizStats?.length);
                            console.log('Recent activity count:', jsonData.recentActivity?.length);
                            resolve(jsonData);
                        } else {
                            console.error('❌ Failed with status', res.statusCode);
                            console.error('Response body:', jsonData);
                            reject(new Error(`HTTP ${res.statusCode}: ${jsonData.message}`));
                        }
                    } catch (error) {
                        console.error('❌ Failed to parse response:', data);
                        reject(error);
                    }
                });
            });

            req.on('error', (error) => {
                console.error('❌ Request error:', error);
                reject(error);
            });

            req.end();
        });

        return result;

    } catch (error) {
        console.error('❌ Test failed:', error);
    } finally {
        await mongoose.disconnect();
        console.log('🔌 Disconnected from MongoDB');
    }
}

// Run directly
if (require.main === module) {
    testStatistics();
}

module.exports = { testStatistics };
