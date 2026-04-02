export const parseNaturalLanguage = (input: string) => {
  const amountMatch = input.match(/\d+/);
  if (!amountMatch) return null;
  
  const amount = parseInt(amountMatch[0], 10);
  const text = input.replace(amountMatch[0], '').trim().toLowerCase();
  
  let category = 'Other';
  if (text.includes('auto') || text.includes('uber') || text.includes('ola') || text.includes('transport')) category = 'Transport';
  else if (text.includes('swiggy') || text.includes('zomato') || text.includes('food') || text.includes('lunch') || text.includes('dinner')) category = 'Food';
  else if (text.includes('electricity') || text.includes('bill') || text.includes('wifi') || text.includes('utility')) category = 'Utilities';
  else if (text.includes('movie') || text.includes('netflix') || text.includes('entertainment')) category = 'Entertainment';
  else if (text.includes('shopping') || text.includes('clothes') || text.includes('amazon')) category = 'Shopping';
  else if (text.includes('rent')) category = 'Rent';
  else if (text.includes('medicine') || text.includes('health') || text.includes('doctor')) category = 'Health';
  
  return { amount, category, note: text };
};
