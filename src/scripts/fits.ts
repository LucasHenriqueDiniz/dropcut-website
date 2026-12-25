import type { Lang } from '../lib/copy';
import { LENGTHS, describe } from '../lib/fits';

const root = document.querySelector<HTMLElement>('[data-fits]')!;
const find = <T extends HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
const picture = find('.picture');
const after = find<HTMLImageElement>('[data-after]');
const split = find<HTMLInputElement>('[data-split]');
const length = find<HTMLInputElement>('[data-length]');
const lang = root.dataset.lang as Lang;

function update() {
  const size = Number(find<HTMLInputElement>('input[name=size]:checked').value);
  const result = describe(lang, size, LENGTHS[Number(length.value)]);
  find('[data-size-name]').textContent = `${size} MB`;
  find('[data-length-name]').textContent = result.length;
  find('[data-words]').textContent = result.words;
  find('[data-detail]').textContent = result.detail;
  length.setAttribute('aria-valuetext', result.length);
  const source = `/frames/${result.level}.webp`;
  if (after.getAttribute('src') !== source) after.src = source;
}

split.addEventListener('input', () => picture.style.setProperty('--cut', `${split.value}%`));
length.addEventListener('input', update);
for (const radio of root.querySelectorAll('input[name=size]')) radio.addEventListener('change', update);
// Browsers restore the sliders when someone comes back to the page.
picture.style.setProperty('--cut', `${split.value}%`);
update();
