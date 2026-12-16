import sanitizeHtml from "sanitize-html";
import type { Attachment } from "./types";
const color = [/^#[\da-f]{3,8}$/i, /^rgba?\([\d.,%\s]+\)$/i, /^[a-z]+$/i];
const length = [/^(?:0|auto|[\d.]+(?:px|pt|em|rem|%))$/i];
const spacing = [/^(?:auto|0|[\d.]+(?:px|pt|em|rem|%))(?:\s+(?:auto|0|[\d.]+(?:px|pt|em|rem|%))){0,3}$/i];
export function emailDocument(html: string, attachments: Attachment[] = [], remoteImages = false) {
  const cleaned = sanitizeHtml(html, {
    allowedTags: [...new Set([...sanitizeHtml.defaults.allowedTags, "img", "font", "center", "span", "hr", "col", "colgroup"])],
    nonTextTags: ["script", "style", "textarea", "option", "noscript", "iframe", "object", "embed", "template", "svg", "math", "head", "title"],
    allowedAttributes: { "*": ["style", "dir", "lang", "align", "bgcolor", "width", "height", "border", "cellpadding", "cellspacing", "valign", "colspan", "rowspan"], a: ["href", "title", "target", "rel", "name"], img: ["src", "alt", "width", "height", "title"], font: ["color", "size", "face"] },
    allowedStyles: { "*": { color, "background-color": color, "font-family": [/^[\w\s,'"-]+$/], "font-size": length, "font-weight": [/^(?:normal|bold|bolder|lighter|[1-9]00)$/], "font-style": [/^(?:normal|italic|oblique)$/], "text-align": [/^(?:left|right|center|justify|start|end)$/], "text-decoration": [/^(?:none|underline|line-through)$/], "line-height": [/^(?:normal|[\d.]+(?:px|pt|em|rem|%)?)$/], direction: [/^(?:rtl|ltr)$/], width: length, height: length, "max-width": length, "min-width": length, padding: spacing, margin: spacing, "padding-top": length, "padding-bottom": length, "padding-left": length, "padding-right": length, "margin-top": length, "margin-bottom": length, "margin-left": length, "margin-right": length, "border-collapse": [/^(?:collapse|separate)$/], border: [/^(?:0|none|[\d.]+px\s+(?:solid|dashed|dotted)\s+(?:#[\da-f]{3,8}|[a-z]+))$/i], "border-radius": spacing, display: [/^(?:block|inline|inline-block|table|table-row|table-cell|none)$/], "vertical-align": [/^(?:top|middle|bottom|baseline)$/] } },
    allowedSchemes: ["http", "https", "mailto", "tel"], allowedSchemesByTag: { img: ["data", "https", "http"] }, allowProtocolRelative: false,
    transformTags: {
      a: (_tag, attributes) => ({ tagName: "a", attribs: { ...attributes, target: "_blank", rel: "noopener noreferrer nofollow" } }),
      img: (_tag, attributes) => {
        const attrs = { ...attributes }; let source = attrs.src || "";
        if (source.toLowerCase().startsWith("cid:")) { const cid = source.slice(4).replace(/^<|>$/g, ""); const attachment = attachments.find(a => a.contentId?.replace(/^<|>$/g, "") === cid); source = attachment && /^image\/(?:png|jpeg|gif|webp)$/i.test(attachment.contentType) ? `data:${attachment.contentType};base64,${attachment.content}` : ""; }
        const embedded = /^data:image\/(?:png|jpeg|gif|webp);base64,[a-z\d+/=]+$/i.test(source);
        let external = false; if (remoteImages) { try { const url = new URL(source); external = ["https:", "http:"].includes(url.protocol) && !/^(?:localhost|127\.|10\.|192\.168\.|169\.254\.|0\.|\[)/i.test(url.hostname); } catch { /* Relative URLs remain blocked. */ } }
        if (embedded || external) attrs.src = source; else { delete attrs.src; attrs.alt ||= "تصویر خارجی مسدود شده است"; }
        return { tagName: "img", attribs: attrs };
      },
    },
  });
  const csp = `default-src 'none'; script-src 'none'; style-src 'unsafe-inline'; img-src data:${remoteImages ? " https: http:" : ""}; connect-src 'none'; form-action 'none'; base-uri 'none'; frame-src 'none'; object-src 'none'; font-src 'none'`;
  return `<!doctype html><html dir="auto"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="referrer" content="no-referrer"><meta http-equiv="Content-Security-Policy" content="${csp}"><title>Email</title><style>html{background:#fff;color:#172b4d}body{margin:0;padding:16px;font-family:Tahoma,Arial,sans-serif;font-size:14px;line-height:1.9;overflow-wrap:anywhere}img{max-width:100%;height:auto}table{max-width:100%}a{color:#3563ee}pre{white-space:pre-wrap;overflow-wrap:anywhere}@media(max-width:600px){body{padding:10px}table[width]{width:100%!important}}</style></head><body>${cleaned}</body></html>`;
}
