export function formatCurrency(value, currency = "ARS", locale = "es-AR") {
  const formatted = new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(value || 0);

  if (currency === "ARS") {
    return formatted.replace("$", "AR$");
  }

  return formatted;
}
