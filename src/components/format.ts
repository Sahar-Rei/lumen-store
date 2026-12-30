export const categoryLabel = (category: string) =>
  category.replace(/-/g, ' ').replace(/^./, (letter) => letter.toUpperCase());

export const formatDate = (date: Date) =>
  new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
