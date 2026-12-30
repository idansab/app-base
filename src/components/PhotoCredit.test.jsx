import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import PhotoCredit from './PhotoCredit';

const url = 'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/eb/Bazelet_Waterfall.jpg/960px-Bazelet_Waterfall.jpg';

describe('PhotoCredit', () => {
  it('names the author and links to the file and the license', () => {
    const html = renderToStaticMarkup(<PhotoCredit url={url} credit={{ author: 'Hanay', license: 'CC BY-SA 3.0' }} />);
    expect(html).toContain('Hanay');
    expect(html).toContain('commons.wikimedia.org/wiki/File:Bazelet_Waterfall.jpg');
    expect(html).toContain('creativecommons.org/licenses/by-sa/3.0/');
  });

  it('credits a visitor in Hebrew and renders nothing without a credit', () => {
    expect(renderToStaticMarkup(<PhotoCredit url="x" credit={{ source: 'user', author: 'דנה' }} />)).toContain('צולם ע״י דנה');
    expect(renderToStaticMarkup(<PhotoCredit url={url} />)).toBe('');
  });
});
