const COMMON_GROUP = {
  label: "US and Canada",
  options: [
    { label: "Eastern Time", value: "America/New_York" },
    { label: "Central Time", value: "America/Chicago" },
    { label: "Mountain Time", value: "America/Denver" },
    { label: "Arizona Time", value: "America/Phoenix" },
    { label: "Pacific Time", value: "America/Los_Angeles" },
    { label: "Alaska Time", value: "America/Anchorage" },
    { label: "Hawaii Time", value: "Pacific/Honolulu" },
    { label: "Atlantic Time", value: "America/Halifax" },
    { label: "Newfoundland Time", value: "America/St_Johns" },
  ],
};

/** For example, "Eastern Time" for `America/New_York`. */
export const formatTimezoneName = (timezone: string) =>
  new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    timeZoneName: "longGeneric",
  })
    .formatToParts()
    .find(({ type }) => type === "timeZoneName")?.value ?? timezone;

/**
 * Every time zone this browser knows, grouped by region, with the likely ones
 * first. Browsers disagree on some names, so the club's own is added if it's
 * missing.
 */
export const getTimezoneGroups = (current: string) => {
  const commonValues = new Set(COMMON_GROUP.options.map(({ value }) => value));

  const timezones = new Set(Intl.supportedValuesOf("timeZone"));
  const regions = new Map<string, { label: string; value: string }[]>();

  for (const value of timezones) {
    const [region = value, ...place] = value.split("/");

    if (!commonValues.has(value)) {
      const options = regions.get(region) ?? [];
      const label = place.join(", ").replaceAll("_", " ");

      options.push({ label, value });
      regions.set(region, options);
    }
  }

  const isMissing = !timezones.has(current) && !commonValues.has(current);
  const currentOption = { label: formatTimezoneName(current), value: current };

  return [
    ...(isMissing ? [{ label: "Current", options: [currentOption] }] : []),
    COMMON_GROUP,
    ...[...regions].map(([label, options]) => ({ label, options })),
  ];
};
