export const FACILITIES_LIST = [
  "Floodlights",
  "Parking",
  "Drinking Water",
  "Changing Room",
  "Washrooms",
  "Air Conditioned",
  "Equipment Rental",
  "Cafeteria",
  "First Aid",
];

export const DAYS_OF_WEEK = [
  { value: 0, short: "Sun", label: "Sunday" },
  { value: 1, short: "Mon", label: "Monday" },
  { value: 2, short: "Tue", label: "Tuesday" },
  { value: 3, short: "Wed", label: "Wednesday" },
  { value: 4, short: "Thu", label: "Thursday" },
  { value: 5, short: "Fri", label: "Friday" },
  { value: 6, short: "Sat", label: "Saturday" },
];

export const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&w=1000&q=80";

export const handleImageError = (e) => {
  if (e.currentTarget.dataset.fallbackApplied) return;
  e.currentTarget.dataset.fallbackApplied = "true";
  e.currentTarget.src = FALLBACK_IMAGE;
};

export const getLocalDateString = (date = new Date()) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

export const getServerBaseUrl = () => {
  const defaultUrl = import.meta.env.PROD ? "/api" : "http://localhost:5000/api";
  const apiUrl = import.meta.env.VITE_API_URL || defaultUrl;
  return apiUrl.replace(/\/api\/?$/, "");
};

export const resolveImageUrl = (src) => {
  if (!src) return FALLBACK_IMAGE;
  if (src.startsWith("http://") || src.startsWith("https://")) return src;
  return `${getServerBaseUrl()}${src.startsWith("/") ? "" : "/"}${src}`;
};
