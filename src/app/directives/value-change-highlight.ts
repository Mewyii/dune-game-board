import { Directive, ElementRef, inject, Input, OnChanges, Renderer2, SimpleChanges } from '@angular/core';

@Directive({
  selector: '[valueChangeHighlight]',
  standalone: false,
})
export class ValueChangeHighlightDirective implements OnChanges {
  private readonly increasedClassName = 'value-increased';
  private readonly decreasedClassName = 'value-decreased';

  private elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
  private renderer = inject(Renderer2);

  @Input() valueChangeHighlight: number | null | undefined;
  // Value changes caused by switching the context (e.g. the displayed player) are not highlighted
  @Input() valueChangeHighlightContext: unknown;

  ngOnChanges(changes: SimpleChanges) {
    const valueChange = changes['valueChangeHighlight'];
    const contextChange = changes['valueChangeHighlightContext'];
    const hasContextChanged = !!contextChange && !contextChange.firstChange;

    if (!valueChange || valueChange.firstChange || hasContextChanged) {
      return;
    }

    const previousValue = valueChange.previousValue ?? 0;
    const currentValue = valueChange.currentValue ?? 0;
    if (currentValue === previousValue) {
      return;
    }

    const highlightClassName = currentValue > previousValue ? this.increasedClassName : this.decreasedClassName;
    this.restartHighlightAnimation(highlightClassName);
  }

  private restartHighlightAnimation(highlightClassName: string) {
    const element = this.elementRef.nativeElement;
    this.renderer.removeClass(element, this.increasedClassName);
    this.renderer.removeClass(element, this.decreasedClassName);
    // Forces a reflow so the animation restarts when the value changes again while it is still running
    void element.offsetWidth;
    this.renderer.addClass(element, highlightClassName);
  }
}
