import '../components/app-header.js';
import '../components/app-footer.js';
import '../components/announcement-list.js';
import { listParkingLots } from '../mock/parking-lots.js';

const lots = await listParkingLots();
for (const element of document.querySelectorAll('[data-lots]')) {
  const names = lots.filter((lot) => lot.campus === element.dataset.lots).map((lot) => lot.name);
  element.textContent = names.join('、') || '目前沒有開放的停車場';
}
