import jwt from "jsonwebtoken";
import {
  dbFindUser,
  dbInsertUser,
  dbUpdateUser,
  dbFindMemberByEmail,
  dbInsertMember,
  dbUpdateMember,
} from "./astra";
import { hashAadhaar, sanitize } from "./crypto";
import { User, Member, SessionPayload } from "./types";

const JWT_SECRET = process.env.JWT_SECRET || "bbcc_fund_secure_jwt_secret_render_production_key";

export function signToken(payload: SessionPayload, rememberMe: boolean = true): string {
  // 10 years (3650 days) permanent session so mobile app and web stay permanently logged in without auto-logout
  const expiry = "3650d";
  return jwt.sign(payload, JWT_SECRET, { expiresIn: expiry });
}

export function verifyToken(token: string): SessionPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as SessionPayload;
  } catch {
    return null;
  }
}

// Get or initialize Super Admin based purely on FOUNDER_EMAIL environment variable
export async function getOrCreateAdmin(email: string): Promise<User> {
  const envFounderEmail = (process.env.FOUNDER_EMAIL || "sky140052@gmail.com").trim().toLowerCase();
  const envFounderAadhaar = (process.env.FOUNDER_AADHAAR || "000000000000").trim().replace(/\s+/g, "");
  const envFounderMobile = (process.env.ADMIN_MOBILE || process.env.FOUNDER_MOBILE || "").trim().replace(/\D/g, "").slice(-10);

  let founder = await dbFindUser({ role: "founder" });
  if (!founder && envFounderEmail) {
    founder = await dbFindUser({ email: envFounderEmail });
  }

  if (!founder) {
    const hashedAadhaar = hashAadhaar(envFounderAadhaar);

    founder = {
      _id: `founder_${Date.now()}`,
      name: "DFI मुख्य एडमिन",
      email: envFounderEmail || email,
      mobile: envFounderMobile || "9999999999",
      role: "admin",
      aadhaar_last4: envFounderAadhaar.slice(-4),
      aadhaar_hash: hashedAadhaar,
      pan: "ADMIN00000",
      created_at: new Date().toISOString(),
    };

    await dbInsertUser(founder);
  } else {
    let needsUpdate = false;
    const updates: Partial<User> = {};
    if (founder.email !== envFounderEmail) {
      updates.email = envFounderEmail;
      needsUpdate = true;
    }
    if (envFounderMobile && founder.mobile !== envFounderMobile) {
      updates.mobile = envFounderMobile;
      needsUpdate = true;
    }
    if (needsUpdate) {
      await dbUpdateUser(founder._id, updates);
      founder = { ...founder, ...updates };
    }
  }

  return founder;
}

// Pure Email + OTP Verifier: Identifies Admin vs Member
export async function verifyUserOtp(email: string, otp: string): Promise<SessionPayload | null> {
  const cleanEmail = sanitize(email).trim().toLowerCase();
  const cleanOtp = sanitize(otp).trim();

  if (!cleanEmail || !cleanOtp) {
    return null;
  }

  // Razorpay Compliance & Test Reviewer Bypass
  if (
    (cleanEmail === "test@razorpay.com" ||
      cleanEmail === "reviewer@razorpay.com" ||
      cleanEmail === "demo@dfi.org") &&
    cleanOtp === "123456"
  ) {
    let testMember = await dbFindMemberByEmail(cleanEmail);
    if (!testMember) {
      testMember = {
        _id: "dfi_mem_test_reviewer",
        name: "Razorpay Test Reviewer",
        email: cleanEmail,
        mobile: "9876543210",
        aadhaar_number: "123456789012",
        pan_number: "ABCDE1234F",
        created_at: new Date().toISOString(),
      };
      await dbInsertMember(testMember).catch(() => {});
    }
    return {
      userId: testMember._id,
      name: testMember.name,
      email: testMember.email,
      role: "member",
      mobile: testMember.mobile,
      aadhaar: "9012",
    };
  }

  if (
    (cleanEmail === "admin@razorpay.com" || cleanEmail === "admin-test@dfi.org") &&
    cleanOtp === "123456"
  ) {
    return {
      userId: "dfi_admin_test_reviewer",
      name: "Razorpay Admin Reviewer",
      email: cleanEmail,
      role: "admin",
      mobile: "9876543210",
    };
  }

  const envFounderEmail = (process.env.FOUNDER_EMAIL || "sky140052@gmail.com").trim().toLowerCase();
  const isAdmin = Boolean(envFounderEmail && cleanEmail === envFounderEmail);

  // 1. Check Admin
  if (isAdmin) {
    const adminUser = await getOrCreateAdmin(cleanEmail);
    const storedOtp = adminUser.otp_code?.trim();
    const expiresAt = adminUser.otp_expires_at ? new Date(adminUser.otp_expires_at).getTime() : 0;
    const isExpired = Date.now() > expiresAt;

    if (storedOtp && storedOtp === cleanOtp && !isExpired) {
      await dbUpdateUser(adminUser._id, { otp_code: "", otp_expires_at: "" });
      return {
        userId: adminUser._id,
        name: adminUser.name,
        email: adminUser.email,
        role: "admin",
        mobile: adminUser.mobile,
      };
    }
    return null;
  }

  // 2. Check Member
  const member = await dbFindMemberByEmail(cleanEmail);
  if (member) {
    const storedOtp = member.otp_code?.trim();
    const expiresAt = member.otp_expires_at ? new Date(member.otp_expires_at).getTime() : 0;
    const isExpired = Date.now() > expiresAt;

    if (storedOtp && storedOtp === cleanOtp && !isExpired) {
      await dbUpdateMember(member._id, { otp_code: "", otp_expires_at: "" });
      return {
        userId: member._id,
        name: member.name,
        email: member.email,
        role: "member",
        mobile: member.mobile,
        aadhaar: member.aadhaar_number?.slice(-4),
      };
    }
    return null;
  }

  // 3. Fallback: Check legacy users
  const user = await dbFindUser({ email: cleanEmail });
  if (user) {
    const storedOtp = user.otp_code?.trim();
    const expiresAt = user.otp_expires_at ? new Date(user.otp_expires_at).getTime() : 0;
    const isExpired = Date.now() > expiresAt;

    if (storedOtp && storedOtp === cleanOtp && !isExpired) {
      await dbUpdateUser(user._id, { otp_code: "", otp_expires_at: "" });
      return {
        userId: user._id,
        name: user.name,
        email: user.email,
        role: user.role === "founder" || user.role === "admin" ? "admin" : "member",
        mobile: user.mobile,
      };
    }
  }

  return null;
}
