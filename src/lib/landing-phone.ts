import {
  getCountryCallingCode,
  isSupportedCountry,
  parsePhoneNumberFromString,
  type CountryCode,
} from "libphonenumber-js";

const requestedCountryCodes = `
  AF AL DZ AS AD AO AI AG AR AM AW AU AT AZ BS BH BD BB BY BE BZ BJ BM BT BO BQ BA BW BR VG
  BN BG BF BI KH CM CA CV KY CF TD CL CN CX CC CO KM CK CR CI HR CU CW CY CZ CD DK DJ DM DO
  EC EG SV GQ ER EE SZ ET FK FO FJ FI FR GF PF GA GM GE DE GH GI GR GL GD GP GU GT GG GN GW
  GY HT HN HK HU IS IN ID IR IQ IE IM IL IT JM JP JE JO KZ KE KI XK KW KG LA LV LB LS LR LY
  LI LT LU MO MG MW MY MV ML MT MH MQ MR MU YT MX FM MD MC MN ME MS MA MZ MM NA NR NP NL NC
  NZ NI NE NG NU KP MK MP NO OM PK PW PS PA PG PY PE PH PL PT PR QA CG RE RO RU RW BL SH KN
  LC MF PM VC WS SM ST SA SN RS SC SL SG SX SK SI SB SO ZA KR SS ES LK SD SR SE CH SY TW TJ
  TZ TH TL TG TK TO TT TN TR TM TC TV VI UG UA AE GB US UY UZ VU VA VE VN WF YE ZM ZW
`
  .trim()
  .split(/\s+/);

const countryNames: Partial<Record<CountryCode, string>> = {
  AG: "Antigua and Barbuda",
  BA: "Bosnia and Herzegovina",
  BL: "Saint Barthélemy",
  BQ: "Bonaire, Sint Eustatius and Saba",
  CD: "Democratic Republic of the Congo",
  CG: "Republic of the Congo",
  FK: "Falkland Islands",
  HK: "Hong Kong",
  KN: "Saint Kitts and Nevis",
  LC: "Saint Lucia",
  MF: "Saint Martin",
  MM: "Myanmar",
  MO: "Macau",
  PM: "Saint Pierre and Miquelon",
  PS: "Palestine",
  SH: "Saint Helena",
  ST: "São Tomé and Príncipe",
  TC: "Turks and Caicos Islands",
  TR: "Türkiye (Turkey)",
  TT: "Trinidad and Tobago",
  VC: "Saint Vincent and the Grenadines",
  WF: "Wallis and Futuna",
};

const areaCodes: Partial<Record<CountryCode, string>> = {
  AS: "684",
  AI: "264",
  AG: "268",
  BS: "242",
  BB: "246",
  BM: "441",
  VG: "284",
  KY: "345",
  DM: "767",
  GD: "473",
  GU: "671",
  GG: "1481",
  IM: "1624",
  JE: "1534",
  MS: "664",
  MP: "670",
  KN: "869",
  LC: "758",
  VC: "784",
  SX: "721",
  TT: "868",
  TC: "649",
  VI: "340",
};

const multipleAreaCodes: Partial<Record<CountryCode, string[]>> = {
  DO: ["809", "829", "849"],
  JM: ["876", "658"],
  PR: ["787", "939"],
};

const names = new Intl.DisplayNames(["en"], { type: "region" });

export const landingPhoneCountries = requestedCountryCodes.map((code) => {
  if (!isSupportedCountry(code)) throw new Error(`Unsupported phone country: ${code}`);
  const callingCode = getCountryCallingCode(code);
  const area = areaCodes[code];
  const alternatives = multipleAreaCodes[code];
  const dial = alternatives
    ? alternatives.map((item) => `+${callingCode} ${item}`).join(" / ")
    : `+${callingCode}${area ? ` ${area}` : ""}`;
  return {
    code,
    name: countryNames[code] || names.of(code) || code,
    dial,
    prefix: area ? `+${callingCode}${area}` : undefined,
    areaCodeRequired: Boolean(alternatives),
  };
});

export function parseLandingPhone(value: string, country: (typeof landingPhoneCountries)[number]) {
  const input = value.trim();
  if (!/^[\d\s().-]+$/.test(input)) return null;
  const national = parsePhoneNumberFromString(input, country.code);
  if (national?.isPossible()) return national.number;
  if (!country.prefix) return null;
  const withAreaCode = parsePhoneNumberFromString(`${country.prefix}${input.replace(/\D/g, "")}`);
  return withAreaCode?.isPossible() ? withAreaCode.number : null;
}
