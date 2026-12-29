/*! run-cycle-card 1.1.0 | MIT License */
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __decorateClass = (decorators, target, key, kind) => {
  var result = kind > 1 ? void 0 : kind ? __getOwnPropDesc(target, key) : target;
  for (var i5 = decorators.length - 1, decorator; i5 >= 0; i5--)
    if (decorator = decorators[i5])
      result = (kind ? decorator(target, key, result) : decorator(result)) || result;
  if (kind && result) __defProp(target, key, result);
  return result;
};

// node_modules/@lit/reactive-element/css-tag.js
var t = globalThis;
var e = t.ShadowRoot && (void 0 === t.ShadyCSS || t.ShadyCSS.nativeShadow) && "adoptedStyleSheets" in Document.prototype && "replace" in CSSStyleSheet.prototype;
var s = /* @__PURE__ */ Symbol();
var o = /* @__PURE__ */ new WeakMap();
var n = class {
  constructor(t3, e5, o6) {
    if (this._$cssResult$ = true, o6 !== s) throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");
    this.cssText = t3, this.t = e5;
  }
  get styleSheet() {
    let t3 = this.o;
    const s4 = this.t;
    if (e && void 0 === t3) {
      const e5 = void 0 !== s4 && 1 === s4.length;
      e5 && (t3 = o.get(s4)), void 0 === t3 && ((this.o = t3 = new CSSStyleSheet()).replaceSync(this.cssText), e5 && o.set(s4, t3));
    }
    return t3;
  }
  toString() {
    return this.cssText;
  }
};
var r = (t3) => new n("string" == typeof t3 ? t3 : t3 + "", void 0, s);
var i = (t3, ...e5) => {
  const o6 = 1 === t3.length ? t3[0] : e5.reduce((e6, s4, o7) => e6 + ((t4) => {
    if (true === t4._$cssResult$) return t4.cssText;
    if ("number" == typeof t4) return t4;
    throw Error("Value passed to 'css' function must be a 'css' function result: " + t4 + ". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.");
  })(s4) + t3[o7 + 1], t3[0]);
  return new n(o6, t3, s);
};
var S = (s4, o6) => {
  if (e) s4.adoptedStyleSheets = o6.map((t3) => t3 instanceof CSSStyleSheet ? t3 : t3.styleSheet);
  else for (const e5 of o6) {
    const o7 = document.createElement("style"), n5 = t.litNonce;
    void 0 !== n5 && o7.setAttribute("nonce", n5), o7.textContent = e5.cssText, s4.appendChild(o7);
  }
};
var c = e ? (t3) => t3 : (t3) => t3 instanceof CSSStyleSheet ? ((t4) => {
  let e5 = "";
  for (const s4 of t4.cssRules) e5 += s4.cssText;
  return r(e5);
})(t3) : t3;

// node_modules/@lit/reactive-element/reactive-element.js
var { is: i2, defineProperty: e2, getOwnPropertyDescriptor: h, getOwnPropertyNames: r2, getOwnPropertySymbols: o2, getPrototypeOf: n2 } = Object;
var a = globalThis;
var c2 = a.trustedTypes;
var l = c2 ? c2.emptyScript : "";
var p = a.reactiveElementPolyfillSupport;
var d = (t3, s4) => t3;
var u = { toAttribute(t3, s4) {
  switch (s4) {
    case Boolean:
      t3 = t3 ? l : null;
      break;
    case Object:
    case Array:
      t3 = null == t3 ? t3 : JSON.stringify(t3);
  }
  return t3;
}, fromAttribute(t3, s4) {
  let i5 = t3;
  switch (s4) {
    case Boolean:
      i5 = null !== t3;
      break;
    case Number:
      i5 = null === t3 ? null : Number(t3);
      break;
    case Object:
    case Array:
      try {
        i5 = JSON.parse(t3);
      } catch (t4) {
        i5 = null;
      }
  }
  return i5;
} };
var f = (t3, s4) => !i2(t3, s4);
var b = { attribute: true, type: String, converter: u, reflect: false, useDefault: false, hasChanged: f };
Symbol.metadata ?? (Symbol.metadata = /* @__PURE__ */ Symbol("metadata")), a.litPropertyMetadata ?? (a.litPropertyMetadata = /* @__PURE__ */ new WeakMap());
var y = class extends HTMLElement {
  static addInitializer(t3) {
    this._$Ei(), (this.l ?? (this.l = [])).push(t3);
  }
  static get observedAttributes() {
    return this.finalize(), this._$Eh && [...this._$Eh.keys()];
  }
  static createProperty(t3, s4 = b) {
    if (s4.state && (s4.attribute = false), this._$Ei(), this.prototype.hasOwnProperty(t3) && ((s4 = Object.create(s4)).wrapped = true), this.elementProperties.set(t3, s4), !s4.noAccessor) {
      const i5 = /* @__PURE__ */ Symbol(), h3 = this.getPropertyDescriptor(t3, i5, s4);
      void 0 !== h3 && e2(this.prototype, t3, h3);
    }
  }
  static getPropertyDescriptor(t3, s4, i5) {
    const { get: e5, set: r6 } = h(this.prototype, t3) ?? { get() {
      return this[s4];
    }, set(t4) {
      this[s4] = t4;
    } };
    return { get: e5, set(s5) {
      const h3 = e5?.call(this);
      r6?.call(this, s5), this.requestUpdate(t3, h3, i5);
    }, configurable: true, enumerable: true };
  }
  static getPropertyOptions(t3) {
    return this.elementProperties.get(t3) ?? b;
  }
  static _$Ei() {
    if (this.hasOwnProperty(d("elementProperties"))) return;
    const t3 = n2(this);
    t3.finalize(), void 0 !== t3.l && (this.l = [...t3.l]), this.elementProperties = new Map(t3.elementProperties);
  }
  static finalize() {
    if (this.hasOwnProperty(d("finalized"))) return;
    if (this.finalized = true, this._$Ei(), this.hasOwnProperty(d("properties"))) {
      const t4 = this.properties, s4 = [...r2(t4), ...o2(t4)];
      for (const i5 of s4) this.createProperty(i5, t4[i5]);
    }
    const t3 = this[Symbol.metadata];
    if (null !== t3) {
      const s4 = litPropertyMetadata.get(t3);
      if (void 0 !== s4) for (const [t4, i5] of s4) this.elementProperties.set(t4, i5);
    }
    this._$Eh = /* @__PURE__ */ new Map();
    for (const [t4, s4] of this.elementProperties) {
      const i5 = this._$Eu(t4, s4);
      void 0 !== i5 && this._$Eh.set(i5, t4);
    }
    this.elementStyles = this.finalizeStyles(this.styles);
  }
  static finalizeStyles(s4) {
    const i5 = [];
    if (Array.isArray(s4)) {
      const e5 = new Set(s4.flat(1 / 0).reverse());
      for (const s5 of e5) i5.unshift(c(s5));
    } else void 0 !== s4 && i5.push(c(s4));
    return i5;
  }
  static _$Eu(t3, s4) {
    const i5 = s4.attribute;
    return false === i5 ? void 0 : "string" == typeof i5 ? i5 : "string" == typeof t3 ? t3.toLowerCase() : void 0;
  }
  constructor() {
    super(), this._$Ep = void 0, this.isUpdatePending = false, this.hasUpdated = false, this._$Em = null, this._$Ev();
  }
  _$Ev() {
    this._$ES = new Promise((t3) => this.enableUpdating = t3), this._$AL = /* @__PURE__ */ new Map(), this._$E_(), this.requestUpdate(), this.constructor.l?.forEach((t3) => t3(this));
  }
  addController(t3) {
    (this._$EO ?? (this._$EO = /* @__PURE__ */ new Set())).add(t3), void 0 !== this.renderRoot && this.isConnected && t3.hostConnected?.();
  }
  removeController(t3) {
    this._$EO?.delete(t3);
  }
  _$E_() {
    const t3 = /* @__PURE__ */ new Map(), s4 = this.constructor.elementProperties;
    for (const i5 of s4.keys()) this.hasOwnProperty(i5) && (t3.set(i5, this[i5]), delete this[i5]);
    t3.size > 0 && (this._$Ep = t3);
  }
  createRenderRoot() {
    const t3 = this.shadowRoot ?? this.attachShadow(this.constructor.shadowRootOptions);
    return S(t3, this.constructor.elementStyles), t3;
  }
  connectedCallback() {
    this.renderRoot ?? (this.renderRoot = this.createRenderRoot()), this.enableUpdating(true), this._$EO?.forEach((t3) => t3.hostConnected?.());
  }
  enableUpdating(t3) {
  }
  disconnectedCallback() {
    this._$EO?.forEach((t3) => t3.hostDisconnected?.());
  }
  attributeChangedCallback(t3, s4, i5) {
    this._$AK(t3, i5);
  }
  _$ET(t3, s4) {
    const i5 = this.constructor.elementProperties.get(t3), e5 = this.constructor._$Eu(t3, i5);
    if (void 0 !== e5 && true === i5.reflect) {
      const h3 = (void 0 !== i5.converter?.toAttribute ? i5.converter : u).toAttribute(s4, i5.type);
      this._$Em = t3, null == h3 ? this.removeAttribute(e5) : this.setAttribute(e5, h3), this._$Em = null;
    }
  }
  _$AK(t3, s4) {
    const i5 = this.constructor, e5 = i5._$Eh.get(t3);
    if (void 0 !== e5 && this._$Em !== e5) {
      const t4 = i5.getPropertyOptions(e5), h3 = "function" == typeof t4.converter ? { fromAttribute: t4.converter } : void 0 !== t4.converter?.fromAttribute ? t4.converter : u;
      this._$Em = e5;
      const r6 = h3.fromAttribute(s4, t4.type);
      this[e5] = r6 ?? this._$Ej?.get(e5) ?? r6, this._$Em = null;
    }
  }
  requestUpdate(t3, s4, i5, e5 = false, h3) {
    if (void 0 !== t3) {
      const r6 = this.constructor;
      if (false === e5 && (h3 = this[t3]), i5 ?? (i5 = r6.getPropertyOptions(t3)), !((i5.hasChanged ?? f)(h3, s4) || i5.useDefault && i5.reflect && h3 === this._$Ej?.get(t3) && !this.hasAttribute(r6._$Eu(t3, i5)))) return;
      this.C(t3, s4, i5);
    }
    false === this.isUpdatePending && (this._$ES = this._$EP());
  }
  C(t3, s4, { useDefault: i5, reflect: e5, wrapped: h3 }, r6) {
    i5 && !(this._$Ej ?? (this._$Ej = /* @__PURE__ */ new Map())).has(t3) && (this._$Ej.set(t3, r6 ?? s4 ?? this[t3]), true !== h3 || void 0 !== r6) || (this._$AL.has(t3) || (this.hasUpdated || i5 || (s4 = void 0), this._$AL.set(t3, s4)), true === e5 && this._$Em !== t3 && (this._$Eq ?? (this._$Eq = /* @__PURE__ */ new Set())).add(t3));
  }
  async _$EP() {
    this.isUpdatePending = true;
    try {
      await this._$ES;
    } catch (t4) {
      Promise.reject(t4);
    }
    const t3 = this.scheduleUpdate();
    return null != t3 && await t3, !this.isUpdatePending;
  }
  scheduleUpdate() {
    return this.performUpdate();
  }
  performUpdate() {
    if (!this.isUpdatePending) return;
    if (!this.hasUpdated) {
      if (this.renderRoot ?? (this.renderRoot = this.createRenderRoot()), this._$Ep) {
        for (const [t5, s5] of this._$Ep) this[t5] = s5;
        this._$Ep = void 0;
      }
      const t4 = this.constructor.elementProperties;
      if (t4.size > 0) for (const [s5, i5] of t4) {
        const { wrapped: t5 } = i5, e5 = this[s5];
        true !== t5 || this._$AL.has(s5) || void 0 === e5 || this.C(s5, void 0, i5, e5);
      }
    }
    let t3 = false;
    const s4 = this._$AL;
    try {
      t3 = this.shouldUpdate(s4), t3 ? (this.willUpdate(s4), this._$EO?.forEach((t4) => t4.hostUpdate?.()), this.update(s4)) : this._$EM();
    } catch (s5) {
      throw t3 = false, this._$EM(), s5;
    }
    t3 && this._$AE(s4);
  }
  willUpdate(t3) {
  }
  _$AE(t3) {
    this._$EO?.forEach((t4) => t4.hostUpdated?.()), this.hasUpdated || (this.hasUpdated = true, this.firstUpdated(t3)), this.updated(t3);
  }
  _$EM() {
    this._$AL = /* @__PURE__ */ new Map(), this.isUpdatePending = false;
  }
  get updateComplete() {
    return this.getUpdateComplete();
  }
  getUpdateComplete() {
    return this._$ES;
  }
  shouldUpdate(t3) {
    return true;
  }
  update(t3) {
    this._$Eq && (this._$Eq = this._$Eq.forEach((t4) => this._$ET(t4, this[t4]))), this._$EM();
  }
  updated(t3) {
  }
  firstUpdated(t3) {
  }
};
y.elementStyles = [], y.shadowRootOptions = { mode: "open" }, y[d("elementProperties")] = /* @__PURE__ */ new Map(), y[d("finalized")] = /* @__PURE__ */ new Map(), p?.({ ReactiveElement: y }), (a.reactiveElementVersions ?? (a.reactiveElementVersions = [])).push("2.1.2");

// node_modules/lit-html/lit-html.js
var t2 = globalThis;
var i3 = (t3) => t3;
var s2 = t2.trustedTypes;
var e3 = s2 ? s2.createPolicy("lit-html", { createHTML: (t3) => t3 }) : void 0;
var h2 = "$lit$";
var o3 = `lit$${Math.random().toFixed(9).slice(2)}$`;
var n3 = "?" + o3;
var r3 = `<${n3}>`;
var l2 = document;
var c3 = () => l2.createComment("");
var a2 = (t3) => null === t3 || "object" != typeof t3 && "function" != typeof t3;
var u2 = Array.isArray;
var d2 = (t3) => u2(t3) || "function" == typeof t3?.[Symbol.iterator];
var f2 = "[ 	\n\f\r]";
var v = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g;
var _ = /-->/g;
var m = />/g;
var p2 = RegExp(`>|${f2}(?:([^\\s"'>=/]+)(${f2}*=${f2}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`, "g");
var g = /'/g;
var $ = /"/g;
var y2 = /^(?:script|style|textarea|title)$/i;
var x = (t3) => (i5, ...s4) => ({ _$litType$: t3, strings: i5, values: s4 });
var b2 = x(1);
var w = x(2);
var T = x(3);
var E = /* @__PURE__ */ Symbol.for("lit-noChange");
var A = /* @__PURE__ */ Symbol.for("lit-nothing");
var C = /* @__PURE__ */ new WeakMap();
var P = l2.createTreeWalker(l2, 129);
function V(t3, i5) {
  if (!u2(t3) || !t3.hasOwnProperty("raw")) throw Error("invalid template strings array");
  return void 0 !== e3 ? e3.createHTML(i5) : i5;
}
var N = (t3, i5) => {
  const s4 = t3.length - 1, e5 = [];
  let n5, l3 = 2 === i5 ? "<svg>" : 3 === i5 ? "<math>" : "", c4 = v;
  for (let i6 = 0; i6 < s4; i6++) {
    const s5 = t3[i6];
    let a3, u3, d3 = -1, f3 = 0;
    for (; f3 < s5.length && (c4.lastIndex = f3, u3 = c4.exec(s5), null !== u3); ) f3 = c4.lastIndex, c4 === v ? "!--" === u3[1] ? c4 = _ : void 0 !== u3[1] ? c4 = m : void 0 !== u3[2] ? (y2.test(u3[2]) && (n5 = RegExp("</" + u3[2], "g")), c4 = p2) : void 0 !== u3[3] && (c4 = p2) : c4 === p2 ? ">" === u3[0] ? (c4 = n5 ?? v, d3 = -1) : void 0 === u3[1] ? d3 = -2 : (d3 = c4.lastIndex - u3[2].length, a3 = u3[1], c4 = void 0 === u3[3] ? p2 : '"' === u3[3] ? $ : g) : c4 === $ || c4 === g ? c4 = p2 : c4 === _ || c4 === m ? c4 = v : (c4 = p2, n5 = void 0);
    const x2 = c4 === p2 && t3[i6 + 1].startsWith("/>") ? " " : "";
    l3 += c4 === v ? s5 + r3 : d3 >= 0 ? (e5.push(a3), s5.slice(0, d3) + h2 + s5.slice(d3) + o3 + x2) : s5 + o3 + (-2 === d3 ? i6 : x2);
  }
  return [V(t3, l3 + (t3[s4] || "<?>") + (2 === i5 ? "</svg>" : 3 === i5 ? "</math>" : "")), e5];
};
var S2 = class _S {
  constructor({ strings: t3, _$litType$: i5 }, e5) {
    let r6;
    this.parts = [];
    let l3 = 0, a3 = 0;
    const u3 = t3.length - 1, d3 = this.parts, [f3, v2] = N(t3, i5);
    if (this.el = _S.createElement(f3, e5), P.currentNode = this.el.content, 2 === i5 || 3 === i5) {
      const t4 = this.el.content.firstChild;
      t4.replaceWith(...t4.childNodes);
    }
    for (; null !== (r6 = P.nextNode()) && d3.length < u3; ) {
      if (1 === r6.nodeType) {
        if (r6.hasAttributes()) for (const t4 of r6.getAttributeNames()) if (t4.endsWith(h2)) {
          const i6 = v2[a3++], s4 = r6.getAttribute(t4).split(o3), e6 = /([.?@])?(.*)/.exec(i6);
          d3.push({ type: 1, index: l3, name: e6[2], strings: s4, ctor: "." === e6[1] ? I : "?" === e6[1] ? L : "@" === e6[1] ? z : H }), r6.removeAttribute(t4);
        } else t4.startsWith(o3) && (d3.push({ type: 6, index: l3 }), r6.removeAttribute(t4));
        if (y2.test(r6.tagName)) {
          const t4 = r6.textContent.split(o3), i6 = t4.length - 1;
          if (i6 > 0) {
            r6.textContent = s2 ? s2.emptyScript : "";
            for (let s4 = 0; s4 < i6; s4++) r6.append(t4[s4], c3()), P.nextNode(), d3.push({ type: 2, index: ++l3 });
            r6.append(t4[i6], c3());
          }
        }
      } else if (8 === r6.nodeType) if (r6.data === n3) d3.push({ type: 2, index: l3 });
      else {
        let t4 = -1;
        for (; -1 !== (t4 = r6.data.indexOf(o3, t4 + 1)); ) d3.push({ type: 7, index: l3 }), t4 += o3.length - 1;
      }
      l3++;
    }
  }
  static createElement(t3, i5) {
    const s4 = l2.createElement("template");
    return s4.innerHTML = t3, s4;
  }
};
function M(t3, i5, s4 = t3, e5) {
  if (i5 === E) return i5;
  let h3 = void 0 !== e5 ? s4._$Co?.[e5] : s4._$Cl;
  const o6 = a2(i5) ? void 0 : i5._$litDirective$;
  return h3?.constructor !== o6 && (h3?._$AO?.(false), void 0 === o6 ? h3 = void 0 : (h3 = new o6(t3), h3._$AT(t3, s4, e5)), void 0 !== e5 ? (s4._$Co ?? (s4._$Co = []))[e5] = h3 : s4._$Cl = h3), void 0 !== h3 && (i5 = M(t3, h3._$AS(t3, i5.values), h3, e5)), i5;
}
var R = class {
  constructor(t3, i5) {
    this._$AV = [], this._$AN = void 0, this._$AD = t3, this._$AM = i5;
  }
  get parentNode() {
    return this._$AM.parentNode;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  u(t3) {
    const { el: { content: i5 }, parts: s4 } = this._$AD, e5 = (t3?.creationScope ?? l2).importNode(i5, true);
    P.currentNode = e5;
    let h3 = P.nextNode(), o6 = 0, n5 = 0, r6 = s4[0];
    for (; void 0 !== r6; ) {
      if (o6 === r6.index) {
        let i6;
        2 === r6.type ? i6 = new k(h3, h3.nextSibling, this, t3) : 1 === r6.type ? i6 = new r6.ctor(h3, r6.name, r6.strings, this, t3) : 6 === r6.type && (i6 = new Z(h3, this, t3)), this._$AV.push(i6), r6 = s4[++n5];
      }
      o6 !== r6?.index && (h3 = P.nextNode(), o6++);
    }
    return P.currentNode = l2, e5;
  }
  p(t3) {
    let i5 = 0;
    for (const s4 of this._$AV) void 0 !== s4 && (void 0 !== s4.strings ? (s4._$AI(t3, s4, i5), i5 += s4.strings.length - 2) : s4._$AI(t3[i5])), i5++;
  }
};
var k = class _k {
  get _$AU() {
    return this._$AM?._$AU ?? this._$Cv;
  }
  constructor(t3, i5, s4, e5) {
    this.type = 2, this._$AH = A, this._$AN = void 0, this._$AA = t3, this._$AB = i5, this._$AM = s4, this.options = e5, this._$Cv = e5?.isConnected ?? true;
  }
  get parentNode() {
    let t3 = this._$AA.parentNode;
    const i5 = this._$AM;
    return void 0 !== i5 && 11 === t3?.nodeType && (t3 = i5.parentNode), t3;
  }
  get startNode() {
    return this._$AA;
  }
  get endNode() {
    return this._$AB;
  }
  _$AI(t3, i5 = this) {
    t3 = M(this, t3, i5), a2(t3) ? t3 === A || null == t3 || "" === t3 ? (this._$AH !== A && this._$AR(), this._$AH = A) : t3 !== this._$AH && t3 !== E && this._(t3) : void 0 !== t3._$litType$ ? this.$(t3) : void 0 !== t3.nodeType ? this.T(t3) : d2(t3) ? this.k(t3) : this._(t3);
  }
  O(t3) {
    return this._$AA.parentNode.insertBefore(t3, this._$AB);
  }
  T(t3) {
    this._$AH !== t3 && (this._$AR(), this._$AH = this.O(t3));
  }
  _(t3) {
    this._$AH !== A && a2(this._$AH) ? this._$AA.nextSibling.data = t3 : this.T(l2.createTextNode(t3)), this._$AH = t3;
  }
  $(t3) {
    const { values: i5, _$litType$: s4 } = t3, e5 = "number" == typeof s4 ? this._$AC(t3) : (void 0 === s4.el && (s4.el = S2.createElement(V(s4.h, s4.h[0]), this.options)), s4);
    if (this._$AH?._$AD === e5) this._$AH.p(i5);
    else {
      const t4 = new R(e5, this), s5 = t4.u(this.options);
      t4.p(i5), this.T(s5), this._$AH = t4;
    }
  }
  _$AC(t3) {
    let i5 = C.get(t3.strings);
    return void 0 === i5 && C.set(t3.strings, i5 = new S2(t3)), i5;
  }
  k(t3) {
    u2(this._$AH) || (this._$AH = [], this._$AR());
    const i5 = this._$AH;
    let s4, e5 = 0;
    for (const h3 of t3) e5 === i5.length ? i5.push(s4 = new _k(this.O(c3()), this.O(c3()), this, this.options)) : s4 = i5[e5], s4._$AI(h3), e5++;
    e5 < i5.length && (this._$AR(s4 && s4._$AB.nextSibling, e5), i5.length = e5);
  }
  _$AR(t3 = this._$AA.nextSibling, s4) {
    for (this._$AP?.(false, true, s4); t3 !== this._$AB; ) {
      const s5 = i3(t3).nextSibling;
      i3(t3).remove(), t3 = s5;
    }
  }
  setConnected(t3) {
    void 0 === this._$AM && (this._$Cv = t3, this._$AP?.(t3));
  }
};
var H = class {
  get tagName() {
    return this.element.tagName;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  constructor(t3, i5, s4, e5, h3) {
    this.type = 1, this._$AH = A, this._$AN = void 0, this.element = t3, this.name = i5, this._$AM = e5, this.options = h3, s4.length > 2 || "" !== s4[0] || "" !== s4[1] ? (this._$AH = Array(s4.length - 1).fill(new String()), this.strings = s4) : this._$AH = A;
  }
  _$AI(t3, i5 = this, s4, e5) {
    const h3 = this.strings;
    let o6 = false;
    if (void 0 === h3) t3 = M(this, t3, i5, 0), o6 = !a2(t3) || t3 !== this._$AH && t3 !== E, o6 && (this._$AH = t3);
    else {
      const e6 = t3;
      let n5, r6;
      for (t3 = h3[0], n5 = 0; n5 < h3.length - 1; n5++) r6 = M(this, e6[s4 + n5], i5, n5), r6 === E && (r6 = this._$AH[n5]), o6 || (o6 = !a2(r6) || r6 !== this._$AH[n5]), r6 === A ? t3 = A : t3 !== A && (t3 += (r6 ?? "") + h3[n5 + 1]), this._$AH[n5] = r6;
    }
    o6 && !e5 && this.j(t3);
  }
  j(t3) {
    t3 === A ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, t3 ?? "");
  }
};
var I = class extends H {
  constructor() {
    super(...arguments), this.type = 3;
  }
  j(t3) {
    this.element[this.name] = t3 === A ? void 0 : t3;
  }
};
var L = class extends H {
  constructor() {
    super(...arguments), this.type = 4;
  }
  j(t3) {
    this.element.toggleAttribute(this.name, !!t3 && t3 !== A);
  }
};
var z = class extends H {
  constructor(t3, i5, s4, e5, h3) {
    super(t3, i5, s4, e5, h3), this.type = 5;
  }
  _$AI(t3, i5 = this) {
    if ((t3 = M(this, t3, i5, 0) ?? A) === E) return;
    const s4 = this._$AH, e5 = t3 === A && s4 !== A || t3.capture !== s4.capture || t3.once !== s4.once || t3.passive !== s4.passive, h3 = t3 !== A && (s4 === A || e5);
    e5 && this.element.removeEventListener(this.name, this, s4), h3 && this.element.addEventListener(this.name, this, t3), this._$AH = t3;
  }
  handleEvent(t3) {
    "function" == typeof this._$AH ? this._$AH.call(this.options?.host ?? this.element, t3) : this._$AH.handleEvent(t3);
  }
};
var Z = class {
  constructor(t3, i5, s4) {
    this.element = t3, this.type = 6, this._$AN = void 0, this._$AM = i5, this.options = s4;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  _$AI(t3) {
    M(this, t3);
  }
};
var B = t2.litHtmlPolyfillSupport;
B?.(S2, k), (t2.litHtmlVersions ?? (t2.litHtmlVersions = [])).push("3.3.3");
var D = (t3, i5, s4) => {
  const e5 = s4?.renderBefore ?? i5;
  let h3 = e5._$litPart$;
  if (void 0 === h3) {
    const t4 = s4?.renderBefore ?? null;
    e5._$litPart$ = h3 = new k(i5.insertBefore(c3(), t4), t4, void 0, s4 ?? {});
  }
  return h3._$AI(t3), h3;
};

// node_modules/lit-element/lit-element.js
var s3 = globalThis;
var i4 = class extends y {
  constructor() {
    super(...arguments), this.renderOptions = { host: this }, this._$Do = void 0;
  }
  createRenderRoot() {
    var _a;
    const t3 = super.createRenderRoot();
    return (_a = this.renderOptions).renderBefore ?? (_a.renderBefore = t3.firstChild), t3;
  }
  update(t3) {
    const r6 = this.render();
    this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(t3), this._$Do = D(r6, this.renderRoot, this.renderOptions);
  }
  connectedCallback() {
    super.connectedCallback(), this._$Do?.setConnected(true);
  }
  disconnectedCallback() {
    super.disconnectedCallback(), this._$Do?.setConnected(false);
  }
  render() {
    return E;
  }
};
i4._$litElement$ = true, i4["finalized"] = true, s3.litElementHydrateSupport?.({ LitElement: i4 });
var o4 = s3.litElementPolyfillSupport;
o4?.({ LitElement: i4 });
(s3.litElementVersions ?? (s3.litElementVersions = [])).push("4.2.2");

// node_modules/@lit/reactive-element/decorators/property.js
var o5 = { attribute: true, type: String, converter: u, reflect: false, hasChanged: f };
var r4 = (t3 = o5, e5, r6) => {
  const { kind: n5, metadata: i5 } = r6;
  let s4 = globalThis.litPropertyMetadata.get(i5);
  if (void 0 === s4 && globalThis.litPropertyMetadata.set(i5, s4 = /* @__PURE__ */ new Map()), "setter" === n5 && ((t3 = Object.create(t3)).wrapped = true), s4.set(r6.name, t3), "accessor" === n5) {
    const { name: o6 } = r6;
    return { set(r7) {
      const n6 = e5.get.call(this);
      e5.set.call(this, r7), this.requestUpdate(o6, n6, t3, true, r7);
    }, init(e6) {
      return void 0 !== e6 && this.C(o6, void 0, t3, e6), e6;
    } };
  }
  if ("setter" === n5) {
    const { name: o6 } = r6;
    return function(r7) {
      const n6 = this[o6];
      e5.call(this, r7), this.requestUpdate(o6, n6, t3, true, r7);
    };
  }
  throw Error("Unsupported decorator location: " + n5);
};
function n4(t3) {
  return (e5, o6) => "object" == typeof o6 ? r4(t3, e5, o6) : ((t4, e6, o7) => {
    const r6 = e6.hasOwnProperty(o7);
    return e6.constructor.createProperty(o7, t4), r6 ? Object.getOwnPropertyDescriptor(e6, o7) : void 0;
  })(t3, e5, o6);
}

// node_modules/@lit/reactive-element/decorators/state.js
function r5(r6) {
  return n4({ ...r6, state: true, attribute: false });
}

// src/plan.ts
var MINUTE = 6e4;
var HOUR = 60 * MINUTE;
var SLOT = 15 * MINUTE;
var STEP = 5 * MINUTE;
var slotOf = (at) => Math.floor(at / SLOT) * SLOT;
var clamp = (value, least, most) => Math.max(least, Math.min(most, value));
function knownUntil(prices, now) {
  let slot = slotOf(now);
  while (prices.has(slot)) {
    slot += SLOT;
  }
  return Math.max(slot, now);
}
function curveCost(curve, start, prices) {
  let total = 0;
  for (let index = 0, slot = slotOf(start); index < curve.length; slot += SLOT) {
    const price = prices.get(slot);
    if (price === void 0) {
      return void 0;
    }
    const next = Math.ceil((slot + SLOT - start) / MINUTE);
    for (; index < Math.min(next, curve.length); index++) {
      total += curve[index] / 1e3 * price;
    }
  }
  return total;
}
function cheapestStart(curve, [from, to], prices) {
  let best;
  for (let start = from; start + curve.length * MINUTE <= to; start = Math.floor(start / STEP) * STEP + STEP) {
    const cost = curveCost(curve, start, prices);
    if (cost !== void 0 && (!best || cost < best.cost - 1e-9)) {
      best = { start, cost };
    }
  }
  return best?.start;
}
function planRange(length, now, known2, defaults, own) {
  const fits = ([from, to]) => to - from >= length;
  const all = [now, known2];
  if (own && Math.min(own[1], known2) > now) {
    const range2 = [Math.max(own[0], now), Math.min(own[1], known2)];
    const [from, to] = range2;
    const later = [from, from + length];
    const earlier = [to - length, to];
    return fits(range2) ? { range: range2 } : { range: range2, problem: "short", stretch: later[1] <= known2 ? later : earlier[0] >= now ? earlier : void 0 };
  }
  const [first, second] = defaults.filter(([, to]) => to > now);
  if (!first) {
    return fits(all) ? { range: all } : { range: all, problem: "prices" };
  }
  const range = [Math.max(first[0], now), Math.min(first[1], known2)];
  if (fits(range)) {
    return { range };
  }
  if (first[1] > known2) {
    return { range: all, problem: "prices", all: fits(all) ? all : void 0 };
  }
  const next = second && [second[0], Math.min(second[1], known2)];
  const stretch = [range[0], range[0] + length];
  return { range, problem: "short", next: next && fits(next) ? next : void 0, stretch: stretch[1] <= known2 ? stretch : void 0 };
}
function heldStart(start, length, [from, to]) {
  return clamp(Math.round(start / STEP) * STEP, from, Math.max(from, to - length));
}
function fitted(curve, minutes) {
  return Array.from({ length: minutes }, (_2, index) => curve[Math.floor(index * curve.length / minutes)] ?? 0);
}
function binned(curve, size) {
  return Array.from({ length: Math.ceil(curve.length / size) }, (_2, index) => {
    const part = curve.slice(index * size, (index + 1) * size);
    return part.reduce((sum2, energy) => sum2 + energy, 0) / part.length;
  });
}
function priceColor(price, { low, high, least, most }) {
  const [cheap, middle, dear] = ["var(--success-color, #43a047)", "var(--warning-color, #ffa600)", "var(--error-color, #db4437)"];
  if (low !== void 0 || high !== void 0) {
    return high !== void 0 && price >= high ? dear : low !== void 0 && price >= low ? middle : cheap;
  }
  const share = clamp((price - least) / (Math.max(most - least, Math.abs(least) / 2) || 1), 0, 1);
  const mix = (from, to, part) => `color-mix(in srgb, ${to} ${Math.round(part * 100)}%, ${from})`;
  return share < 0.5 ? mix(cheap, middle, share * 2) : mix(middle, dear, share * 2 - 1);
}

// src/scale.ts
function niceUp(value) {
  if (!(value > 0)) {
    return 0;
  }
  const power = 10 ** Math.floor(Math.log10(value));
  const lead = value / power;
  return (lead <= 1.000001 ? 1 : lead <= 2.000001 ? 2 : lead <= 2.500001 ? 2.5 : lead <= 5.000001 ? 5 : 10) * power;
}
function decimals(step) {
  if (!(step > 0)) {
    return 0;
  }
  const power = Math.floor(Math.log10(step));
  const half = Math.abs(step / 10 ** power - 2.5) < 1e-3 ? 1 : 0;
  return Math.min(Math.max(-power + half, 0), 6);
}

// src/chart.ts
var WIDTH = 1e3;
var HEIGHT = 180;
var STEPS = 60;
var HEADROOM = 1.22;
var GRID = [0.25, 0.5, 1, 2, 3, 4, 6, 8, 12];
var line = (x1, x2, y1, y22, kind, style = "") => w`<line class=${kind} x1=${x1} x2=${x2} y1=${y1} y2=${y22} style=${style} vector-effect="non-scaling-stroke"></line>`;
var bar = (x2, width, y3, height, kind, fill = "") => w`<rect class=${kind} x=${x2} width=${Math.max(width, 0)} y=${y3} height=${Math.max(height, 0)} style=${fill && `fill: ${fill}`}></rect>`;
function chart(input) {
  const { range, prices, color, limits, unit, curve, start, now, dragged, narrow, number, clock, hour, minuteOfDay, weekday } = input;
  const [from, to] = range;
  const x2 = (at) => (at - from) / (to - from) * WIDTH;
  const slots = [];
  for (let slot = slotOf(from); slot < to; slot += SLOT) {
    const price = prices.get(slot);
    if (price !== void 0) {
      slots.push([slot, price]);
    }
  }
  const most = Math.max(0, ...slots.map(([, price]) => price));
  const least = Math.min(0, ...slots.map(([, price]) => price));
  const top = (most || (least ? 0 : 1)) * HEADROOM;
  const y3 = (price) => (top - price) / (top - least) * HEIGHT;
  const step = niceUp((top - least) / 4);
  const end = start === void 0 || !curve ? void 0 : start + curve.length * MINUTE;
  const running = now !== void 0;
  const bars = slots.map(([slot, price]) => {
    const under = start !== void 0 && end !== void 0 && slot >= slotOf(start) && slot < end;
    const width = x2(slot + SLOT) - x2(slot);
    const gap = Math.min(width * 0.18, 3);
    return w`${bar(x2(slot) + gap / 2, width - gap, Math.min(y3(price), y3(0)), Math.abs(y3(price) - y3(0)), under ? "price under" : "price", color(price))}`;
  });
  const hours = (to - from) / HOUR;
  const every = (GRID.find((size) => hours / size <= (narrow ? 5 : 8)) ?? 12) * 60;
  const grid = [];
  const labels = [];
  for (let at = Math.ceil(from / SLOT) * SLOT; at < to; at += SLOT) {
    const minute = minuteOfDay(at);
    if (minute % every || at === from) {
      continue;
    }
    grid.push(line(x2(at), x2(at), 0, HEIGHT, "grid"));
    const share = x2(at) / WIDTH;
    if (share > 0.03 && share < 0.97) {
      const label = minute === 0 ? weekday(at) : every < 60 ? clock(at) : hour(at);
      labels.push(b2`<span style="left: ${share * 100}%">${label}</span>`);
    }
  }
  const ticks = [];
  for (let tick = Math.ceil(least / step) * step; slots.length && tick < top * 0.93; tick += step) {
    if (Math.abs(tick) > step / 2) {
      ticks.push(tick);
    }
  }
  const digits = decimals(step);
  let drawn = A;
  if (curve && start !== void 0 && end !== void 0) {
    const size = Math.max(1, Math.ceil(curve.length / STEPS));
    const steps = binned(curve, size);
    const highest = Math.max(...steps) || 1;
    const height = (energy) => energy / highest * (HEIGHT - 40) + 2;
    const at = (index) => x2(Math.min(start + index * size * MINUTE, end));
    const outline = (first, last) => steps.slice(first, last).map((energy, index) => `L${at(first + index)} ${HEIGHT - height(energy)}H${at(first + index + 1)}`).join("");
    const parts = [];
    steps.forEach((_2, index) => {
      const moment = start + index * size * MINUTE;
      const price = prices.get(slotOf(moment));
      const fill = price === void 0 ? "var(--secondary-text-color)" : color(price);
      const kind = running && moment >= now ? "load ahead" : "load";
      const part = parts[parts.length - 1];
      if (part?.fill === fill && part.kind === kind) {
        part.last = index + 1;
      } else {
        parts.push({ first: index, last: index + 1, fill, kind });
      }
    });
    const room = size * MINUTE / (to - from) * (narrow ? 290 : 466);
    drawn = w`${bar(x2(start), x2(end) - x2(start), 0, HEIGHT, "lit")}
            ${parts.map(
      ({ first, last, fill, kind }) => w`<path class=${kind} style="fill: ${fill}" d=${`M${at(first)} ${HEIGHT}${outline(first, last)}V${HEIGHT}Z`}></path>`
    )}
            ${room > 2.5 ? w`<path class="outline" d=${`M${x2(start)} ${HEIGHT}${outline(0, steps.length)}V${HEIGHT}`} vector-effect="non-scaling-stroke"></path>` : A}`;
  }
  const shade = (a3, b3) => b3 > a3 ? bar(x2(a3), x2(b3) - x2(a3), 0, HEIGHT, "left-out") : A;
  const handle = (at) => at > from && at < to ? line(x2(at), x2(at), 0, HEIGHT, "handle") : A;
  const middle = start === void 0 || end === void 0 ? 0 : clamp((x2(start) + x2(end)) / 20, narrow ? 32 : 20, narrow ? 82 : 88);
  return {
    plot: b2`<svg viewBox="0 0 ${WIDTH} ${HEIGHT}" preserveAspectRatio="none" aria-hidden="true">
                ${w`${bars}${grid}${ticks.map((tick) => line(0, WIDTH, y3(tick), y3(tick), "grid"))}
                ${least < 0 ? line(0, WIDTH, y3(0), y3(0), "zero") : A}
                ${limits.filter(({ price }) => price < top && price > least).map((limit) => line(0, WIDTH, y3(limit.price), y3(limit.price), "limit", `stroke: ${limit.color}`))}
                ${drawn} ${running ? line(x2(now), x2(now), 0, HEIGHT, "handle") : A}
                ${dragged ? [shade(from, Math.min(dragged[0], to)), shade(Math.max(dragged[1], from), to), handle(dragged[0]), handle(dragged[1])] : A}`}
            </svg>
            ${ticks.map(
      (tick, index) => b2`<span class="look-plate" style="left: 3px; top: calc(${y3(tick) / HEIGHT * 100}% - 8px)"
                        >${number(tick, digits)}${index === ticks.length - 1 ? ` ${unit}` : A}</span
                    >`
    )}
            ${start === void 0 || end === void 0 ? A : b2`<span class="look-plate times" style="left: ${middle}%">${clock(start)}–${clock(end)}</span>`}`,
    axis: b2`<div class="axis" aria-hidden="true">${labels}</div>`
  };
}
function track([from, to], [first, last], prices, color) {
  const share = (at) => `${(clamp((at - first) / (last - first), 0, 1) * 100).toFixed(2)}%`;
  const stops = [];
  for (let slot = slotOf(first); slot < last; slot += SLOT) {
    const price = prices.get(slot);
    const fill = price === void 0 ? "var(--secondary-text-color)" : color(price);
    const lit = slot + SLOT > from && slot < to;
    stops.push(`color-mix(in srgb, ${fill} ${lit ? 80 : 22}%, transparent) ${share(slot)} ${share(slot + SLOT)}`);
  }
  return stops.length ? `linear-gradient(to right, ${stops.join(", ")})` : "none";
}
function smallCurve(curve) {
  if (!curve.length) {
    return b2`<span class="small-curve"></span>`;
  }
  const steps = binned(curve, Math.max(1, Math.ceil(curve.length / 32)));
  const highest = Math.max(...steps) || 1;
  const path = steps.map((energy, index) => `L${index} ${26 - Math.max(1, energy / highest * 26)}H${index + 1}`).join("");
  return b2`<svg class="small-curve" viewBox="0 0 ${steps.length} 26" preserveAspectRatio="none" aria-hidden="true">
        ${w`<path d=${`M0 26${path}V26Z`}></path>`}
    </svg>`;
}

// src/localize/languages/en.json
var en_default = {
  common: {
    name: "Run cycle card",
    description: "When starting a device is cheapest, and what its runs have cost",
    invalid_configuration: "Invalid configuration",
    invalid_option: "Unknown value in {options}",
    no_devices: "Add a device in the integration's settings",
    none_shown: "Select the devices in the card's settings",
    missing_one: "Device not found",
    missing_other: "{count} devices not found",
    unavailable: "The devices' data is not available right now"
  },
  card: {
    runs_and_programs: "Runs and programs",
    choose_device: "Choose a device",
    close: "Close",
    start_at: "Start at {time}",
    start_now: "Start now",
    cheapest: "Cheapest start",
    chosen: "Chosen start",
    in: "in {duration}",
    ready_at: "ready at {time}",
    back: "Back to the cheapest",
    cost: "Cost",
    cost_now: "Now",
    saving: "Saving",
    extra: "Extra cost",
    start: "Start",
    range_from: "Earliest start",
    range_to: "Ready by",
    now: "now",
    short: "The program doesn't fit",
    short_detail: "The program takes {length}, the time is {range}",
    no_prices: "No prices yet",
    no_prices_detail: "Prices are known until {time}",
    no_prices_at_all: "The price sensor has no coming prices",
    not_priced: "No price sensor",
    not_priced_detail: "Select one in the integration's settings",
    no_programs: "No programs yet",
    no_programs_detail: "Name a run to make its program",
    no_runs_detail: "The first run appears here once it is over",
    name_runs: "Name the runs",
    runs_ignored: "Runs are ignored",
    take_back: "Take a run back",
    runs_ignored_detail: "Take a run back to use its program",
    move_tomorrow: "Move to tomorrow",
    move: "Move",
    stretch: "Stretch the time",
    use_known: "Use known prices",
    ready_about: "Ready at about {time}",
    ready_soon: "Ready soon",
    running: "Running",
    running_left: "Running for {passed}, {left} left",
    running_over: "Running for {passed}, usually {length}",
    running_first: "Running for {passed}, the program's first run",
    running_for: "Running for {passed}",
    so_far: "So far",
    whole_run: "Whole run",
    energy: "Energy"
  },
  row: {
    at: "at {time}",
    now: "now",
    costs: "{cost} {unit}, now {now}",
    choose_time: "Choose a time",
    short: "doesn't fit",
    prices: "no prices",
    no_programs: "no programs",
    runs_ignored: "runs ignored",
    running: "running",
    ready_at: "ready at {time}",
    ready_soon: "ready soon",
    start_now: "start now",
    name_runs: "name the runs"
  },
  history: {
    runs: "Runs",
    programs: "Programs",
    name_run: "Name the program",
    when: "{date} at {time}",
    ignored: "ignored",
    ignore: "Ignore this run",
    take_back: "Take this run back",
    ignore_hint: "An ignored run is left out of its program's average",
    new_program: "New program",
    program_name: "The program's name",
    save: "Save",
    remove: "Remove the program",
    remove_hint: "The program's {count} runs stay in the list without a name",
    remove_hint_one: "The program's run stays in the list without a name",
    remove_run: "Remove the run",
    remove_run_hint: "A removed run can't be brought back. Its energy stays in the totals.",
    remove_run_hint_last: "A removed run can't be brought back. Its program goes too, as it has no other runs.",
    cancel: "Cancel",
    run_count: "{count} runs",
    run_count_one: "1 run",
    no_runs: "No runs yet",
    no_programs: "No programs yet",
    name_in_use: "A program with this name exists already",
    failed: "The change could not be saved",
    unavailable: "The runs and the programs are not available right now"
  },
  calendar: {
    name: "Run calendar card",
    description: "A device's runs by the week, the month and the year",
    previous: "Previous",
    next: "Next",
    runs: "Runs",
    length: "Duration",
    program: "Program",
    water: "Water",
    per_run: "{value}/run",
    per_day: "{value}/day",
    per_week: "{value}/week",
    total: "{amounts} in total",
    earlier: "and {count} earlier"
  },
  unit: {
    hour: "h",
    minute: "min",
    litre: "L",
    cent: "c"
  },
  editor: {
    layout: "Layout",
    layout_full: "Full",
    layout_line: "Line",
    device: "Device",
    title: "Title",
    title_helper: "Left empty, the title shown is the device's name. If a space is set as its content, the title is hidden.",
    devices: "Devices",
    devices_helper: "With all of them selected, a device added later is shown too",
    selector: "Device selector",
    selector_list: "List",
    selector_segments: "Icons at the top",
    selector_menu: "Menu in the title",
    list_rows: "Greatest height of the list, in rows",
    list_rows_helper: "Rows mean the rows of a sections view. A list longer than this scrolls. Left empty, the list shows every device.",
    period: "Period shown first",
    period_week: "Week",
    period_month: "Month",
    period_year: "Year",
    calendar_rows: "Height of the calendar, in rows",
    chart_rows: "Height of the chart, in rows",
    price_low: "Cheap below",
    price_high: "Expensive from",
    price_high_helper: "Per kilowatt-hour, in the unit the card shows prices in. Without limits the colors follow the cheapest and the most expensive known price."
  }
};

// src/localize/languages/fi.json
var fi_default = {
  common: {
    name: "Ajojen ajoitus",
    description: "Milloin laite on halvinta k\xE4ynnist\xE4\xE4 ja mit\xE4 sen ajot ovat maksaneet",
    invalid_configuration: "Virheellinen asetus",
    invalid_option: "Tuntematon arvo asetuksessa {options}",
    no_devices: "Lis\xE4\xE4 laite integraation asetuksista",
    none_shown: "Valitse laitteet kortin asetuksista",
    missing_one: "Laitetta ei l\xF6ydy",
    missing_other: "{count} laitetta ei l\xF6ydy",
    unavailable: "Laitteiden tiedot eiv\xE4t ole juuri nyt saatavilla"
  },
  card: {
    runs_and_programs: "Ajot ja ohjelmat",
    choose_device: "Valitse laite",
    close: "Sulje",
    start_at: "K\xE4ynnist\xE4 klo {time}",
    start_now: "K\xE4ynnist\xE4 nyt",
    cheapest: "Halvin aloitus",
    chosen: "Valittu aloitus",
    in: "{duration} p\xE4\xE4st\xE4",
    ready_at: "valmis klo {time}",
    back: "Palaa halvimpaan",
    cost: "Hinta",
    cost_now: "Heti",
    saving: "S\xE4\xE4st\xF6",
    extra: "Lis\xE4hinta",
    start: "Aloitusaika",
    range_from: "Aikaisin aloitus",
    range_to: "Valmis viimeist\xE4\xE4n",
    now: "nyt",
    short: "Ohjelma ei mahdu v\xE4liin",
    short_detail: "Ohjelma kest\xE4\xE4 {length}, v\xE4li on {range}",
    no_prices: "Hintoja ei ole viel\xE4",
    no_prices_detail: "Hinnat tunnetaan klo {time} asti",
    no_prices_at_all: "Hinta-anturi ei kerro tulevia hintoja",
    not_priced: "Hinta-anturi puuttuu",
    not_priced_detail: "Valitse se integraation asetuksista",
    no_programs: "Ei viel\xE4 ohjelmia",
    no_programs_detail: "Nime\xE4 ajo, niin siit\xE4 tulee ohjelma",
    no_runs_detail: "Ensimm\xE4inen ajo n\xE4kyy t\xE4\xE4ll\xE4, kun se on p\xE4\xE4ttynyt",
    name_runs: "Nime\xE4 ajot",
    runs_ignored: "Ohjelman ajot ohitettu",
    take_back: "Ota ajo mukaan",
    runs_ignored_detail: "Ota ajo mukaan, niin ohjelma tulee k\xE4ytt\xF6\xF6n",
    move_tomorrow: "Siirr\xE4 huomiseen",
    move: "Siirr\xE4",
    stretch: "Venyt\xE4 v\xE4li\xE4",
    use_known: "K\xE4yt\xE4 tunnettuja hintoja",
    ready_about: "Valmis noin klo {time}",
    ready_soon: "Valmistuu pian",
    running: "K\xE4ynniss\xE4",
    running_left: "K\xE4ynniss\xE4 {passed}, j\xE4ljell\xE4 {left}",
    running_over: "K\xE4ynniss\xE4 {passed}, tavallisesti {length}",
    running_first: "K\xE4ynniss\xE4 {passed}, ohjelman ensimm\xE4inen ajo",
    running_for: "K\xE4ynniss\xE4 {passed}",
    so_far: "T\xE4h\xE4n asti",
    whole_run: "Koko ajo",
    energy: "Kulutus"
  },
  row: {
    at: "klo {time}",
    now: "nyt",
    costs: "{cost} {unit}, heti {now}",
    choose_time: "Valitse aika",
    short: "ei mahdu v\xE4liin",
    prices: "hintoja ei ole",
    no_programs: "ei ohjelmia",
    runs_ignored: "ajot ohitettu",
    running: "k\xE4ynniss\xE4",
    ready_at: "valmis klo {time}",
    ready_soon: "valmistuu pian",
    start_now: "k\xE4ynnist\xE4 nyt",
    name_runs: "nime\xE4 ajot"
  },
  history: {
    runs: "Ajot",
    programs: "Ohjelmat",
    name_run: "Nime\xE4 ohjelma",
    when: "{date} klo {time}",
    ignored: "ohitettu",
    ignore: "Ohita ajo",
    take_back: "Ota ajo mukaan",
    ignore_hint: "Ohitettua ajoa ei lasketa ohjelman keskiarvoon",
    new_program: "Uusi ohjelma",
    program_name: "Ohjelman nimi",
    save: "Tallenna",
    remove: "Poista ohjelma",
    remove_hint: "Ohjelman {count} ajoa j\xE4\xE4v\xE4t luetteloon nime\xE4m\xE4tt\xF6min\xE4",
    remove_hint_one: "Ohjelman ajo j\xE4\xE4 luetteloon nime\xE4m\xE4tt\xF6m\xE4n\xE4",
    remove_run: "Poista ajo",
    remove_run_hint: "Poistettua ajoa ei voi palauttaa. Sen kulutus j\xE4\xE4 yhteism\xE4\xE4riin.",
    remove_run_hint_last: "Poistettua ajoa ei voi palauttaa. My\xF6s ohjelma poistuu, koska sill\xE4 ei ole muita ajoja.",
    cancel: "Peruuta",
    run_count: "{count} ajoa",
    run_count_one: "1 ajo",
    no_runs: "Ei viel\xE4 ajoja",
    no_programs: "Ei viel\xE4 ohjelmia",
    name_in_use: "Samanniminen ohjelma on jo olemassa",
    failed: "Muutosta ei voitu tallentaa",
    unavailable: "Ajot ja ohjelmat eiv\xE4t ole juuri nyt saatavilla"
  },
  calendar: {
    name: "Ajokalenteri",
    description: "Laitteen ajot viikon, kuukauden ja vuoden ajalta",
    previous: "Edellinen",
    next: "Seuraava",
    runs: "Ajoja",
    length: "Kesto",
    program: "Ohjelma",
    water: "Vesi",
    per_run: "{value}/ajo",
    per_day: "{value}/pv",
    per_week: "{value}/vk",
    total: "Yhteens\xE4 {amounts}",
    earlier: "ja {count} aiempaa"
  },
  unit: {
    hour: "t",
    minute: "min",
    litre: "l",
    cent: "snt"
  },
  editor: {
    layout: "Asettelu",
    layout_full: "T\xE4ysi",
    layout_line: "Rivi",
    device: "Laite",
    title: "Otsikko",
    title_helper: "Tyhj\xE4ksi j\xE4tettyn\xE4 otsikkona n\xE4ytet\xE4\xE4n laitteen nimi. Jos sis\xE4ll\xF6ksi asetetaan v\xE4lily\xF6nti, otsikko piilotetaan.",
    devices: "Laitteet",
    devices_helper: "Kun kaikki on valittu, my\xF6s my\xF6hemmin lis\xE4tyt laitteet n\xE4ytet\xE4\xE4n",
    selector: "Laitteen valitsin",
    selector_list: "Lista",
    selector_segments: "Kuvakkeet ylh\xE4\xE4ll\xE4",
    selector_menu: "Valikko otsikossa",
    list_rows: "Listan suurin korkeus rivein\xE4",
    list_rows_helper: "Riveill\xE4 tarkoitetaan osiot-n\xE4kym\xE4n rivej\xE4. T\xE4t\xE4 pidempi lista vierii. Tyhj\xE4ksi j\xE4tettyn\xE4 lista n\xE4ytt\xE4\xE4 kaikki laitteet.",
    period: "Ensin n\xE4ytett\xE4v\xE4 jakso",
    period_week: "Viikko",
    period_month: "Kuukausi",
    period_year: "Vuosi",
    calendar_rows: "Kalenterin korkeus rivein\xE4",
    chart_rows: "Kaavion korkeus rivein\xE4",
    price_low: "Halpa alle",
    price_high: "Kallis alkaen",
    price_high_helper: "Kilowattitunnilta, samassa yksik\xF6ss\xE4 kuin hinnat kortilla. Ilman rajoja v\xE4rit m\xE4\xE4r\xE4ytyv\xE4t halvimman ja kalleimman tunnetun hinnan mukaan."
  }
};

// src/localize/localize.ts
var FILES = { "./languages/en.json": en_default, "./languages/fi.json": fi_default };
var LANGUAGES = Object.fromEntries(
  Object.entries(FILES).map(([path, table]) => [path.replace(/^.*\/|\.json$/g, "").toLowerCase(), table])
);
function translate(language, key) {
  for (const code of languageCodes(language)) {
    const text = read(LANGUAGES[code], key);
    if (text !== void 0) {
      return text;
    }
  }
  return read(LANGUAGES.en, key) ?? key;
}
function languageCodes(language) {
  const tag = (language ?? "en").trim().toLowerCase().replace(/_/g, "-");
  const base = tag.split("-")[0];
  return tag === base ? [base] : [tag, base];
}
function read(table, key) {
  let value = table;
  for (const part of key.split(".")) {
    if (value === null || typeof value !== "object") {
      return void 0;
    }
    value = value[part];
  }
  return typeof value === "string" ? value : void 0;
}
function browserLanguage() {
  return document.documentElement.lang || navigator.language || "en";
}

// src/look.ts
var lookHeader = /* @__PURE__ */ (() => i`
    .look-header {
        flex: none;
        display: flex;
        align-items: center;
        gap: 8px;
        height: 32px;
        min-width: 0;
    }

    .look-title {
        flex: 1 1 auto;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        font-size: 20px;
        line-height: 24px;
        font-weight: 400;
        color: var(--primary-text-color);
    }

    /* Flex boxes without a line height: an inline icon's line box sits it below the disc's centre. */
    .look-disc {
        flex: none;
        display: flex;
        align-items: center;
        justify-content: center;
        line-height: 0;
        width: 32px;
        height: 32px;
        border-radius: 50%;
        background: color-mix(in srgb, var(--look-state, var(--secondary-text-color)) 16%, transparent);
        color: var(--look-state, var(--state-icon-color, var(--secondary-text-color)));
        --mdc-icon-size: 20px;
    }

    .look-disc ha-icon {
        display: flex;
    }

    /* The title's 24 px line ends 4 px above the row's end, so this line starts 2 px under it. */
    .look-sub {
        flex: none;
        min-width: 0;
        margin-top: -2px;
        font-size: 12px;
        line-height: 16px;
        color: var(--secondary-text-color);
    }

    /* Indented to the title: the disc and the gap. */
    .look-header:has(.look-disc) + .look-sub {
        padding-inline-start: 40px;
    }
`)();
var lookScroll = /* @__PURE__ */ (() => i`
    .look-scroll {
        overflow-y: auto;
        scrollbar-gutter: stable;
        scrollbar-color: auto;
        --look-before-bar: max(4px, (var(--look-pad, 16px) - var(--look-bar, 0px)) / 2);
        margin-inline-end: calc(-1 * (var(--look-before-bar) + var(--look-bar, 0px)));
        padding-inline-end: var(--look-before-bar);
    }

    .look-scroll::-webkit-scrollbar {
        width: 4px;
    }

    .look-scroll::-webkit-scrollbar-thumb {
        border-radius: 999px;
        background: color-mix(in srgb, var(--secondary-text-color) 45%, transparent);
    }

    .look-scroll::-webkit-scrollbar-thumb:hover {
        background: var(--secondary-text-color);
    }

    /* While a fold slides, set by the card on an ancestor, the thumb would change size on every frame. */
    .look-sliding .look-scroll::-webkit-scrollbar-thumb {
        background: transparent;
    }

    @supports not selector(::-webkit-scrollbar) {
        .look-scroll {
            scrollbar-width: thin;
            scrollbar-color: color-mix(in srgb, var(--secondary-text-color) 45%, transparent) transparent;
        }
    }
`)();
function markBar(host, scroller) {
  host.style.setProperty("--look-bar", `${scroller ? scroller.offsetWidth - scroller.clientWidth : 0}px`);
}
var lookPills = /* @__PURE__ */ (() => i`
    .look-pills {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
    }

    .look-pill {
        font: inherit;
        font-size: 12px;
        line-height: 18px;
        border: 1px solid var(--divider-color);
        background: none;
        color: var(--primary-text-color);
        border-radius: 999px;
        padding: 3px 10px;
        white-space: nowrap;
        cursor: pointer;
    }

    .look-pill.on {
        border-color: var(--primary-color);
        color: var(--primary-color);
        background: color-mix(in srgb, var(--primary-color) 12%, transparent);
    }

    .look-pill:focus-visible {
        outline: 2px solid var(--primary-color);
        outline-offset: 1px;
    }

    @media (hover: hover) {
        .look-pill:not(.on):hover {
            border-color: var(--secondary-text-color);
        }
    }
`)();
var lookSegments = /* @__PURE__ */ (() => i`
    .look-segments {
        flex: none;
        display: flex;
        box-sizing: border-box;
        height: 28px;
        border: 1px solid var(--divider-color);
        border-radius: 14px;
        overflow: hidden;
    }

    .look-segment {
        flex: 1 1 0;
        min-width: 0;
        position: relative;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 4px;
        padding: 0 4px;
        border: 0;
        background: none;
        font: inherit;
        font-size: 12px;
        line-height: 16px;
        white-space: nowrap;
        color: var(--secondary-text-color);
        cursor: pointer;
        --mdc-icon-size: 16px;
    }

    .look-segment ha-icon {
        flex: none;
        display: flex;
    }

    .look-segment-count {
        flex: none;
        font-weight: 600;
        color: var(--primary-text-color);
    }

    .look-segment.on,
    .look-segment.on .look-segment-count {
        color: var(--primary-color);
    }

    .look-segment.on {
        font-weight: 500;
        background: color-mix(in srgb, var(--primary-color) 14%, transparent);
    }

    .look-segment .look-segment-count.look-warns {
        color: var(--warning-color, #ffa600);
    }

    .look-segments.look-names ha-icon {
        display: none;
    }

    /* Out of the way but laid out, so it can still be measured. */
    .look-segments.look-icons .look-segment-name {
        position: absolute;
        visibility: hidden;
    }

    .look-segment:focus-visible {
        outline: 2px solid var(--primary-color);
        outline-offset: -2px;
        border-radius: 14px;
    }

    @media (hover: hover) {
        .look-segment:not(.on):hover {
            color: var(--primary-text-color);
        }
    }
`)();
function segments(choices, chosen, pick) {
  return b2`<div class="look-segments" role="group">
        ${choices.map(
    ({ value, name, icon, count, warns }) => b2`<button
                    type="button"
                    class="look-segment ${value === chosen ? "on" : ""}"
                    aria-pressed=${value === chosen ? "true" : "false"}
                    aria-label=${count === void 0 ? name : `${name} ${count}`}
                    @click=${() => pick(value)}
                >
                    <ha-icon icon=${icon}></ha-icon>
                    <span class="look-segment-name">${name}</span>
                    ${count === void 0 ? A : b2`<b class="look-segment-count ${warns ? "look-warns" : ""}">${count}</b>`}
                </button>`
  )}
    </div>`;
}
var SEGMENT = { gap: 4, icon: 20, padding: 12, bold: 1.04 };
function fitSegments(root) {
  for (const control of root.querySelectorAll(".look-segments")) {
    const all = [...control.querySelectorAll(".look-segment")];
    if (!all.length || !control.clientWidth) continue;
    const name = (segment) => segment.querySelector(".look-segment-name");
    const widest = Math.max(
      ...all.map((segment) => {
        const count = segment.querySelector(".look-segment-count");
        return name(segment).scrollWidth * SEGMENT.bold + (count ? count.offsetWidth + SEGMENT.gap : 0);
      })
    );
    const room = control.clientWidth / all.length - SEGMENT.padding;
    const icons = widest > room;
    control.classList.toggle("look-icons", icons);
    control.classList.toggle("look-names", !icons && widest + SEGMENT.icon > room);
    for (const segment of all) segment.title = icons ? name(segment).textContent : "";
  }
}
var lookLine = /* @__PURE__ */ (() => i`
    .look-line {
        display: flex;
        flex-direction: row;
        align-items: center;
        gap: 10px;
        box-sizing: border-box;
        height: 56px;
        padding: 12px;
    }

    /* A line inside a card of 56 px, rather than the card itself, has what the card's border leaves, or it runs past the
       card's inside and its content sits below the middle. A panel view and some themes set the border's width to a 0
       without a unit, which makes the sum invalid, so the least height fills the card where a line has no disc. */
    .look-line.look-line-inset {
        height: calc(56px - 2 * var(--ha-card-border-width, 1px));
        min-height: min(56px, 100%);
    }

    .look-line-main {
        flex: 0 1 auto;
        min-width: 0;
        font-size: 16px;
        line-height: 24px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }

    /* Its basis is 0, so the main text has the first claim on the room. The words and the icons lie in one cell, the
       hidden one keeping its width, so each can be measured whichever is shown. */
    .look-line-rest {
        flex: 1 1 0;
        min-width: 0;
        display: grid;
        justify-items: end;
        font-size: 13px;
        line-height: 20px;
        color: var(--secondary-text-color);
    }

    .look-rest-long,
    .look-rest-short {
        grid-area: 1 / 1;
        max-width: 100%;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
    }

    .look-rest-short {
        display: flex;
        align-items: center;
        gap: 10px;
        visibility: hidden;
    }

    .look-fit-icons .look-rest-long,
    .look-fit-none .look-rest-long {
        visibility: hidden;
    }

    .look-fit-icons .look-rest-short {
        visibility: visible;
    }

    .look-rest-item {
        display: inline-flex;
        align-items: center;
        gap: 3px;
        --mdc-icon-size: 16px;
    }

    .look-rest-item ha-icon {
        display: flex;
    }

    /* A part that is only an icon, in the words before the rest. */
    .look-rest-icon {
        display: inline-flex;
        vertical-align: -3px;
        margin-inline-end: 6px;
        --mdc-icon-size: 16px;
    }

    .look-rest-short .look-rest-icon {
        margin-inline-end: 0;
    }

    /* Hidden but still laid out, out of the flow at the row's end, so measureLine() can read the room it needs. */
    .look-line-iconic .look-line-label {
        position: absolute;
        inset-inline-end: 0;
        visibility: hidden;
        white-space: nowrap;
        pointer-events: none;
    }
`)();
function lineRest(parts, fit) {
  const icon = (part) => {
    const title = part.title ?? part.long ?? "";
    return b2`<ha-icon
            class="look-rest-icon ${part.tone ?? ""}"
            icon=${part.icon ?? ""}
            title=${title}
            aria-label=${title}
        ></ha-icon>`;
  };
  const worded = parts.filter((part) => part.long);
  return b2`<span class="look-line-rest">
        <span class="look-rest-long" aria-hidden=${fit.rest === "words" ? "false" : "true"}
            >${parts.filter((part) => !part.long && part.icon).map(icon)}${worded.map(
    (part, index) => b2`${index ? " \xB7 " : ""}<span class=${part.tone ?? ""} title=${part.title ?? A}>${part.long}</span>`
  )}</span
        >
        <span class="look-rest-short" aria-hidden=${fit.rest === "icons" ? "false" : "true"}>
            ${parts.filter((part) => part.icon && !part.minor).map(
    (part) => part.long || part.short !== void 0 ? b2`<span
                              class="look-rest-item ${part.tone ?? ""}"
                              title=${part.title ?? part.long ?? ""}
                              aria-label=${part.title ?? part.long ?? ""}
                              ><ha-icon icon=${part.icon}></ha-icon>${part.short ?? A}</span
                          >` : icon(part)
  )}
        </span>
    </span>`;
}
var SLACK_PX = 0.01;
var LABEL_ROOM_PX = 24;
function measureLine(root, drawn) {
  const cut = (part) => !!part && part.scrollWidth > part.clientWidth + SLACK_PX;
  const empty = (part) => !part || !part.textContent?.trim() && !part.childElementCount;
  const main = root.querySelector(".look-line-main");
  const text = root.querySelector(".look-line-label");
  let label = true;
  if (text && main) {
    if (drawn.label) {
      label = !cut(main);
    } else {
      const free = root.querySelector(".look-line-rest")?.clientWidth ?? 0;
      label = !cut(main) && free >= text.offsetWidth + LABEL_ROOM_PX;
    }
  }
  const long = root.querySelector(".look-rest-long");
  const short = root.querySelector(".look-rest-short");
  const rest = empty(long) || !cut(long) ? "words" : !empty(short) && !cut(short) ? "icons" : "none";
  return { rest, label };
}
var lookPlot = /* @__PURE__ */ (() => i`
    .look-plot {
        position: relative;
        box-sizing: border-box;
        overflow: hidden;
        border: 1px solid var(--plot-border, color-mix(in srgb, var(--secondary-text-color) 22%, transparent));
        border-radius: var(--plot-radius, 7px);
        background: var(--plot-ground, color-mix(in srgb, var(--secondary-text-color) 6%, transparent));
    }

    .look-plate {
        position: absolute;
        padding: 0 3px;
        border-radius: 3px;
        font-size: 10.5px;
        line-height: 15px;
        white-space: nowrap;
        color: var(--secondary-text-color);
        background: color-mix(in srgb, var(--card-background-color, #fff) 85%, transparent);
        pointer-events: none;
    }

    .look-plate.look-legend {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 0 5px;
        font-size: 11px;
        line-height: 18px;
    }

    .look-axis-in {
        position: absolute;
        inset: auto 3px 3px;
        height: 15px;
        pointer-events: none;
    }

    .look-axis-in > .look-plate {
        bottom: 0;
        transform: translateX(-50%);
    }

    .look-axis-in > .look-plate:first-child {
        transform: none;
    }

    .look-axis-in > .look-plate:last-child {
        transform: translateX(-100%);
    }
`)();
var lookTip = /* @__PURE__ */ (() => i`
    .look-tip {
        position: absolute;
        z-index: 2;
        box-sizing: border-box;
        padding: 6px 8px;
        border-radius: 8px;
        border: 1px solid var(--divider-color, rgba(127, 127, 127, 0.25));
        background: var(--card-background-color, #fff);
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
        color: var(--primary-text-color);
        font-size: 11px;
        line-height: 15px;
        white-space: nowrap;
        pointer-events: none;
    }

    .look-tip[hidden] {
        display: none;
    }
`)();
var PROBLEM_ICONS = {
  /** Nothing has been chosen in the card's settings yet. */
  setup: "mdi:cog-outline",
  /** What is chosen doesn't exist, or the card can't draw it. */
  missing: "mdi:help-circle-outline",
  /** It exists, but has no data right now. */
  unavailable: "mdi:cloud-off-outline"
};
var IDS_GAP_PX = 6;
var IDS_EDGE_PX = 8;
var lookMessage = /* @__PURE__ */ (() => i`
    .look-message {
        flex: none;
        display: flex;
        align-items: center;
        gap: 8px;
        min-width: 0;
        font-size: 13px;
        line-height: 18px;
        color: var(--secondary-text-color);
        --mdc-icon-size: 20px;
    }

    .look-message > ha-icon {
        flex: none;
        display: flex;
    }

    .look-message-text {
        min-width: 0;
        overflow-wrap: anywhere;
    }

    .look-header + .look-message:not(.look-middle) {
        margin-top: 8px;
    }

    .look-message.look-middle {
        flex: 1 1 auto;
        box-sizing: border-box;
        justify-content: center;
        text-align: center;
    }

    .look-message.look-middle:not(.look-beside) {
        flex-direction: column;
        gap: 6px;
        --mdc-icon-size: 24px;
    }

    .look-plot > .look-message.look-middle {
        position: absolute;
        inset: 0;
        padding: 0 12px;
    }

    /* Beside its icon the text has one line, and the button after it stays whole. */
    .look-message.look-beside .look-message-text {
        display: flex;
        align-items: center;
        gap: 4px;
    }

    .look-message.look-beside .look-message-words {
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
    }

    /* A 24 px target that leaves the line 18 px high. */
    .look-ids-button {
        flex: none;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        box-sizing: border-box;
        width: 24px;
        height: 24px;
        margin: -3px 0;
        padding: 0;
        border: 0;
        border-radius: 50%;
        vertical-align: middle;
        line-height: 0;
        background: none;
        color: inherit;
        cursor: pointer;
        --mdc-icon-size: 16px;
    }

    .look-ids-button ha-icon {
        display: flex;
    }

    .look-ids-button.look-pinned {
        background: color-mix(in srgb, var(--secondary-text-color) 16%, transparent);
    }

    .look-ids-button:focus-visible {
        outline: 2px solid var(--primary-color);
    }

    @media (hover: hover) {
        .look-ids-button:hover {
            background: color-mix(in srgb, var(--secondary-text-color) 16%, transparent);
        }
    }

    /* The tooltip's box, in the top layer, where no card clips it. */
    .look-ids {
        position: fixed;
        inset: auto;
        margin: 0;
        box-sizing: border-box;
        max-width: calc(100vw - 16px);
        padding: 6px 8px;
        border-radius: 8px;
        border: 1px solid var(--divider-color, rgba(127, 127, 127, 0.25));
        background: var(--card-background-color, #fff);
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
        color: var(--primary-text-color);
        font-size: 11px;
        line-height: 15px;
        text-align: start;
        overflow-wrap: anywhere;
        user-select: text;
    }
`)();
var shownIds;
function hideIds() {
  shownIds?.togglePopover(false);
}
function showIds(button) {
  const popup = button.nextElementSibling;
  popup.togglePopover(true);
  const at = button.getBoundingClientRect();
  const { offsetWidth: width, offsetHeight: height } = popup;
  const left = Math.min(at.left + at.width / 2 - width / 2, window.innerWidth - width - IDS_EDGE_PX);
  const above = at.top - IDS_GAP_PX - height;
  popup.style.left = `${Math.max(left, IDS_EDGE_PX)}px`;
  popup.style.top = `${above >= IDS_EDGE_PX ? above : at.bottom + IDS_GAP_PX}px`;
  shownIds = popup;
  window.addEventListener("scroll", hideIds, true);
}
function enterIds(event) {
  const button = event.currentTarget;
  button.popoverTargetElement = button.nextElementSibling;
  if (event.pointerType === "mouse" && !button.classList.contains("look-pinned")) showIds(button);
}
function leaveIds(event) {
  const button = event.currentTarget;
  if (event.pointerType === "mouse" && !button.classList.contains("look-pinned")) {
    button.nextElementSibling.togglePopover(false);
  }
}
function pinIds(event) {
  event.preventDefault();
  event.stopPropagation();
  const button = event.currentTarget;
  if (button.classList.toggle("look-pinned")) showIds(button);
  else button.nextElementSibling.togglePopover(false);
}
function closingIds(event) {
  if (event.newState !== "closed") return;
  const popup = event.currentTarget;
  popup.previousElementSibling?.classList.remove("look-pinned");
  if (shownIds === popup) {
    shownIds = void 0;
    window.removeEventListener("scroll", hideIds, true);
  }
}
function idsInfo(ids) {
  return b2`<button
            class="look-ids-button"
            type="button"
            aria-label=${ids.join(", ")}
            @pointerenter=${enterIds}
            @pointerleave=${leaveIds}
            @click=${pinIds}
        >
            <ha-icon icon="mdi:information-outline"></ha-icon>
        </button>
        <div class="look-ids" popover="auto" @beforetoggle=${closingIds} @click=${(event) => event.stopPropagation()}>
            ${ids.map((id) => b2`<div>${id}</div>`)}
        </div>`;
}
function message(classes, icon, text, ids) {
  return b2`<div class="look-message ${classes}">
        <ha-icon icon=${icon}></ha-icon>
        <div class="look-message-text">
            <span class="look-message-words" title=${classes.includes("look-beside") ? text : A}>${text}</span>
            ${ids.length ? idsInfo(ids) : A}
        </div>
    </div>`;
}
function problem(kind, text, { ids = [], beside = false } = {}) {
  return message(beside ? "look-middle look-beside" : "look-middle", PROBLEM_ICONS[kind], text, ids);
}
function nothingToShow(icon, text, { middle = false, beside = false } = {}) {
  return message(`${middle ? "look-middle" : ""} ${middle && beside ? "look-beside" : ""}`.trim(), icon, text, []);
}
var DIALOG_MIN_PX = 320;
var DIALOG_EDGE_PX = 8;
var lookDialog = /* @__PURE__ */ (() => i`
    .look-dialog {
        position: fixed;
        inset: auto;
        margin: 0;
        box-sizing: border-box;
        flex-direction: column;
        /* The browser's own limit leaves a dialog narrower than its card in a narrow window. */
        max-width: none;
        max-height: min(70vh, 480px);
        border: 1px solid var(--ha-card-border-color, var(--divider-color, #e0e0e0));
        border-radius: var(--ha-card-border-radius, 12px);
        background:
            linear-gradient(
                var(--ha-card-background, var(--card-background-color, #fff)),
                var(--ha-card-background, var(--card-background-color, #fff))
            ),
            var(--primary-background-color, #fff);
        color: var(--primary-text-color);
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.3);
        /* The dialog itself takes the focus after a press on nothing in it, and a key then outlines all of it. */
        outline: none;
        animation: look-dialog-in var(--ha-animation-duration-normal, 250ms) ease;
    }

    .look-dialog[open] {
        display: flex;
    }

    .look-dialog::backdrop {
        background: rgba(0, 0, 0, 0.2);
    }

    /* A dialog over a whole card dims that card alone. The backdrop stays, clear, as it takes the clicks beside it. */
    .look-dims {
        position: relative;
    }

    .look-dims dialog::backdrop {
        background: none;
    }

    .look-dims:has(dialog:modal)::after {
        content: "";
        position: absolute;
        inset: 0;
        z-index: 10;
        border-radius: inherit;
        background: rgba(0, 0, 0, 0.6);
        animation: look-dim-in var(--ha-animation-duration-normal, 250ms) ease;
    }

    @keyframes look-dim-in {
        from {
            opacity: 0;
        }
    }

    @keyframes look-dialog-in {
        from {
            opacity: 0;
            transform: scale(0.97);
        }
    }

    @media (prefers-reduced-motion: reduce) {
        .look-dialog,
        .look-dims:has(dialog:modal)::after {
            animation: none;
        }
    }
`)();
function placeDialog(dialog, line2) {
  const box = line2.getBoundingClientRect();
  const width = Math.min(Math.max(box.width, DIALOG_MIN_PX), window.innerWidth - 2 * DIALOG_EDGE_PX);
  dialog.style.width = `${width}px`;
  dialog.style.left = `${Math.min(Math.max(box.left, DIALOG_EDGE_PX), window.innerWidth - width - DIALOG_EDGE_PX)}px`;
  const lowest = window.innerHeight - dialog.offsetHeight - DIALOG_EDGE_PX;
  dialog.style.top = `${Math.max(Math.min(box.top, lowest), DIALOG_EDGE_PX)}px`;
}
var pressedBeside = /* @__PURE__ */ new WeakSet();
function closeBeside(event) {
  const dialog = event.currentTarget;
  const { clientX: x2, clientY: y3 } = event;
  const box = dialog.getBoundingClientRect();
  const beside = event.target === dialog && (x2 < box.left || x2 > box.right || y3 < box.top || y3 > box.bottom);
  if (event.type === "pointerdown") {
    pressedBeside[beside ? "add" : "delete"](dialog);
  } else if (beside && pressedBeside.has(dialog)) {
    dialog.close();
  }
}

// src/card-base.ts
var HUNDREDTHS = { EUR: "", USD: "\xA2", GBP: "p", SEK: "\xF6re", NOK: "\xF8re", DKK: "\xF8re" };
var PlannerCard = class extends i4 {
  constructor() {
    super(...arguments);
    this.formats = /* @__PURE__ */ new Map();
    this.numbers = /* @__PURE__ */ new Map();
    this.clocks = /* @__PURE__ */ new Map();
  }
  /** Formatters are kept, as making one is slow and a chart needs many times each time it is drawn. */
  format(at, options, language = this.language()) {
    const key = JSON.stringify([language, this.hass?.config?.time_zone, options]);
    let format = this.formats.get(key);
    if (!format) {
      format = new Intl.DateTimeFormat(language, { timeZone: this.hass?.config?.time_zone, ...options });
      this.formats.set(key, format);
    }
    return format.format(at);
  }
  clock(at) {
    return this.format(at, { hour: "numeric", minute: "2-digit", hourCycle: this.twelve() ? "h12" : "h23" });
  }
  /** Whether the clock has 12 hours: the user's choice, or the language's or the system's own. */
  twelve() {
    const chosen = this.hass?.locale?.time_format;
    const language = chosen === "system" ? void 0 : this.language();
    if (chosen === "12" || chosen === "24") {
      return chosen === "12";
    }
    let twelve = this.clocks.get(language);
    if (twelve === void 0) {
      twelve = !!new Intl.DateTimeFormat(language, { hour: "numeric" }).resolvedOptions().hour12;
      this.clocks.set(language, twelve);
    }
    return twelve;
  }
  date(at) {
    return this.format(at, { year: "numeric", month: "2-digit", day: "2-digit" }, "en-CA");
  }
  minuteOfDay(at) {
    const [hours, minutes] = this.format(at, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }, "en-GB").split(":").map(Number);
    return hours * 60 + minutes;
  }
  duration(length) {
    const total = Math.max(Math.round(length / MINUTE), 0);
    const [hours, minutes] = [Math.floor(total / 60), total % 60];
    return [
      ...hours ? [`${hours} ${this.text("unit.hour")}`] : [],
      ...minutes || !hours ? [`${minutes} ${this.text("unit.minute")}`] : []
    ].join(" ");
  }
  number(value, digits) {
    const key = `${this.language()} ${digits}`;
    let format = this.numbers.get(key);
    if (!format) {
      format = new Intl.NumberFormat(this.language(), { minimumFractionDigits: digits, maximumFractionDigits: digits });
      this.numbers.set(key, format);
    }
    return format.format(value);
  }
  litres(value) {
    return `${this.number(value, 0)} ${this.text("unit.litre")}`;
  }
  /** What turns the currency into the unit that small costs are shown in, and that unit's name. */
  smallUnit(currency) {
    const hundredth = HUNDREDTHS[currency];
    return hundredth === void 0 ? { factor: 1, unit: currency } : { factor: 100, unit: hundredth || this.text("unit.cent") };
  }
  /** A cost without its unit, in hundredths to the nearest one unless it is small, and in whole currency to two decimals. */
  amount(value, factor) {
    return this.number(value, factor === 1 ? 2 : Math.abs(value) < 9.95 ? 1 : 0);
  }
  language() {
    return this.hass?.locale?.language ?? this.hass?.language ?? browserLanguage();
  }
  text(key, values = {}) {
    return Object.entries(values).reduce(
      (text, [name, value]) => text.replace(`{${name}}`, () => value),
      translate(this.language(), key)
    );
  }
  iconButton(icon, label, act, kind = "") {
    return b2`<button type="button" class="icon-button ${kind}" title=${label} aria-label=${label} @click=${act}>
            <ha-icon icon=${icon}></ha-icon>
        </button>`;
  }
  /** Why there is no device to show. */
  trouble(names, ids, beside = false) {
    if (!names) {
      return problem("unavailable", this.text("common.unavailable"), { beside });
    }
    if (ids.length) {
      const text = ids.length === 1 ? this.text("common.missing_one") : this.text("common.missing_other", { count: String(ids.length) });
      return problem("missing", text, { ids, beside });
    }
    return problem("setup", this.text(names.length ? "common.none_shown" : "common.no_devices"), { beside });
  }
};
__decorateClass([
  n4({ attribute: false })
], PlannerCard.prototype, "hass", 2);

// src/const.ts
var CARD_VERSION = "1.1.0";
var DOMAIN = "run_cycle_planner";

// src/editor-parts.ts
function helperOf(text, name, title = "") {
  const key = `editor.${name}_helper`;
  const helper = text(key);
  return helper === key ? void 0 : helper.replace("{title}", () => title);
}
function dropdown(name, values, text) {
  return {
    name,
    required: true,
    selector: { select: { mode: "dropdown", options: values.map((value) => ({ value, label: text(`editor.${name}_${value}`) })) } }
  };
}
function layoutField(layouts, text) {
  return dropdown("layout", layouts, text);
}
function listRowsField(held) {
  return held ? [] : [{ name: "list_rows", selector: { number: { min: 1, max: 20, step: 1, mode: "box" } } }];
}
var TYPING_MS = 350;
function typedOnly(after, before, texts) {
  const a3 = after ?? {};
  const b3 = before ?? {};
  const changed = [.../* @__PURE__ */ new Set([...Object.keys(a3), ...Object.keys(b3)])].filter((key) => JSON.stringify(a3[key]) !== JSON.stringify(b3[key]));
  return changed.length > 0 && changed.every((key) => texts.includes(key));
}
var Typing = class {
  constructor(host, send) {
    this.send = send;
    host.addEventListener("focusout", () => {
      if (this.pending !== void 0) this.now();
    });
  }
  /** A change made: a typed one waits, any other goes now. */
  changed(typed) {
    window.clearTimeout(this.pending);
    if (typed) this.pending = window.setTimeout(() => this.now(), TYPING_MS);
    else this.now();
  }
  now() {
    window.clearTimeout(this.pending);
    this.pending = void 0;
    this.send();
  }
};

// src/list-size.ts
var ROW_PX = 56;
var ROW_GAP_PX = 8;
function rowsHeight(rows) {
  return rows * (ROW_PX + ROW_GAP_PX) - ROW_GAP_PX;
}
function rowsOf(height) {
  return Math.max(1, Math.ceil((height + ROW_GAP_PX) / (ROW_PX + ROW_GAP_PX)));
}
function validListRows(config) {
  const rows = config.list_rows;
  return rows === void 0 || rows === null || Number.isInteger(rows) && rows >= 1;
}
function wholeRows(height) {
  return rowsHeight(rowsOf(height));
}

// src/types.ts
var LAYOUTS = ["full", "line"];
var LINE = 56;
var SELECTORS = ["list", "segments", "menu"];
var MAX_SEGMENTS = 8;
var CHART_ROWS = [1, 2, 3, 4];
var DEFAULT_CHART_ROWS = 2;
function selectorOf(config, devices) {
  if (devices < 2) {
    return void 0;
  }
  const selector = config.selector ?? "list";
  return selector === "segments" && devices > MAX_SEGMENTS ? "list" : selector;
}
var GAP = 12;
var EDGES = 2 * 16 + 2 * 1;
var HEADER = 46;
var PILLS = 26;
var ADVICE = 146;
var SLIDER = 38;
var SEGMENTS = 28;
var ROW = 49;
var ROW_STEP = 64;
function listHeight(config, devices) {
  const content = Math.max(devices - 1, 0) * ROW;
  return config.list_rows ? Math.min(content, config.list_rows * ROW_STEP - GAP) : content;
}
function cardHeight(config, devices) {
  if (config.layout === "line") {
    return LINE;
  }
  const selector = selectorOf(config, devices);
  const chart2 = (config.chart_rows ?? DEFAULT_CHART_ROWS) * ROW_STEP - GAP;
  const chooser = selector === "list" ? GAP + listHeight(config, devices) : selector === "segments" ? GAP + SEGMENTS : 0;
  return wholeRows(EDGES + HEADER + PILLS + ADVICE + chart2 + SLIDER + 4 * GAP + chooser);
}
var CALENDAR_ROWS = [4, 5, 6];
var DEFAULT_CALENDAR_ROWS = 4;
var TITLE = 32;
var CALENDAR_TILE = 76;
function calendarHeight(config) {
  const calendar = (config.calendar_rows ?? DEFAULT_CALENDAR_ROWS) * ROW_STEP - GAP;
  return wholeRows(EDGES + TITLE + SEGMENTS + calendar + 2 * CALENDAR_TILE + 8 + 3 * GAP);
}

// src/editor.ts
var DEFAULTS = { layout: "full", selector: "list", chart_rows: DEFAULT_CHART_ROWS };
var TYPED = ["title", "list_rows", "chart_rows", "price_low", "price_high"];
var RunCycleCardEditor = class extends i4 {
  constructor() {
    super(...arguments);
    this.config = { type: "custom:run-cycle-card" };
    this.devices = [];
    this.asked = false;
    this.typing = new Typing(
      this,
      () => this.dispatchEvent(new CustomEvent("config-changed", { detail: { config: this.config }, bubbles: true, composed: true }))
    );
  }
  setConfig(config) {
    this.config = { ...config };
  }
  willUpdate() {
    if (this.hass?.callWS && !this.asked) {
      this.asked = true;
      this.hass.callWS({ type: `${DOMAIN}/devices` }).then(
        (devices) => this.devices = devices,
        () => void 0
      );
    }
  }
  /** The devices ticked, or a line's only one. One that is gone isn't among them. */
  shown() {
    const all = this.devices.map((device) => device.entry_id);
    const shown = this.config.devices ? all.filter((id) => this.config.devices.includes(id)) : all;
    return this.config.layout === "line" ? shown.slice(0, 1) : shown;
  }
  render() {
    if (!this.hass) {
      return A;
    }
    const text = (key) => this.text(key);
    const shown = this.shown();
    const selector = selectorOf(this.config, shown.length);
    const price = (name) => ({ name, selector: { number: { step: "any", mode: "box" } } });
    const line2 = this.config.layout === "line";
    const options = this.devices.map((device) => ({ value: device.entry_id, label: device.name }));
    const schema = [
      layoutField(LAYOUTS, text),
      { name: "title", selector: { text: {} } },
      line2 ? { name: "device", required: true, selector: { select: { mode: "dropdown", options } } } : { name: "devices", selector: { select: { multiple: true, mode: "list", options } } },
      ...selector ? [
        dropdown(
          "selector",
          SELECTORS.filter((value) => value !== "segments" || shown.length <= MAX_SEGMENTS),
          text
        )
      ] : [],
      ...selector === "list" ? listRowsField(false) : [],
      {
        name: "chart_rows",
        selector: { number: { min: CHART_ROWS[0], max: CHART_ROWS[CHART_ROWS.length - 1], step: 1, mode: "box" } }
      },
      price("price_low"),
      price("price_high")
    ];
    return b2`<ha-form
            .hass=${this.hass}
            .data=${{ ...DEFAULTS, ...this.config, devices: shown, device: shown[0], ...selector ? { selector } : {} }}
            .schema=${schema}
            .computeLabel=${(entry) => this.text(`editor.${entry.name}`)}
            .computeHelper=${(entry) => helperOf(text, entry.name)}
            @value-changed=${(event) => {
      event.stopPropagation();
      this.changed({ ...event.detail.value });
    }}
        ></ha-form>`;
  }
  changed(value) {
    const device = this.config.layout === "line" ? value.device : this.shown()[0];
    delete value.device;
    const ticked = value.layout === "line" ? [device] : value.devices ?? [];
    value.devices = this.devices.length ? ticked : this.config.devices;
    if (this.devices.length && this.devices.every((device2) => ticked.includes(device2.entry_id))) {
      delete value.devices;
    }
    if (this.config.selector === "segments" && this.shown().length > MAX_SEGMENTS && value.selector === "list") {
      value.selector = "segments";
    }
    for (const [key, set] of Object.entries(value)) {
      if (set === void 0 || set === null || set === "" || DEFAULTS[key] === set) {
        delete value[key];
      }
    }
    const waits = typedOnly(value, this.config, TYPED);
    this.config = value;
    this.typing.changed(waits);
  }
  text(key) {
    return translate(this.hass?.locale?.language ?? this.hass?.language ?? browserLanguage(), key);
  }
};
__decorateClass([
  n4({ attribute: false })
], RunCycleCardEditor.prototype, "hass", 2);
__decorateClass([
  r5()
], RunCycleCardEditor.prototype, "config", 2);
__decorateClass([
  r5()
], RunCycleCardEditor.prototype, "devices", 2);
if (!customElements.get("run-cycle-card-editor")) {
  customElements.define("run-cycle-card-editor", RunCycleCardEditor);
}

// src/calendar.ts
var DAY = 864e5;
var DAY_MINUTES = 1440;
var PERIODS = ["week", "month", "year"];
function dayOf(date) {
  return Date.parse(date) / DAY;
}
function weekdayOf(day) {
  return (day + 4) % 7;
}
var WEEKDAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
function firstWeekday(chosen, language) {
  const day = WEEKDAYS.indexOf(chosen ?? "");
  if (day >= 0) {
    return day;
  }
  const locale = new Intl.Locale(language);
  return ((locale.getWeekInfo?.() ?? locale.weekInfo)?.firstDay ?? 1) % 7;
}
function span(period, offset, today, first) {
  if (period === "week") {
    const from = today - (weekdayOf(today) - first + 7) % 7 + 7 * offset;
    return [from, from + 7];
  }
  const date = new Date(today * DAY);
  const [year, month] = [date.getUTCFullYear(), date.getUTCMonth()];
  const start = (step) => (period === "month" ? Date.UTC(year, month + offset + step, 1) : Date.UTC(year + offset + step, 0, 1)) / DAY;
  return [start(0), start(1)];
}
function partOn(run, day) {
  const from = day === run.day ? run.minute : 0;
  const to = day === run.endDay ? run.endMinute : DAY_MINUTES;
  return day < run.day || day > run.endDay || day > run.day && to === 0 ? void 0 : [from, Math.max(from, to)];
}
function rate(count, [from, to], first, today) {
  const days2 = Math.max(Math.min(to, today + 1) - Math.max(from, first), 1);
  return days2 > 7 ? { value: count / days2 * 7, per: "week" } : { value: count / days2, per: "day" };
}
function nearest(boxes, x2, y3, within) {
  let best;
  let least = within;
  boxes.forEach((box, index) => {
    const distance = Math.hypot(Math.max(box.left - x2, 0, x2 - box.right), Math.max(box.top - y3, 0, y3 - box.bottom));
    if (distance < least || best === void 0 && distance <= least) {
      [best, least] = [index, distance];
    }
  });
  return best;
}

// src/calendar-editor.ts
var DEFAULTS2 = { period: "month", calendar_rows: DEFAULT_CALENDAR_ROWS };
var RunCalendarCardEditor = class extends i4 {
  constructor() {
    super(...arguments);
    this.config = { type: "custom:run-calendar-card" };
    this.devices = [];
    this.asked = false;
    this.typing = new Typing(
      this,
      () => this.dispatchEvent(new CustomEvent("config-changed", { detail: { config: this.config }, bubbles: true, composed: true }))
    );
  }
  setConfig(config) {
    this.config = { ...config };
  }
  willUpdate() {
    if (this.hass?.callWS && !this.asked) {
      this.asked = true;
      this.hass.callWS({ type: `${DOMAIN}/devices`, unplanned: true }).then(
        (devices) => this.devices = devices,
        () => void 0
      );
    }
  }
  render() {
    if (!this.hass) {
      return A;
    }
    const text = (key) => translate(this.hass?.locale?.language ?? this.hass?.language ?? browserLanguage(), key);
    const all = this.devices.map((device) => device.entry_id);
    const options = this.devices.map((device) => ({ value: device.entry_id, label: device.name }));
    const [min, max] = [CALENDAR_ROWS[0], CALENDAR_ROWS[CALENDAR_ROWS.length - 1]];
    const schema = [
      { name: "devices", selector: { select: { multiple: true, mode: "list", options } } },
      dropdown("period", PERIODS, text),
      { name: "calendar_rows", selector: { number: { min, max, step: 1, mode: "box" } } }
    ];
    const devices = this.config.devices ? all.filter((id) => this.config.devices.includes(id)) : all;
    return b2`<ha-form
            .hass=${this.hass}
            .data=${{ ...DEFAULTS2, ...this.config, devices }}
            .schema=${schema}
            .computeLabel=${(entry) => text(`editor.${entry.name}`)}
            .computeHelper=${(entry) => helperOf(text, entry.name)}
            @value-changed=${(event) => {
      event.stopPropagation();
      this.changed({ ...event.detail.value });
    }}
        ></ha-form>`;
  }
  changed(value) {
    const ticked = value.devices ?? [];
    value.devices = this.devices.length ? ticked : this.config.devices;
    if (this.devices.length && this.devices.every((device) => ticked.includes(device.entry_id))) {
      delete value.devices;
    }
    for (const [key, set] of Object.entries(value)) {
      if (set === void 0 || set === null || set === "" || DEFAULTS2[key] === set) {
        delete value[key];
      }
    }
    const waits = typedOnly(value, this.config, ["calendar_rows"]);
    this.config = value;
    this.typing.changed(waits);
  }
};
__decorateClass([
  n4({ attribute: false })
], RunCalendarCardEditor.prototype, "hass", 2);
__decorateClass([
  r5()
], RunCalendarCardEditor.prototype, "config", 2);
__decorateClass([
  r5()
], RunCalendarCardEditor.prototype, "devices", 2);
if (!customElements.get("run-calendar-card-editor")) {
  customElements.define("run-calendar-card-editor", RunCalendarCardEditor);
}

// src/side-scroll.ts
var DRAG_PX = 4;
var FADE_PX = 24;
var sideScrollStyles = /* @__PURE__ */ (() => i`
    .look-side-scroll {
        display: flex;
        flex-wrap: nowrap;
        overflow-x: auto;
        overflow-y: hidden;
        scrollbar-width: none;
        overscroll-behavior-x: contain;
    }
    .look-side-scroll::-webkit-scrollbar {
        display: none;
    }
    .look-side-scroll > * {
        flex: none;
    }
    .look-side-scroll.look-dragging {
        cursor: grabbing;
        user-select: none;
    }
    .look-side-scroll.look-fade-left {
        mask-image: linear-gradient(to right, transparent, #000 ${FADE_PX}px);
    }
    .look-side-scroll.look-fade-right {
        mask-image: linear-gradient(to left, transparent, #000 ${FADE_PX}px);
    }
    .look-side-scroll.look-fade-left.look-fade-right {
        mask-image: linear-gradient(to right, transparent, #000 ${FADE_PX}px, #000 calc(100% - ${FADE_PX}px), transparent);
    }
`)();
function markSides(row) {
  const hidden = row.scrollWidth - row.clientWidth;
  row.classList.toggle("look-fade-left", hidden > 1 && row.scrollLeft > 1);
  row.classList.toggle("look-fade-right", hidden > 1 && hidden - row.scrollLeft > 1);
}
function clearOfFades(rowLeft, rowWidth, scrollLeft, buttonLeft, buttonWidth) {
  const start = buttonLeft - rowLeft + scrollLeft;
  if (start - FADE_PX < scrollLeft) return Math.max(0, start - FADE_PX);
  if (start + buttonWidth + FADE_PX > scrollLeft + rowWidth) return start + buttonWidth + FADE_PX - rowWidth;
  return scrollLeft;
}
var SideScroll = class {
  constructor(host, rows) {
    this.rows = rows;
    this.followed = /* @__PURE__ */ new WeakSet();
    this.resizes = typeof ResizeObserver === "undefined" ? void 0 : new ResizeObserver((entries) => entries.forEach((e5) => markSides(e5.target)));
    host.addController(this);
  }
  hostUpdated() {
    for (const row of this.rows()) {
      if (!this.followed.has(row)) {
        this.followed.add(row);
        this.follow(row);
      }
      markSides(row);
    }
  }
  /** A host moved back into the page observes its rows again, as disconnecting it stopped every observation. */
  hostConnected() {
    for (const row of this.rows()) this.resizes?.observe(row);
  }
  hostDisconnected() {
    this.resizes?.disconnect();
  }
  follow(row) {
    this.resizes?.observe(row);
    row.addEventListener("scroll", () => markSides(row), { passive: true });
    let start;
    let dragged = false;
    row.addEventListener("pointerdown", (event) => {
      if (event.pointerType !== "mouse" || event.button !== 0 || row.scrollWidth <= row.clientWidth) return;
      start = { x: event.clientX, left: row.scrollLeft, id: event.pointerId };
      dragged = false;
    });
    row.addEventListener("pointermove", (event) => {
      if (!start || event.pointerId !== start.id) return;
      const moved = event.clientX - start.x;
      if (!dragged && Math.abs(moved) < DRAG_PX) return;
      if (!dragged) {
        dragged = true;
        try {
          row.setPointerCapture(event.pointerId);
        } catch {
        }
        row.classList.add("look-dragging");
      }
      row.scrollLeft = start.left - moved;
    });
    const end = () => {
      start = void 0;
      row.classList.remove("look-dragging");
    };
    row.addEventListener("pointerup", end);
    row.addEventListener("pointercancel", end);
    row.addEventListener(
      "click",
      (event) => {
        if (dragged) {
          dragged = false;
          event.stopPropagation();
          event.preventDefault();
          return;
        }
        const button = event.target.closest("button");
        if (!button || button.parentElement !== row) return;
        const rowBox = row.getBoundingClientRect();
        const box = button.getBoundingClientRect();
        const left = clearOfFades(rowBox.left, row.clientWidth, row.scrollLeft, box.left, box.width);
        const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
        if (left !== row.scrollLeft) row.scrollTo({ left, behavior: still ? "auto" : "smooth" });
      },
      true
    );
  }
};

// src/styles.ts
var baseStyles = i`
    :host {
        display: block;
        --run-ground: color-mix(in srgb, var(--secondary-text-color) 6%, transparent);
        --run-hover: color-mix(in srgb, var(--secondary-text-color) 12%, transparent);
        --run-outline: color-mix(in srgb, var(--secondary-text-color) 35%, transparent);
        --run-info: var(--info-color, #039be5);
        --run-warning: var(--warning-color, #ffa600);
    }
    ha-card {
        display: flex;
        flex-direction: column;
        gap: ${GAP}px;
        box-sizing: border-box;
        padding: 16px;
        transition: none;
    }
    ha-card.narrow {
        padding: 12px;
        --look-pad: 12px;
    }
    ha-card > * {
        flex: none;
    }

    button {
        font: inherit;
        color: inherit;
        background: none;
        border: 0;
        padding: 0;
        cursor: pointer;
    }
    button:focus-visible,
    input:focus-visible,
    [role="slider"]:focus-visible {
        outline: 2px solid var(--primary-color);
        outline-offset: 1px;
    }
    ha-icon {
        display: flex;
    }

    .icon-button {
        flex: none;
        display: flex;
        align-items: center;
        justify-content: center;
        width: 32px;
        height: 32px;
        border-radius: 50%;
        color: var(--secondary-text-color);
        --mdc-icon-size: 20px;
    }
    /* The icon ends where the parts under it do. */
    .look-header .icon-button {
        margin-inline-end: -6px;
    }
    .look-header .icon-button:not(:last-child) {
        margin-inline-end: 0;
    }
    .look-header .icon-button.close {
        width: 40px;
        height: 40px;
        margin-inline-end: -10px;
    }

    .tile {
        box-sizing: border-box;
        min-width: 0;
        padding: 8px 10px;
        border-radius: 12px;
        background: var(--run-ground);
        text-align: start;
        overflow: hidden;
    }
    .tile small,
    .tile b {
        display: block;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }
    .tile small {
        font-size: 12px;
        line-height: 16px;
        color: var(--secondary-text-color);
    }
    .tile b {
        font-size: 24px;
        line-height: 30px;
        font-weight: 400;
    }
    .tile i {
        font-style: normal;
        font-size: 13px;
        color: var(--secondary-text-color);
    }
    .narrow .tile {
        padding-inline: 8px;
    }
    .narrow .tile b {
        font-size: 20px;
    }
    .narrow .tile i {
        font-size: 12px;
    }

    @media (hover: hover) {
        .icon-button:hover {
            color: var(--primary-text-color);
            background: var(--run-hover);
        }
    }
`;
var cardStyles = [
  lookHeader,
  lookScroll,
  lookPills,
  lookSegments,
  lookPlot,
  lookMessage,
  lookDialog,
  lookLine,
  sideScrollStyles,
  baseStyles,
  i`
        /* The line */
        ha-card.line {
            padding: 0;
            gap: 0;
        }
        ha-card.line > .look-message {
            padding: 0 12px;
        }
        .look-line {
            cursor: pointer;
            border-radius: calc(var(--ha-card-border-radius, 12px) - 1px);
        }
        .look-line:focus-visible {
            outline: 2px solid var(--primary-color);
            outline-offset: -2px;
        }
        .look-line .cost {
            color: var(--run-cost);
        }
        .look-line.waits {
            --look-state: var(--run-info);
        }
        .look-line.best {
            --look-state: var(--success-color, #43a047);
        }
        .look-line.issue {
            --look-state: var(--run-warning);
        }
        .look-dialog.whole {
            padding: 0;
            max-height: calc(100dvh - 16px);
            overflow: hidden auto;
            /* Without this the browser draws its own bar in place of the one below. */
            scrollbar-color: auto;
        }
        .look-dialog.whole::-webkit-scrollbar {
            width: 4px;
        }
        .look-dialog.whole::-webkit-scrollbar-thumb {
            border-radius: 999px;
            background: color-mix(in srgb, var(--secondary-text-color) 45%, transparent);
        }
        .look-dialog.whole::-webkit-scrollbar-thumb:hover {
            background: var(--secondary-text-color);
        }
        @supports not selector(::-webkit-scrollbar) {
            .look-dialog.whole {
                scrollbar-width: thin;
                scrollbar-color: color-mix(in srgb, var(--secondary-text-color) 45%, transparent) transparent;
            }
        }
        .look-dialog.whole > * {
            flex: none;
            width: 100%;
        }
        /* The whole card in the line's dialog draws no frame of its own, as the dialog is its card. The background is set
           itself, not as its variable, which a dialog inside the card reads for its own. */
        :host([in-dialog]) ha-card {
            --ha-card-border-width: 0;
            --ha-card-box-shadow: none;
            background: none;
        }
        /* The header. In the menu's layout a button covers its texts. */
        .head {
            position: relative;
        }
        .look-sub {
            height: 16px;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
        }
        .running {
            --look-state: var(--run-info);
        }
        .cover {
            position: absolute;
            inset: 0 40px 0 0;
            border-radius: 8px;
        }
        .opens {
            display: inline-flex;
            vertical-align: middle;
            color: var(--secondary-text-color);
            --mdc-icon-size: 20px;
        }
        .look-sub .opens {
            --mdc-icon-size: 16px;
        }
        /* Over the button that covers the header in the menu's layout. */
        .icon-button.warning {
            position: relative;
            color: var(--run-warning);
        }

        /* A row of pills keeps its place without any, except during a run. */
        .look-pills {
            flex-wrap: nowrap;
            height: 26px;
        }
        /* The program of the run under way, which can't be chosen. */
        .look-pill.runs {
            border-color: var(--run-info);
            color: var(--run-info);
            background: color-mix(in srgb, var(--run-info) 12%, transparent);
            cursor: default;
        }

        /* The banner and the tiles */
        .advice {
            height: ${ADVICE}px;
            display: flex;
            flex-direction: column;
            gap: ${GAP}px;
        }
        /* Without pills over it. */
        .advice.tall {
            height: ${PILLS + GAP + ADVICE}px;
        }
        .banner {
            flex: 1 1 0;
            min-height: 0;
            display: flex;
            align-items: center;
            gap: 12px;
            padding: 0 12px;
            border-radius: 12px;
            --tone: var(--run-info);
            background: color-mix(in srgb, var(--tone) 14%, transparent);
            --mdc-icon-size: 24px;
        }
        .banner > ha-icon {
            flex: none;
            color: var(--tone);
        }
        .banner.issue {
            --tone: var(--run-warning);
        }
        .banner-text {
            flex: 1 1 auto;
            min-width: 0;
        }
        .banner .power {
            flex: none;
            font-size: 16px;
            line-height: 24px;
            font-weight: 500;
            white-space: nowrap;
        }
        .banner b {
            display: block;
            font-size: 20px;
            line-height: 24px;
            font-weight: 500;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
        }
        .banner small {
            display: -webkit-box;
            -webkit-box-orient: vertical;
            -webkit-line-clamp: 2;
            overflow: hidden;
            font-size: 12px;
            line-height: 16px;
            color: var(--secondary-text-color);
        }
        .banner small > span:not(.together) {
            display: block;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
        }
        .together {
            white-space: nowrap;
        }
        .tiles {
            flex: none;
            display: grid;
            grid-auto-flow: column;
            grid-auto-columns: minmax(0, 1fr);
            gap: 8px;
            height: 62px;
        }
        button.tile {
            padding: 7px 9px;
            border: 1px solid var(--run-outline);
            background: none;
        }
        .tiles button.tile b {
            margin-top: 2px;
            font-size: 16px;
            line-height: 24px;
            font-weight: 500;
        }
        .tiles button.tile b.long {
            font-size: 13px;
            line-height: 14px;
            white-space: normal;
        }
        .narrow .tiles button.tile:nth-last-child(n + 3) b,
        .narrow .tiles button.tile:nth-last-child(n + 3) ~ button.tile b {
            font-size: 14px;
        }

        /* The chart */
        .chart {
            flex: 1 1 0;
            min-height: 0;
            display: flex;
            flex-direction: column;
        }
        .look-plot {
            flex: 1 1 0;
            min-height: 0;
        }
        .look-plot[role="slider"] {
            cursor: grab;
            touch-action: pan-y;
        }
        .look-plot svg {
            position: absolute;
            inset: 0;
            width: 100%;
            height: 100%;
        }
        .price {
            opacity: 0.38;
        }
        .price.under {
            opacity: 0.2;
        }
        .grid,
        .zero {
            stroke: var(--secondary-text-color);
            stroke-opacity: 0.16;
        }
        .zero {
            stroke-opacity: 0.5;
        }
        .limit {
            stroke-dasharray: 4 4;
            stroke-opacity: 0.8;
        }
        .lit {
            fill: var(--primary-color);
            opacity: 0.2;
        }
        .load.ahead {
            opacity: 0.45;
        }
        .outline {
            fill: none;
            stroke: var(--primary-text-color);
            stroke-width: 1;
            stroke-linejoin: round;
        }
        .handle {
            stroke: var(--primary-color);
            stroke-width: 2;
        }
        .left-out {
            fill: var(--card-background-color, #fff);
            opacity: 0.72;
        }
        .look-plate.times {
            top: 4px;
            transform: translateX(-50%);
            padding: 0 5px;
            font-size: 11px;
            line-height: 18px;
            color: var(--primary-text-color);
        }
        .axis {
            flex: none;
            position: relative;
            height: 18px;
            font-size: 10.5px;
            line-height: 14px;
            color: var(--secondary-text-color);
        }
        .axis span {
            position: absolute;
            top: 4px;
            transform: translateX(-50%);
            white-space: nowrap;
        }

        /* The range, or a run's progress in its place */
        .range {
            position: relative;
            height: ${SLIDER}px;
            margin: 0 10px;
            touch-action: pan-y;
        }
        .chart,
        .range {
            user-select: none;
            -webkit-user-select: none;
        }
        .range.progress {
            margin: 0;
        }
        .track {
            position: absolute;
            inset: 5px 0 auto;
            height: 12px;
            border-radius: 6px;
            overflow: hidden;
            background-color: var(--run-hover);
        }
        .progress .track {
            top: 9px;
            height: 4px;
            border-radius: 2px;
            background-color: color-mix(in srgb, var(--secondary-text-color) 14%, transparent);
        }
        .progress .track div {
            height: 100%;
            background: var(--run-info);
            transition: width 0.6s ease-out;
        }
        .window {
            position: absolute;
            top: 3px;
            height: 16px;
            box-sizing: border-box;
            border: solid var(--primary-color);
            border-width: 2px 0;
            cursor: grab;
        }
        .thumb {
            position: absolute;
            top: 0;
            box-sizing: border-box;
            width: 22px;
            height: 22px;
            margin-left: -11px;
            border-radius: 50%;
            border: 3px solid var(--card-background-color, #fff);
            background: var(--primary-color);
            box-shadow: 0 0 0 1px var(--primary-color);
            cursor: ew-resize;
        }
        .range > span {
            position: absolute;
            top: 23px;
            transform: translateX(-50%);
            font-size: 11px;
            line-height: 15px;
            white-space: nowrap;
        }
        .range > .first,
        .range > .last {
            transform: none;
        }
        .range > .first {
            left: -10px;
        }
        .range > .last {
            right: -10px;
        }
        .progress > span {
            transform: none;
            color: var(--secondary-text-color);
        }

        /* A device's row, a run's and a program's */
        .others {
            box-sizing: border-box;
            margin-inline-start: -6px;
            padding-inline-start: 6px;
        }
        .others::-webkit-scrollbar-track,
        .look-dialog .look-scroll::-webkit-scrollbar-track {
            margin-block: 8px;
        }
        .item {
            border-top: 1px solid var(--divider-color);
        }
        .look-dialog .item:first-child {
            border-top: 0;
        }
        .row {
            position: relative;
            isolation: isolate;
            box-sizing: border-box;
            width: 100%;
            height: 48px;
            display: flex;
            align-items: center;
            gap: 10px;
            text-align: start;
            font-size: 14px;
            line-height: 20px;
            color: var(--primary-text-color);
        }
        .row::after {
            content: "";
            position: absolute;
            inset: 2px -4px;
            z-index: -1;
            border-radius: 8px;
        }
        .row:focus-visible {
            outline: none;
        }
        .row:focus-visible::after {
            outline: 2px solid var(--primary-color);
            outline-offset: -2px;
        }
        .row-text {
            flex: 1 1 0;
        }
        .row-text,
        .row-end {
            min-width: 0;
        }
        .row-text > *,
        .row-end > * {
            display: block;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            font-weight: 400;
        }
        .row small {
            font-size: 12px;
            line-height: 16px;
            color: var(--secondary-text-color);
        }
        .row-end {
            flex: none;
            max-width: 50%;
            text-align: end;
        }
        .row-end b {
            font-weight: 500;
        }
        .row .warns,
        .look-line .warns {
            color: var(--run-warning);
        }
        .row.current .row-text b {
            color: var(--primary-color);
        }
        .ignored > .row > * {
            opacity: 0.5;
        }
        .small-curve {
            flex: none;
            width: 64px;
            height: 26px;
        }
        .small-curve path {
            fill: var(--secondary-text-color);
            opacity: 0.8;
        }
        .narrow .small-curve {
            display: none;
        }

        /* The dialogs */
        .look-dialog {
            padding: 16px;
            gap: 8px;
            overflow: hidden;
        }
        .narrow .look-dialog {
            padding: 12px;
        }
        .look-dialog .look-header {
            height: 40px;
        }
        .look-dialog .look-scroll {
            flex: 1 1 auto;
            min-height: 0;
            margin-inline-start: -6px;
            padding-inline-start: 6px;
        }
        .look-dialog > .look-message {
            padding: 16px 0;
        }
        .look-dialog.menu {
            padding: 4px 12px;
            --look-pad: 12px;
        }
        /* In 12 px of padding the scrollbar is 1 px out of its middle, so it stays off a row's lit area. */
        :is(.narrow, .look-dialog.menu) .look-scroll {
            --look-before-bar: 5px;
        }
        .tabs {
            flex: none;
            display: flex;
            gap: 4px;
            border-bottom: 1px solid var(--divider-color);
        }
        .tabs button {
            margin-bottom: -1px;
            padding: 6px 10px;
            border-bottom: 2px solid transparent;
            font-size: 13px;
            line-height: 20px;
            color: var(--secondary-text-color);
        }
        .tabs button.on {
            border-color: var(--primary-color);
            color: var(--primary-color);
            font-weight: 500;
        }
        .edit {
            display: flex;
            flex-direction: column;
            gap: 8px;
            padding: 2px 0 12px;
        }
        .edit .look-pills {
            flex-wrap: wrap;
            height: auto;
        }
        .edit form {
            display: flex;
            gap: 8px;
        }
        .edit input {
            flex: 1 1 0;
            min-width: 0;
            box-sizing: border-box;
            height: 32px;
            padding: 0 10px;
            border: 1px solid var(--divider-color);
            border-radius: 8px;
            background: var(--run-ground);
            font: inherit;
            font-size: 13px;
            color: var(--primary-text-color);
        }
        .save {
            flex: none;
            height: 32px;
            padding: 0 14px;
            border-radius: 999px;
            background: var(--primary-color);
            color: var(--text-primary-color, #fff);
            font-size: 13px;
            font-weight: 500;
        }
        .actions {
            display: flex;
            flex-wrap: wrap;
            gap: 8px;
        }
        .action {
            display: flex;
            align-items: center;
            gap: 6px;
            height: 32px;
            padding: 0 12px 0 10px;
            border-radius: 8px;
            background: color-mix(in srgb, var(--primary-text-color) 12%, transparent);
            font-size: 13px;
            font-weight: 500;
        }
        .action ha-icon {
            --mdc-icon-size: 18px;
            line-height: 0;
        }
        .action.removes {
            background: color-mix(in srgb, var(--error-color, #db4437) 15%, transparent);
        }
        .hint {
            font-size: 12px;
            line-height: 16px;
            color: var(--secondary-text-color);
        }
        .wrong {
            font-size: 12px;
            line-height: 16px;
            color: var(--error-color, #db4437);
        }

        @media (hover: hover) {
            .icon-button.warning:hover,
            .cover:hover ~ * .opens,
            .tabs button:not(.on):hover {
                color: var(--primary-text-color);
            }
            button.tile:hover,
            button.row:hover::after {
                background: var(--run-hover);
            }
            .look-pill.runs:hover {
                border-color: var(--run-info);
            }
            .action:hover {
                background: color-mix(in srgb, var(--primary-text-color) 20%, transparent);
            }
            .action.removes:hover {
                background: color-mix(in srgb, var(--error-color, #db4437) 26%, transparent);
            }
            .save:hover {
                filter: brightness(1.1);
            }
        }
        @media (prefers-reduced-motion: reduce) {
            .progress .track div {
                transition: none;
            }
        }
    `
];

// src/calendar-styles.ts
var calendarStyles = [
  lookHeader,
  lookPills,
  lookSegments,
  lookPlot,
  lookTip,
  lookMessage,
  sideScrollStyles,
  baseStyles,
  i`
        ha-card {
            position: relative;
            --dot: 12px;
        }
        .look-side-scroll {
            flex-wrap: nowrap;
            height: 28px;
            align-items: center;
        }

        .step {
            flex: none;
            display: flex;
            align-items: center;
            gap: 4px;
            font-size: 13px;
            white-space: nowrap;
            color: var(--secondary-text-color);
        }
        /* Centred on its capitals rather than its line box, so it is level with the chevrons. */
        .step span {
            min-width: 56px;
            text-align: center;
            text-box: trim-both cap alphabetic;
        }
        .step .icon-button:disabled {
            opacity: 0.3;
            cursor: default;
            background: none;
            color: var(--secondary-text-color);
        }

        /* The calendar has all the height the other parts leave. */
        .chart {
            flex: 1 1 0;
            min-height: 0;
            display: grid;
            grid-template-rows: minmax(0, 1fr);
            grid-auto-rows: 18px;
            font-size: 10.5px;
            line-height: 15px;
            color: var(--secondary-text-color);
            --plot-pad: 8px;
        }
        .calendar {
            padding: var(--plot-pad);
        }
        /* The axis under the plot has the plot's own columns. */
        .axis {
            padding-inline: calc(var(--plot-pad) + 1px);
            line-height: 18px;
            white-space: nowrap;
        }
        .week > *,
        .year > * {
            grid-column: 1 / -1;
            display: grid;
            grid-template-columns: subgrid;
        }
        .mark {
            display: block;
            min-width: 0;
        }
        .mark.run {
            border-radius: 999px;
            background: var(--run-info);
        }
        .mark.on {
            outline: 2px solid var(--primary-color);
            outline-offset: 1px;
        }
        .today {
            color: var(--primary-text-color);
        }

        .week {
            grid-template-columns: max-content minmax(0, 1fr);
            column-gap: 8px;
        }
        .week > .calendar {
            grid-template-rows: repeat(7, minmax(0, 1fr));
        }
        .week > .calendar > span {
            display: flex;
            align-items: center;
            white-space: nowrap;
        }
        .week > .calendar > .today {
            font-weight: 600;
        }
        .hours {
            position: relative;
            border-top: 1px solid var(--run-hover);
            background: repeating-linear-gradient(90deg, var(--run-hover) 0 1px, transparent 1px 25%);
        }
        .hours .run {
            position: absolute;
            top: calc(50% - var(--dot) / 2);
            height: var(--dot);
        }
        .ticks {
            grid-column: 2;
            display: grid;
            grid-template-columns: repeat(4, 1fr);
        }

        .month > .calendar {
            display: grid;
            grid-template-columns: repeat(7, minmax(0, 1fr));
            grid-template-rows: 15px;
            grid-auto-rows: minmax(0, 1fr);
            gap: 3px;
        }
        .weekday {
            text-align: center;
        }
        .day {
            display: flex;
            flex-direction: column;
            padding: 1px 4px;
            border-radius: 6px;
            background: var(--run-ground);
        }
        .day.today {
            box-shadow: inset 0 0 0 1px var(--secondary-text-color);
        }
        .day > span {
            line-height: 13px;
        }
        .dots {
            flex: 1;
            display: flex;
            flex-wrap: wrap;
            align-content: center;
            gap: 3px;
            --dot: 9px;
        }
        .dots.many {
            gap: 2px;
            --dot: 7px;
        }
        .dots.most {
            gap: 2px;
            --dot: 5px;
        }
        .dots .run {
            width: var(--dot);
            height: var(--dot);
        }
        .mark.count {
            padding: 0 6px;
            line-height: 15px;
            border-radius: 999px;
            color: var(--primary-text-color);
            background: color-mix(in srgb, var(--run-info) 45%, transparent);
        }

        .year {
            --gap: 2px;
            /* The last column stands for the plot's padding, which would otherwise be taken from the 31st. */
            grid-template-columns: max-content repeat(31, minmax(0, 1fr)) calc(var(--plot-pad) + 1px - var(--gap));
            column-gap: var(--gap);
        }
        .year > * {
            padding-inline-end: 0;
        }
        .year > .calendar {
            grid-template-rows: repeat(12, minmax(0, 1fr));
            row-gap: var(--gap);
        }
        .year > .calendar > span {
            display: flex;
            align-items: center;
            padding-inline-end: 4px;
        }
        .year > .axis > span {
            grid-row: 1;
            width: 0;
        }
        .square {
            border-radius: 3px;
            background: var(--run-hover);
        }
        .square.mark {
            background: color-mix(in srgb, var(--run-info) var(--strength), transparent);
        }
        .square.coming {
            opacity: 0.4;
        }

        /* All on one line where they fit, and otherwise on two. */
        .fits {
            container-type: inline-size;
        }
        .tiles {
            display: flex;
            flex-wrap: wrap;
            gap: 8px;
        }
        .tiles .tile {
            flex: 1 1 0;
            height: ${CALENDAR_TILE}px;
        }
        /* A unit in its smaller text would make the line higher than in a tile without one. */
        .tiles .tile b {
            height: 30px;
        }
        .tiles .tile .detail {
            font-size: 11px;
            line-height: 14px;
        }
        @container (max-width: 430px) {
            .of-4 .tile {
                flex-basis: 40%;
            }
        }
        .of-5 .tile {
            flex-basis: 30%;
        }

        .look-tip {
            max-width: calc(100% - 12px);
        }
        .look-tip b {
            font-weight: 600;
        }
        .look-tip table {
            width: 100%;
            border-collapse: collapse;
        }
        .look-tip td {
            padding: 0;
            vertical-align: top;
        }
        .look-tip td:first-child {
            padding-inline-end: 12px;
            color: var(--secondary-text-color);
        }
        .look-tip td:last-child {
            text-align: end;
        }
        .look-tip td {
            white-space: normal;
        }
        .look-tip .list td {
            white-space: nowrap;
            color: var(--primary-text-color);
        }
        .look-tip .list td:nth-child(2) {
            padding-inline-end: 12px;
            white-space: normal;
        }
        .look-tip .more {
            color: var(--secondary-text-color);
        }

        .narrow {
            --dot: 9px;
        }
        .narrow .chart {
            --plot-pad: 6px;
        }
        .narrow .dots {
            gap: 2px;
            --dot: 7px;
        }
        .narrow .dots.many,
        .narrow .dots.most {
            --dot: 5px;
        }
        .narrow .day {
            padding: 0 3px;
        }
        .narrow .year {
            --gap: 1px;
        }
        .narrow .square {
            border-radius: 2px;
        }

        @media (hover: hover) {
            .mark.run:not(.on):hover {
                box-shadow: 0 0 0 3px var(--run-hover);
            }
            /* These are filled already, so a tint would barely show. */
            .mark.count:not(.on):hover,
            .mark.square:not(.on):hover {
                box-shadow: inset 0 0 0 1px var(--secondary-text-color);
            }
            .step .icon-button:disabled:hover {
                background: none;
                color: var(--secondary-text-color);
            }
        }
    `
];

// src/run-calendar-card.ts
var TICK_MS = MINUTE;
var READ_MS = 5 * MINUTE;
var NARROW_PX = 400;
var DEFAULT_ICON = "mdi:calendar-clock";
var PERIOD_ICONS = {
  week: "mdi:calendar-week",
  month: "mdi:calendar-month",
  year: "mdi:calendar-blank-multiple"
};
var DASH = "\u2013";
var MAX_DOTS = 10;
var [MAX_LARGE_DOTS, MAX_SMALL_DOTS] = [3, 8];
var LISTED = 8;
var PRESS_PX = 24;
var TIP = { gap: 8, edge: 6 };
var RunCalendarCard = class extends PlannerCard {
  constructor() {
    super();
    this.calendars = /* @__PURE__ */ new Map();
    this.failed = false;
    this.today = 0;
    this.period = "month";
    this.offset = 0;
    this.narrow = false;
    this.readAt = 0;
    this.reads = /* @__PURE__ */ new Map();
    this.resizes = typeof ResizeObserver === "undefined" ? void 0 : new ResizeObserver(() => this.measure());
    this.hover = (event) => {
      if (event.pointerType !== "touch" && !this.tip?.pinned) {
        this.point(this.markOf(event));
      }
    };
    this.focused = (event) => {
      if (event.target.matches(":focus-visible")) {
        this.point(this.markOf(event));
      }
    };
    this.leave = () => {
      if (!this.tip?.pinned) {
        this.tip = void 0;
      }
    };
    /** A press pins the popup of the mark it hits or lands next to, and another on the same mark closes it. */
    this.press = (event) => {
      let mark = this.markOf(event);
      if (!mark) {
        const marks = this.marks();
        const index = nearest(
          marks.map((each) => each.getBoundingClientRect()),
          event.clientX,
          event.clientY,
          PRESS_PX
        );
        mark = index === void 0 ? void 0 : marks[index].dataset.mark;
      }
      this.tip = !mark || this.tip?.pinned && this.tip.mark === mark ? void 0 : { mark, pinned: true };
    };
    /** The next mark takes the focus, which opens its popup. */
    this.arrows = (event) => {
      const marks = this.marks();
      const at = marks.findIndex((mark) => mark.dataset.mark === this.markOf(event));
      const last = marks.length - 1;
      const next = { ArrowLeft: at - 1, ArrowRight: at + 1, Home: 0, End: last }[event.key];
      if (at >= 0 && next !== void 0) {
        event.preventDefault();
        marks[Math.min(Math.max(next, 0), last)].focus();
      }
    };
    /** A press anywhere else on the page. */
    this.pressed = (event) => {
      const plot = this.renderRoot.querySelector(".calendar");
      if (this.tip?.pinned && plot && !event.composedPath().includes(plot)) {
        this.tip = void 0;
      }
    };
    this.keyed = (event) => {
      if (event.key === "Escape") {
        this.tip = void 0;
      }
    };
    new SideScroll(this, () => this.renderRoot?.querySelectorAll(".look-side-scroll") ?? []);
  }
  static getConfigElement() {
    return document.createElement("run-calendar-card-editor");
  }
  static getStubConfig() {
    return {};
  }
  setConfig(config) {
    const fail = (key, options = "") => new Error(translate(browserLanguage(), `common.${key}`).replace("{options}", options));
    if (!config) {
      throw fail("invalid_configuration");
    }
    const set = Object.fromEntries(Object.entries(config).filter(([, value]) => value !== null));
    const strange = [
      ...set.devices === void 0 || Array.isArray(set.devices) ? [] : ["devices"],
      ...set.period === void 0 || PERIODS.includes(set.period) ? [] : ["period"],
      ...set.calendar_rows === void 0 || CALENDAR_ROWS.includes(set.calendar_rows) ? [] : ["calendar_rows"]
    ];
    if (strange.length) {
      throw fail("invalid_option", strange.join(", "));
    }
    if (set.period !== this.config?.period || !this.config) {
      this.show(set.period ?? "month");
    }
    this.config = set;
  }
  // ---- The size ----
  /** In units of 50 px, for a masonry view. */
  getCardSize() {
    return Math.ceil(this.height() / 50);
  }
  /** The card has its own height in whole rows, which the layout tab can't change. */
  getGridOptions() {
    const rows = (this.height() + 8) / 64;
    return { columns: 12, min_columns: 12, max_columns: 12, rows, min_rows: rows, max_rows: rows };
  }
  height() {
    return calendarHeight(this.config ?? { type: "" });
  }
  // ---- The card's life ----
  connectedCallback() {
    super.connectedCallback();
    this.timer = window.setInterval(() => this.tick(), TICK_MS);
    window.addEventListener("click", this.pressed);
    window.addEventListener("keydown", this.keyed);
    if (this.hasUpdated) {
      this.today = this.dayAt(Date.now());
      void this.readAll();
      this.requestUpdate();
    }
  }
  disconnectedCallback() {
    super.disconnectedCallback();
    window.clearInterval(this.timer);
    window.removeEventListener("click", this.pressed);
    window.removeEventListener("keydown", this.keyed);
    this.tip = void 0;
    this.resizes?.disconnect();
    this.observed = void 0;
  }
  tick() {
    this.today = this.dayAt(Date.now());
    if (this.failed || !this.open() || Date.now() - this.readAt >= READ_MS) {
      void this.readAll();
    }
  }
  /** Home Assistant hands over a new `hass` on every state change, none of which the card shows. */
  shouldUpdate(changed) {
    const before = changed.get("hass");
    if (!before || !this.hass) {
      return true;
    }
    const runCount = this.calendars.get(this.open()?.entry_id ?? "")?.runCount;
    if (runCount && before.states[runCount] !== this.hass.states[runCount]) {
      this.readOpen();
    }
    return changed.size > 1 || before.locale !== this.hass.locale || before.config !== this.hass.config;
  }
  willUpdate(changed) {
    if (changed.has("hass") && this.hass && !this.readAt) {
      this.today = this.dayAt(Date.now());
      void this.readAll();
    } else if (changed.has("config") || changed.has("chosen")) {
      this.readOpen();
    }
  }
  updated() {
    const card = this.renderRoot.querySelector("ha-card");
    if (card && this.isConnected && card !== this.observed) {
      this.resizes?.disconnect();
      this.resizes?.observe(card, { box: "border-box" });
      this.observed = card;
    }
    const marks = this.marks();
    const stop = marks.find((mark) => mark.dataset.mark === this.tip?.mark) ?? marks.at(-1);
    for (const mark of marks) {
      mark.tabIndex = mark === stop ? 0 : -1;
    }
    this.measure();
  }
  measure() {
    const card = this.renderRoot.querySelector("ha-card");
    if (card?.offsetWidth) {
      this.narrow = card.offsetWidth < NARROW_PX;
      fitSegments(this.renderRoot);
      this.placeTip(card);
    }
  }
  // ---- Reading ----
  /** The devices and the open one's runs. */
  async readAll() {
    if (!this.hass?.callWS || !this.isConnected) {
      return;
    }
    this.readAt = Date.now();
    try {
      this.names = await this.hass.callWS({ type: `${DOMAIN}/devices`, unplanned: true });
      this.failed = false;
      this.readOpen();
    } catch {
      this.failed = true;
    }
  }
  /** A device opened again shows what was read of it earlier until the answer comes. */
  readOpen() {
    const id = this.open()?.entry_id;
    if (id) {
      void this.read(id);
    }
  }
  async read(id) {
    const read2 = (this.reads.get(id) ?? 0) + 1;
    this.reads.set(id, read2);
    try {
      const data = await this.hass.callWS({ type: `${DOMAIN}/calendar`, entry_id: id });
      if (read2 === this.reads.get(id)) {
        const runs = data.runs.map((run) => this.placed(run));
        this.calendars = new Map(this.calendars).set(id, { currency: data.currency, runCount: data.run_count, runs });
      }
    } catch {
      this.failed = true;
    }
  }
  placed(run) {
    const [from, to] = [Date.parse(run.start), Date.parse(run.end)];
    return {
      ...run,
      from,
      to,
      day: this.dayAt(from),
      minute: this.minuteOfDay(from),
      endDay: this.dayAt(to),
      endMinute: this.minuteOfDay(to)
    };
  }
  dayAt(at) {
    return dayOf(this.date(at));
  }
  // ---- What there is to show ----
  shown() {
    const wanted = this.config?.devices;
    return (this.names ?? []).filter((device) => !wanted || wanted.includes(device.entry_id));
  }
  /** The device that is open, the first one until another is chosen. */
  open() {
    const shown = this.shown();
    return shown.find((device) => device.entry_id === this.chosen) ?? shown[0];
  }
  span() {
    return span(this.period, this.offset, this.today, firstWeekday(this.hass?.locale?.first_weekday, this.language()));
  }
  show(period) {
    this.period = period;
    this.offset = 0;
    this.tip = void 0;
  }
  // ---- Drawing ----
  render() {
    if (!this.hass || !this.config) {
      return A;
    }
    const device = this.open();
    return b2`<ha-card class=${this.narrow ? "narrow" : ""} style="height: ${this.height()}px">
            ${device ? this.whole(device) : this.names || this.failed ? this.trouble(this.names, this.config.devices ?? []) : A}
        </ha-card>`;
  }
  whole(device) {
    const [from, to] = this.span();
    const calendar = this.calendars.get(device.entry_id);
    const runs = calendar?.runs.filter((run) => run.day >= from && run.day < to) ?? [];
    const drawn = this.period === "week" ? calendar?.runs.filter((run) => run.endDay >= from && run.day < to) ?? [] : runs;
    return b2`${this.header(device, from, to, calendar)} ${this.chooser(device)} ${this.periods()}
        ${calendar && !calendar.runs.length ? this.chart("", nothingToShow("mdi:calendar-blank-outline", this.text("history.no_runs"), { middle: true })) : !calendar && this.failed ? this.chart("", problem("unavailable", this.text("history.unavailable"))) : this.period === "week" ? this.week(drawn, from) : this.period === "month" ? this.month(runs, from, to) : this.year(runs, from)}
        ${this.tiles(runs, [from, to], calendar)} ${calendar ? this.popup(drawn, calendar) : A}`;
  }
  header(device, from, to, calendar) {
    const step = (by) => () => {
      this.offset += by;
      this.tip = void 0;
    };
    const first = calendar?.runs[0]?.day;
    const button = (icon, name, by, disabled) => b2`<button
                type="button"
                class="icon-button"
                title=${this.text(name)}
                aria-label=${this.text(name)}
                ?disabled=${disabled}
                @click=${step(by)}
            >
                <ha-icon icon=${icon}></ha-icon>
            </button>`;
    return b2`<div class="look-header">
            <span class="look-disc"><ha-icon icon=${device.icon || DEFAULT_ICON}></ha-icon></span>
            <span class="look-title" title=${device.name}>${device.name}</span>
            <div class="step">
                ${button("mdi:chevron-left", "calendar.previous", -1, first === void 0 || first >= from)}
                <span aria-live="polite">${this.periodText(from, to)}</span>
                ${button("mdi:chevron-right", "calendar.next", 1, this.offset >= 0)}
            </div>
        </div>`;
  }
  chooser(open) {
    const shown = this.shown();
    const choose = (id) => {
      this.chosen = id;
      this.tip = void 0;
    };
    if (shown.length < 2) {
      return A;
    }
    if (shown.length > MAX_SEGMENTS) {
      return b2`<div class="look-pills look-side-scroll" role="group">
                ${shown.map((device) => this.pill(device.name, device === open, () => choose(device.entry_id)))}
            </div>`;
    }
    const choices = shown.map((device) => ({ value: device.entry_id, name: device.name, icon: device.icon || DEFAULT_ICON }));
    return segments(choices, open.entry_id, choose);
  }
  /** Only the topmost chooser is a segmented control, which this is when there is no row of devices. */
  periods() {
    const choices = PERIODS.map((value) => ({ value, name: this.text(`editor.period_${value}`), icon: PERIOD_ICONS[value] }));
    if (this.shown().length < 2) {
      return segments(choices, this.period, (period) => this.show(period));
    }
    return b2`<div class="look-pills" role="group">
            ${choices.map(({ value, name }) => this.pill(name, value === this.period, () => this.show(value)))}
        </div>`;
  }
  pill(name, on, act) {
    return b2`<button type="button" class="look-pill ${on ? "on" : ""}" aria-pressed=${on ? "true" : "false"} @click=${act}>
            ${name}
        </button>`;
  }
  chart(period, content, axis = A) {
    return b2`<div class="chart ${period}">
            <div
                class="look-plot calendar"
                @click=${this.press}
                @pointerover=${this.hover}
                @pointerleave=${this.leave}
                @focusin=${this.focused}
                @focusout=${this.leave}
                @keydown=${this.arrows}
            >
                ${content}
            </div>
            ${axis}
        </div>`;
  }
  /** A run or a day that the popup tells about. */
  mark(mark, kind, label, style = "", content = A) {
    const on = this.tip?.mark === mark;
    return b2`<button
            type="button"
            class="mark ${kind} ${on && this.tip.pinned ? "on" : ""}"
            style=${style}
            data-mark=${mark}
            aria-label=${label}
            aria-describedby=${on ? "tip" : A}
        >
            ${content}
        </button>`;
  }
  week(runs, from) {
    const hours = [0, 6, 12, 18];
    return this.chart(
      "week",
      days(from, from + 7).map((day) => {
        const parts = runs.flatMap((run) => {
          const part = partOn(run, day);
          return part ? [{ run, part }] : [];
        });
        return b2`<span class=${day === this.today ? "today" : ""}>${this.dayText(day)}</span>
                    <div class="hours">
                        ${parts.map(
          ({ run, part: [start, end] }) => this.mark(
            `${day}/${run.id}`,
            "run",
            this.when(run),
            `left: min(${percent(start)}, 100% - var(--dot)); width: max(${percent(end - start)}, var(--dot))`
          )
        )}
                    </div>`;
      }),
      b2`<div class="axis">
                <div class="ticks">
                    ${hours.map(
        (hour) => b2`<span
                                >${this.twelve() ? this.format(hour * 60 * MINUTE, { timeZone: "UTC", hour: "numeric", hourCycle: "h12" }) : hour}</span
                            >`
      )}
                </div>
            </div>`
    );
  }
  month(runs, from, to) {
    const first = firstWeekday(this.hass.locale?.first_weekday, this.language());
    const before = (weekdayOf(from) - first + 7) % 7;
    const byDay = grouped(runs);
    return this.chart(
      "month",
      b2`${days(from - before, from - before + 7).map((day) => b2`<span class="weekday">${this.on(day, { weekday: "short" })}</span>`)}
            ${days(from, to).map((day) => {
        const own = byDay.get(day) ?? [];
        return b2`<div
                    class="day ${day === this.today ? "today" : ""}"
                    style=${day === from ? `grid-column-start: ${before + 1}` : A}
                >
                    <span>${new Date(day * DAY).getUTCDate()}</span>
                    <div class="dots ${own.length > MAX_SMALL_DOTS ? "most" : own.length > MAX_LARGE_DOTS ? "many" : ""}">
                        ${own.length > MAX_DOTS ? this.mark(String(day), "count", this.dayLabel(day, own), "", own.length) : own.map((run) => this.mark(`${day}/${run.id}`, "run", this.when(run)))}
                    </div>
                </div>`;
      })}`
    );
  }
  year(runs, from) {
    const byDay = grouped(runs);
    const most = Math.max(...[...byDay.values()].map((own) => own.length), 1);
    const year = new Date(from * DAY).getUTCFullYear();
    return this.chart(
      "year",
      Array.from({ length: 12 }, (_2, month) => {
        const [start, end] = [Date.UTC(year, month, 1) / DAY, Date.UTC(year, month + 1, 1) / DAY];
        return b2`<span style="grid-column-start: 1">${this.on(start, { month: "short" })}</span> ${days(start, end).map(
          (day) => {
            const own = byDay.get(day);
            const strength = own && (most === 1 ? 100 : 35 + 65 * (own.length - 1) / (most - 1));
            return own ? this.mark(String(day), "square", this.dayLabel(day, own), `--strength: ${strength.toFixed(0)}%`) : b2`<i class="square ${day > this.today ? "coming" : ""}"></i>`;
          }
        )}`;
      }),
      b2`<div class="axis">${[1, 10, 20, 30].map((day) => b2`<span style="grid-column-start: ${day + 1}">${day}</span>`)}</div>`
    );
  }
  tiles(runs, [from, to], calendar) {
    const all = calendar?.runs ?? [];
    const often = all.length ? rate(runs.length, [from, to], all[0].day, this.today) : void 0;
    const length = sum(runs.map((run) => run.to - run.from));
    const energy = sum(runs.map((run) => run.energy));
    const [costs, waters] = [known(runs, "cost"), known(runs, "water")];
    const perRun = (value) => this.text("calendar.per_run", { value });
    const large = (value) => this.number(value, value < 99.95 ? 1 : 0);
    const tiles = [
      this.tile(
        this.text("calendar.runs"),
        calendar && this.number(runs.length, 0),
        runs.length && often ? this.text(`calendar.per_${often.per}`, { value: this.number(often.value, 1) }) : void 0
      ),
      this.tile(
        this.text("calendar.length"),
        runs.length ? `${large(length / (60 * MINUTE))} ${this.text("unit.hour")}` : void 0,
        runs.length ? perRun(this.duration(length / runs.length)) : void 0
      ),
      this.tile(
        this.text("card.energy"),
        runs.length ? `${large(energy)} kWh` : void 0,
        runs.length ? perRun(this.number(energy / runs.length, 2)) : void 0
      ),
      // The device's own, not the period's, so that the tiles stay from one period to another.
      ...known(all, "cost").length ? [
        this.tile(
          this.text("card.cost"),
          costs.length ? this.money(sum(costs), calendar) : void 0,
          costs.length ? perRun(this.money(sum(costs) / costs.length, calendar)) : void 0
        )
      ] : [],
      ...known(all, "water").length ? [
        this.tile(
          this.text("calendar.water"),
          waters.length ? this.litres(sum(waters)) : void 0,
          waters.length ? perRun(this.litres(sum(waters) / waters.length)) : void 0
        )
      ] : []
    ];
    return b2`<div class="fits"><div class="tiles of-${tiles.length}">${tiles}</div></div>`;
  }
  /** A tile with what goes around its number, a unit or a currency's sign, in a smaller text. A minus is the number's. */
  tile(name, value, detail) {
    const [, minus = "", before = "", number = DASH, after = ""] = /^([-−]?)(\P{Nd}*?)([-−]?\p{Nd}(?:.*\p{Nd})?)(.*)$/u.exec(value ?? "") ?? [];
    return b2`<div class="tile">
            <small title=${name}>${name}</small>
            <b title=${value ?? A}
                >${minus}${before ? b2`<i>${before}</i>` : A}${number}${after ? b2`<i>${after}</i>` : A}</b
            >
            <small class="detail" title=${detail ?? A}>${detail ?? DASH}</small>
        </div>`;
  }
  // ---- The popup ----
  popup(runs, calendar) {
    const [day, id] = (this.tip?.mark ?? "").split("/");
    const told = runs.filter((run) => id ? run.id === id : String(run.day) === day);
    if (!told.length) {
      return A;
    }
    return b2`<div class="look-tip" id="tip" role="tooltip">
            ${told.length === 1 ? this.oneRun(told[0], calendar) : this.daysRuns(told, calendar)}
        </div>`;
  }
  oneRun(run, calendar) {
    const row = (name, value) => value ? b2`<tr>
                      <td>${this.text(name)}</td>
                      <td>${value}</td>
                  </tr>` : A;
    return b2`<b>${this.when(run)}</b>
            <table>
                ${row("calendar.program", run.program)} ${row("calendar.length", this.duration(run.to - run.from))}
                ${row("card.energy", `${this.number(run.energy, 2)} kWh`)}
                ${row("card.cost", run.cost === null ? void 0 : this.money(run.cost, calendar))}
                ${row("calendar.water", run.water === null ? void 0 : this.litres(run.water))}
            </table>`;
  }
  daysRuns(runs, calendar) {
    const costs = known(runs, "cost");
    const amounts = [
      `${this.number(sum(runs.map((run) => run.energy)), 1)} kWh`,
      ...costs.length ? [this.money(sum(costs), calendar)] : []
    ].join(", ");
    const earlier = runs.length - LISTED;
    return b2`<b>${this.dayLabel(runs[0].day, runs)}</b>
            <table class="list">
                ${runs.slice(-LISTED).map(
      (run) => b2`<tr>
                            <td>${this.times(run)}</td>
                            <td>${run.program ?? this.duration(run.to - run.from)}</td>
                            <td>${run.cost === null ? `${this.number(run.energy, 2)} kWh` : this.money(run.cost, calendar)}</td>
                        </tr>`
    )}
            </table>
            ${earlier > 0 ? b2`<div class="more">${this.text("calendar.earlier", { count: String(earlier) })}</div>` : A}
            <div class="more">${this.text("calendar.total", { amounts })}</div>`;
  }
  /** Over its mark, or under it when there is no room over it, and within the card's sides. */
  placeTip(card) {
    const tip = card.querySelector(".look-tip");
    const mark = this.marks().find((each) => each.dataset.mark === this.tip?.mark);
    if (!tip || !mark) {
      return;
    }
    tip.style.left = "0";
    const [box, on] = [card.getBoundingClientRect(), mark.getBoundingClientRect()];
    const over = on.top - box.top - tip.offsetHeight - TIP.gap;
    const left = on.left - box.left + on.width / 2 - tip.offsetWidth / 2;
    tip.style.top = `${over >= TIP.edge ? over : on.bottom - box.top + TIP.gap}px`;
    tip.style.left = `${Math.max(TIP.edge, Math.min(left, card.clientWidth - tip.offsetWidth - TIP.edge))}px`;
  }
  marks() {
    return [...this.renderRoot.querySelectorAll(".mark")];
  }
  markOf(event) {
    return event.target.closest(".mark")?.dataset.mark;
  }
  point(mark) {
    if (mark !== this.tip?.mark || this.tip?.pinned) {
      this.tip = mark ? { mark, pinned: false } : void 0;
    }
  }
  // ---- Texts ----
  /** A day of the calendar, which is the same whatever the time zone. */
  on(day, options) {
    return this.format(day * DAY, { timeZone: "UTC", ...options });
  }
  dayText(day) {
    return this.on(day, { weekday: "short", day: "numeric", month: "numeric" });
  }
  dayLabel(day, runs) {
    const count = runs.length === 1 ? this.text("history.run_count_one") : this.text("history.run_count", { count: String(runs.length) });
    return `${this.dayText(day)}, ${count}`;
  }
  times(run) {
    return `${this.clock(run.from)}\u2013${this.clock(run.to)}`;
  }
  when(run) {
    return this.text("history.when", { date: this.dayText(run.day), time: this.times(run) });
  }
  periodText(from, to) {
    if (this.period === "year") {
      return this.on(from, { year: "numeric" });
    }
    if (this.period === "week") {
      const date = (day) => this.on(day, { day: "numeric", month: "numeric" });
      return `${date(from)}\u2013${date(to - 1)}`;
    }
    const year = (day) => new Date(day * DAY).getUTCFullYear();
    return this.on(from, { month: "long", ...year(from) === year(this.today) ? {} : { year: "numeric" } });
  }
  /** A cost with its unit, in hundredths while it is under one of the currency. */
  money(value, { currency }) {
    const { factor, unit } = this.smallUnit(currency);
    if (factor > 1 && Math.abs(value) < 1) {
      return `${this.amount(value * factor, factor)} ${unit}`;
    }
    return new Intl.NumberFormat(this.language(), { style: "currency", currency }).format(value);
  }
  static get styles() {
    return calendarStyles;
  }
};
__decorateClass([
  r5()
], RunCalendarCard.prototype, "config", 2);
__decorateClass([
  r5()
], RunCalendarCard.prototype, "names", 2);
__decorateClass([
  r5()
], RunCalendarCard.prototype, "calendars", 2);
__decorateClass([
  r5()
], RunCalendarCard.prototype, "failed", 2);
__decorateClass([
  r5()
], RunCalendarCard.prototype, "today", 2);
__decorateClass([
  r5()
], RunCalendarCard.prototype, "chosen", 2);
__decorateClass([
  r5()
], RunCalendarCard.prototype, "period", 2);
__decorateClass([
  r5()
], RunCalendarCard.prototype, "offset", 2);
__decorateClass([
  r5()
], RunCalendarCard.prototype, "tip", 2);
__decorateClass([
  r5()
], RunCalendarCard.prototype, "narrow", 2);
function days(from, to) {
  return Array.from({ length: to - from }, (_2, index) => from + index);
}
function percent(minutes) {
  return `${(minutes / DAY_MINUTES * 100).toFixed(2)}%`;
}
function sum(values) {
  return values.reduce((total, value) => total + value, 0);
}
function known(runs, key) {
  return runs.flatMap((run) => run[key] ?? []);
}
function grouped(runs) {
  const byDay = /* @__PURE__ */ new Map();
  for (const run of runs) {
    byDay.set(run.day, [...byDay.get(run.day) ?? [], run]);
  }
  return byDay;
}
if (!customElements.get("run-calendar-card")) {
  const registry = window;
  registry.customCards = registry.customCards ?? [];
  registry.customCards.push({
    type: "run-calendar-card",
    name: translate(browserLanguage(), "calendar.name"),
    description: translate(browserLanguage(), "calendar.description"),
    documentationURL: "https://github.com/jesmak/run_cycle_planner#run-calendar-card",
    preview: true
  });
  customElements.define("run-calendar-card", RunCalendarCard);
}

// src/run-cycle-card.ts
var TICK_MS2 = 2e4;
var READ_MS2 = 5 * MINUTE;
var GATHER_MS = 200;
var NARROW_PX2 = 400;
var MENU = { side: 12, top: 66, rest: 78 };
var LINE_OPTIONS = ["layout", "grid_options", "layout_options"];
var DEFAULT_ICON2 = "mdi:progress-clock";
var DASH2 = "\u2013";
var FOLLOWED = ["running", "program", "run_count", "cheapest_start", "cheapest_cost", "run_end"];
var RunCycleCard = class extends PlannerCard {
  constructor() {
    super();
    this.devices = /* @__PURE__ */ new Map();
    this.failed = false;
    this.now = Date.now();
    this.ranges = /* @__PURE__ */ new Map();
    this.starts = /* @__PURE__ */ new Map();
    this.historyFailed = false;
    this.tab = "runs";
    this.narrow = false;
    this.lineFit = { rest: "words", label: true };
    this.toRead = /* @__PURE__ */ new Set();
    /** Counts each device's reads, so an answer that a later one has overtaken is dropped. */
    this.reads = /* @__PURE__ */ new Map();
    this.historyReads = 0;
    this.namesAt = 0;
    this.resizes = typeof ResizeObserver === "undefined" ? void 0 : new ResizeObserver(() => this.measure());
    this.move = (event) => {
      const { drag } = this;
      if (!drag) {
        return;
      }
      const by = (event.clientX - drag.x) * drag.scale;
      if (drag.part !== "start") {
        const dragged = this.moved(drag.part, drag.range, by, drag.known, drag.length);
        if (dragged[0] !== drag.dragged?.[0] || dragged[1] !== drag.dragged?.[1]) {
          this.drag = { ...drag, dragged };
        }
      } else if (by) {
        this.setStart(drag.start + by);
      }
    };
    this.drop = () => {
      const { drag } = this;
      this.drag = void 0;
      if (drag?.dragged && (drag.dragged[0] !== drag.range[0] || drag.dragged[1] !== drag.range[1])) {
        this.setRange(drag.dragged);
      }
    };
    /** A touch that scrolls the page instead changes nothing. */
    this.cancel = () => {
      const { drag } = this;
      this.drag = void 0;
      const id = this.open()?.entry_id;
      if (drag?.part === "start" && id) {
        this.starts = drag.before === void 0 ? without(this.starts, id) : new Map(this.starts).set(id, drag.before);
      }
    };
    this.openWhole = () => {
      const dialog = this.renderRoot.querySelector(".look-dialog");
      const name = this.open();
      if (!dialog || dialog.open || !name) {
        return;
      }
      const inner = document.createElement("run-cycle-card");
      const config = Object.fromEntries(Object.entries(this.config).filter(([key]) => !LINE_OPTIONS.includes(key)));
      inner.setConfig({ ...config, devices: [name.entry_id] });
      inner.names = this.names;
      inner.devices = this.devices;
      [inner.ranges, inner.starts] = [this.ranges, this.starts];
      inner.hass = this.hass;
      inner.toggleAttribute("in-dialog", true);
      this.inner = inner;
      dialog.replaceChildren(inner);
      this.show(dialog);
      void inner.updateComplete.then(this.place);
    };
    this.wholeClosed = () => {
      this.stopPlacing();
      if (this.inner) {
        [this.ranges, this.starts] = [this.inner.ranges, this.inner.starts];
        this.inner = void 0;
      }
      this.renderRoot.querySelector(".whole")?.replaceChildren();
      this.renderRoot.querySelector(".look-line")?.focus();
    };
    /** The history is over the whole card, and the menu under the header inside it. */
    this.place = () => {
      const dialog = this.renderRoot.querySelector("dialog[open]");
      const card = this.renderRoot.querySelector("ha-card");
      if (!dialog || !card) {
        return;
      }
      if (!dialog.classList.contains("menu")) {
        placeDialog(dialog, card);
        if (this.inner) this.inner.style.width = `calc(${dialog.style.width} - 2px)`;
        return;
      }
      const box = card.getBoundingClientRect();
      const side = MENU.side - (this.narrow ? 4 : 0);
      dialog.style.left = `${box.left + side}px`;
      dialog.style.top = `${box.top + MENU.top - (this.narrow ? 4 : 0)}px`;
      dialog.style.width = `${box.width - 2 * side}px`;
      dialog.style.maxHeight = `${box.height - MENU.rest}px`;
    };
    this.placing = new ResizeObserver(this.place);
    this.closeDialog = () => {
      this.renderRoot.querySelector("dialog[open]")?.close();
    };
    this.dialogClosed = () => {
      this.stopPlacing();
      this.dialog = void 0;
      this.edited = void 0;
      this.removing = void 0;
      this.wrong = void 0;
    };
    new SideScroll(this, () => this.renderRoot?.querySelectorAll(".look-side-scroll") ?? []);
  }
  static getConfigElement() {
    return document.createElement("run-cycle-card-editor");
  }
  static getStubConfig() {
    return {};
  }
  setConfig(config) {
    const fail = (key, options = "") => new Error(translate(browserLanguage(), `common.${key}`).replace("{options}", options));
    if (!config) {
      throw fail("invalid_configuration");
    }
    const unset = (value) => value === void 0 || value === null;
    const strange = [
      ...unset(config.layout) || LAYOUTS.includes(config.layout) ? [] : ["layout"],
      ...unset(config.selector) || SELECTORS.includes(config.selector) ? [] : ["selector"],
      ...unset(config.chart_rows) || CHART_ROWS.includes(config.chart_rows) ? [] : ["chart_rows"],
      // The line has room for one device.
      ...unset(config.devices) || Array.isArray(config.devices) && (config.layout !== "line" || config.devices.length < 2) ? [] : ["devices"],
      ...validListRows(config) ? [] : ["list_rows"],
      ...["price_low", "price_high"].filter((key) => !unset(config[key]) && typeof config[key] !== "number")
    ];
    if (strange.length) {
      throw fail("invalid_option", strange.join(", "));
    }
    this.config = Object.fromEntries(Object.entries(config).filter(([, value]) => value !== null));
  }
  // ---- The size ----
  /** In units of 50 px, for a masonry view. */
  getCardSize() {
    return Math.ceil(this.height() / 50);
  }
  /**
   * The card asks for no rows, as it has its own height in whole ones, which fits the cell to it before the number of
   * devices is known too. The layout tab can't change it.
   */
  getGridOptions() {
    const rows = (this.height() + 8) / 64;
    return { columns: 12, min_columns: 12, max_columns: 12, min_rows: rows, max_rows: rows };
  }
  height() {
    const config = this.config ?? { type: "" };
    return cardHeight(config, this.names ? this.shown().length : config.devices?.length ?? 1);
  }
  isLine() {
    return this.config?.layout === "line";
  }
  // ---- The card's life ----
  connectedCallback() {
    super.connectedCallback();
    this.timer = window.setInterval(() => this.tick(), TICK_MS2);
    if (this.hasUpdated) {
      this.now = Date.now();
      void this.readNames();
      this.requestUpdate();
    }
  }
  disconnectedCallback() {
    super.disconnectedCallback();
    window.clearInterval(this.timer);
    window.clearTimeout(this.gathering);
    this.gathering = void 0;
    this.stopPlacing();
    this.renderRoot.querySelector("dialog[open]")?.close();
    this.dialog = void 0;
    this.drag = void 0;
    this.resizes?.disconnect();
    this.observed = void 0;
  }
  tick() {
    const before = this.now;
    if (!this.drag) {
      this.now = Date.now();
    }
    if (this.failed || !this.open() || this.now - this.namesAt >= READ_MS2) {
      void this.readNames();
      return;
    }
    const quarter = slotOf(before) !== slotOf(this.now);
    const gone = [...this.starts.keys()].filter((id) => this.picked(id) === void 0);
    if (gone.length) {
      this.starts = new Map([...this.starts].filter(([id]) => !gone.includes(id)));
    }
    for (const device of this.devices.values()) {
      if (quarter || device.run && this.now - device.readAt >= MINUTE) {
        this.gather(device.entry_id);
      }
    }
  }
  /** Home Assistant hands over a new `hass` on every state change, most of which the card doesn't show. */
  shouldUpdate(changed) {
    if (this.inner && changed.has("hass")) {
      this.inner.hass = this.hass;
    }
    const before = changed.get("hass");
    if (!before || !this.hass) {
      return true;
    }
    const differs = (id = "") => before.states[id] !== this.hass.states[id];
    let drawn = false;
    const open = this.isLine() ? void 0 : this.open()?.entry_id;
    for (const device of this.devices.values()) {
      if (FOLLOWED.some((key) => differs(device.entities[key]))) {
        this.gather(device.entry_id);
      }
      const told = device.run && device.entry_id === open ? [device.power, ...device.shown] : [];
      drawn || (drawn = [...told, ...device.warnings].some(differs));
    }
    return drawn || changed.size > 1 || before.locale !== this.hass.locale || before.config !== this.hass.config;
  }
  willUpdate(changed) {
    if (changed.has("hass") && this.hass && !this.namesAt) {
      void this.readNames();
    } else if (changed.has("config") && this.names) {
      this.shown().forEach((device) => !this.devices.has(device.entry_id) && this.gather(device.entry_id));
    }
  }
  updated() {
    const card = this.renderRoot.querySelector("ha-card");
    if (card && this.isConnected && card !== this.observed) {
      this.resizes?.disconnect();
      this.resizes?.observe(card, { box: "border-box" });
      this.observed = card;
    }
    markBar(this, this.renderRoot.querySelector(".look-scroll"));
    this.measure();
  }
  measure() {
    const card = this.renderRoot.querySelector("ha-card");
    if (card?.offsetWidth) {
      this.narrow = card.offsetWidth < NARROW_PX2;
      fitSegments(this.renderRoot);
      const fit = this.isLine() ? measureLine(card, this.lineFit) : this.lineFit;
      if (fit.rest !== this.lineFit.rest) {
        this.lineFit = fit;
      }
    }
  }
  // ---- Reading ----
  async readNames() {
    if (!this.hass?.callWS || !this.isConnected) {
      return;
    }
    this.namesAt = Date.now();
    try {
      this.names = await this.hass.callWS({ type: `${DOMAIN}/devices` });
      this.failed = false;
      const shown = this.shown();
      this.devices = new Map([...this.devices].filter(([id]) => shown.some((device) => device.entry_id === id)));
      await Promise.all(shown.map((device) => this.read(device.entry_id)));
    } catch {
      this.failed = true;
    }
  }
  gather(id) {
    this.toRead.add(id);
    this.gathering ?? (this.gathering = window.setTimeout(() => {
      this.gathering = void 0;
      const ids = [...this.toRead];
      this.toRead.clear();
      void Promise.all(ids.map((each) => this.read(each)));
    }, GATHER_MS));
  }
  async read(id) {
    const read2 = (this.reads.get(id) ?? 0) + 1;
    this.reads.set(id, read2);
    try {
      const data = await this.hass.callWS({ type: `${DOMAIN}/device`, entry_id: id });
      if (read2 !== this.reads.get(id)) {
        return;
      }
      const before = this.devices.get(id);
      const { factor, unit } = this.smallUnit(data.currency);
      this.devices = new Map(this.devices).set(id, {
        ...data,
        readAt: Date.now(),
        priceMap: new Map(data.prices.map(([slot, price]) => [Date.parse(slot), price * factor])),
        rangeList: data.ranges.map(([from, to]) => [Date.parse(from), Date.parse(to)]),
        factor,
        unit
      });
      if (this.dialog === "history" && id === this.open()?.entry_id && before?.runs !== data.runs) {
        void this.readHistory();
      }
    } catch {
      this.namesAt = Date.now() - READ_MS2;
    }
  }
  async readHistory() {
    const id = this.open()?.entry_id;
    const read2 = ++this.historyReads;
    try {
      const history = await this.hass.callWS({ type: `${DOMAIN}/runs`, entry_id: id });
      if (read2 === this.historyReads && id === this.open()?.entry_id) {
        this.history = history;
      }
    } catch {
      this.historyFailed || (this.historyFailed = read2 === this.historyReads);
    }
  }
  // ---- What there is to show ----
  shown() {
    const wanted = this.config?.devices;
    const shown = (this.names ?? []).filter((device) => !wanted || wanted.includes(device.entry_id));
    return this.isLine() ? shown.slice(0, 1) : shown;
  }
  /** The device that is open, the first one until another is chosen. */
  open() {
    const shown = this.shown();
    return shown.find((device) => device.entry_id === this.chosen) ?? shown[0];
  }
  outlook(device) {
    const { now } = this;
    const program = device.programs.find(({ id }) => id === device.program);
    const known2 = knownUntil(device.priceMap, now);
    const length = (program?.curve.length ?? 0) * MINUTE;
    const plan = planRange(length, now, known2, device.rangeList, this.ranges.get(device.entry_id));
    if (!program) {
      return { range: plan.range, known: known2 };
    }
    const cost = (start2) => curveCost(program.curve, start2, device.priceMap);
    const cheapest = plan.problem ? void 0 : cheapestStart(program.curve, plan.range, device.priceMap);
    if (cheapest === void 0) {
      return { ...plan, problem: plan.problem ?? "prices", program, known: known2 };
    }
    const picked = this.picked(device.entry_id);
    const start = picked === void 0 ? cheapest : heldStart(picked, length, plan.range);
    return { ...plan, program, known: known2, cheapest, start, cost: cost(start), costNow: cost(now) };
  }
  /** The start picked by hand, until its quarter has passed. Then the cheapest start counts again. */
  picked(id) {
    const picked = this.starts.get(id);
    return picked !== void 0 && picked + SLOT > this.now ? picked : void 0;
  }
  /** The run's program or the guess of it, which has a question mark, if it has runs to know its length from. */
  programOf(device, run) {
    const program = device.programs.find(({ id }) => id === (run.program ?? run.guessed));
    return program && !run.program ? { ...program, name: `${program.name}?` } : program;
  }
  /** When the run ends: as the device says, or after its program's usual length. */
  endOf(device, run) {
    const program = this.programOf(device, run);
    return run.end ? Date.parse(run.end) : program && Date.parse(run.start) + program.curve.length * MINUTE;
  }
  scaleOf(device) {
    const coming = [...device.priceMap].filter(([slot]) => slot + SLOT > this.now).map(([, price]) => price);
    return {
      low: this.config?.price_low,
      high: this.config?.price_high,
      least: coming.length ? Math.min(...coming) : 0,
      most: coming.length ? Math.max(...coming) : 0
    };
  }
  // ---- Drawing ----
  render() {
    if (!this.hass || !this.config) {
      return A;
    }
    const name = this.open();
    const line2 = this.isLine();
    const kind = line2 ? "line" : this.narrow ? "look-dims narrow" : "look-dims";
    return b2`<ha-card class=${kind} style="height: ${this.height()}px">
            ${name ? line2 ? this.line(name) : this.whole(name) : this.names || this.failed ? b2`${line2 ? A : this.ownHeader()} ${this.trouble(this.names, this.config.devices ?? [], line2)}` : A}
            ${line2 ? b2`<dialog
                          class="look-dialog whole"
                          aria-label=${name?.name ?? A}
                          @close=${this.wholeClosed}
                          @pointerdown=${closeBeside}
                          @click=${closeBeside}
                      ></dialog>` : A}
        </ha-card>`;
  }
  /** The title the configuration itself has, empty for none, or undefined for the device's name. */
  ownTitle() {
    const title = this.config?.title;
    return title === void 0 ? void 0 : String(title).trim();
  }
  /** The header over a problem, with only the title that the configuration itself has, and a dialog's button. */
  ownHeader() {
    const own = this.ownTitle();
    return own || this.inDialog() ? b2`<div class="look-header"><span class="look-title" title=${own || A}>${own}</span>${this.closeButton()}</div>` : A;
  }
  /** Whether this is the whole card in a line's dialog, which then has the dialog's close button in its header. */
  inDialog() {
    return this.hasAttribute("in-dialog");
  }
  closeButton() {
    return this.inDialog() ? this.iconButton("mdi:close", this.text("card.close"), () => this.closest("dialog")?.close(), "close") : A;
  }
  whole(name) {
    const device = this.devices.get(name.entry_id);
    const shown = this.shown();
    const selector = selectorOf(this.config, shown.length);
    const choices = shown.map((each) => ({ value: each.entry_id, name: each.name, icon: each.icon || DEFAULT_ICON2 }));
    return b2`
            ${this.header(name, device, selector === "menu")}
            ${selector === "segments" ? segments(choices, name.entry_id, (id) => this.choose(id)) : A}
            ${device ? device.run ? this.running(device, device.run) : this.resting(device) : A}
            ${selector === "list" ? b2`<div class="others look-scroll" style="height: ${listHeight(this.config, shown.length)}px">
                          ${shown.filter((each) => each !== name).map((each) => this.row(each))}
                      </div>` : A}
            ${this.dialog === "menu" ? this.menu(shown, name) : A}
            ${this.dialog === "history" ? this.historyDialog(name, device) : A}
        `;
  }
  disc(device) {
    return b2`<span class="look-disc ${this.devices.get(device.entry_id)?.run ? "running" : ""}"
            ><ha-icon icon=${device.icon || DEFAULT_ICON2}></ha-icon
        ></span>`;
  }
  header(name, device, menu) {
    const own = this.ownTitle();
    const title = own ?? name.name;
    const program = device && (device.run ? this.programOf(device, device.run) : device.programs.find(({ id }) => id === device.program));
    const energy = program && program.curve.reduce((sum2, part) => sum2 + part, 0) / 1e3;
    const about = program ? `${this.duration(program.curve.length * MINUTE)}, ${this.number(energy, 1)} kWh` : device?.run?.program_name ?? "";
    const sub = [own ? name.name : "", about].filter(Boolean).join(", ");
    const opens = b2`<span class="opens"><ha-icon icon="mdi:chevron-down"></ha-icon></span>`;
    return b2`<div class="head">
            ${menu ? b2`<button
                          type="button"
                          class="cover"
                          aria-haspopup="dialog"
                          aria-label="${this.text("card.choose_device")}, ${name.name}"
                          @click=${() => this.openDialog("menu")}
                      ></button>` : A}
            <div class="look-header">
                ${this.disc(name)}
                <span class="look-title" title=${title}>${title}${menu && !own ? opens : A}</span>
                ${device?.warnings.map((id) => this.warning(id))}
                ${this.iconButton("mdi:history", this.text("card.runs_and_programs"), () => this.openHistory())} ${this.closeButton()}
            </div>
            <div class="look-sub" title=${sub}>${sub}${menu && own ? opens : A}</div>
        </div>`;
  }
  /** The icon of a warning that is on, which opens its entity. */
  warning(entityId) {
    const state = this.hass.states[entityId];
    if (state?.state !== "on") {
      return A;
    }
    const name = this.hass.formatEntityName?.(state, [{ type: "entity" }]) || String(state.attributes.friendly_name ?? entityId);
    const open = () => this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId }, bubbles: true, composed: true }));
    return b2`<button type="button" class="icon-button warning" title=${name} aria-label=${name} @click=${open}>
            <ha-state-icon .hass=${this.hass} .stateObj=${state}></ha-state-icon>
        </button>`;
  }
  pills(device) {
    return b2`<div class="look-pills look-side-scroll">
            ${device.programs.map(
      (program) => b2`<button
                        type="button"
                        class="look-pill ${program.id === device.program ? "on" : ""}"
                        aria-pressed=${program.id === device.program ? "true" : "false"}
                        @click=${() => this.chooseProgram(device, program)}
                    >
                        ${program.name}
                    </button>`
    )}
        </div>`;
  }
  banner(kind, icon, title, detail, aside = A) {
    return b2`<div class="banner ${kind}">
            <ha-icon icon=${icon}></ha-icon>
            <div class="banner-text">
                <b title=${title}>${title}</b><small title=${typeof detail === "string" ? detail : A}>${detail}</small>
            </div>
            ${aside}
        </div>`;
  }
  tile(name, value, unit) {
    return b2`<div class="tile">
            <small title=${name}>${name}</small
            ><b title=${value === void 0 ? A : `${value} ${unit}`}
                >${value ?? DASH2}${value === void 0 ? A : b2` <i>${unit}</i>`}</b
            >
        </div>`;
  }
  resting(device) {
    const outlook = this.outlook(device);
    return b2`${this.pills(device)}
            <div class="advice">${this.advice(device, outlook)}</div>
            ${this.plot(device, outlook.range, outlook)} ${this.slider(device, outlook)}`;
  }
  advice(device, outlook) {
    const { program, start, cheapest, cost, costNow } = outlook;
    if (!program) {
      const detail2 = device.runs_ignored ? "card.runs_ignored_detail" : device.runs ? "card.no_programs_detail" : "card.no_runs_detail";
      return b2`${this.banner(
        "",
        "mdi:tag-outline",
        this.text(device.runs_ignored ? "card.runs_ignored" : "card.no_programs"),
        // With runs, it says what an administrator can do.
        device.runs && !this.admin() ? A : this.text(detail2)
      )}
                <div class="tiles">
                    ${device.runs && this.admin() ? this.button(
        this.text("card.runs_and_programs"),
        this.text(device.runs_ignored ? "card.take_back" : "card.name_runs"),
        () => this.openHistory()
      ) : this.emptyTiles()}
                </div>`;
    }
    if (start === void 0) {
      return this.issue(device, outlook);
    }
    const { now } = this;
    const soon = start - now < MINUTE;
    const best = start === cheapest;
    const detail = [
      this.text(best ? "card.cheapest" : "card.chosen"),
      ...soon ? [] : [this.text("card.in", { duration: this.duration(start - now) })],
      this.text("card.ready_at", { time: this.clock(start + program.curve.length * MINUTE) })
    ].map(together).join(", ");
    const saved = cost === void 0 || costNow === void 0 ? void 0 : costNow - cost;
    const amount = (value) => value === void 0 ? void 0 : this.amount(value, device.factor);
    return b2`${this.banner(
      "",
      "mdi:clock-start",
      soon ? this.text("card.start_now") : this.text("card.start_at", { time: this.clock(start) }),
      detail,
      best ? A : this.iconButton("mdi:undo-variant", this.text("card.back"), () => {
        this.starts = without(this.starts, device.entry_id);
      })
    )}
            <div class="tiles">
                ${this.tile(this.text("card.cost"), amount(cost), device.unit)}
                ${this.tile(this.text("card.cost_now"), amount(costNow), device.unit)}
                ${this.tile(this.text((saved ?? 0) < -1e-9 ? "card.extra" : "card.saving"), saved === void 0 ? void 0 : this.amount(Math.abs(saved), device.factor), device.unit)}
            </div>`;
  }
  /** The tiles' place, when there is nothing to tell or to do. */
  emptyTiles() {
    return ["cost", "cost_now", "saving"].map((key) => this.tile(this.text(`card.${key}`), void 0, ""));
  }
  button(name, value, act) {
    return b2`<button type="button" class="tile" title="${name}, ${value}" @click=${act}>
            <small>${name}</small><b class=${value.length > 12 ? "long" : ""}>${value}</b>
        </button>`;
  }
  /** Why there is no start, with what the user can do about it. */
  issue(device, { problem: why, program, range, known: known2, next, stretch, all }) {
    const { now } = this;
    const set = (name, to) => to ? this.button(this.text(name), `${this.clock(to[0])}\u2013${this.clock(to[1])}`, () => {
      this.ranges = new Map(this.ranges).set(device.entry_id, to);
      this.starts = without(this.starts, device.entry_id);
    }) : A;
    const [title, detail] = !device.priced ? [this.text("card.not_priced"), this.text("card.not_priced_detail")] : why === "short" ? [
      this.text("card.short"),
      this.text("card.short_detail", {
        length: together(this.duration(program.curve.length * MINUTE)),
        range: together(this.duration(range[1] - range[0]))
      })
    ] : [
      this.text("card.no_prices"),
      known2 > now ? this.text("card.no_prices_detail", { time: this.clock(known2) }) : this.text("card.no_prices_at_all")
    ];
    const tomorrow = next !== void 0 && this.date(next[0]) !== this.date(now);
    return b2`${this.banner("issue", "mdi:alert-outline", title, detail)}
            <div class="tiles">
                ${set(tomorrow ? "card.move_tomorrow" : "card.move", next)} ${set("card.stretch", stretch)} ${set("card.use_known", all)}
                ${next || stretch || all ? A : this.emptyTiles()}
            </div>`;
  }
  running(device, run) {
    const { now } = this;
    const start = Date.parse(run.start);
    const program = this.programOf(device, run);
    const length = program && program.curve.length * MINUTE;
    const end = this.endOf(device, run);
    const passed = this.duration(Math.max(now - start, 0));
    const over = end !== void 0 && end - now < MINUTE;
    const title = over ? this.text("card.ready_soon") : end === void 0 ? this.text("card.running") : this.text("card.ready_about", { time: this.clock(end) });
    const detail = over ? length ? this.text("card.running_over", { passed, length: this.duration(length) }) : this.text("card.running_for", { passed }) : end === void 0 ? this.text(run.program ? "card.running_first" : "card.running_for", { passed }) : this.text("card.running_left", { passed, left: this.duration(end - now) });
    const told = device.shown.map((id) => this.stateOf(id)).filter((state) => state !== void 0);
    const power = this.powerOf(device);
    const shown = [...this.narrow && power ? [power] : [], ...told, ...run.water === null ? [] : [this.litres(run.water)]].join(
      ", "
    );
    const minutes = Math.max(Math.floor((now - start) / MINUTE), 0);
    const usual = program?.curve.slice(minutes) ?? [];
    const ahead = run.end ? fitted(usual, Math.max(Math.round((end - start) / MINUTE) - minutes, 0)) : usual;
    const rest = program && curveCost(ahead, start + minutes * MINUTE, device.priceMap);
    const used = Array.from({ length: minutes }, (_2, index) => run.curve[index] ?? run.curve[run.curve.length - 1] ?? 0);
    const curve = run.end ? [...used, ...ahead] : program?.curve ?? run.curve;
    const cost = run.cost === null ? void 0 : run.cost * device.factor;
    const whole = cost === void 0 || rest === void 0 ? void 0 : cost + rest;
    const last = Math.max(end ?? now + HOUR, now + SLOT);
    const share = over ? 1 : end === void 0 ? 0 : clamp((now - start) / (end - start), 0, 1);
    const name = run.program_name ?? program?.name;
    return b2`${name ? b2`<div class="look-pills"><span class="look-pill runs" title=${name}>${name}</span></div>` : A}
            <div class="advice ${name ? "" : "tall"}">
                ${this.banner(
      "",
      "mdi:progress-clock",
      title,
      shown ? b2`<span title=${detail}>${detail}</span><span title=${shown}>${shown}</span>` : detail,
      power && !this.narrow ? b2`<span class="power">${power}</span>` : A
    )}
                <div class="tiles">
                    ${this.tile(this.text("card.so_far"), cost === void 0 ? void 0 : this.amount(cost, device.factor), device.unit)}
                    ${this.tile(this.text("card.whole_run"), whole === void 0 ? void 0 : this.amount(whole, device.factor), device.unit)}
                    ${this.tile(this.text("card.energy"), this.number(run.energy, run.energy < 10 ? 2 : 1), "kWh")}
                </div>
            </div>
            ${this.plot(device, [start - SLOT, last + SLOT], { curve, start, now })}
            <div class="range progress">
                <div class="track"><div style="width: ${share * 100}%"></div></div>
                <span style="left: 0">${this.clock(start)}</span>
                ${end === void 0 ? A : b2`<span style="right: 0">${this.clock(end)}</span>`}
            </div>`;
  }
  plot(device, range, shown) {
    const { drag } = this;
    const scale = this.scaleOf(device);
    const drawn = range[1] - range[0] < SLOT ? [range[0], range[0] + 12 * HOUR] : range;
    const curve = shown.curve ?? shown.program?.curve;
    const { plot, axis } = chart({
      range: drawn,
      prices: device.priceMap,
      color: (price) => priceColor(price, scale),
      limits: [
        ...scale.low === void 0 ? [] : [{ price: scale.low, color: "var(--warning-color, #ffa600)" }],
        ...scale.high === void 0 ? [] : [{ price: scale.high, color: "var(--error-color, #db4437)" }]
      ],
      unit: device.unit,
      curve,
      start: shown.start,
      now: shown.now,
      dragged: drag?.dragged,
      narrow: this.narrow,
      number: (value, digits) => this.number(value, digits),
      clock: (at) => this.clock(at),
      hour: (at) => this.twelve() ? this.format(at, { hour: "numeric", hourCycle: "h12" }) : String(this.minuteOfDay(at) / 60),
      minuteOfDay: (at) => this.minuteOfDay(at),
      weekday: (at) => this.format(at, { weekday: "short" })
    });
    const pickable = shown.now === void 0 && shown.start !== void 0 && curve !== void 0;
    return b2`<div class="chart">
            ${pickable ? b2`<div
                          class="look-plot"
                          role="slider"
                          tabindex="0"
                          aria-label=${this.text("card.start")}
                          aria-valuemin=${range[0]}
                          aria-valuemax=${range[1] - curve.length * MINUTE}
                          aria-valuenow=${shown.start}
                          aria-valuetext=${this.clock(shown.start)}
                          @pointerdown=${(event) => this.grab(event, "start", drawn)}
                          @pointermove=${this.move}
                          @pointerup=${this.drop}
                          @pointercancel=${this.cancel}
                          @keydown=${(event) => this.key(event, (by) => this.setStart(shown.start + by * STEP))}
                      >
                          ${plot}
                      </div>` : b2`<div class="look-plot">${plot}</div>`}
            ${axis}
        </div>`;
  }
  /** The range from now to the last known price: two handles, and the part between them, which moves the whole range. */
  slider(device, { range, known: known2 }) {
    const { now } = this;
    if (known2 - now < SLOT) {
      return b2`<div class="range"><div class="track"></div></div>`;
    }
    const [from, to] = this.drag?.dragged ?? range;
    const scale = this.scaleOf(device);
    const share = (at) => (at - now) / (known2 - now) * 100;
    const name = (at) => at <= now ? this.text("card.now") : this.clock(at);
    const gradient = track([from, to], [now, known2], device.priceMap, (price) => priceColor(price, scale));
    const thumb = (part, at) => b2`<div
                class="thumb"
                data-part=${part}
                role="slider"
                tabindex="0"
                aria-label=${this.text(`card.range_${part}`)}
                aria-valuemin=${now}
                aria-valuemax=${known2}
                aria-valuenow=${at}
                aria-valuetext=${name(at)}
                style="left: ${share(at)}%"
                @keydown=${(event) => this.key(event, (by) => this.setRange(this.moved(part, range, by * SLOT, known2, this.length(device))))}
            ></div>`;
    const label = (at, text) => b2`<span class=${at < 8 ? "first" : at > 92 ? "last" : ""} style=${at < 8 || at > 92 ? "" : `left: ${at}%`}>${text}</span>`;
    return b2`<div
            class="range"
            @pointerdown=${(event) => this.grab(event, "window", [now, known2])}
            @pointermove=${this.move}
            @pointerup=${this.drop}
            @pointercancel=${this.cancel}
        >
            <div class="track" style="background-image: ${gradient}"></div>
            <div class="window" data-part="window" style="left: ${share(from)}%; width: ${share(to) - share(from)}%"></div>
            ${thumb("from", from)} ${thumb("to", to)}
            ${share(to) - share(from) < 20 ? label((share(from) + share(to)) / 2, `${name(from)}\u2013${this.clock(to)}`) : b2`${label(share(from), name(from))} ${label(share(to), this.clock(to))}`}
        </div>`;
  }
  // ---- Dragging the start and the range ----
  length(device) {
    return (device.programs.find(({ id }) => id === device.program)?.curve.length ?? 0) * MINUTE;
  }
  opened() {
    return this.devices.get(this.open()?.entry_id ?? "");
  }
  setStart(start) {
    const device = this.opened();
    if (device) {
      const held = heldStart(start, this.length(device), this.outlook(device).range);
      if (this.starts.get(device.entry_id) !== held) {
        this.starts = new Map(this.starts).set(device.entry_id, held);
      }
    }
  }
  setRange(range) {
    const device = this.opened();
    if (device) {
      this.ranges = new Map(this.ranges).set(device.entry_id, range);
      this.starts = without(this.starts, device.entry_id);
    }
  }
  /** The range with a handle, or all of it, moved that far, in quarters and never shorter than the program. */
  moved(part, [from, to], by, known2, length) {
    const { now } = this;
    const quarter = (at) => Math.round(at / SLOT) * SLOT;
    const least = Math.max(length, SLOT);
    if (part === "from") {
      return [clamp(quarter(from + by), now, Math.max(now, to - least)), to];
    }
    if (part === "to") {
      return [from, clamp(quarter(to + by), Math.min(known2, from + least), known2)];
    }
    const shift = clamp(quarter(from + by) - from, now - from, known2 - to);
    return [from + shift, to + shift];
  }
  grab(event, part, [first, last]) {
    const device = this.opened();
    if (!device || event.button !== 0) {
      return;
    }
    const element = event.currentTarget;
    const box = element.getBoundingClientRect();
    const scale = (last - first) / box.width;
    const at = first + (event.clientX - box.left) * scale;
    const outlook = this.outlook(device);
    const { range, known: known2 } = outlook;
    const length = this.length(device);
    const grabbed = event.target.dataset.part;
    const taken = part === "start" ? part : grabbed ?? (Math.abs(at - range[0]) < Math.abs(at - range[1]) ? "from" : "to");
    const current = outlook.start ?? range[0];
    const start = at >= current && at <= current + length ? current : at - length / 2;
    element.setPointerCapture(event.pointerId);
    this.drag = { part: taken, x: event.clientX, scale, range, start, known: known2, length, before: this.starts.get(device.entry_id) };
    if (taken === "start") {
      if (start !== current) {
        this.setStart(start);
      }
    } else {
      this.drag.dragged = range;
    }
  }
  key(event, act) {
    const by = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -4, PageUp: 4 }[event.key];
    if (by) {
      event.preventDefault();
      act(by);
    }
  }
  // ---- The devices ----
  row(name, current) {
    const device = this.devices.get(name.entry_id);
    const { sub, curve, main, warns, small } = device ? this.rowTexts(device) : { sub: "", curve: [], main: "", warns: false, small: "" };
    return b2`<div class="item">
            <button type="button" class="row ${current ? "current" : ""}" @click=${() => this.choose(name.entry_id)}>
                ${this.disc(name)}
                <span class="row-text"><b title=${name.name}>${name.name}</b><small title=${sub}>${sub}</small></span>
                ${smallCurve(curve)}
                <span class="row-end"
                    ><b class=${warns ? "warns" : ""} title=${main || A}>${main}</b
                    ><small title=${small || A}>${small}</small></span
                >
            </button>
        </div>`;
  }
  rowTexts(device) {
    const { now } = this;
    const said = (program2) => `${program2.name}, ${this.duration(program2.curve.length * MINUTE)}`;
    if (device.run) {
      const program2 = this.programOf(device, device.run);
      const end = this.endOf(device, device.run);
      const small = !end ? "" : end - now < MINUTE ? this.text("row.ready_soon") : this.text("row.ready_at", { time: this.clock(end) });
      const sub = program2 ? said(program2) : device.run.program_name ?? "";
      return { sub, curve: program2?.curve ?? device.run.curve, main: this.text("row.running"), warns: false, small };
    }
    const { program, start, cost, costNow, problem: why } = this.outlook(device);
    if (!program) {
      return {
        sub: this.text(device.runs_ignored ? "row.runs_ignored" : "row.no_programs"),
        curve: [],
        main: "",
        warns: false,
        small: ""
      };
    }
    const common = { sub: said(program), curve: program.curve };
    if (start === void 0) {
      return device.priced ? { ...common, main: this.text("row.choose_time"), warns: true, small: this.text(`row.${why ?? "prices"}`) } : { ...common, main: "", warns: false, small: this.text("row.prices") };
    }
    const amount = (value) => value === void 0 ? DASH2 : this.amount(value, device.factor);
    return {
      ...common,
      main: start - now < MINUTE ? this.text("row.now") : this.text("row.at", { time: this.clock(start) }),
      warns: false,
      small: this.text("row.costs", { cost: amount(cost), unit: device.unit, now: amount(costNow) })
    };
  }
  // ---- The line and its dialog ----
  /** One device in one row, which opens the whole card in a dialog. */
  line(name) {
    const device = this.devices.get(name.entry_id);
    const { parts, state, color } = device ? this.lineTexts(device) : { parts: [], state: "", color: void 0 };
    const own = this.ownTitle();
    const label = [own, name.name, parts.map(({ long }) => long).join(", ")].filter(Boolean).join(", ");
    return b2`<div
            class="look-line look-line-inset look-fit-${this.lineFit.rest} ${state}"
            style=${color ? `--run-cost: ${color}` : A}
            role="button"
            tabindex="0"
            aria-haspopup="dialog"
            aria-label=${label}
            title=${label}
            @click=${this.openWhole}
            @keydown=${(event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        this.openWhole();
      }
    }}
        >
            <span class="look-disc"><ha-icon icon=${name.icon || DEFAULT_ICON2}></ha-icon></span>
            <span class="look-line-main">${own || name.name}</span>
            ${lineRest(parts, this.lineFit)}
        </div>`;
  }
  /** What a line says after its name, its state as a class, and its cost's colour by the price of an average kilowatt-hour. */
  lineTexts(device) {
    const { now } = this;
    const warning = (long) => ({ parts: [{ long, icon: "mdi:alert-outline", tone: "warns" }], state: "issue" });
    if (device.run) {
      const end = this.endOf(device, device.run);
      const icon = "mdi:progress-clock";
      const part = !end ? { long: this.text("row.running"), icon } : end - now < MINUTE ? { long: this.text("row.ready_soon"), icon } : { long: this.text("row.ready_at", { time: this.clock(end) }), short: this.clock(end), icon };
      return { parts: [part], state: "running" };
    }
    const { program, start, cost, problem: why } = this.outlook(device);
    if (!program) {
      return device.runs && this.admin() ? warning(this.text(device.runs_ignored ? "row.runs_ignored" : "row.name_runs")) : { parts: [{ long: this.text(device.runs_ignored ? "row.runs_ignored" : "row.no_programs") }], state: "" };
    }
    if (start === void 0) {
      return device.priced ? warning(this.text(`row.${why ?? "prices"}`)) : { parts: [{ long: this.text("row.prices") }], state: "" };
    }
    const soon = start - now < MINUTE;
    const time = this.clock(start);
    const when = soon ? { long: this.text("row.start_now"), short: this.text("row.now") } : { long: this.text("row.at", { time }), short: time };
    const parts = [{ ...when, icon: "mdi:clock-start" }];
    if (cost !== void 0) {
      parts.push({ long: `${this.amount(cost, device.factor)} ${device.unit}`, tone: "cost" });
    }
    const energy = program.curve.reduce((sum2, part) => sum2 + part, 0) / 1e3;
    const color = cost === void 0 || !energy ? void 0 : priceColor(cost / energy, this.scaleOf(device));
    return { parts, state: soon ? "best" : "waits", color };
  }
  choose(id) {
    this.chosen = id;
    this.drag = void 0;
    this.closeDialog();
  }
  chooseProgram(device, program) {
    this.devices = new Map(this.devices).set(device.entry_id, { ...device, program: program.id });
    this.starts = without(this.starts, device.entry_id);
    const select = device.entities.program;
    if (select) {
      this.hass.callService?.("select", "select_option", { option: program.name }, { entity_id: select }).then(
        () => this.gather(device.entry_id),
        () => this.gather(device.entry_id)
      );
    }
  }
  // ---- The dialogs ----
  menu(shown, open) {
    return this.dialogOf(
      "menu",
      this.text("card.choose_device"),
      b2`<div class="look-scroll">${shown.map((each) => this.row(each, each === open))}</div>`
    );
  }
  dialogOf(kind, label, content) {
    return b2`<dialog
            class="look-dialog ${kind}"
            aria-label=${label}
            @close=${this.dialogClosed}
            @pointerdown=${closeBeside}
            @click=${closeBeside}
        >
            ${content}
        </dialog>`;
  }
  async openDialog(which) {
    this.dialog = which;
    await this.updateComplete;
    const dialog = this.renderRoot.querySelector(".look-dialog");
    if (!dialog || dialog.open) {
      return;
    }
    this.show(dialog);
    markBar(this, dialog.querySelector(".look-scroll"));
  }
  /** Opens a dialog and keeps it in its place. */
  show(dialog) {
    dialog.showModal();
    this.place();
    this.placing.observe(dialog);
    window.addEventListener("resize", this.place);
    window.addEventListener("scroll", this.place, true);
  }
  stopPlacing() {
    this.placing.disconnect();
    window.removeEventListener("resize", this.place);
    window.removeEventListener("scroll", this.place, true);
  }
  // ---- The history ----
  openHistory() {
    this.history = void 0;
    this.historyFailed = false;
    this.tab = "runs";
    void this.readHistory();
    void this.openDialog("history");
  }
  historyDialog(name, device) {
    const { history, tab } = this;
    const tabs = ["runs", "programs"].map(
      (each) => b2`<button
                    type="button"
                    role="tab"
                    class=${each === tab ? "on" : ""}
                    aria-selected=${each === tab ? "true" : "false"}
                    @click=${() => {
        this.tab = each;
        this.edit(void 0);
      }}
                >
                    ${this.text(`history.${each}`)}
                </button>`
    );
    const items = history && (tab === "runs" ? history.runs.map((run) => this.pastRun(run, history, device)) : this.programRows(history, device));
    return this.dialogOf(
      "history",
      this.text("card.runs_and_programs"),
      b2`<div class="look-header">
                    <span class="look-title" title=${name.name}>${name.name}</span
                    >${this.iconButton("mdi:close", this.text("card.close"), this.closeDialog, "close")}
                </div>
                <div class="tabs" role="tablist">${tabs}</div>
                ${!history && this.historyFailed ? problem("unavailable", this.text("history.unavailable")) : b2`<div class="look-scroll">
                              ${items?.length ? items : history ? nothingToShow("mdi:history", this.text(`history.no_${tab}`)) : A}
                          </div>`}`
    );
  }
  edit(id) {
    this.edited = this.edited === id ? void 0 : id;
    this.removing = void 0;
    this.wrong = void 0;
  }
  error() {
    return this.wrong ? b2`<div class="wrong" role="alert">${this.text(`history.${this.wrong}`)}</div>` : A;
  }
  /** Whether the user may change the runs and the programs, which Home Assistant refuses from others. */
  admin() {
    return this.hass?.user?.is_admin !== false;
  }
  /** A run or a program, which opens its settings under it for those who may change them. */
  historyRow(id, content, settings, ignored = false) {
    const open = this.edited === id;
    return b2`<div class="item ${ignored ? "ignored" : ""}">
            ${this.admin() ? b2`<button type="button" class="row" aria-expanded=${open ? "true" : "false"} @click=${() => this.edit(id)}>
                          ${content}
                      </button>` : b2`<div class="row">${content}</div>`}
            ${open ? b2`<div class="edit">${settings()}</div>` : A}
        </div>`;
  }
  pastRun(run, history, device) {
    const start = Date.parse(run.start);
    const program = history.programs.find(({ id }) => id === run.program);
    const when = this.text("history.when", {
      date: this.format(start, { weekday: "short", day: "numeric", month: "numeric" }),
      time: this.clock(start)
    });
    const about = [when, this.duration(Date.parse(run.end) - start), ...run.ignored ? [this.text("history.ignored")] : []].join(", ");
    const cost = run.cost === null || !device ? "" : `${this.amount(run.cost * device.factor, device.factor)} ${device.unit}`;
    const energy = `${this.number(run.energy, 2)} kWh`;
    const name = program?.name ?? (this.admin() ? this.text("history.name_run") : DASH2);
    const amounts = [...cost ? [energy] : [], ...run.water === null ? [] : [this.litres(run.water)]].join(", ");
    const change = (changes) => this.change("change_run", { run_id: run.id, ...changes });
    return this.historyRow(
      run.id,
      b2`<span class="row-text"
                    ><b class=${program || run.ignored || !this.admin() ? "" : "warns"} title=${name}>${name}</b
                    ><small title=${about}>${about}</small></span
                >
                ${smallCurve(run.curve)}
                <span class="row-end"><b>${cost || energy}</b><small title=${amounts || A}>${amounts}</small></span>`,
      () => b2`${history.programs.length ? b2`<div class="look-pills">
                                  ${history.programs.map(
        ({ id, name: name2 }) => b2`<button
                                              type="button"
                                              class="look-pill ${id === run.program ? "on" : ""}"
                                              aria-pressed=${id === run.program ? "true" : "false"}
                                              @click=${() => change({ program: id === run.program ? null : id })}
                                          >
                                              ${name2}
                                          </button>`
      )}
                              </div>` : A}
                    ${this.nameForm("", this.text("history.new_program"), (name2) => change({ new_program: name2 }))} ${this.error()}
                    <div class="actions">
                        ${this.action(
        run.ignored ? "mdi:undo" : "mdi:cancel",
        this.text(run.ignored ? "history.take_back" : "history.ignore"),
        () => change({ ignored: !run.ignored }),
        { hint: this.text("history.ignore_hint") }
      )}
                        ${this.removing === run.id ? A : this.askRemoval(run.id, this.text("history.remove_run"))}
                    </div>
                    ${this.removing === run.id ? this.removal(
        this.text("history.remove_run"),
        this.removeRunHint(run, history),
        () => this.change("remove_run", { run_id: run.id })
      ) : A}`,
      run.ignored
    );
  }
  programRows(history, device) {
    return history.programs.map(({ id, name, runs, ignored }) => {
      const curve = device?.programs.find((program) => program.id === id)?.curve ?? [];
      const count = runs === 1 ? this.text("history.run_count_one") : this.text("history.run_count", { count: String(runs) });
      const about = [...curve.length ? [this.duration(curve.length * MINUTE)] : [], count].join(", ");
      const energy = curve.length ? `${this.number(curve.reduce((sum2, part) => sum2 + part, 0) / 1e3, 2)} kWh` : "";
      return this.historyRow(
        id,
        b2`<span class="row-text"><b title=${name}>${name}</b><small title=${about}>${about}</small></span>
                    ${smallCurve(curve)}
                    <span class="row-end"><b>${energy}</b></span>`,
        () => b2`${this.nameForm(
          name,
          this.text("history.program_name"),
          (to) => this.change("rename_program", { program_id: id, name: to })
        )}
                    ${this.error()}
                    ${this.removing === id ? this.removal(
          this.text("history.remove"),
          this.removeProgramHint(runs + ignored),
          () => this.change("remove_program", { program_id: id })
        ) : b2`<div class="actions">${this.askRemoval(id, this.text("history.remove"))}</div>`}`
      );
    });
  }
  removeProgramHint(runs) {
    return runs === 1 ? this.text("history.remove_hint_one") : this.text("history.remove_hint", { count: String(runs) });
  }
  removeRunHint(run, history) {
    const program = history.programs.find(({ id }) => id === run.program);
    const last = program && program.runs + program.ignored === 1;
    return this.text(last ? "history.remove_run_hint_last" : "history.remove_run_hint");
  }
  askRemoval(id, label) {
    return this.action("mdi:delete-outline", label, () => {
      this.removing = id;
    });
  }
  /** Removing takes two clicks, as it can't be undone. Cancel is first, where a double click lands. */
  removal(label, hint, remove) {
    const cancel = () => {
      this.removing = void 0;
    };
    return b2`<div class="hint" role="status">${hint}</div>
            <div class="actions">
                ${this.action("mdi:close", this.text("history.cancel"), cancel)}
                ${this.action("mdi:delete-outline", label, remove, { removes: true })}
            </div>`;
  }
  action(icon, label, act, { hint = "", removes = false } = {}) {
    return b2`<button type="button" class="action ${removes ? "removes" : ""}" title=${hint || A} @click=${act}>
            <ha-icon icon=${icon}></ha-icon>${label}
        </button>`;
  }
  nameForm(value, label, save) {
    return b2`<form
            @submit=${(event) => {
      event.preventDefault();
      const name = event.currentTarget.querySelector("input").value.trim();
      if (name) {
        save(name);
      }
    }}
        >
            <input type="text" maxlength="60" .value=${value} placeholder=${label} aria-label=${label} />
            <button type="submit" class="save">${this.text("history.save")}</button>
        </form>`;
  }
  async change(command, data) {
    const id = this.open()?.entry_id;
    this.wrong = void 0;
    try {
      await this.hass.callWS({ type: `${DOMAIN}/${command}`, entry_id: id, ...data });
      this.edit(void 0);
      await Promise.all([this.readHistory(), id ? this.read(id) : void 0]);
    } catch (error) {
      this.wrong = error?.code === "name_in_use" ? "name_in_use" : "failed";
    }
  }
  // ---- Texts ----
  /** An entity's state as Home Assistant shows it, when it has one. */
  stateOf(id) {
    const entity = this.hass.states[id];
    return !entity || ["unknown", "unavailable"].includes(entity.state) ? void 0 : this.hass.formatEntityState?.(entity) ?? entity.state;
  }
  /** The power as it is now, without a watt's decimals. */
  powerOf(device) {
    const shown = this.stateOf(device.power);
    const { state, attributes } = this.hass.states[device.power] ?? { state: "", attributes: {} };
    return shown !== void 0 && attributes.unit_of_measurement === "W" ? `${this.number(Number(state), 0)} W` : shown;
  }
  static get styles() {
    return cardStyles;
  }
};
__decorateClass([
  r5()
], RunCycleCard.prototype, "config", 2);
__decorateClass([
  r5()
], RunCycleCard.prototype, "names", 2);
__decorateClass([
  r5()
], RunCycleCard.prototype, "devices", 2);
__decorateClass([
  r5()
], RunCycleCard.prototype, "failed", 2);
__decorateClass([
  r5()
], RunCycleCard.prototype, "now", 2);
__decorateClass([
  r5()
], RunCycleCard.prototype, "chosen", 2);
__decorateClass([
  r5()
], RunCycleCard.prototype, "ranges", 2);
__decorateClass([
  r5()
], RunCycleCard.prototype, "starts", 2);
__decorateClass([
  r5()
], RunCycleCard.prototype, "drag", 2);
__decorateClass([
  r5()
], RunCycleCard.prototype, "dialog", 2);
__decorateClass([
  r5()
], RunCycleCard.prototype, "history", 2);
__decorateClass([
  r5()
], RunCycleCard.prototype, "historyFailed", 2);
__decorateClass([
  r5()
], RunCycleCard.prototype, "tab", 2);
__decorateClass([
  r5()
], RunCycleCard.prototype, "edited", 2);
__decorateClass([
  r5()
], RunCycleCard.prototype, "removing", 2);
__decorateClass([
  r5()
], RunCycleCard.prototype, "wrong", 2);
__decorateClass([
  r5()
], RunCycleCard.prototype, "narrow", 2);
__decorateClass([
  r5()
], RunCycleCard.prototype, "lineFit", 2);
function together(text) {
  return text.replaceAll(" ", "\xA0");
}
function without(map, key) {
  const rest = new Map(map);
  rest.delete(key);
  return rest;
}
if (!customElements.get("run-cycle-card")) {
  const registry = window;
  registry.customCards = registry.customCards ?? [];
  registry.customCards.push({
    type: "run-cycle-card",
    name: translate(browserLanguage(), "common.name"),
    description: translate(browserLanguage(), "common.description"),
    documentationURL: "https://github.com/jesmak/run_cycle_planner#run-cycle-card",
    preview: true
  });
  customElements.define("run-cycle-card", RunCycleCard);
  console.info(
    `%c  RUN-CYCLE-CARD 
%c  ${CARD_VERSION}    `,
    "color: lightblue; font-weight: bold; background: black",
    "color: white; font-weight: bold; background: dimgray"
  );
}
export {
  RunCycleCard
};
