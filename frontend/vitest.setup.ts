import "@testing-library/jest-dom";

/*
 * APIs de navegador ausentes no jsdom e exigidas pelo @xyflow/react:
 * - ResizeObserver: usado sem guarda em `new ResizeObserver(...)` para medir
 *   o tamanho do canvas (jsdom não implementa). Stub neutro — nunca notifica.
 * - matchMedia: o próprio lib já trata a ausência (`!window.matchMedia` →
 *   null), então não é necessário stubar.
 */
class ResizeObserverStub {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}

if (typeof globalThis.ResizeObserver === "undefined") {
  Object.defineProperty(globalThis, "ResizeObserver", {
    configurable: true,
    writable: true,
    value: ResizeObserverStub,
  });
}
