/**
 * Production-ready validation utilities for Radha Madhav Enterprises Auth & Checkout
 */

export const validateEmail = (email: string): boolean => {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email.trim());
};

export const validatePhone = (phone: string): boolean => {
  const cleanPhone = phone.replace(/\D/g, "");
  return /^[6-9]\d{9}$/.test(cleanPhone);
};

export const validateGSTIN = (gstin: string): boolean => {
  const clean = gstin.trim().toUpperCase();
  if (!clean) return true; // Optional
  return /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(clean);
};

export interface PasswordStrength {
  score: number;
  label: "Weak" | "Fair" | "Medium" | "Strong";
  checks: {
    length: boolean;
    upper: boolean;
    lower: boolean;
    number: boolean;
    special: boolean;
  };
}

export const calculatePasswordStrength = (password: string): PasswordStrength => {
  const checks = {
    length: password.length >= 8,
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
    number: /[0-9]/.test(password),
    special: /[!@#$%^&*(),.?":{}|<>]/.test(password),
  };

  const score = Object.values(checks).filter(Boolean).length - 1;
  const finalScore = Math.max(0, score);
  const labels: PasswordStrength["label"][] = ["Weak", "Fair", "Medium", "Strong"];

  return {
    score: finalScore,
    label: labels[finalScore] || "Weak",
    checks,
  };
};

export const isStrictPassword = (password: string): boolean => {
  const { checks } = calculatePasswordStrength(password);
  return Object.values(checks).every(Boolean);
};
