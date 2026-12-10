import { catalogue } from './catalogue-data.js';

export const materialLabels = { upvc: 'PVC / uPVC', cpvc: 'CPVC', pe: 'Polyethylene' };
export const facetNames = ['application', 'material', 'standard', 'size'];
export const initialFilters = { search: '', application: '', material: '', standard: '', size: '' };
export const sourcePdf = 'https://plastico.odoo.com/web/content/26161?unique=d9306bb2650c9ba645e196b7ad97a929dc133749';

function normalize(value) {
  return value
    .toLowerCase()
    .replace(/[٠-٩]/g, digit => String(digit.charCodeAt(0) - 1632))
    .replace(/[۰-۹]/g, digit => String(digit.charCodeAt(0) - 1776))
    .replace(/[\u064b-\u065f\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/٫/g, '.')
    .replace(/بوصات|انش/g, 'بوصة')
    .replace(/(\d)(مم|بوصة)/g, '$1 $2')
    .replaceAll('¼', ' 1/4')
    .replaceAll('½', ' 1/2')
    .replaceAll('¾', ' 3/4')
    .replace(/\b(?:inches|inch)\b/g, 'in')
    .replace(/(\d)(mm|in)\b/g, '$1 $2')
    .replace(/\b(dn|pn|sn|sdr)(?=\d)/g, '$1 ')
    .replace(/[^a-z0-9./\u0621-\u064a]+/g, ' ')
    .trim();
}

function words(value) {
  return normalize(value).split(/\s+/).filter(Boolean);
}

export function indexRanges({ t, formatSize }) {
  return catalogue.map(entry => {
    const labels = [
      entry.title, entry.application, entry.material, entry.standard,
      ...(entry.aliases ?? []),
      ...entry.columns.map(column => column.group ?? ''),
    ];
    const entryWords = words([...labels, ...labels.map(label => t(label))].join(' '));
    return {
      entry,
      rows: entry.rows.map(row => ({
        row,
        keywords: [...entryWords, ...words([...row.sizes, ...row.sizes.map(formatSize)].join(' '))],
      })),
    };
  });
}

export function matchRanges(index, filters, except) {
  const query = words(filters.search);
  const matches = [];
  for (const { entry, rows } of index) {
    const allowed = ['application', 'material', 'standard'].every(name =>
      name === except || !filters[name] || entry[name] === filters[name],
    );
    if (!allowed) continue;

    const matchingRows = rows.filter(({ row, keywords }) => {
      if (except !== 'size' && filters.size && !row.sizes.includes(filters.size)) return false;
      return query.every(term => {
        const exact = /^\d|^(?:in|mm|dn|pn|sn|sdr|مم|بوصة)$/.test(term);
        return exact ? keywords.includes(term) : keywords.some(word => word.startsWith(term));
      });
    }).map(({ row }) => row);
    if (matchingRows.length) matches.push({ entry, rows: matchingRows });
  }
  return matches;
}

export function facetOptions(name, matches, active, { t, language }) {
  const values = name === 'size'
    ? matches.flatMap(({ rows }) => rows.flatMap(row => row.sizes))
    : matches.map(({ entry }) => entry[name]);
  if (name === 'material') values.push(materialLabels.pe);
  if (active) values.push(active);
  const collator = new Intl.Collator(language, { numeric: true, sensitivity: 'base' });
  return [...new Set(values)].sort((a, b) => collator.compare(t(a), t(b)));
}

const sizeGroups = ['Inch sizes', 'DN sizes', 'Millimetre sizes', 'Other nominal sizes and duct numbers'];
function sizeGroup(value) {
  if (value.endsWith(' in')) return sizeGroups[0];
  if (value.startsWith('DN ')) return sizeGroups[1];
  if (/^\d+(?:\.\d+)? mm$/.test(value)) return sizeGroups[2];
  return sizeGroups[3];
}
function inchNumber(value) {
  const decimals = { '¼': .25, '½': .5, '¾': .75 };
  return (Number.parseFloat(value) || 0) + (decimals[value.match(/[¼½¾]/)?.[0]] || 0);
}

export function groupedSizes(values) {
  return sizeGroups.map((label, index) => {
    const sizes = values.filter(value => sizeGroup(value) === label);
    if (index === 0) sizes.sort((a, b) => inchNumber(a) - inchNumber(b));
    return { label, sizes };
  }).filter(group => group.sizes.length);
}

export function groupColumns(columns) {
  const groups = [];
  for (const column of columns) {
    const previous = groups.at(-1);
    if (column.group && previous?.title === column.group) previous.columns.push(column);
    else groups.push({ title: column.group, columns: [column] });
  }
  return groups;
}
