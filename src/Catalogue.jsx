import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import {
  facetNames, facetOptions, groupColumns, groupedSizes, indexRanges, initialFilters,
  matchRanges, materialLabels, sourcePdf,
} from './ranges.js';

const filterLabels = {
  application: ['Application', 'All applications'],
  material: ['Material', 'All materials'],
  standard: ['Standard', 'All standards'],
  size: ['Nominal size / duct no.', 'All sizes and duct numbers'],
};

function SelectFilter({ name, values, value, locale, onChange }) {
  const { t, formatSize } = locale;
  const [label, all] = filterLabels[name];
  const id = 'catalogue-' + name;
  return (
    <Fragment>
      <label htmlFor={id}>{t(label)}</label>
      <select id={id} name={name} value={value} onChange={event => onChange(name, event.target.value)}>
        <option value="">{t(all)}</option>
        {name === 'size' ? groupedSizes(values).map(group => (
          <optgroup key={group.label} label={t(group.label)}>
            {group.sizes.map(size => <option key={size} value={size}>{formatSize(size)}</option>)}
          </optgroup>
        )) : values.map(option => <option key={option} value={option}>{t(option)}</option>)}
      </select>
    </Fragment>
  );
}

function SpecificationTable({ entry, rows, t }) {
  const wrapper = useRef(null);
  const [overflow, setOverflow] = useState(false);
  useEffect(() => {
    const node = wrapper.current;
    const table = node.firstElementChild;
    function update() { setOverflow(node.scrollWidth > node.clientWidth); }
    const observer = new ResizeObserver(update);
    observer.observe(node);
    observer.observe(table);
    update();
    return () => observer.disconnect();
  }, []);

  const groups = groupColumns(entry.columns);
  const hasGroups = groups.some(group => group.title);

  return (
    <>
      {overflow && <p className="spec-scroll-hint">{t('Scroll the table to see all columns.')}</p>}
      <div className="spec-table-scroll" ref={wrapper} tabIndex={0} role="region"
        aria-label={t('{standard} specifications', { standard: entry.standard })}>
        <table className="spec-table">
          <caption className="visually-hidden">{t(entry.title)} · {entry.standard}</caption>
          {groups.map((group, i) => <colgroup key={i} span={group.columns.length} />)}
          <thead>
            <tr>
              {groups.map((group, i) => group.title
                ? <th key={i} scope="colgroup" colSpan={group.columns.length}>{t(group.title)}</th>
                : <th key={i} scope="col" rowSpan={hasGroups ? 2 : 1}>{t(group.columns[0].label)}</th>
              )}
            </tr>
            {hasGroups && (
              <tr>
                {groups.flatMap((group, i) => group.title ? group.columns.map((column, j) => (
                  <th key={i + ':' + j} scope="col">{t(column.label)}</th>
                )) : [])}
              </tr>
            )}
          </thead>
          <tbody>
            {rows.map(row => (
              <tr key={row.sizes.join('|')}>
                <th scope="row" dir="ltr">{row.cells[0]}</th>
                {row.cells.slice(1).map((value, i) => <td key={i} dir="ltr">{value}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

function Range({ entry, rows, singleMatch, locale, enquire }) {
  const { t, formatRows, formatSize } = locale;
  const product = Object.keys(materialLabels).find(key => materialLabels[key] === entry.material);
  const quoteDetails = [
    t('Range') + ': ' + entry.standard + ' · ' + t(entry.title),
    ...(rows.length === 1 ? [t('Size or duct no.') + ': ' + rows[0].sizes.map(formatSize).join(' / ')] : []),
  ].join('\n');

  return (
    <details className="spec-range" data-range={entry.id} open={singleMatch || undefined}>
      <summary className="spec-summary">
        <span className="spec-identity">
          <span className="spec-standard" dir="ltr">{entry.standard}</span>
          <span className="spec-name">{t(entry.title)}</span>
        </span>
        <span className="spec-metadata">
          <span className="spec-meta-label">{t(entry.application)}</span>
          <span className="spec-meta-label">{t(entry.material)}</span>
        </span>
        <span className="spec-expand" aria-hidden="true" />
      </summary>
      <div className="spec-panel">
        {entry.details && (
          <dl className="spec-details">
            {Object.entries(entry.details).map(([label, value]) => (
              <div key={label}><dt>{t(label)}</dt><dd>{t(value)}</dd></div>
            ))}
          </dl>
        )}
        <div className="spec-panel-top">
          <p>{formatRows(rows.length)}</p>
          <a className="text-link" href={sourcePdf + '#page=' + entry.page} target="_blank" rel="noopener">
            {t('PDF page {page}', { page: entry.page })}
          </a>
        </div>
        <SpecificationTable entry={entry} rows={rows} t={t} />
        {entry.note && <p className="spec-source-note">{t(entry.note)}</p>}
        <div className="spec-panel-actions">
          <a className="button button-dark" href="#quote" onClick={() => enquire(product, quoteDetails)}>
            {t('Enquire about this range')}
          </a>
        </div>
      </div>
    </details>
  );
}

export default function Catalogue({ locale, filters, setFilters, enquire }) {
  const { t, formatCount } = locale;
  const search = useRef(null);
  const [view, setView] = useState('list');
  const ranges = useMemo(() => indexRanges(locale), [locale]);
  const matches = matchRanges(ranges, filters);
  const rows = matches.reduce((total, match) => total + match.rows.length, 0);
  const polyethylene = filters.material === materialLabels.pe;

  function changeFilter(name, value) {
    setFilters(previous => ({ ...previous, [name]: value }));
  }
  function reset(event) {
    event.preventDefault();
    setFilters(initialFilters);
    search.current.focus();
  }

  return (
    <section className="technical-catalogue" id="catalogue" aria-labelledby="catalogue-title">
      <div className="catalogue-heading">
        <div>
          <p className="eyebrow">{t('Technical catalogue')}</p>
          <h3 id="catalogue-title">{t('Find the right specification.')}</h3>
        </div>
        <a className="button button-dark" href={sourcePdf + '&download=true'}>{t('Download catalogue (PDF)')}</a>
      </div>
      <div className="catalogue-layout">
        <form className="catalogue-filters" id="catalogue-filters" aria-label={t('Catalogue filters')}
          onReset={reset} onSubmit={event => event.preventDefault()}>
          <div className="filter-title">
            <h4>{t('Filters')}</h4>
            <button type="reset" className="text-link">{t('Reset filters')}</button>
          </div>
          <label htmlFor="catalogue-search">{t('Search')}</label>
          <input ref={search} type="search" id="catalogue-search" name="search" value={filters.search}
            placeholder={t('e.g. ASTM D1785')} autoComplete="off" onChange={event => changeFilter('search', event.target.value)} />
          {facetNames.map(name => (
            <SelectFilter key={name} name={name} value={filters[name]} locale={locale} onChange={changeFilter}
              values={facetOptions(name, matchRanges(ranges, filters, name), filters[name], locale)} />
          ))}
        </form>
        <div className="catalogue-results">
          <div className="catalogue-toolbar">
            <p id="catalogue-count" role="status" aria-live="polite">{formatCount(matches.length, rows)}</p>
            <div className="catalogue-views" role="group" aria-label={t('Catalogue layout')}>
              <button type="button" aria-pressed={view === 'list'} onClick={() => setView('list')}>{t('List')}</button>
              <button type="button" aria-pressed={view === 'grid'} onClick={() => setView('grid')}>{t('Grid')}</button>
            </div>
          </div>
          <div id="catalogue-ranges" className="catalogue-ranges" data-view={view}>
            {matches.map(({ entry, rows: resultRows }) => (
              <Range key={entry.id} entry={entry} rows={resultRows} singleMatch={matches.length === 1}
                locale={locale} enquire={enquire} />
            ))}
          </div>
          {!matches.length && (
            <div className="catalogue-empty">
              <h4>{t(polyethylene ? 'Polyethylene specifications' : 'No matching ranges')}</h4>
              <p>{t(polyethylene
                ? 'The official catalogue lists polyethylene in the company overview. Ask Plastico for available sizes and ratings.'
                : 'Try a different size, standard or application, or reset the filters.')}</p>
              {polyethylene && <a className="text-link" href="#quote" onClick={() => enquire('pe')}>{t('Request polyethylene specifications')}</a>}
              <button type="reset" form="catalogue-filters" className="text-link">{t('Reset filters')}</button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
