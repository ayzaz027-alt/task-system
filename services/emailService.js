const nodemailer = require('nodemailer');

// Create transporter
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: process.env.SMTP_PORT || 587,
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

const emailService = {
  // Send welcome email
  sendWelcomeEmail: async (email, username) => {
    try {
      await transporter.sendMail({
        from: process.env.SMTP_FROM || '"Trello Clone" <noreply@trelloclone.com>',
        to: email,
        subject: 'Welcome to Trello Clone!',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #0079bf;">Welcome to Trello Clone, ${username}!</h2>
            <p>Thank you for signing up. You can now start creating boards and managing your tasks.</p>
            <p>Get started by creating your first board!</p>
            <p style="color: #666; font-size: 12px;">If you didn't create this account, please ignore this email.</p>
          </div>
        `,
      });
    } catch (error) {
      console.error('Error sending welcome email:', error);
    }
  },

  // Send card assignment notification
  sendCardAssignmentEmail: async (email, username, cardTitle, boardTitle) => {
    try {
      await transporter.sendMail({
        from: process.env.SMTP_FROM || '"Trello Clone" <noreply@trelloclone.com>',
        to: email,
        subject: `You've been assigned to: ${cardTitle}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #0079bf;">New Card Assignment</h2>
            <p>Hi ${username},</p>
            <p>You have been assigned to the card: <strong>${cardTitle}</strong></p>
            <p>Board: <strong>${boardTitle}</strong></p>
            <p><a href="${process.env.CLIENT_URL}" style="background-color: #0079bf; color: white; padding: 10px 20px; text-decoration: none; border-radius: 3px; display: inline-block;">View Card</a></p>
          </div>
        `,
      });
    } catch (error) {
      console.error('Error sending assignment email:', error);
    }
  },

  // Send due date reminder
  sendDueDateReminder: async (email, username, cardTitle, dueDate) => {
    try {
      await transporter.sendMail({
        from: process.env.SMTP_FROM || '"Trello Clone" <noreply@trelloclone.com>',
        to: email,
        subject: `Reminder: ${cardTitle} is due soon`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #eb5a46;">Due Date Reminder</h2>
            <p>Hi ${username},</p>
            <p>The card <strong>${cardTitle}</strong> is due on <strong>${new Date(dueDate).toLocaleDateString()}</strong></p>
            <p><a href="${process.env.CLIENT_URL}" style="background-color: #eb5a46; color: white; padding: 10px 20px; text-decoration: none; border-radius: 3px; display: inline-block;">View Card</a></p>
          </div>
        `,
      });
    } catch (error) {
      console.error('Error sending due date reminder:', error);
    }
  },

  // Send comment notification
  sendCommentNotification: async (email, username, commenterName, cardTitle, commentText) => {
    try {
      await transporter.sendMail({
        from: process.env.SMTP_FROM || '"Trello Clone" <noreply@trelloclone.com>',
        to: email,
        subject: `New comment on: ${cardTitle}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #0079bf;">New Comment</h2>
            <p>Hi ${username},</p>
            <p><strong>${commenterName}</strong> commented on <strong>${cardTitle}</strong>:</p>
            <blockquote style="background-color: #f4f5f7; padding: 10px; border-left: 3px solid #0079bf; margin: 15px 0;">
              ${commentText}
            </blockquote>
            <p><a href="${process.env.CLIENT_URL}" style="background-color: #0079bf; color: white; padding: 10px 20px; text-decoration: none; border-radius: 3px; display: inline-block;">View Comment</a></p>
          </div>
        `,
      });
    } catch (error) {
      console.error('Error sending comment notification:', error);
    }
  },

  // Send board invitation
  sendBoardInvitation: async (email, username, inviterName, boardTitle) => {
    try {
      await transporter.sendMail({
        from: process.env.SMTP_FROM || '"Trello Clone" <noreply@trelloclone.com>',
        to: email,
        subject: `${inviterName} invited you to join ${boardTitle}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #0079bf;">Board Invitation</h2>
            <p>Hi ${username},</p>
            <p><strong>${inviterName}</strong> has invited you to collaborate on the board: <strong>${boardTitle}</strong></p>
            <p><a href="${process.env.CLIENT_URL}" style="background-color: #0079bf; color: white; padding: 10px 20px; text-decoration: none; border-radius: 3px; display: inline-block;">View Board</a></p>
          </div>
        `,
      });
    } catch (error) {
      console.error('Error sending board invitation:', error);
    }
  },
};

module.exports = emailService;
