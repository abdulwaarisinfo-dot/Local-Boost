export const SUGGESTIONS: Record<string, string[]> = {
  restaurant: ["Dine-in", "Takeaway", "Delivery", "Catering", "Private dining"],
  cafe: ["Coffee", "Tea", "Breakfast", "Lunch", "Pastries", "Wi-Fi"],
  bakery: ["Fresh bread", "Cakes", "Custom orders", "Pastries", "Delivery"],
  salon_barber: ["Haircut", "Colouring", "Beard trim", "Threading", "Blow-dry", "Bridal"],
  clinic_doctor: ["General consultation", "Home visits", "Lab tests", "Vaccination", "Prescriptions"],
  dental: ["Cleaning", "Fillings", "Extraction", "Braces", "Whitening", "X-ray"],
  pharmacy: ["Prescription dispensing", "OTC medicines", "Home delivery", "Blood pressure check"],
  gym: ["Membership", "Personal training", "Group classes", "Cardio", "Weights", "Yoga"],
  clothing: ["Men's wear", "Women's wear", "Kids' wear", "Alterations", "Custom stitching"],
  grocery: ["Fresh produce", "Dairy", "Home delivery", "Bulk orders", "Household items"],
  mobile_electronics: ["Mobile repair", "Screen replacement", "Accessories", "Laptop repair", "CCTV"],
  auto_workshop: ["Oil change", "Tyre change", "Engine repair", "AC service", "Denting & painting"],
  hotel: ["Rooms", "Conference hall", "Restaurant", "Airport transfer", "Laundry"],
  school: ["Tuition", "O Levels", "A Levels", "Montessori", "Online classes", "Sports"],
  real_estate: ["Residential", "Commercial", "Rental", "Property management", "Valuation"],
  other: [],
};

export function getServiceSuggestions(categoryKey: string): string[] {
  return SUGGESTIONS[categoryKey] ?? [];
}

/** All category keys that have an explicit suggestions entry. */
export const SUGGESTION_KEYS: readonly string[] = Object.keys(SUGGESTIONS);
