export const forum = {
  name: 'Strait Forum 2027',
  when: '9–11 September 2027',
  where: 'Tern Quay, Veldhaven',
  reference: 'SF27-014',
  demoCode: '482913',
  maxPeople: 20,
};

export const registrationSteps = [
  { id: 'contact', label: 'Contact', title: 'Who should we contact?' },
  { id: 'people', label: 'People', title: 'Who’s coming?' },
  { id: 'tickets', label: 'Tickets', title: 'Choose your tickets' },
  { id: 'workshop', label: 'Workshop', title: 'Choose a workshop' },
  { id: 'access', label: 'Access', title: 'Food and access needs' },
  { id: 'billing', label: 'Billing', title: 'Add your billing address' },
  { id: 'review', label: 'Review', title: 'Review your registration' },
] as const;

export type RegistrationStep = (typeof registrationSteps)[number]['id'];

export const tickets = [
  { value: 'forum', label: 'Forum pass', price: 85, description: 'Talks, panels and lunch on all three days.' },
  {
    value: 'workshop',
    label: 'Forum and workshop pass',
    price: 115,
    description: 'All three days and a workshop seat.',
  },
];

export const workshopDays = [
  { value: 'thu', label: 'Thursday 9 September' },
  { value: 'fri', label: 'Friday 10 September' },
  { value: 'sat', label: 'Saturday 11 September' },
];

const sessions = [
  'Reading a harbour chart',
  'Writing for passengers',
  'Planning a winter timetable',
  'Drawing an evacuation map',
  'Making a crossing accessible',
];

export function workshopSlots(day: string): { value: string; label: string; disabled: boolean }[] {
  if (!day) return [];
  return Array.from({ length: 10 }, (_, index) => {
    const disabled = day === 'thu' && index === 0;
    return {
      value: `${day}-${index}`,
      label: `${String(index + 8).padStart(2, '0')}:00 — ${sessions[index % sessions.length]}${disabled ? ' (sold out)' : ''}`,
      disabled,
    };
  });
}

export const diets = ['Vegetarian', 'Vegan', 'Gluten-free', 'Nut allergy'].map((label) => ({ value: label, label }));
export const cities = ['Veldhaven', 'Sundholm', 'Skarholm', 'Tarnby'].map((label) => ({ value: label, label }));
export const countries = ['Denmark', 'Germany', 'Netherlands', 'Sweden', 'Other'].map((label) => ({
  value: label,
  label,
}));

export interface Attendee {
  id: string;
  name: string;
}

export const newAttendee = (): Attendee => ({ id: crypto.randomUUID(), name: '' });

export interface RegistrationDraft {
  contact: string;
  email: string;
  phone: string;
  people: readonly Attendee[];
  ticket: string;
  day: string;
  slot: string;
  diets: readonly string[];
  access: string;
  billingName: string;
  street: string;
  city: string;
  postcode: string;
  country: string;
  confirmed: boolean;
}

export const newRegistration: RegistrationDraft = {
  contact: '',
  email: '',
  phone: '',
  people: [{ id: 'first', name: '' }],
  ticket: '',
  day: '',
  slot: '',
  diets: [],
  access: '',
  billingName: '',
  street: '',
  city: '',
  postcode: '',
  country: '',
  confirmed: false,
};
