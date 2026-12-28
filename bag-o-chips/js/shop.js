// Opening hours, shared by the home screen and the bag builder.
import { SHOP } from '../menu.js';

export function openState(now = new Date()) {
  const ist = new Date(now.getTime() + (now.getTimezoneOffset() + 330) * 60000);
  const today = SHOP.openDays.includes(ist.getDay());
  if (today && ist.getHours() >= SHOP.openHour) return 'Open now, until midnight';
  if (today) return 'Opens today at 7 PM';
  return 'Closed today. ' + SHOP.hoursText;
}

// Goes up by one every Thursday, so a whole weekend shares one number.
export const weekNo = (now = Date.now()) => Math.floor((now + 5.5 * 36e5) / 6048e5);
