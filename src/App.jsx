import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import Catalogue from './Catalogue.jsx';
import { assemblyImage, ProductViewer, useHeroModel } from './Models.jsx';
import { createLocale, languageUrl, readLanguage } from './i18n.js';
import { applications, materials } from './site-data.js';
import { initialFilters, materialLabels } from './ranges.js';
import water from './assets/water.jpg';
import waste from './assets/waste.jpg';
import civil from './assets/civil.jpg';
import factory from './assets/extrusion.jpg';
import plasticoLogo from './assets/plastico-logo.svg';

const applicationPhotos = { water, wastewater: waste, infrastructure: civil };
const initialQuote = { product: '', details: '' };

function Brand({ t }) {
  return (
    <a className="brand" href="#" aria-label={t('Plastico Bahrain home')}>
      <img src={plasticoLogo} width="177" height="58" alt="" />
    </a>
  );
}

function Header({ locale, onLanguage }) {
  const { t, isArabic } = locale;
  const [open, setOpen] = useState(false);
  const [hash, setHash] = useState(window.location.hash);
  const toggle = useRef(null);
  const other = isArabic ? 'en' : 'ar';
  useEffect(() => {
    function close(event) {
      if (event.key === 'Escape' && open) {
        setOpen(false);
        toggle.current.focus();
      }
    }
    document.addEventListener('keydown', close);
    return () => document.removeEventListener('keydown', close);
  }, [open]);
  useEffect(() => {
    function update() { setHash(window.location.hash); }
    window.addEventListener('hashchange', update);
    window.addEventListener('popstate', update);
    return () => {
      window.removeEventListener('hashchange', update);
      window.removeEventListener('popstate', update);
    };
  }, []);
  const target = languageUrl(other);
  target.hash = hash;

  function switchLanguage(event) {
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    setOpen(false);
    onLanguage(other);
  }

  return (
    <header className="header">
      <div className="shell header-inner">
        <Brand t={t} />
        <nav id="navigation" className={open ? 'open' : undefined} aria-label={t('Main navigation')}>
          <a href="#catalogue" onClick={() => setOpen(false)}>{t('Piping systems')}</a>
          <a href="#applications" onClick={() => setOpen(false)}>{t('Applications')}</a>
          <a href="#manufacturing" onClick={() => setOpen(false)}>{t('Manufacturing')}</a>
        </nav>
        <div className="header-actions">
          <a className="language-switch" href={target.href} lang={other} hrefLang={other} onClick={switchLanguage}
            dir={isArabic ? 'ltr' : 'rtl'}>{isArabic ? 'English' : 'العربية'}</a>
          <a className="button button-outline header-quote" href="#quote">{t('Request a quote')}</a>
          <button className="menu-button" ref={toggle} type="button" aria-expanded={open} aria-controls="navigation"
            onClick={() => setOpen(previous => !previous)}>{t('Menu')} <span /></button>
        </div>
      </div>
    </header>
  );
}

function Hero({ t, onMaterial }) {
  const model = useHeroModel();
  return (
    <section className="hero" ref={model.section} aria-labelledby="hero-title">
      <div className="shell hero-inner">
        <div className="hero-main">
          <div className={'hero-art' + (model.ready ? ' ready' : '')}>
            <img src={assemblyImage} alt="" fetchPriority="high" />
            <div id="hero-render" ref={model.host} />
          </div>
          <div className="hero-content">
            <p className="eyebrow">{t('Manufactured in Bahrain')}</p>
            <h1 id="hero-title" aria-label={t('Piping systems')}>{t('Piping')} <br />{t('systems')}<span>.</span></h1>
            <p className="hero-lead">{t('Thermoplastic pipes and fittings for water, wastewater and infrastructure.')}</p>
          </div>
          <aside className="hero-materials" aria-label={t('Browse by material')}>
            <p>{t('Materials')}</p>
            {Object.entries(materialLabels).map(([id, label]) => (
              <a key={id} href="#catalogue" onClick={() => onMaterial(id)}>{t(label)}</a>
            ))}
          </aside>
        </div>
        <div className="hero-rail">
          <a className="button button-primary" href="#catalogue">{t('Explore the catalogue')}</a>
          {model.ready && (
            <div className="hero-model-actions">
              <button type="button" aria-pressed={model.exploded} onClick={() => model.setExploded(previous => !previous)}>
                {t('Exploded view')}
              </button>
              {!model.reduceMotion && (
                <button type="button" aria-pressed={model.paused} onClick={() => model.setPaused(previous => !previous)}>
                  {t(model.paused ? 'Resume motion' : 'Pause motion')}
                </button>
              )}
            </div>
          )}
          <a className="hero-app-link" href="#applications">{t('Explore applications')}</a>
        </div>
      </div>
    </section>
  );
}

function handleTabKey(event, keys, index, isArabic, select) {
  const forward = isArabic ? 'ArrowLeft' : 'ArrowRight';
  const back = isArabic ? 'ArrowRight' : 'ArrowLeft';
  const target = {
    [forward]: (index + 1) % keys.length,
    [back]: (index - 1 + keys.length) % keys.length,
    Home: 0,
    End: keys.length - 1,
  }[event.key];
  if (target === undefined) return;
  event.preventDefault();
  select(keys[target]);
  event.currentTarget.parentElement.querySelectorAll('[role="tab"]')[target].focus();
}

function Applications({ locale, enquire }) {
  const { t, isArabic } = locale;
  const [active, setActive] = useState('water');
  const keys = Object.keys(applications);
  const current = applications[active];
  return (
    <section className="applications section" id="applications" aria-labelledby="applications-title">
      <div className="shell">
        <div className="section-intro">
          <p className="eyebrow">{t('Applications')}</p>
          <h2 id="applications-title">{t('Where it flows.')}</h2>
        </div>
        <div className="application-tabs" role="tablist" aria-label={t('Piping application')}>
          {keys.map((id, index) => (
            <button key={id} id={'application-' + id} type="button" role="tab" aria-selected={active === id}
              aria-controls="application-panel" tabIndex={active === id ? 0 : -1}
              onClick={() => setActive(id)} onKeyDown={event => handleTabKey(event, keys, index, isArabic, setActive)}>
              <img src={applicationPhotos[id]} loading="lazy" alt="" />
              <span>{t(applications[id].title)}</span>
            </button>
          ))}
        </div>
        <div className="application-panel" id="application-panel" role="tabpanel" aria-labelledby={'application-' + active} tabIndex={0}>
          <h3>{t(current.title)}</h3>
          <p>{t(current.copy)}</p>
          <a href="#quote" className="text-link" onClick={() => enquire(undefined, t('Application') + ': ' + t(current.title))}>
            {t(current.action)}
          </a>
        </div>
      </div>
    </section>
  );
}

function ProductStudio({ active, select, onMaterial, enquire, locale }) {
  const { t, isArabic } = locale;
  const keys = Object.keys(materials);
  const current = materials[active];
  return (
    <div className="studio">
      <div className="studio-copy">
        <div className="tabs material-tabs" role="tablist" aria-label={t('Pipe material')}>
          {keys.map((id, index) => (
            <button key={id} id={'material-' + id} type="button" role="tab" aria-selected={active === id}
              aria-controls="material-panel" tabIndex={active === id ? 0 : -1}
              onClick={() => select(id)} onKeyDown={event => handleTabKey(event, keys, index, isArabic, select)}>
              {materials[id].title}
            </button>
          ))}
        </div>
        <div id="material-panel" className="material-panel" role="tabpanel" aria-labelledby={'material-' + active} tabIndex={0}>
          <p className="material-kicker">{t(current.name)}</p>
          <h3><bdi>{current.title}</bdi><br />{t('pipes & fittings')}</h3>
          <p>{t(current.copy)}</p>
          <div className="studio-actions">
            <a className="button button-dark" href="#quote" onClick={() => enquire(active)}>
              {t('Enquire about {material}', { material: current.title })}
            </a>
            <a className="text-link" href="#catalogue" onClick={() => onMaterial(active)}>
              {t('View {material} specifications', { material: current.title })}
            </a>
          </div>
        </div>
      </div>
      <ProductViewer material={active} t={t} />
    </div>
  );
}

function Manufacturing({ t }) {
  return (
    <section className="manufacturing shell section" id="manufacturing" aria-labelledby="manufacturing-title">
      <figure className="factory-figure">
        <img src={factory} width="1672" height="941" loading="lazy"
          alt={t('Illustration of a thermoplastic pipe passing through extrusion equipment')} />
        <figcaption>{t('Illustrative extrusion line')}</figcaption>
      </figure>
      <div className="factory-copy">
        <p className="eyebrow">{t('Manufacturing')}</p>
        <h2 id="manufacturing-title">{t('Made in')} <br />{t('Bahrain.')}</h2>
        <p>{t('Established in 2019, Plastico Bahrain W.L.L. manufactures thermoplastic pipes and fittings in Hidd.')}</p>
        <p>{t('Ask the team for product documentation and the applicable DIN, BS or ASTM standard for your specification.')}</p>
        <a className="text-link" href="#quote">{t('Request technical documentation')}</a>
      </div>
    </section>
  );
}

function QuoteForm({ locale, quote, setQuote }) {
  const { t, isArabic } = locale;
  const [feedback, setFeedback] = useState(null);
  const draftLink = useRef(null);
  useEffect(() => { if (feedback?.href) draftLink.current?.focus(); }, [feedback]);
  useEffect(() => { setFeedback(null); }, [quote]);

  const productOptions = { '': 'Select material', upvc: 'PVC / uPVC', cpvc: 'CPVC', pe: 'Polyethylene (PE)', other: 'Help me choose' };
  const errors = { name: 'Enter your name.', email: 'Enter a valid email address.', details: 'Add a short description of your project.' };

  function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const entries = new FormData(form);
    const name = String(entries.get('name')).trim();
    const details = quote.details.trim();
    const company = String(entries.get('company')).trim();
    if (!name || !details) {
      const field = name ? 'details' : 'name';
      setFeedback({ message: errors[field] });
      form.elements.namedItem(field).focus();
      return;
    }
    const product = t(productOptions[quote.product]);
    const subject = quote.product ? t('Plastico enquiry') + ': ' + product : t('Plastico project enquiry');
    const body = [
      t('Hello Plastico,'), '', details, '',
      t('Name') + ': ' + name,
      ...(company ? [t('Company') + ': ' + company] : []),
      t('Email') + ': ' + entries.get('email'),
      ...(quote.product ? [t('Product family') + ': ' + product] : []),
    ].join('\r\n');
    setFeedback({
      message: 'Your enquiry is ready.',
      href: 'mailto:info@plasticobh.com?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body),
    });
  }

  function invalid(event) {
    const { target } = event;
    if (isArabic && errors[target.name]) target.setCustomValidity(t(errors[target.name]));
  }
  function changed(event) {
    event.target.setCustomValidity('');
    setFeedback(null);
  }

  return (
    <section className="quote section" id="quote" aria-labelledby="quote-title">
      <div className="shell quote-layout">
        <div>
          <p className="eyebrow">{t('Contact')}</p>
          <h2 id="quote-title">{t("Let's talk")} <br />{t('about your project.')}</h2>
          <p>{t('Tell us what you’re specifying or sourcing. Include the quantities, sizes and standards you need, if known.')}</p>
          <address>
            <a href="mailto:info@plasticobh.com" dir="ltr">info@plasticobh.com</a>
            <a href="tel:+97313616644" dir="ltr">+973 1361 6644</a>
            <a href="https://www.instagram.com/plasticobahrain/" target="_blank" rel="noopener noreferrer">
              {t('Instagram')} <bdi>@plasticobahrain</bdi>
            </a>
            <span>{t('Building 2882, Road 1539, Block 115')}<br />{t('Hidd, Kingdom of Bahrain')}</span>
          </address>
        </div>
        <form id="quote-form" onSubmit={submit} onInvalid={invalid} onInput={changed}>
          <div className="field-row">
            <label>{t('Name')} <input name="name" required autoComplete="name" maxLength={100} /></label>
            <label>{t('Company')} <input name="company" autoComplete="organization" maxLength={100} /></label>
          </div>
          <div className="field-row">
            <label>{t('Work email')} <input name="email" type="email" required autoComplete="email" maxLength={150} /></label>
            <label>{t('Product family')}
              <select name="product" value={quote.product} onChange={event => setQuote({ ...quote, product: event.target.value })}>
                {Object.entries(productOptions).map(([value, label]) => <option key={value} value={value}>{t(label)}</option>)}
              </select>
            </label>
          </div>
          <label>{t('Project details')}
            <textarea id="quote-details" name="details" value={quote.details} rows={4} required maxLength={1800}
              placeholder={t('Application, size, quantity and any applicable standards')}
              onChange={event => setQuote({ ...quote, details: event.target.value })} />
          </label>
          <div className="quote-submit">
            <button className="button button-primary" type="submit">{t('Prepare enquiry email')}</button>
            <p>{t('Review your enquiry before opening it in your email app.')}</p>
          </div>
          <p id="quote-status" role="status" hidden={!feedback}>
            {feedback && t(feedback.message)}
            {feedback?.href && <> <a className="text-link" href={feedback.href} ref={draftLink}>{t('Open the prepared email')}</a></>}
          </p>
        </form>
      </div>
    </section>
  );
}

export default function App() {
  const [language, setLanguage] = useState(readLanguage);
  const [material, setMaterial] = useState('upvc');
  const [filters, setFilters] = useState(initialFilters);
  const [quote, setQuote] = useState(initialQuote);
  const locale = useMemo(() => createLocale(language), [language]);
  const { t, isArabic } = locale;

  useLayoutEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = isArabic ? 'rtl' : 'ltr';
    document.title = t('Plastico Bahrain | Pipes & Fittings Made in Bahrain');
    document.querySelector('meta[name="description"]').content =
      t('Plastico Bahrain manufactures thermoplastic pipes and fittings for water, wastewater and infrastructure. Explore our piping systems and request a quote.');
  }, [language, isArabic, t]);

  useEffect(() => {
    function updateLanguage() { setLanguage(readLanguage()); }
    window.addEventListener('popstate', updateLanguage);
    const id = window.location.hash.slice(1);
    const frame = requestAnimationFrame(() => { document.getElementById(id)?.scrollIntoView({ behavior: 'instant' }); });
    return () => {
      window.removeEventListener('popstate', updateLanguage);
      cancelAnimationFrame(frame);
    };
  }, []);

  function changeLanguage(next) {
    window.history.pushState(null, '', languageUrl(next));
    setLanguage(next);
  }
  function viewMaterial(id) {
    setMaterial(id);
    setFilters({ ...initialFilters, material: materialLabels[id] });
  }
  function enquire(product, details) {
    setQuote(previous => ({
      product: product || previous.product,
      details: previous.details.trim() || !details ? previous.details : details + '\n',
    }));
  }

  return (
    <>
      <a className="skip" href="#main">{t('Skip to content')}</a>
      <Header locale={locale} onLanguage={changeLanguage} />
      <main id="main">
        <Hero t={t} onMaterial={viewMaterial} />
        <Applications locale={locale} enquire={enquire} />
        <section className="systems shell section" id="systems" aria-labelledby="systems-title">
          <div className="section-intro">
            <p className="eyebrow">{t('Product range')}</p>
            <h2 id="systems-title">{t('Pipes and fittings.')}</h2>
          </div>
          <ProductStudio active={material} select={setMaterial} onMaterial={viewMaterial} enquire={enquire} locale={locale} />
          <Catalogue locale={locale} filters={filters} setFilters={setFilters} enquire={enquire} />
        </section>
        <Manufacturing t={t} />
        <QuoteForm locale={locale} quote={quote} setQuote={setQuote} />
      </main>
      <footer className="footer">
        <div className="shell footer-inner">
          <Brand t={t} />
          <p>{t('Plastico Bahrain W.L.L.')}</p>
          <a href="#main">{t('Back to top')}</a>
        </div>
      </footer>
    </>
  );
}
