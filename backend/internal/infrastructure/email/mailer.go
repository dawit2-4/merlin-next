package email

import (
	"context"
	"crypto/tls"
	"fmt"
	"log"
	"net/smtp"
	"strings"
	"time"

	"github.com/adadiko-org/NEXT/backend/internal/config"
)

type Mailer interface {
	SendVerificationEmail(ctx context.Context, toEmail, token, code string) error
	SendInvitationEmail(ctx context.Context, toEmail, institutionName, inviterName, roleName, acceptURL string, expiresAt time.Time) error
}

type smtpMailer struct {
	cfg config.SMTPConfig
}

func NewMailer(cfg config.SMTPConfig) Mailer {
	return &smtpMailer{cfg: cfg}
}

func (m *smtpMailer) sendRawEmail(toEmail, subject, bodyPlain, bodyHTML, logContext string) error {
	from := m.cfg.From
	if from == "" {
		from = "AdadiNEXT <noreply@adadinext.org>"
	}

	mime := "MIME-Version: 1.0\r\n" +
		fmt.Sprintf("From: %s\r\n", from) +
		fmt.Sprintf("To: %s\r\n", toEmail) +
		fmt.Sprintf("Subject: %s\r\n", subject) +
		"Content-Type: multipart/alternative; boundary=\"boundary_adadinext\"\r\n\r\n" +
		"--boundary_adadinext\r\n" +
		"Content-Type: text/plain; charset=utf-8\r\n\r\n" +
		bodyPlain + "\r\n\r\n" +
		"--boundary_adadinext\r\n" +
		"Content-Type: text/html; charset=utf-8\r\n\r\n" +
		bodyHTML + "\r\n\r\n" +
		"--boundary_adadinext--\r\n"

	addr := fmt.Sprintf("%s:%s", m.cfg.Host, m.cfg.Port)

	// Dispatch email asynchronously so HTTP request is not blocked
	go func() {
		var auth smtp.Auth
		if m.cfg.User != "" && m.cfg.Password != "" {
			auth = smtp.PlainAuth("", m.cfg.User, m.cfg.Password, m.cfg.Host)
		}

		client, err := smtp.Dial(addr)
		if err != nil {
			log.Printf("[EMAIL ERROR] Failed to connect to SMTP server %s: %v", addr, err)
			return
		}
		defer client.Close()

		if ok, _ := client.Extension("STARTTLS"); ok {
			tlsConfig := &tls.Config{
				ServerName:         m.cfg.Host,
				InsecureSkipVerify: true,
			}
			_ = client.StartTLS(tlsConfig)
		}

		if auth != nil {
			if err := client.Auth(auth); err != nil {
				log.Printf("[EMAIL ERROR] SMTP auth failed: %v", err)
				return
			}
		}

		senderEmail := from
		if strings.Contains(from, "<") && strings.Contains(from, ">") {
			start := strings.Index(from, "<") + 1
			end := strings.Index(from, ">")
			senderEmail = from[start:end]
		}

		if err := client.Mail(senderEmail); err != nil {
			log.Printf("[EMAIL ERROR] SMTP Mail failed: %v", err)
			return
		}
		if err := client.Rcpt(toEmail); err != nil {
			log.Printf("[EMAIL ERROR] SMTP Rcpt failed: %v", err)
			return
		}
		w, err := client.Data()
		if err != nil {
			log.Printf("[EMAIL ERROR] SMTP Data failed: %v", err)
			return
		}
		if _, err := w.Write([]byte(mime)); err != nil {
			log.Printf("[EMAIL ERROR] SMTP Write failed: %v", err)
			return
		}
		if err := w.Close(); err != nil {
			log.Printf("[EMAIL ERROR] SMTP Close failed: %v", err)
			return
		}
		log.Printf("[EMAIL SUCCESS] Email sent to %s via %s (%s)", toEmail, addr, logContext)
	}()

	return nil
}

func (m *smtpMailer) SendVerificationEmail(ctx context.Context, toEmail, token, code string) error {
	subject := "Your AdadiNEXT Verification Code: " + code

	bodyPlain := fmt.Sprintf(
		"Welcome to AdadiNEXT!\n\n"+
			"Your 6-digit verification code is: %s\n\n"+
			"Enter this code on the verification screen in your browser to activate your account.\n\n"+
			"This code will expire in 24 hours.\n\n"+
			"If you did not request this, please ignore this email.\n\n"+
			"— The AdadiNEXT Team\n",
		code,
	)

	bodyHTML := fmt.Sprintf(`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f8fafc; margin: 0; padding: 24px; color: #1e293b; }
    .container { max-width: 540px; margin: 0 auto; background: #ffffff; border-radius: 24px; overflow: hidden; box-shadow: 0 10px 30px rgba(0,0,0,0.06); border: 1px solid #e2e8f0; }
    .header { background: #111625; padding: 32px 24px; text-align: center; }
    .logo { font-size: 28px; font-weight: 900; color: #ffffff; letter-spacing: -0.5px; }
    .logo span { color: #FF6000; }
    .content { padding: 36px 28px; text-align: center; }
    h1 { font-size: 22px; font-weight: 800; color: #0f172a; margin-top: 0; margin-bottom: 12px; }
    p { font-size: 14px; line-height: 1.6; color: #64748b; margin: 0 0 24px 0; }
    .code-box { display: inline-block; padding: 18px 36px; background: #FFF7ED; border: 2px dashed #FF6000; border-radius: 18px; margin: 12px 0 24px 0; }
    .code-text { font-size: 36px; font-weight: 800; letter-spacing: 10px; color: #FF6000; font-family: monospace; }
    .footer { padding: 24px; background: #f8fafc; font-size: 12px; color: #94a3b8; text-align: center; border-top: 1px solid #f1f5f9; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="logo">Adadi<span>NEXT</span></div>
    </div>
    <div class="content">
      <h1>Your Verification Code</h1>
      <p>Welcome to AdadiNEXT! Please enter this 6-digit code on the verification screen to activate your account and proceed with setup.</p>
      
      <div class="code-box">
        <div class="code-text">%s</div>
      </div>
      
      <p style="margin-top: 16px; font-size: 12px; color: #94a3b8;">
        This verification code is valid for 24 hours. Do not share it with anyone.
      </p>
    </div>
    <div class="footer">
      AdadiNEXT Learning Platform &bull; Safe, Verified &amp; Personalized
    </div>
  </div>
</body>
</html>`, code)

	return m.sendRawEmail(toEmail, subject, bodyPlain, bodyHTML, "code: "+code)
}

func (m *smtpMailer) SendInvitationEmail(ctx context.Context, toEmail, institutionName, inviterName, roleName, acceptURL string, expiresAt time.Time) error {
	subject := fmt.Sprintf("Invitation to Join %s on AdadiNext", institutionName)
	expiresFormatted := expiresAt.UTC().Format("Monday, January 02, 2006 at 15:04 UTC")

	inviterClause := ""
	if inviterName != "" {
		inviterClause = fmt.Sprintf(" by %s", inviterName)
	}

	bodyPlain := fmt.Sprintf(
		"Hello,\n\n"+
			"You have been invited%s to join %s as an educator (%s) on AdadiNext.\n\n"+
			"To accept the invitation and join the institution, use the link below:\n\n"+
			"%s\n\n"+
			"If you do not have an AdadiNext account, you will be guided through account registration before accepting the invitation.\n\n"+
			"This invitation expires on %s.\n\n"+
			"If you were not expecting this invitation, you can safely ignore this email.\n\n"+
			"Regards,\nAdadiNext Team\n",
		inviterClause, institutionName, roleName, acceptURL, expiresFormatted,
	)

	bodyHTML := fmt.Sprintf(`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f8fafc; margin: 0; padding: 24px; color: #1e293b; }
    .container { max-width: 560px; margin: 0 auto; background: #ffffff; border-radius: 24px; overflow: hidden; box-shadow: 0 10px 30px rgba(0,0,0,0.06); border: 1px solid #e2e8f0; }
    .header { background: #111625; padding: 32px 24px; text-align: center; }
    .logo { font-size: 28px; font-weight: 900; color: #ffffff; letter-spacing: -0.5px; }
    .logo span { color: #FF6000; }
    .content { padding: 36px 32px; }
    h1 { font-size: 22px; font-weight: 800; color: #0f172a; margin-top: 0; margin-bottom: 16px; }
    p { font-size: 14px; line-height: 1.6; color: #475569; margin: 0 0 20px 0; }
    .highlight-card { background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 16px; padding: 18px; margin: 24px 0; }
    .highlight-item { display: flex; justify-content: space-between; font-size: 13px; padding: 6px 0; border-bottom: 1px dashed #E2E8F0; }
    .highlight-item:last-child { border-bottom: none; }
    .highlight-label { color: #64748B; font-weight: 500; }
    .highlight-value { color: #0F172A; font-weight: 700; }
    .btn-container { text-align: center; margin: 32px 0; }
    .btn { display: inline-block; background-color: #FF6000; color: #ffffff !important; font-weight: 700; font-size: 15px; padding: 14px 32px; border-radius: 14px; text-decoration: none; box-shadow: 0 4px 14px rgba(255, 96, 0, 0.35); }
    .footer { padding: 24px; background: #f8fafc; font-size: 12px; color: #94a3b8; text-align: center; border-top: 1px solid #f1f5f9; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="logo">Adadi<span>NEXT</span></div>
    </div>
    <div class="content">
      <h1>Invitation to Join %s on AdadiNext</h1>
      <p>Hello,</p>
      <p>You have been invited%s to join <strong>%s</strong> as an educator on AdadiNext.</p>
      
      <div class="highlight-card">
        <div class="highlight-item"><span class="highlight-label">Institution:</span> <span class="highlight-value">%s</span></div>
        <div class="highlight-item"><span class="highlight-label">Intended Role:</span> <span class="highlight-value">%s</span></div>
        <div class="highlight-item"><span class="highlight-label">Expires On:</span> <span class="highlight-value">%s</span></div>
      </div>

      <div class="btn-container">
        <a href="%s" class="btn" target="_blank" style="color: #ffffff;">Accept Invitation</a>
      </div>

      <p style="font-size: 13px; color: #64748b;">
        If you do not have an AdadiNext account, you will be guided through account registration before accepting the invitation.
      </p>
      <p style="font-size: 12px; color: #94a3b8; margin-top: 24px;">
        This invitation expires on %s. If you were not expecting this invitation, you can safely ignore this email.
      </p>
    </div>
    <div class="footer">
      AdadiNEXT Education Platform &bull; Safe, Verified &amp; Personalized
    </div>
  </div>
</body>
</html>`, institutionName, inviterClause, institutionName, institutionName, roleName, expiresFormatted, acceptURL, expiresFormatted)

	return m.sendRawEmail(toEmail, subject, bodyPlain, bodyHTML, fmt.Sprintf("invitation to %s", institutionName))
}
