export const API_BASE =
  import.meta.env.VITE_API_BASE ||
  import.meta.env.BASE_URL.replace(/\/$/, '');

export function formatOrderStatus(status) {
  switch (status) {
    case 'NEW':        return 'New';
    case 'IN_QUEUE':   return 'In Queue';
    case 'IN_TRANSIT': return 'In Transit';
    case 'DELIVERED':  return 'Delivered';
    default:           return status || '';
  }
}
