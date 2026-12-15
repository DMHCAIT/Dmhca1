import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { randomInt } from "crypto";
import crypto from "crypto";
import { createClient } from "@supabase/supabase-js";
import { createOtpEmail } from "@/lib/otp-email";

const OTP_VALIDITY_MINUTES = 15;

const supabase = createClient(
  process.env.VITE_SUPABASE_URL || "",
  process.env.SUPABASE_SERVICE_ROLE_KEY || "",
);

const SendOTPSchema = z.object({
  email: z.string().email("Invalid email"),
  fullName: z.string().optional(),
  interests: z.array(z.string()).optional(),
  mode: z.enum(["signup", "login"]).default("login"),
});

export const sendOTP = createServerFn({ method: "POST" })
  .validator(SendOTPSchema)
  .handler(async ({ data: { email, fullName, interests, mode } }) => {
    try {
      // Check if user exists
      const { data: existingUser, error: lookupError } = await supabase
        .from("users")
        .select("id, full_name")
        .eq("email", email)
        .single();

      // Validation based on mode
      if (mode === "signup" && existingUser) {
        throw new Error("Already have an account? Please login instead");
      }
      if (mode === "login" && !existingUser) {
        throw new Error("No account found. Please signup first");
      }

      // Determine display name
      let displayName = fullName || existingUser?.full_name || "";

      // If signup mode and fullName provided, create user with full_name
      if (mode === "signup" && fullName) {
        const { data: newUser, error: createError } = await supabase
          .from("users")
          .insert({
            email,
            full_name: fullName,
            created_at: new Date().toISOString(),
          })
          .select("full_name")
          .single();

        if (createError && createError.code !== "23505") {
          throw new Error(`Failed to store signup data: ${createError.message}`);
        }

        // Use the inserted full_name for email greeting
        displayName = newUser?.full_name || fullName;
        console.log(`✓ User created: ${email} with name: ${displayName}`);
      }

      console.log(`📧 Email greeting will be: Hello ${displayName || "there"},`);

      // Generate OTP
      const otp = String(randomInt(100000, 999999));
      const otpHash = crypto.createHash("sha256").update(otp).digest("hex");
      const expiresAt = new Date(Date.now() + OTP_VALIDITY_MINUTES * 60 * 1000).toISOString();

      // Store OTP in Supabase
      const { error: dbError } = await supabase.from("otp_tokens").insert({
        email,
        otp_hash: otpHash,
        expires_at: expiresAt,
        verified: false,
      });

      if (dbError) throw new Error(`DB error: ${dbError.message}`);

      // Send OTP email
      const { default: nodemailer } = await import("nodemailer");
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT || 587),
        secure: process.env.SMTP_SECURE === "true",
        auth:
          process.env.SMTP_USER && process.env.SMTP_PASS
            ? {
                user: process.env.SMTP_USER,
                pass: process.env.SMTP_PASS,
              }
            : undefined,
      });
      await transporter.sendMail({
        from: {
          name: "DMHCA",
          address: process.env.SMTP_USER || "noreply@dmhca.in",
        },
        to: email,
        subject: "Your DMHCA Login OTP - Secure Access",
        ...createOtpEmail({ name: displayName, otp, validMinutes: OTP_VALIDITY_MINUTES }),
      });

      return { success: true, message: "OTP sent successfully" };
    } catch (error) {
      console.error("Send OTP error:", error);
      throw new Error(error instanceof Error ? error.message : "Failed to send OTP");
    }
  });
