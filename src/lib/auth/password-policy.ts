export const minimumPasswordLength = 15;
export const compromisedPasswordMessage = "Această parolă este prea comună sau a apărut într-o breșă de date. Alege alta.";

export function checkNewPassword(password: string) {
  if (Array.from(password).length < minimumPasswordLength) {
    return { code: "PASSWORD_TOO_SHORT", message: "Parola trebuie să conțină cel puțin 15 caractere." };
  }
  // Reject predictable repeats and service-specific defaults before the breach check.
  const value = password.normalize("NFKC").trim().toLowerCase();
  if (!value || /^([\s\S]{1,8})\1+$/u.test(value) ||
      /^(?:universident|password|parola|qwerty|letmein|1234567890)[\d\W_]*$/u.test(value)) {
    return { code: "PASSWORD_COMPROMISED", message: compromisedPasswordMessage };
  }
}
