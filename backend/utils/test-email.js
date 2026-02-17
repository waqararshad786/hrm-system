require('dotenv').config();
const sendEmail = require('./utils/emailService');

async function testEmail() {
  try {
    console.log('Testing email configuration...');
    console.log('Using email:', process.env.EMAIL_USER);
    
    await sendEmail({
      to: 'waqar321arshad@gmail.com', // Your email
      subject: 'Test Email from HRM System',
      html: '<h1>Test Successful!</h1><p>Email service is working.</p>'
    });
    
    console.log('✅ Test email sent! Check your inbox.');
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

testEmail();