export const minimumPasswordLength = 10;
const passwordRequirementsMessage = "Parola trebuie să conțină cel puțin 10 caractere, dintre care cel puțin un caracter special.";
export const compromisedPasswordMessage = "Această parolă este prea comună sau a apărut într-o breșă de date. Alege alta.";

export const passwordErrorMessages = {
  PASSWORD_TOO_SHORT: passwordRequirementsMessage,
  PASSWORD_SPECIAL_REQUIRED: passwordRequirementsMessage,
  PASSWORD_COMPROMISED: compromisedPasswordMessage,
} as const;

function passwordProblem(code: keyof typeof passwordErrorMessages) {
  return { code, message: passwordErrorMessages[code] } as const;
}

export function checkNewPassword(password: string) {
  if (Array.from(password).length < minimumPasswordLength) {
    return passwordProblem("PASSWORD_TOO_SHORT");
  }
  if (!/[\p{P}\p{S}]/u.test(password)) {
    return passwordProblem("PASSWORD_SPECIAL_REQUIRED");
  }
  // Reject predictable repeats and service-specific defaults before the breach check.
  const value = password.normalize("NFKC").trim().toLowerCase();
  if (!value || /^([\s\S]{1,8})\1+$/u.test(value) ||
      /^(?:universident|password|parola|qwerty|letmein|1234567890)[\d\W_]*$/u.test(value)) {
    return passwordProblem("PASSWORD_COMPROMISED");
  }
}
