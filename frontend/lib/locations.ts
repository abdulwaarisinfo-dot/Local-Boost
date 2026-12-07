export interface Country {
  name: string;
  code: string;
  callingCode: string;
}

export const COUNTRIES: Country[] = [
  { name: "Pakistan",          code: "PK", callingCode: "+92"  },
  { name: "Afghanistan",       code: "AF", callingCode: "+93"  },
  { name: "Bangladesh",        code: "BD", callingCode: "+880" },
  { name: "Canada",            code: "CA", callingCode: "+1"   },
  { name: "China",             code: "CN", callingCode: "+86"  },
  { name: "Egypt",             code: "EG", callingCode: "+20"  },
  { name: "France",            code: "FR", callingCode: "+33"  },
  { name: "Germany",           code: "DE", callingCode: "+49"  },
  { name: "India",             code: "IN", callingCode: "+91"  },
  { name: "Indonesia",         code: "ID", callingCode: "+62"  },
  { name: "Iran",              code: "IR", callingCode: "+98"  },
  { name: "Iraq",              code: "IQ", callingCode: "+964" },
  { name: "Ireland",           code: "IE", callingCode: "+353" },
  { name: "Jordan",            code: "JO", callingCode: "+962" },
  { name: "Kuwait",            code: "KW", callingCode: "+965" },
  { name: "Malaysia",          code: "MY", callingCode: "+60"  },
  { name: "Nepal",             code: "NP", callingCode: "+977" },
  { name: "Nigeria",           code: "NG", callingCode: "+234" },
  { name: "Oman",              code: "OM", callingCode: "+968" },
  { name: "Qatar",             code: "QA", callingCode: "+974" },
  { name: "Saudi Arabia",      code: "SA", callingCode: "+966" },
  { name: "South Africa",      code: "ZA", callingCode: "+27"  },
  { name: "Sri Lanka",         code: "LK", callingCode: "+94"  },
  { name: "Turkey",            code: "TR", callingCode: "+90"  },
  { name: "UAE",               code: "AE", callingCode: "+971" },
  { name: "United Kingdom",    code: "GB", callingCode: "+44"  },
  { name: "United States",     code: "US", callingCode: "+1"   },
  { name: "Other",             code: "",   callingCode: ""     },
];

export const PK_CITIES = [
  "Karachi",
  "Lahore",
  "Faisalabad",
  "Islamabad",
  "Rawalpindi",
  "Multan",
  "Peshawar",
  "Quetta",
  "Gujranwala",
  "Sialkot",
  "Hyderabad",
  "Bahawalpur",
  "Sargodha",
  "Sukkur",
  "Abbottabad",
];

export function getCallingCode(countryName: string): string {
  return COUNTRIES.find((c) => c.name === countryName)?.callingCode ?? "";
}
