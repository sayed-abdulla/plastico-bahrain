import { useCallback, useEffect, useRef, useState } from 'react';
import assemblyImage from './assets/assembly.jpg';

const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');

function useModel(host, initialize, rootMargin = '0px') {
  const [model, setModel] = useState(null);

  useEffect(() => {
    const node = host.current;
    if (!node) return;
    let active = true;
    let current;
    const observer = new IntersectionObserver(async ([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      try {
        const renderers = await import('./viewer.js');
        if (!active) return;
        current = initialize(renderers, node);
        setModel(current);
      } catch {
        // The model areas include a static product visual for browsers without WebGL.
      }
    }, { rootMargin });
    observer.observe(node);
    return () => {
      active = false;
      observer.disconnect();
      current?.dispose();
    };
  }, [host, initialize, rootMargin]);

  return model;
}

export function useHeroModel() {
  const section = useRef(null);
  const host = useRef(null);
  const initialize = useCallback(
    (renderers, node) => renderers.createHeroModel(node, section.current, motionPreference), [],
  );
  const model = useModel(host, initialize);
  const [exploded, setExploded] = useState(false);
  const [paused, setPaused] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(() => motionPreference.matches);

  useEffect(() => {
    function update(event) { setReduceMotion(event.matches); }
    motionPreference.addEventListener('change', update);
    return () => motionPreference.removeEventListener('change', update);
  }, []);
  useEffect(() => { model?.setExploded(exploded); }, [model, exploded]);
  useEffect(() => { model?.setPaused(paused); }, [model, paused]);

  return { section, host, ready: Boolean(model), exploded, setExploded, paused, setPaused, reduceMotion };
}

export function ProductViewer({ material, t }) {
  const host = useRef(null);
  const [piece, setPiece] = useState('elbow');
  const initialize = useCallback((renderers, node) => renderers.createProductModel(node, 'upvc'), []);
  const model = useModel(host, initialize, '250px');

  useEffect(() => { model?.setMaterial(material); }, [model, material]);
  useEffect(() => { model?.setPiece(piece); }, [model, piece]);
  useEffect(() => { model?.setLabel(t('Rotatable product illustration')); }, [model, t]);

  return (
    <div className={'viewer' + (model ? ' ready' : '')} id="viewer">
      <img className="viewer-poster" src={assemblyImage} loading="lazy" alt="" />
      <div className="viewer-grid" aria-hidden="true" />
      <div className="canvas-host" ref={host} />
      <div className="viewer-top">
        <span>{t(piece === 'pipe' ? 'Straight pipe' : 'Socket elbow')}</span>
        <span>{t('Illustrative model')}</span>
      </div>
      {model && (
        <div className="viewer-controls">
          <div className="model-piece" role="group" aria-label={t('Model type')}>
            <button type="button" aria-pressed={piece === 'elbow'} onClick={() => setPiece('elbow')}>{t('Elbow')}</button>
            <button type="button" aria-pressed={piece === 'pipe'} onClick={() => setPiece('pipe')}>{t('Pipe')}</button>
          </div>
          <div className="orbit-controls" role="group" aria-label={t('Model rotation controls')}>
            <button type="button" aria-label={t('Rotate model left')} onClick={() => model.rotate(-.35)}>−</button>
            <button type="button" aria-label={t('Rotate model right')} onClick={() => model.rotate(.35)}>+</button>
            <button type="button" onClick={model.reset}>{t('Reset')}</button>
          </div>
        </div>
      )}
    </div>
  );
}

export { assemblyImage };
