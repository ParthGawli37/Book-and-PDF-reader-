// Draws the open page and lights up the sentence being read.

export class PageView {
  constructor(element, onPick) {
    this.element = element;
    this.onPick = onPick;
    this.drawing = 0;
    this.marks = new Map();
  }

  // Returns false when a newer page replaced this one while it was drawing.
  async show(doc, number, zoom) {
    const drawing = ++this.drawing;
    this.task?.cancel();
    const data = await doc.getPage(number);
    if (drawing !== this.drawing) return false;
    const content = doc.kind === 'pdf'
      ? await this.drawPdf(data, zoom, drawing)
      : this.drawFlow(data, zoom);
    if (!content || drawing !== this.drawing) return false;
    this.marks = content.marks;
    this.units = data.units;
    this.element.className = doc.kind;
    this.element.replaceChildren(...content.nodes);
    this.element.hidden = false;
    this.light(this.lit);
    return true;
  }

  async drawPdf({ page, units }, zoom, drawing) {
    const natural = page.getViewport({ scale: 1 });
    const room = Math.min(this.element.parentElement.clientWidth - 32, 860);
    const viewport = page.getViewport({ scale: (Math.max(room, 280) / natural.width) * zoom });
    // Drawing at twice the size or more keeps the letters sharp.
    const wanted = Math.max(2, globalThis.devicePixelRatio || 1);
    const density = Math.min(wanted, Math.sqrt(16_000_000 / (viewport.width * viewport.height)));
    const canvas = document.createElement('canvas');
    canvas.width = Math.floor(viewport.width * density);
    canvas.height = Math.floor(viewport.height * density);
    this.task = page.render({ canvas, viewport, transform: [density, 0, 0, density, 0, 0] });
    try {
      await this.task.promise;
    } catch (error) {
      if (error.name === 'RenderingCancelledException') return null;
      throw error;
    }
    if (drawing !== this.drawing) return null;
    this.element.style.cssText = `width:${viewport.width}px;height:${viewport.height}px`;

    const layer = document.createElement('div');
    layer.className = 'sentences';
    const [x0, y0] = page.view;
    const marks = new Map();
    for (const unit of units) {
      marks.set(unit.index, unit.rects.map((rect) => {
        const [ax, ay] = viewport.convertToViewportPoint(rect.x + x0, rect.y + y0 - rect.size * 0.25);
        const [bx, by] = viewport.convertToViewportPoint(rect.x2 + x0, rect.y + y0 + rect.size * 0.95);
        const mark = document.createElement('span');
        mark.dataset.unit = unit.index;
        mark.style.cssText = `left:${Math.min(ax, bx)}px;top:${Math.min(ay, by)}px;width:${Math.abs(bx - ax)}px;height:${Math.abs(by - ay)}px`;
        mark.onclick = () => this.onPick(unit);
        return mark;
      }));
      layer.append(...marks.get(unit.index));
    }
    return { nodes: [canvas, layer], marks };
  }

  drawFlow({ blocks, units }, zoom) {
    this.element.style.cssText = `font-size:${zoom}em`;
    const marks = new Map();
    const nodes = blocks.map((block, blockIndex) => {
      const level = Math.min((block.level ?? 2) + 1, 6);
      const node = document.createElement(block.type === 'heading' ? `h${level}` : 'p');
      if (block.type !== 'heading') node.className = block.type;
      let end = 0;
      for (const unit of units.filter((u) => u.blockIndex === blockIndex)) {
        node.append(block.text.slice(end, unit.start));
        const mark = document.createElement('span');
        mark.dataset.unit = unit.index;
        mark.textContent = unit.text;
        mark.onclick = () => {
          if (!String(getSelection())) this.onPick(unit);
        };
        marks.set(unit.index, [mark]);
        node.append(mark);
        end = unit.end;
      }
      node.append(block.text.slice(end));
      return node;
    });
    return { nodes, marks };
  }

  light(index, follow = false) {
    this.lit = index;
    this.element.querySelectorAll('.lit').forEach((mark) => mark.classList.remove('lit'));
    const marks = this.marks.get(index) ?? [];
    marks.forEach((mark) => mark.classList.add('lit'));
    if (follow && marks.length) this.follow(marks);
  }

  // Lights the sentence the teacher quoted.
  lightText(text) {
    const plain = (words) => words.replace(/\s+/g, ' ').trim();
    const wanted = plain(text);
    const unit = this.units?.find((u) => plain(u.text) === wanted) ?? this.units?.find((u) => wanted.includes(plain(u.text)) && u.text.length > 12);
    if (unit) this.light(unit.index, true);
  }

  follow(marks) {
    const desk = this.element.parentElement;
    const view = desk.getBoundingClientRect();
    const top = marks[0].getBoundingClientRect().top - view.top;
    const bottom = marks.at(-1).getBoundingClientRect().bottom - view.top;
    if (top >= view.height * 0.12 && bottom <= view.height * 0.8) return;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    desk.scrollBy({ top: top - view.height * 0.3, behavior: calm ? 'auto' : 'smooth' });
  }
}
