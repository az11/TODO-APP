export const categories = [
  { id: 'work', label: 'Delo', color: 'bg-blue-500', icon: '💼' },
  { id: 'personal', label: 'Osebno', color: 'bg-green-500', icon: '🏠' },
  { id: 'shopping', label: 'Nakupi', color: 'bg-purple-500', icon: '🛒' },
  { id: 'health', label: 'Zdravje', color: 'bg-red-500', icon: '❤️' },
  { id: 'finance', label: 'Finance', color: 'bg-yellow-500', icon: '💰' },
  { id: 'other', label: 'Ostalo', color: 'bg-gray-500', icon: '📌' }
];

export function getCategoryInfo(categoryId) {
  return categories.find(c => c.id === categoryId) || categories[categories.length - 1];
}
