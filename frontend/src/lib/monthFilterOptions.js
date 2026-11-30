export function getMonthDropdownOptions({ monthsBack = 84 } = {}) {
  const options = [{ label: "All Months", value: "" }];
  const formatter = new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
  });

  const current = new Date();

  for (let index = 0; index < monthsBack; index += 1) {
    const date = new Date(current.getFullYear(), current.getMonth() - index, 1);
    const month = String(date.getMonth() + 1).padStart(2, "0");

    options.push({
      label: formatter.format(date),
      value: `${date.getFullYear()}-${month}`,
    });
  }

  return options;
}
