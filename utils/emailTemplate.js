// emailTemplate.js
const generateEmailTemplate = ({
  firstName = '',
  subject = 'Todo App',
  content = '',
  siteUrl = 'http://localhost:3000',
}) => {
  return `
    <div style="
      font-family: Arial, sans-serif;
      max-width: 600px;
      margin: auto;
      background: #ffffff;
      border-radius: 10px;
      overflow: hidden;
      border: 1px solid #e5e7eb;
    ">

      <!-- Header -->
      <div style="
        padding: 24px;
        text-align: center;
        background: #111827;
        color: #ffffff;
      ">
        <h1 style="
          margin: 0;
          font-size: 22px;
          font-weight: 600;
        ">
          ${subject}
        </h1>
      </div>

      <!-- Body -->
      <div style="
        padding: 28px;
        color: #111827;
        font-size: 15px;
        line-height: 1.6;
      ">
        ${content}
      </div>

      <!-- Footer -->
      <div style="
        padding: 20px;
        text-align: center;
        font-size: 13px;
        color: #6b7280;
        border-top: 1px solid #e5e7eb;
      ">
        <p style="margin: 0;">
          © ${new Date().getFullYear()} Todo App
        </p>
        <p style="margin: 6px 0 0;">
          <a href="${siteUrl}" style="color:#4f46e5; text-decoration:none;">
            Visit Todo App
          </a>
        </p>
      </div>

    </div>
  `;
};

export default generateEmailTemplate;
