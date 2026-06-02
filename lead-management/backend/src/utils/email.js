const nodemailer = require('nodemailer');
const logger = require('./logger');

const createTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: false,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
};

/**
 * Send an email notification
 * @param {Object} options - { to, subject, html, text }
 */
const sendEmail = async ({ to, subject, html, text }) => {
  try {
    const transporter = createTransporter();
    const info = await transporter.sendMail({
      from: `"Lead Management System" <${process.env.EMAIL_FROM}>`,
      to,
      subject,
      text,
      html,
    });
    logger.info(`Email sent: ${info.messageId} to ${to}`);
    return { success: true, messageId: info.messageId };
  } catch (err) {
    logger.error('Email sending failed:', err);
    return { success: false, error: err.message };
  }
};

const sendLeadAssignmentEmail = async ({ agentEmail, agentName, leadName, leadId }) => {
  return sendEmail({
    to: agentEmail,
    subject: `New Lead Assigned: ${leadName}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #2563eb;">New Lead Assigned to You</h2>
        <p>Hello <strong>${agentName}</strong>,</p>
        <p>A new lead has been assigned to you:</p>
        <div style="background: #f3f4f6; padding: 16px; border-radius: 8px; margin: 16px 0;">
          <p><strong>Lead Name:</strong> ${leadName}</p>
          <p><strong>Lead ID:</strong> ${leadId}</p>
        </div>
        <p>Please log in to the system to view details and take action.</p>
        <p>Best regards,<br/>Lead Management System</p>
      </div>
    `,
    text: `Hello ${agentName}, a new lead "${leadName}" has been assigned to you. Lead ID: ${leadId}`,
  });
};

const sendWelcomeEmail = async ({ email, name, role }) => {
  return sendEmail({
    to: email,
    subject: 'Welcome to Lead Management System',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #2563eb;">Welcome, ${name}!</h2>
        <p>Your account has been created successfully.</p>
        <p><strong>Role:</strong> ${role}</p>
        <p>You can now log in and start using the Lead Management System.</p>
        <p>Best regards,<br/>Lead Management System</p>
      </div>
    `,
    text: `Welcome ${name}! Your account with role "${role}" has been created.`,
  });
};

module.exports = { sendEmail, sendLeadAssignmentEmail, sendWelcomeEmail };
