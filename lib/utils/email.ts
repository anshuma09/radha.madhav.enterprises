import { Resend } from "resend";

let resend: Resend | null = null;
const getResend = () => {
  if (!resend) {
    const key = process.env.RESEND_API_KEY || "";
    resend = new Resend(key || "re_unconfigured_placeholder");
  }
  return resend;
};

const getEmailConfig = (overrides?: {
  companyName?: string;
  supportEmail?: string;
  adminEmail?: string;
  website?: string;
}) => {
  const companyName = overrides?.companyName || "Radha Madhav Enterprises";
  const supportEmail =
    overrides?.supportEmail ||
    process.env.ADMIN_NOTIFICATION_EMAIL ||
    "radhamadhav.enterprises19@gmail.com";
  const adminEmail =
    overrides?.adminEmail ||
    process.env.ADMIN_NOTIFICATION_EMAIL ||
    supportEmail;
  const fromEmail =
    process.env.RESEND_FROM_EMAIL ||
    `${companyName} <orders@radhamadhaventerprises.in>`;
  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL ||
    (overrides?.website ? `https://${overrides.website}` : "https://radhamadhaventerprises.in");

  return { companyName, supportEmail, adminEmail, fromEmail, siteUrl };
};

interface OrderConfirmationEmailProps {
  orderId: string;
  customerName: string;
  items: any[];
  total: number;
  address: string;
  paymentMethod?: string;
  subtotal: number;
  shipping: number;
  tax: number;
  discount: number;
  giftWrap: number;
  companyName?: string;
  supportEmail?: string;
  website?: string;
}

export async function sendOrderConfirmationEmail({
  orderId,
  customerName,
  items,
  total,
  address,
  customerEmail,
  paymentMethod = "upi",
  subtotal,
  shipping,
  discount,
  giftWrap,
  companyName,
  supportEmail,
  website,
}: OrderConfirmationEmailProps & { customerEmail: string }) {
  if (!process.env.RESEND_API_KEY) {
    console.warn("[Email] RESEND_API_KEY not configured. Skipping confirmation email.");
    return { success: false, error: "RESEND_API_KEY not configured" };
  }

  const cfg = getEmailConfig({ companyName, supportEmail, website });
  const methodLower = paymentMethod.toLowerCase();
  const isManualVerification = methodLower === "upi" || methodLower === "bank_transfer";

  const paymentStatusText = isManualVerification
    ? "UPI Payment (Verification Pending)"
    : "Payment Recorded";
  const paymentStatusColor = isManualVerification ? "#B45309" : "#047857";
  const totalAmountColor = isManualVerification ? "#0F172A" : "#047857";

  const sSubtotal = Number(subtotal) || 0;
  const sShipping = Number(shipping) || 0;
  const sDiscount = Number(discount) || 0;
  const sGiftWrap = Number(giftWrap) || 0;
  const sTotal = Number(total) || 0;

  try {
    const { data, error } = await getResend().emails.send({
      from: cfg.fromEmail,
      to: [customerEmail],
      subject: `Order Received - #${orderId} | ${cfg.companyName}`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="margin: 0; padding: 0; background-color: #f8fafc; font-family: 'Inter', Arial, sans-serif; color: #0f172a;">
          <table border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 620px; margin: 32px auto; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
            <tr>
              <td align="center" style="padding: 32px 24px; background-color: #0f172a; color: #ffffff;">
                <h1 style="margin: 0; font-size: 24px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase;">${cfg.companyName}</h1>
                <p style="margin: 6px 0 0 0; font-size: 12px; letter-spacing: 2px; color: #e5a94c; text-transform: uppercase;">Wholesale & Retail Supply Solutions</p>
              </td>
            </tr>

            <tr>
              <td style="padding: 36px 32px;">
                <h2 style="margin: 0 0 12px 0; font-size: 20px; font-weight: 600; color: #0f172a;">Order Registration Confirmation</h2>
                <p style="margin: 0 0 24px 0; font-size: 15px; line-height: 1.6; color: #475569;">
                  Dear ${customerName},<br/><br/>
                  Thank you for placing an order with ${cfg.companyName}. Our desk is verifying your UPI transaction reference and will confirm dispatch shortly.
                </p>

                <table width="100%" style="margin-bottom: 24px; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px;">
                  <tr>
                    <td style="padding: 16px;">
                      <p style="margin: 0 0 4px 0; font-size: 11px; color: #64748b; text-transform: uppercase; letter-spacing: 1px;">Order Reference</p>
                      <p style="margin: 0; font-size: 15px; font-weight: 700; color: #0f172a;">#${orderId}</p>
                    </td>
                    <td style="padding: 16px; text-align: right;">
                      <p style="margin: 0 0 4px 0; font-size: 11px; color: #64748b; text-transform: uppercase; letter-spacing: 1px;">Payment Status</p>
                      <p style="margin: 0; font-size: 15px; font-weight: 600; color: ${paymentStatusColor};">${paymentStatusText}</p>
                    </td>
                  </tr>
                </table>

                <table width="100%" style="border-collapse: collapse; margin-bottom: 24px;">
                  <thead>
                    <tr style="border-bottom: 2px solid #0f172a;">
                      <th align="left" style="padding-bottom: 10px; font-size: 11px; text-transform: uppercase; letter-spacing: 1px; color: #475569;">Item</th>
                      <th align="center" style="padding-bottom: 10px; font-size: 11px; text-transform: uppercase; letter-spacing: 1px; color: #475569;">Qty</th>
                      <th align="right" style="padding-bottom: 10px; font-size: 11px; text-transform: uppercase; letter-spacing: 1px; color: #475569;">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${items
                      .map(
                        (item) => `
                      <tr style="border-bottom: 1px solid #e2e8f0;">
                        <td style="padding: 12px 0; font-size: 14px; color: #0f172a;">${item.product.name}</td>
                        <td align="center" style="padding: 12px 0; font-size: 14px; color: #475569;">${item.quantity}</td>
                        <td align="right" style="padding: 12px 0; font-size: 14px; font-weight: 600; color: #0f172a;">₹${(Number(item.price_at_time || item.product.price) * item.quantity).toLocaleString("en-IN")}</td>
                      </tr>
                    `
                      )
                      .join("")}
                    <tr>
                      <td colspan="2" align="right" style="padding: 16px 10px 4px 0; font-size: 13px; color: #64748b;">Subtotal</td>
                      <td align="right" style="padding: 16px 0 4px 0; font-size: 13px;">₹${sSubtotal.toLocaleString("en-IN")}</td>
                    </tr>
                    ${
                      sDiscount > 0
                        ? `<tr>
                      <td colspan="2" align="right" style="padding: 4px 10px 4px 0; font-size: 13px; color: #047857;">Discount</td>
                      <td align="right" style="padding: 4px 0 4px 0; font-size: 13px; color: #047857;">-₹${sDiscount.toLocaleString("en-IN")}</td>
                    </tr>`
                        : ""
                    }
                    <tr>
                      <td colspan="2" align="right" style="padding: 4px 10px 4px 0; font-size: 13px; color: #64748b;">Shipping</td>
                      <td align="right" style="padding: 4px 0 4px 0; font-size: 13px;">${sShipping === 0 ? "FREE" : `₹${sShipping.toLocaleString("en-IN")}`}</td>
                    </tr>
                    ${
                      sGiftWrap > 0
                        ? `<tr>
                      <td colspan="2" align="right" style="padding: 4px 10px 4px 0; font-size: 13px; color: #64748b;">Corporate Packaging</td>
                      <td align="right" style="padding: 4px 0 4px 0; font-size: 13px;">₹${sGiftWrap.toLocaleString("en-IN")}</td>
                    </tr>`
                        : ""
                    }
                    <tr>
                      <td colspan="2" align="right" style="padding: 14px 10px 0 0; font-size: 15px; font-weight: 600;">Grand Total</td>
                      <td align="right" style="padding: 14px 0 0 0; font-size: 18px; font-weight: 700; color: ${totalAmountColor};">₹${sTotal.toLocaleString("en-IN")}</td>
                    </tr>
                  </tbody>
                </table>

                <div style="padding: 18px; border: 1px solid #e2e8f0; border-radius: 6px; background-color: #f8fafc;">
                  <h3 style="margin: 0 0 8px 0; font-size: 12px; text-transform: uppercase; letter-spacing: 1px; color: #0f172a;">Dispatch Address</h3>
                  <p style="margin: 0; font-size: 14px; line-height: 1.5; color: #475569;">${address}</p>
                </div>
              </td>
            </tr>

            <tr>
              <td align="center" style="padding: 24px; background-color: #f1f5f9; border-top: 1px solid #e2e8f0;">
                <p style="margin: 0; font-size: 12px; color: #64748b; line-height: 1.6;">
                  Need invoice or dispatch assistance? Contact <a href="mailto:${cfg.supportEmail}" style="color: #0f172a; font-weight: 600;">${cfg.supportEmail}</a>
                </p>
                <p style="margin: 10px 0 0 0; font-size: 11px; color: #94a3b8;">
                  © ${new Date().getFullYear()} ${cfg.companyName}. All Rights Reserved.
                </p>
              </td>
            </tr>
          </table>
        </body>
        </html>
      `,
    });

    if (error) {
      console.error("Resend Email Error:", error);
      return { success: false, error };
    }
    return { success: true, data };
  } catch (err) {
    console.error("Resend unexpected error:", err);
    return { success: false, error: err };
  }
}

export async function sendPasswordResetEmail(email: string, name: string, resetLink: string) {
  if (!process.env.RESEND_API_KEY) {
    return { success: false, error: "RESEND_API_KEY not configured" };
  }

  const cfg = getEmailConfig();

  try {
    const { data, error } = await getResend().emails.send({
      from: cfg.fromEmail,
      to: [email],
      subject: `Reset your password - ${cfg.companyName}`,
      html: `
        <!DOCTYPE html>
        <html>
        <body style="margin: 0; padding: 0; background-color: #f8fafc; font-family: 'Inter', Arial, sans-serif; color: #0f172a;">
          <table border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 600px; margin: 32px auto; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
            <tr>
              <td align="center" style="padding: 28px 20px; background-color: #0f172a; color: #ffffff;">
                <h1 style="margin: 0; font-size: 22px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase;">${cfg.companyName}</h1>
              </td>
            </tr>
            <tr>
              <td style="padding: 36px;">
                <h2 style="margin: 0 0 16px 0; font-size: 18px; font-weight: 600;">Password Reset Request</h2>
                <p style="margin: 0 0 24px 0; font-size: 15px; line-height: 1.6; color: #475569;">
                  Dear ${name},<br/><br/>
                  We received a request to reset the password for your ${cfg.companyName} account. Click below to set a new password:
                </p>
                <div style="text-align: center; margin: 32px 0;">
                  <a href="${resetLink}" style="background-color: #0f172a; color: #ffffff; padding: 14px 28px; text-decoration: none; border-radius: 6px; font-size: 14px; font-weight: 600;">Reset Password</a>
                </div>
                <p style="margin: 24px 0 0 0; font-size: 13px; color: #94a3b8;">
                  If you did not request this reset, you can safely ignore this message.
                </p>
              </td>
            </tr>
            <tr>
              <td align="center" style="padding: 20px; background-color: #f1f5f9; font-size: 12px; color: #64748b;">
                © ${new Date().getFullYear()} ${cfg.companyName}
              </td>
            </tr>
          </table>
        </body>
        </html>
      `,
    });

    if (error) {
      console.error("Resend Reset Email Error:", error);
      return { success: false, error };
    }
    return { success: true, data };
  } catch (err) {
    console.error("Resend reset unexpected error:", err);
    return { success: false, error: err };
  }
}

export async function sendAdminNewOrderNotification(order: any) {
  if (!process.env.RESEND_API_KEY) {
    return { success: false, error: "RESEND_API_KEY not configured" };
  }

  const cfg = getEmailConfig();

  try {
    const { data, error } = await getResend().emails.send({
      from: cfg.fromEmail,
      to: [cfg.adminEmail],
      subject: `New Order Received: #${order.id} | ${cfg.companyName}`,
      html: `
        <!DOCTYPE html>
        <html>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #0f172a;">
          <div style="max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
            <div style="background: #0f172a; color: white; padding: 18px 24px;">
              <h2 style="margin:0; font-size: 18px;">New ${order.orderType === "wholesale" ? "Wholesale" : "Retail"} Order Alert</h2>
            </div>
            <div style="padding: 24px;">
              <p><strong>Order ID:</strong> #${order.id}</p>
              <p><strong>Customer:</strong> ${order.shippingAddress?.name || "N/A"} (${order.shippingAddress?.email || "No Email"})</p>
              ${order.companyName ? `<p><strong>Company / Shop:</strong> ${order.companyName}</p>` : ""}
              <p><strong>Phone:</strong> ${order.shippingAddress?.phone || "N/A"}</p>
              <p><strong>Payment Method:</strong> ${(order.paymentMethod || "").toUpperCase()}</p>
              <p><strong>Total Amount:</strong> ₹${Number(order.finalAmount || order.total || 0).toLocaleString("en-IN")}</p>
              <div style="margin-top: 24px;">
                <a href="${cfg.siteUrl}/admin/orders" style="background: #0f172a; color: white; padding: 10px 20px; text-decoration: none; border-radius: 6px; font-weight: 600;">View in Admin Portal</a>
              </div>
            </div>
          </div>
        </body>
        </html>
      `,
    });

    if (error) console.error("Admin Notification Error:", error);
    return { success: !error, data };
  } catch (err) {
    console.error("Admin Notification Catch:", err);
    return { success: false, error: err };
  }
}

export async function sendAdminCancellationNotification(
  orderId: string,
  customerName: string,
  reason?: string
) {
  if (!process.env.RESEND_API_KEY) {
    return { success: false, error: "RESEND_API_KEY not configured" };
  }

  const cfg = getEmailConfig();

  try {
    const { data, error } = await getResend().emails.send({
      from: cfg.fromEmail,
      to: [cfg.adminEmail],
      subject: `Order Cancelled: #${orderId} | ${cfg.companyName}`,
      html: `
        <!DOCTYPE html>
        <html>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #0f172a;">
          <div style="max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
            <div style="background: #1e293b; color: white; padding: 16px 24px;">
              <h2 style="margin:0; font-size: 18px;">Order Cancellation Notice</h2>
            </div>
            <div style="padding: 24px;">
              <p><strong>Order ID:</strong> #${orderId}</p>
              <p><strong>Customer:</strong> ${customerName}</p>
              ${reason ? `<p><strong>Reason:</strong> ${reason}</p>` : ""}
              <div style="margin-top: 20px;">
                <a href="${cfg.siteUrl}/admin/orders" style="background: #0f172a; color: white; padding: 10px 20px; text-decoration: none; border-radius: 6px; font-weight: 600;">Inspect Orders</a>
              </div>
            </div>
          </div>
        </body>
        </html>
      `,
    });

    if (error) console.error("Admin Cancellation Notify Error:", error);
    return { success: !error, data };
  } catch (err) {
    console.error("Admin Cancellation Notify Catch:", err);
    return { success: false, error: err };
  }
}
